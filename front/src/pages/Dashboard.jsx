import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  FaUserInjured,
  FaUserDoctor,
  FaCalendarCheck,
  FaBed,
  FaVial,
  FaTriangleExclamation,
  FaMoneyBillTrendUp,
  FaMoneyBillWave,
  FaHandHoldingDollar,
  FaGaugeHigh,
} from "react-icons/fa6";
import { PageHeader, Spinner, StatCard, Empty } from "../components/ui";
import { LABELS, can } from "../config/constants";
import { formatDate, formatMoney, formatNumber } from "../utils/format";
import api, { errorMessage } from "../api/client";

const monthLabel = new Intl.DateTimeFormat("fa-AF-u-ca-persian", { month: "short" });
const PIE_COLORS = { scheduled: "#2563eb", completed: "#059669", cancelled: "#94a3b8", no_show: "#d97706" };

export default function Dashboard() {
  const user = useSelector((s) => s.user.currentUser);
  const [data, setData] = useState(null);

  useEffect(() => {
    api
      .get("/reports/summary")
      .then((r) => setData(r.data))
      .catch((err) => toast.error(errorMessage(err)));
  }, []);

  if (!data)
    return (
      <div className="flex justify-center py-20">
        <Spinner />
      </div>
    );

  const c = data.counts;
  const f = data.finance;
  const monthly = f?.monthly.map((m) => ({ ...m, name: monthLabel.format(new Date(`${m.key}-15`)) }));

  return (
    <div className="space-y-6">
      <PageHeader title={`خوش آمدید، ${user.fullname}`} subtitle="خلاصه وضعیت امروز شفاخانه" icon={FaGaugeHigh} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="مجموع بیماران" value={formatNumber(c.patients)} icon={FaUserInjured} />
        <StatCard label="نوبت‌های امروز" value={formatNumber(c.todayAppointments)} icon={FaCalendarCheck} color="blue" />
        <StatCard label="بیماران بستری" value={formatNumber(c.admitted)} icon={FaBed} color="violet" hint={`بستر خالی: ${formatNumber(c.bedsFree)} از ${formatNumber(c.bedsTotal)}`} />
        <StatCard label="داکتران فعال" value={formatNumber(c.doctors)} icon={FaUserDoctor} color="green" />
        <StatCard label="تست‌های در انتظار" value={formatNumber(c.pendingLabs)} icon={FaVial} color="amber" />
        <StatCard label="دواهای نزدیک به انقضا (۹۰ روز)" value={formatNumber(c.expiringSoon)} icon={FaTriangleExclamation} color="red" />
        {f && (
          <>
            <StatCard label="عاید امروز" value={formatMoney(f.incomeToday)} icon={FaMoneyBillTrendUp} color="green" />
            <StatCard label="باقی‌داری بیماران" value={formatMoney(f.receivable)} icon={FaHandHoldingDollar} color="amber" />
          </>
        )}
      </div>

      {f && (
        <div className="card p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-bold text-slate-800">عاید و مصارف ۱۲ ماه اخیر</h3>
            <div className="flex gap-4 text-sm text-slate-600">
              <span>
                <FaMoneyBillTrendUp className="ml-1 inline text-emerald-600" />
                عاید این ماه: <b>{formatMoney(f.incomeMonth)}</b>
              </span>
              <span>
                <FaMoneyBillWave className="ml-1 inline text-red-500" />
                مصارف این ماه: <b>{formatMoney(f.expenseMonth)}</b>
              </span>
            </div>
          </div>
          <div className="h-72" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fontFamily: "Vazirmatn" }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => formatNumber(v)} width={70} />
                <Tooltip formatter={(v) => formatMoney(v)} contentStyle={{ fontFamily: "Vazirmatn", direction: "rtl" }} />
                <Legend wrapperStyle={{ fontFamily: "Vazirmatn" }} />
                <Bar dataKey="income" name="عاید" fill="#0e7490" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="مصارف" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-slate-800">نوبت‌های پیش رو</h3>
            {can(user, "appointments") && (
              <Link to="/appointments" className="text-sm text-cyan-700 hover:underline">
                همه نوبت‌ها
              </Link>
            )}
          </div>
          {data.upcoming.length ? (
            <ul className="divide-y divide-slate-100">
              {data.upcoming.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-800">{a.patient?.fullname}</p>
                    <p className="text-xs text-slate-500">
                      {a.doctor?.fullname} {a.reason && `• ${a.reason}`}
                    </p>
                  </div>
                  <div className="text-left text-xs text-slate-500">
                    <p>{formatDate(a.date)}</p>
                    <p dir="ltr">{a.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <Empty text="نوبت پیش رویی وجود ندارد." />
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-3 font-bold text-slate-800">وضعیت نوبت‌های این ماه</h3>
          {data.appointmentsByStatus.length ? (
            <div className="h-56" dir="ltr">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={data.appointmentsByStatus.map((s) => ({ ...s, name: LABELS.appointmentStatus[s.status] }))}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                  >
                    {data.appointmentsByStatus.map((s) => (
                      <Cell key={s.status} fill={PIE_COLORS[s.status]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontFamily: "Vazirmatn" }} />
                  <Legend wrapperStyle={{ fontFamily: "Vazirmatn", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty text="این ماه نوبتی ثبت نشده." />
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">دواهای کم‌موجود</h3>
          {can(user, "medicines") && (
            <Link to="/medicines" className="text-sm text-cyan-700 hover:underline">
              دواخانه
            </Link>
          )}
        </div>
        {data.lowStock.length ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {data.lowStock.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-lg bg-red-50 px-3 py-2 text-sm">
                <span dir="ltr">{m.name}</span>
                <span className="font-bold text-red-600">{formatNumber(m.quantity)}</span>
              </div>
            ))}
          </div>
        ) : (
          <Empty text="موجودی همه دواها کافی است." />
        )}
      </div>
    </div>
  );
}

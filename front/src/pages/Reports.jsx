import { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { FaChartPie, FaPrint, FaMoneyBillTrendUp, FaMoneyBillWave, FaScaleBalanced, FaHandHoldingDollar } from "react-icons/fa6";
import { PageHeader, Spinner, StatCard, Empty } from "../components/ui";
import { LABELS } from "../config/constants";
import { formatDate, formatMoney, formatNumber, monthStartISO, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import ShamsiDate from "../components/ShamsiDate";

function Breakdown({ title, rows, labelKey, labels, color = "#0e7490" }) {
  const data = rows.map((r) => ({ name: labels[r[labelKey]] || r[labelKey], amount: r.amount })).sort((a, b) => b.amount - a.amount);
  return (
    <div className="card p-5">
      <h3 className="mb-3 font-bold text-slate-800">{title}</h3>
      {data.length ? (
        <>
          <div className="h-52" dir="ltr">
            <ResponsiveContainer>
              <BarChart data={data} layout="vertical" margin={{ left: 10, right: 10 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={110} orientation="right" tick={{ fontSize: 12, fontFamily: "Vazirmatn" }} />
                <Tooltip formatter={(v) => formatMoney(v)} contentStyle={{ fontFamily: "Vazirmatn" }} />
                <Bar dataKey="amount" name="مبلغ" fill={color} radius={[4, 4, 4, 4]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-2 space-y-1 text-sm">
            {data.map((d) => (
              <li key={d.name} className="flex justify-between border-b border-slate-100 py-1">
                <span>{d.name}</span>
                <span className="font-medium">{formatMoney(d.amount)}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <Empty text="داده‌ای در این بازه نیست." />
      )}
    </div>
  );
}

export default function Reports() {
  const [range, setRange] = useState({ from: monthStartISO(), to: todayISO() });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/reports/financial", { params: range });
      setData(data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const presets = [
    { label: "امروز", from: todayISO(), to: todayISO() },
    { label: "۷ روز اخیر", from: todayISO(-6), to: todayISO() },
    { label: "این ماه", from: monthStartISO(), to: todayISO() },
    { label: "۳۰ روز اخیر", from: todayISO(-29), to: todayISO() },
    { label: "یک سال اخیر", from: todayISO(-364), to: todayISO() },
  ];

  return (
    <div className="print-area space-y-6">
      <PageHeader title="گزارش مالی" subtitle={data ? `از ${formatDate(data.from)} تا ${formatDate(data.to)}` : ""} icon={FaChartPie}>
        <button className="btn-light no-print" onClick={() => window.print()}>
          <FaPrint /> چاپ گزارش
        </button>
      </PageHeader>

      <div className="card no-print flex flex-wrap items-end gap-3 p-4">
        <label className="text-xs text-slate-500">
          از تاریخ
          <ShamsiDate className="mt-1 w-48" clearable={false} value={range.from} onChange={(v) => v && setRange({ ...range, from: v })} />
        </label>
        <label className="text-xs text-slate-500">
          تا تاریخ
          <ShamsiDate className="mt-1 w-48" clearable={false} value={range.to} onChange={(v) => v && setRange({ ...range, to: v })} />
        </label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.label}
              className={`btn py-1.5 ${range.from === p.from && range.to === p.to ? "bg-cyan-700 text-white" : "border border-slate-300 bg-white text-slate-600"}`}
              onClick={() => setRange({ from: p.from, to: p.to })}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {loading || !data ? (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="عاید (پرداخت‌های دریافتی)" value={formatMoney(data.income)} icon={FaMoneyBillTrendUp} color="green" />
            <StatCard label="مصارف" value={formatMoney(data.expense)} icon={FaMoneyBillWave} color="red" />
            <StatCard label="سود / زیان خالص" value={formatMoney(data.net)} icon={FaScaleBalanced} color={data.net >= 0 ? "cyan" : "red"} />
            <StatCard
              label="باقی‌داری بل‌های این بازه"
              value={formatMoney(data.invoices.outstanding)}
              icon={FaHandHoldingDollar}
              color="amber"
              hint={`${formatNumber(data.invoices.count)} بل • تخفیف: ${formatMoney(data.invoices.discount)}`}
            />
          </div>

          <div className="card p-5">
            <h3 className="mb-3 font-bold text-slate-800">عاید روزانه</h3>
            {data.daily.length ? (
              <div className="h-64" dir="ltr">
                <ResponsiveContainer>
                  <LineChart data={data.daily.map((d) => ({ ...d, name: formatDate(d.date) }))}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fontFamily: "Vazirmatn" }} />
                    <YAxis tickFormatter={(v) => formatNumber(v)} width={70} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v) => formatMoney(v)} contentStyle={{ fontFamily: "Vazirmatn" }} />
                    <Line type="monotone" dataKey="income" name="عاید" stroke="#0e7490" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty text="در این بازه پرداختی ثبت نشده." />
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Breakdown title="درآمد بر اساس خدمت (بل شده)" rows={data.revenueByService} labelKey="type" labels={LABELS.itemType} />
            <Breakdown title="مصارف بر اساس کتگوری" rows={data.expenseByCategory} labelKey="category" labels={LABELS.expenseCategory} color="#f87171" />
            <Breakdown title="عاید بر اساس روش پرداخت" rows={data.incomeByMethod} labelKey="method" labels={LABELS.paymentMethod} color="#059669" />
          </div>
        </>
      )}
    </div>
  );
}

import { useEffect, useState } from "react";
import { FaUserInjured, FaClockRotateLeft, FaPrint } from "react-icons/fa6";
import { toast } from "react-toastify";
import CrudPage from "../components/CrudPage";
import { Badge, Info, Modal, Spinner } from "../components/ui";
import { BLOOD_GROUPS, LABELS, options } from "../config/constants";
import { ageFrom, formatDate, formatMoney } from "../utils/format";
import api, { errorMessage } from "../api/client";

export const patientLabel = (r) => `${r.fullname}${r.fatherName ? ` فرزند ${r.fatherName}` : ""} (${r.code || r.id})`;
export const patientField = {
  name: "patientId",
  label: "بیمار",
  type: "search",
  endpoint: "/patients",
  required: true,
  getLabel: patientLabel,
  initialLabel: (row) => row?.patient && `${row.patient.fullname} (${row.patient.code})`,
  placeholder: "نام، کود یا شماره تلفن بیمار...",
};
export const doctorField = (required = false) => ({
  name: "doctorId",
  label: "داکتر",
  type: "search",
  endpoint: "/doctors?isActive=true",
  required,
  getLabel: (r) => `${r.fullname} – ${r.specialization}`,
  initialLabel: (row) => row?.doctor && `${row.doctor.fullname} – ${row.doctor.specialization}`,
});
export const PatientCell = ({ p }) =>
  p ? (
    <div>
      <p className="font-medium text-slate-800">{p.fullname}</p>
      <p className="text-xs text-slate-400">{p.code}</p>
    </div>
  ) : (
    "—"
  );

function Section({ title, children, count }) {
  return (
    <section className="mt-6">
      <h4 className="mb-2 flex items-center gap-2 font-bold text-cyan-900">
        {title} <span className="rounded-full bg-slate-100 px-2 text-xs font-normal text-slate-500">{count}</span>
      </h4>
      {count ? children : <p className="text-sm text-slate-400">موردی ثبت نشده است.</p>}
    </section>
  );
}

const SimpleTable = ({ head, rows }) => (
  <table className="w-full text-sm">
    <thead className="bg-slate-50 text-slate-500">
      <tr>
        {head.map((h) => (
          <th key={h} className="px-3 py-2 text-right font-medium">
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody className="divide-y divide-slate-100">
      {rows.map((r, i) => (
        <tr key={i}>
          {r.map((c, j) => (
            <td key={j} className="px-3 py-2 align-top">
              {c}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

export function PatientHistory({ patientId, onClose }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!patientId) return;
    setData(null);
    api
      .get(`/patients/${patientId}/history`)
      .then((r) => setData(r.data))
      .catch((err) => {
        toast.error(errorMessage(err));
        onClose();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientId]);

  const p = data?.patient;
  return (
    <Modal open={!!patientId} onClose={onClose} title="پرونده بیمار" size="xl">
      {!data ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <div>
          <div className="mb-2 flex items-start justify-between">
            <div>
              <h3 className="text-xl font-bold">{p.fullname}</h3>
              <p className="text-sm text-slate-500">
                کود: {p.code} {p.fatherName && `• فرزند ${p.fatherName}`}
              </p>
            </div>
            <button className="btn-light no-print" onClick={() => window.print()}>
              <FaPrint /> چاپ
            </button>
          </div>
          <dl className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
            <Info label="جنسیت">{LABELS.gender[p.gender]}</Info>
            <Info label="سن">{ageFrom(p.dateOfBirth)}</Info>
            <Info label="گروپ خون">
              <span dir="ltr">{p.bloodGroup}</span>
            </Info>
            <Info label="تلفن">
              <span dir="ltr">{p.phone}</span>
            </Info>
            <Info label="نمبر تذکره">{p.nationalId}</Info>
            <Info label="آدرس">{p.address}</Info>
            <Info label="حساسیت‌ها">{p.allergies}</Info>
            <Info label="یادداشت">{p.notes}</Info>
          </dl>

          <Section title="معاینات و نسخه‌ها" count={data.visits.length}>
            <SimpleTable
              head={["تاریخ", "داکتر", "تشخیص", "نسخه"]}
              rows={data.visits.map((v) => [
                formatDate(v.date),
                v.doctor?.fullname,
                v.diagnosis || "—",
                v.prescriptions.map((i) => `${i.medicineName} ${i.dosage || ""} ${i.frequency || ""}`).join("، ") || "—",
              ])}
            />
          </Section>
          <Section title="نوبت‌ها" count={data.appointments.length}>
            <SimpleTable
              head={["تاریخ", "ساعت", "داکتر", "دلیل", "وضعیت"]}
              rows={data.appointments.map((a) => [
                formatDate(a.date),
                a.time || "—",
                a.doctor?.fullname,
                a.reason || "—",
                <Badge key="s" value={a.status} label={LABELS.appointmentStatus[a.status]} />,
              ])}
            />
          </Section>
          <Section title="بستری‌ها" count={data.admissions.length}>
            <SimpleTable
              head={["تاریخ بستری", "تاریخ ترخیص", "سالون / بستر", "تشخیص", "وضعیت"]}
              rows={data.admissions.map((a) => [
                formatDate(a.admissionDate),
                formatDate(a.dischargeDate),
                `${a.bed?.ward?.name || ""} / ${a.bed?.number || ""}`,
                a.diagnosis || "—",
                <Badge key="s" value={a.status} label={LABELS.admissionStatus[a.status]} />,
              ])}
            />
          </Section>
          <Section title="تست‌های لابراتوار" count={data.labOrders.length}>
            <SimpleTable
              head={["تاریخ", "تست", "نتیجه", "وضعیت"]}
              rows={data.labOrders.map((l) => [
                formatDate(l.orderDate),
                l.labTest?.name,
                l.result ? `${l.result} ${l.labTest?.unit || ""}` : "—",
                <Badge key="s" value={l.status} label={LABELS.labStatus[l.status]} />,
              ])}
            />
          </Section>
          <Section title="صورتحساب‌ها" count={data.invoices.length}>
            <SimpleTable
              head={["شماره", "تاریخ", "مجموع", "باقی‌مانده", "وضعیت"]}
              rows={data.invoices.map((i) => [
                i.number,
                formatDate(i.date),
                formatMoney(i.total),
                formatMoney(i.remaining),
                <Badge key="s" value={i.status} label={LABELS.invoiceStatus[i.status]} />,
              ])}
            />
          </Section>
        </div>
      )}
    </Modal>
  );
}

export default function Patients() {
  const [historyId, setHistoryId] = useState(null);
  return (
    <>
      <CrudPage
        title="بیماران"
        subtitle="ثبت و مدیریت پرونده بیماران"
        icon={FaUserInjured}
        resource="patients"
        endpoint="/patients"
        newLabel="بیمار جدید"
        searchPlaceholder="جستجوی نام، کود، تلفن یا نمبر تذکره..."
        filters={[
          { name: "gender", label: "جنسیت", options: options("gender") },
          { name: "bloodGroup", label: "گروپ خون", options: BLOOD_GROUPS.map((b) => ({ value: b, label: b })) },
        ]}
        columns={[
          { key: "code", label: "کود", className: "text-slate-500 whitespace-nowrap" },
          { key: "fullname", label: "نام", className: "font-medium" },
          { key: "fatherName", label: "نام پدر" },
          { key: "gender", label: "جنسیت", render: (r) => LABELS.gender[r.gender] },
          { key: "age", label: "سن", render: (r) => ageFrom(r.dateOfBirth) },
          { key: "phone", label: "تلفن", render: (r) => <span dir="ltr">{r.phone || "—"}</span> },
          { key: "bloodGroup", label: "گروپ خون", render: (r) => <span dir="ltr">{r.bloodGroup || "—"}</span> },
          { key: "createdAt", label: "تاریخ ثبت", render: (r) => formatDate(r.createdAt) },
        ]}
        rowActions={(r) => (
          <button className="icon-btn hover:text-cyan-700" title="پرونده" onClick={() => setHistoryId(r.id)}>
            <FaClockRotateLeft />
          </button>
        )}
        fields={[
          { name: "fullname", label: "نام کامل", required: true },
          { name: "fatherName", label: "نام پدر" },
          { name: "gender", label: "جنسیت", type: "select", options: options("gender"), required: true },
          { name: "dateOfBirth", label: "تاریخ تولد", type: "date" },
          { name: "phone", label: "شماره تلفن", type: "tel" },
          { name: "nationalId", label: "نمبر تذکره" },
          { name: "bloodGroup", label: "گروپ خون", type: "select", options: BLOOD_GROUPS.map((b) => ({ value: b, label: b })) },
          { name: "address", label: "آدرس" },
          { name: "allergies", label: "حساسیت‌ها", type: "textarea" },
          { name: "notes", label: "یادداشت", type: "textarea" },
        ]}
      />
      <PatientHistory patientId={historyId} onClose={() => setHistoryId(null)} />
    </>
  );
}

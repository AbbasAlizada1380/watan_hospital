import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaStethoscope, FaPlus, FaPen, FaTrash, FaPrint, FaEye } from "react-icons/fa6";
import { DataTable, Toolbar, useList } from "../components/CrudPage";
import Field, { SearchSelect } from "../components/Field";
import { Modal, PageHeader, Pagination, Info, confirmDelete } from "../components/ui";
import { can, LABELS } from "../config/constants";
import { formatDate, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { PatientCell, doctorField, patientField } from "./Patients";

const emptyItem = () => ({ medicineName: "", dosage: "", frequency: "", duration: "", quantity: 1, instructions: "" });

function VisitForm({ open, onClose, initial, row, onSaved }) {
  const [form, setForm] = useState({});
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(initial || {});
    setItems(initial?.prescriptions?.length ? initial.prescriptions.map((p) => ({ ...p })) : [emptyItem()]);
  }, [open, initial]);

  const onChange = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setItem = (i, k, v) => setItems((list) => list.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, prescriptions: items.filter((i) => i.medicineName) };
      if (row?.id) await api.put(`/visits/${row.id}`, payload);
      else await api.post("/visits", payload);
      toast.success("معاینه ذخیره شد.");
      onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const vitals = [
    { name: "bloodPressure", label: "فشار خون", placeholder: "120/80" },
    { name: "temperature", label: "درجه حرارت (°C)" },
    { name: "pulse", label: "نبض" },
    { name: "weight", label: "وزن (kg)" },
  ];

  return (
    <Modal open={open} onClose={onClose} title={row?.id ? "ویرایش معاینه" : "معاینه جدید"} size="xl">
      <form onSubmit={submit} className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field field={patientField} value={form.patientId} onChange={onChange} row={row || initial} />
          <Field field={doctorField(true)} value={form.doctorId} onChange={onChange} row={row || initial} />
          <Field field={{ name: "date", label: "تاریخ", type: "date", required: true }} value={form.date} onChange={onChange} />
        </div>
        <div className="grid grid-cols-2 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
          {vitals.map((v) => (
            <Field key={v.name} field={v} value={form[v.name]} onChange={onChange} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field field={{ name: "complaint", label: "شکایت بیمار", type: "textarea" }} value={form.complaint} onChange={onChange} />
          <Field field={{ name: "diagnosis", label: "تشخیص", type: "textarea" }} value={form.diagnosis} onChange={onChange} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-bold text-cyan-900">نسخه (دواها)</h4>
            <button type="button" className="btn-light py-1.5" onClick={() => setItems((l) => [...l, emptyItem()])}>
              <FaPlus /> دوای دیگر
            </button>
          </div>
          <div className="space-y-3">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-12">
                <div className="col-span-2 sm:col-span-4">
                  <label className="label text-xs">دوا (از دواخانه یا نام دلخواه)</label>
                  <SearchSelect
                    endpoint="/medicines"
                    value={it.medicineId}
                    initialLabel={it.medicineName}
                    getLabel={(m) => `${m.name} (موجود: ${m.quantity})`}
                    onChange={(id, m) => {
                      setItem(i, "medicineId", id);
                      if (m) setItem(i, "medicineName", m.name);
                    }}
                    placeholder="انتخاب از دواخانه..."
                  />
                  <input className="input mt-1" placeholder="یا نام دوا را بنویسید" value={it.medicineName} onChange={(e) => setItem(i, "medicineName", e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label text-xs">مقدار مصرف</label>
                  <input className="input" placeholder="500mg" value={it.dosage || ""} onChange={(e) => setItem(i, "dosage", e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label text-xs">تکرار</label>
                  <input className="input" placeholder="روزانه ۳ بار" value={it.frequency || ""} onChange={(e) => setItem(i, "frequency", e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label text-xs">مدت</label>
                  <input className="input" placeholder="۵ روز" value={it.duration || ""} onChange={(e) => setItem(i, "duration", e.target.value)} />
                </div>
                <div className="sm:col-span-1">
                  <label className="label text-xs">تعداد</label>
                  <input className="input" type="number" min="1" value={it.quantity || 1} onChange={(e) => setItem(i, "quantity", e.target.value)} />
                </div>
                <div className="flex items-end sm:col-span-1">
                  <button type="button" className="icon-btn hover:text-red-600" onClick={() => setItems((l) => l.filter((_, idx) => idx !== i))} title="حذف">
                    <FaTrash />
                  </button>
                </div>
                <div className="col-span-2 sm:col-span-12">
                  <input className="input" placeholder="هدایات (مثلاً بعد از غذا)" value={it.instructions || ""} onChange={(e) => setItem(i, "instructions", e.target.value)} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <Field field={{ name: "notes", label: "یادداشت داکتر", type: "textarea" }} value={form.notes} onChange={onChange} />
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-light" onClick={onClose}>
            لغو
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? "در حال ذخیره..." : "ذخیره معاینه"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Printable prescription. */
export function PrescriptionView({ visit, onClose }) {
  if (!visit) return null;
  const p = visit.patient || {};
  return (
    <Modal
      open
      onClose={onClose}
      title="نسخه"
      size="lg"
      footer={
        <button className="btn-primary" onClick={() => window.print()}>
          <FaPrint /> چاپ نسخه
        </button>
      }
    >
      <div className="flex items-center justify-between border-b-2 border-cyan-800 pb-4">
        <div className="flex items-center gap-3">
          <img src="/logo.svg" className="h-14 w-14" alt="" />
          <div>
            <p className="text-xl font-bold text-cyan-900">شفاخانه وطن</p>
            <p className="text-sm text-slate-500">{visit.doctor?.fullname} – {visit.doctor?.specialization}</p>
          </div>
        </div>
        <p className="text-sm text-slate-600">تاریخ: {formatDate(visit.date)}</p>
      </div>
      <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Info label="بیمار">{p.fullname}</Info>
        <Info label="کود">{p.code}</Info>
        <Info label="جنسیت">{LABELS.gender[p.gender]}</Info>
        <Info label="فشار / حرارت">
          {visit.bloodPressure || "—"} / {visit.temperature || "—"}
        </Info>
      </dl>
      {visit.diagnosis && (
        <p className="mb-4 rounded-lg bg-slate-50 p-3 text-sm">
          <b>تشخیص: </b>
          {visit.diagnosis}
        </p>
      )}
      <p className="mb-2 text-2xl font-bold text-cyan-900" dir="ltr" style={{ textAlign: "left" }}>
        Rx
      </p>
      <ol className="space-y-2">
        {visit.prescriptions?.map((i, idx) => (
          <li key={i.id || idx} className="rounded-lg border border-slate-200 p-3 text-sm">
            <p className="font-bold" dir="ltr" style={{ textAlign: "right" }}>
              {idx + 1}. {i.medicineName} {i.dosage}
            </p>
            <p className="text-slate-600">
              {[i.frequency, i.duration, i.quantity && `تعداد: ${i.quantity}`, i.instructions].filter(Boolean).join(" • ")}
            </p>
          </li>
        ))}
      </ol>
      {visit.notes && <p className="mt-4 text-sm text-slate-600">یادداشت: {visit.notes}</p>}
      <div className="mt-12 flex justify-end">
        <div className="w-48 border-t border-slate-400 pt-1 text-center text-xs text-slate-500">امضای داکتر</div>
      </div>
    </Modal>
  );
}

export default function Visits() {
  const user = useSelector((s) => s.user.currentUser);
  const canWrite = can(user, "visits", "write");
  const location = useLocation();
  const navigate = useNavigate();
  const list = useList("/visits");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  // Opened from an appointment ("start visit")
  useEffect(() => {
    const a = location.state?.appointment;
    if (a && canWrite) {
      setEditing({
        _new: true,
        patientId: a.patientId,
        doctorId: a.doctorId,
        appointmentId: a.id,
        date: todayISO(),
        complaint: a.reason || "",
        patient: a.patient,
        doctor: a.doctor,
      });
      navigate(".", { replace: true, state: null });
    }
  }, [location.state, canWrite, navigate]);

  const remove = async (row) => {
    if (!(await confirmDelete())) return;
    try {
      await api.delete(`/visits/${row.id}`);
      toast.success("حذف شد.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="معاینات و نسخه‌ها" subtitle="ثبت معاینه، علایم حیاتی، تشخیص و نسخه" icon={FaStethoscope}>
        {canWrite && (
          <button className="btn-primary" onClick={() => setEditing({ _new: true, date: todayISO() })}>
            <FaPlus /> معاینه جدید
          </button>
        )}
      </PageHeader>
      <div className="card overflow-hidden">
        <Toolbar list={list} dateRange searchPlaceholder="جستجوی بیمار، داکتر یا تشخیص..." />
        <DataTable
          rows={list.rows}
          loading={list.loading}
          columns={[
            { key: "date", label: "تاریخ", render: (r) => <span className="whitespace-nowrap">{formatDate(r.date)}</span> },
            { key: "patient", label: "بیمار", render: (r) => <PatientCell p={r.patient} /> },
            { key: "age", label: "جنسیت", render: (r) => LABELS.gender[r.patient?.gender] },
            { key: "doctor", label: "داکتر", render: (r) => r.doctor?.fullname },
            { key: "diagnosis", label: "تشخیص", render: (r) => <span className="line-clamp-2">{r.diagnosis || "—"}</span> },
            { key: "rx", label: "تعداد دوا", render: (r) => r.prescriptions?.length || 0 },
          ]}
          actions={(r) => (
            <>
              <button className="icon-btn hover:text-cyan-700" title="نمایش / چاپ نسخه" onClick={() => setViewing(r)}>
                <FaEye />
              </button>
              {canWrite && (
                <>
                  <button className="icon-btn hover:text-cyan-700" title="ویرایش" onClick={() => setEditing(r)}>
                    <FaPen />
                  </button>
                  <button className="icon-btn hover:text-red-600" title="حذف" onClick={() => remove(r)}>
                    <FaTrash />
                  </button>
                </>
              )}
            </>
          )}
        />
        <Pagination pagination={list.pagination} onPage={(page) => list.setParams((p) => ({ ...p, page }))} />
      </div>
      <VisitForm
        open={!!editing}
        onClose={() => setEditing(null)}
        initial={editing}
        row={editing}
        onSaved={() => {
          setEditing(null);
          list.reload();
        }}
      />
      <PrescriptionView visit={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}

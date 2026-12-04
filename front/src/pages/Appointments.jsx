import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaCalendarCheck, FaCheck, FaBan, FaStethoscope } from "react-icons/fa6";
import CrudPage from "../components/CrudPage";
import { Badge } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatDate, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { PatientCell, doctorField, patientField } from "./Patients";

export default function Appointments() {
  const user = useSelector((s) => s.user.currentUser);
  const navigate = useNavigate();
  const canWrite = can(user, "appointments", "write");

  const setStatus = async (row, status, list) => {
    try {
      await api.patch(`/appointments/${row.id}`, { status });
      toast.success("وضعیت نوبت تغییر کرد.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <CrudPage
      title="نوبت‌ها"
      subtitle="نوبت‌دهی بیماران برای داکتران"
      icon={FaCalendarCheck}
      resource="appointments"
      endpoint="/appointments"
      newLabel="نوبت جدید"
      dateRange
      searchPlaceholder="جستجوی بیمار، داکتر یا دلیل..."
      filters={[{ name: "status", label: "وضعیت", options: options("appointmentStatus") }]}
      columns={[
        { key: "date", label: "تاریخ", render: (r) => <span className="whitespace-nowrap">{formatDate(r.date)}</span> },
        { key: "time", label: "ساعت", render: (r) => <span dir="ltr">{r.time || "—"}</span> },
        { key: "patient", label: "بیمار", render: (r) => <PatientCell p={r.patient} /> },
        { key: "doctor", label: "داکتر", render: (r) => r.doctor?.fullname },
        { key: "reason", label: "دلیل مراجعه" },
        { key: "status", label: "وضعیت", render: (r) => <Badge value={r.status} label={LABELS.appointmentStatus[r.status]} /> },
      ]}
      rowActions={(r, list) =>
        canWrite &&
        r.status === "scheduled" && (
          <>
            {can(user, "visits", "write") && (
              <button className="icon-btn hover:text-cyan-700" title="شروع معاینه" onClick={() => navigate("/visits", { state: { appointment: r } })}>
                <FaStethoscope />
              </button>
            )}
            <button className="icon-btn hover:text-emerald-600" title="انجام شد" onClick={() => setStatus(r, "completed", list)}>
              <FaCheck />
            </button>
            <button className="icon-btn hover:text-amber-600" title="لغو" onClick={() => setStatus(r, "cancelled", list)}>
              <FaBan />
            </button>
          </>
        )
      }
      defaults={() => ({ date: todayISO(), status: "scheduled" })}
      fields={[
        patientField,
        doctorField(true),
        { name: "date", label: "تاریخ", type: "date", required: true },
        { name: "time", label: "ساعت", type: "time" },
        { name: "reason", label: "دلیل مراجعه", full: true },
        { name: "status", label: "وضعیت", type: "select", options: options("appointmentStatus"), required: true },
        { name: "notes", label: "یادداشت", type: "textarea", full: true },
      ]}
    />
  );
}

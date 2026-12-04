import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { FaBed, FaDoorOpen, FaFileInvoiceDollar } from "react-icons/fa6";
import CrudPage from "../components/CrudPage";
import { Badge } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatDate, formatNumber, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { PatientCell, doctorField, patientField } from "./Patients";

const daysBetween = (from, to) => Math.max(Math.round((new Date(to || todayISO()) - new Date(from)) / 864e5), 1);

export default function Admissions() {
  const user = useSelector((s) => s.user.currentUser);
  const navigate = useNavigate();
  const canWrite = can(user, "admissions", "write");
  const canBill = can(user, "invoices", "write");

  const discharge = async (row, list) => {
    const { value: notes, isConfirmed } = await Swal.fire({
      title: `ترخیص ${row.patient?.fullname}`,
      input: "textarea",
      inputLabel: "یادداشت ترخیص (اختیاری)",
      showCancelButton: true,
      confirmButtonText: "ترخیص",
      cancelButtonText: "لغو",
      confirmButtonColor: "#0e7490",
    });
    if (!isConfirmed) return;
    try {
      await api.patch(`/admissions/${row.id}/discharge`, { dischargeNotes: notes, dischargeDate: todayISO() });
      toast.success("بیمار ترخیص شد و بستر آزاد گردید.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const bill = (row) => {
    const days = daysBetween(row.admissionDate, row.dischargeDate);
    navigate("/invoices", {
      state: {
        prefill: {
          patient: row.patient,
          items: [
            {
              type: "bed",
              description: `بستر ${row.bed?.ward?.name || ""} شماره ${row.bed?.number || ""} (${formatNumber(days)} روز)`,
              quantity: days,
              unitPrice: Number(row.bed?.ward?.dailyRate || 0),
            },
          ],
        },
      },
    });
  };

  return (
    <CrudPage
      title="بستری و ترخیص"
      subtitle="مدیریت بیماران بستری در شفاخانه"
      icon={FaBed}
      resource="admissions"
      endpoint="/admissions"
      newLabel="بستری جدید"
      dateRange
      initialParams={{ status: "admitted" }}
      searchPlaceholder="جستجوی بیمار یا داکتر..."
      filters={[{ name: "status", label: "وضعیت", options: options("admissionStatus") }]}
      columns={[
        { key: "patient", label: "بیمار", render: (r) => <PatientCell p={r.patient} /> },
        { key: "bed", label: "سالون / بستر", render: (r) => `${r.bed?.ward?.name || "—"} / ${r.bed?.number || "—"}` },
        { key: "doctor", label: "داکتر معالج", render: (r) => r.doctor?.fullname || "—" },
        { key: "admissionDate", label: "تاریخ بستری", render: (r) => formatDate(r.admissionDate) },
        { key: "dischargeDate", label: "تاریخ ترخیص", render: (r) => formatDate(r.dischargeDate) },
        { key: "days", label: "روزها", render: (r) => formatNumber(daysBetween(r.admissionDate, r.dischargeDate)) },
        { key: "diagnosis", label: "تشخیص", render: (r) => <span className="line-clamp-2">{r.diagnosis || "—"}</span> },
        { key: "status", label: "وضعیت", render: (r) => <Badge value={r.status} label={LABELS.admissionStatus[r.status]} /> },
      ]}
      rowActions={(r, list) => (
        <>
          {canBill && (
            <button className="icon-btn hover:text-cyan-700" title="صورتحساب بستر" onClick={() => bill(r)}>
              <FaFileInvoiceDollar />
            </button>
          )}
          {canWrite && r.status === "admitted" && (
            <button className="icon-btn hover:text-emerald-600" title="ترخیص" onClick={() => discharge(r, list)}>
              <FaDoorOpen />
            </button>
          )}
        </>
      )}
      defaults={() => ({ admissionDate: todayISO() })}
      fields={[
        { ...patientField, showIf: (f, row) => !row?.id },
        doctorField(false),
        {
          name: "bedId",
          label: "بستر خالی",
          type: "search",
          required: true,
          endpoint: "/beds?status=available",
          getLabel: (b) => `${b.ward?.name} – بستر ${b.number}`,
          showIf: (f, row) => !row?.id,
        },
        { name: "admissionDate", label: "تاریخ بستری", type: "date", required: true },
        { name: "reason", label: "دلیل بستری", type: "textarea" },
        { name: "diagnosis", label: "تشخیص", type: "textarea" },
        { name: "dischargeNotes", label: "یادداشت ترخیص", type: "textarea", full: true, showIf: (f, row) => row?.status === "discharged" },
      ]}
    />
  );
}

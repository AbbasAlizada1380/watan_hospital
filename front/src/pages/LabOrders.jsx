import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaVial, FaFlaskVial, FaPrint, FaFileInvoiceDollar } from "react-icons/fa6";
import CrudPage, { FormModal } from "../components/CrudPage";
import { Badge, Info, Modal } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatDate, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { PatientCell, doctorField, patientField } from "./Patients";

function LabReport({ order, onClose }) {
  if (!order) return null;
  const t = order.labTest || {};
  return (
    <Modal
      open
      onClose={onClose}
      title="نتیجه تست"
      footer={
        <button className="btn-primary" onClick={() => window.print()}>
          <FaPrint /> چاپ
        </button>
      }
    >
      <div className="flex items-center gap-3 border-b-2 border-cyan-800 pb-4">
        <img src="/logo.svg" className="h-12 w-12" alt="" />
        <div>
          <p className="text-xl font-bold text-cyan-900">شفاخانه وطن</p>
          <p className="text-sm text-slate-500">بخش لابراتوار</p>
        </div>
      </div>
      <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Info label="بیمار">{order.patient?.fullname}</Info>
        <Info label="کود">{order.patient?.code}</Info>
        <Info label="داکتر">{order.doctor?.fullname}</Info>
        <Info label="تاریخ نتیجه">{formatDate(order.resultDate)}</Info>
      </dl>
      <table className="w-full border text-sm">
        <thead className="bg-slate-50">
          <tr>
            <th className="border p-2 text-right">تست</th>
            <th className="border p-2 text-right">نتیجه</th>
            <th className="border p-2 text-right">واحد</th>
            <th className="border p-2 text-right">محدوده نورمال</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border p-2">{t.name}</td>
            <td className="border p-2 font-bold" dir="ltr">
              {order.result}
            </td>
            <td className="border p-2" dir="ltr">
              {t.unit || "—"}
            </td>
            <td className="border p-2" dir="ltr">
              {t.normalRange || "—"}
            </td>
          </tr>
        </tbody>
      </table>
      {order.remarks && <p className="mt-4 text-sm">ملاحظات: {order.remarks}</p>}
      <div className="mt-12 flex justify-end">
        <div className="w-48 border-t border-slate-400 pt-1 text-center text-xs text-slate-500">امضای مسئول لابراتوار</div>
      </div>
    </Modal>
  );
}

export default function LabOrders() {
  const user = useSelector((s) => s.user.currentUser);
  const navigate = useNavigate();
  const canResult = can(user, "labResults", "write");
  const canBill = can(user, "invoices", "write");
  const [resultFor, setResultFor] = useState(null);
  const [report, setReport] = useState(null);
  const [reload, setReload] = useState(null);

  const saveResult = async (form) => {
    try {
      await api.patch(`/lab-orders/${resultFor.id}/result`, form);
      toast.success("نتیجه ثبت شد.");
      setResultFor(null);
      reload?.();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <>
      <CrudPage
        title="درخواست‌های لابراتوار"
        subtitle="ثبت درخواست تست و نتیجه آن"
        icon={FaVial}
        resource="labOrders"
        endpoint="/lab-orders"
        newLabel="درخواست جدید"
        dateRange
        searchPlaceholder="جستجوی بیمار یا نام تست..."
        filters={[{ name: "status", label: "وضعیت", options: options("labStatus") }]}
        columns={[
          { key: "orderDate", label: "تاریخ", render: (r) => <span className="whitespace-nowrap">{formatDate(r.orderDate)}</span> },
          { key: "patient", label: "بیمار", render: (r) => <PatientCell p={r.patient} /> },
          { key: "labTest", label: "تست", render: (r) => r.labTest?.name },
          { key: "doctor", label: "داکتر", render: (r) => r.doctor?.fullname || "—" },
          {
            key: "result",
            label: "نتیجه",
            render: (r) =>
              r.result ? (
                <span dir="ltr">
                  {r.result} {r.labTest?.unit}
                </span>
              ) : (
                "—"
              ),
          },
          { key: "status", label: "وضعیت", render: (r) => <Badge value={r.status} label={LABELS.labStatus[r.status]} /> },
        ]}
        rowActions={(r, list) => (
          <>
            {canResult && r.status !== "cancelled" && (
              <button
                className="icon-btn hover:text-cyan-700"
                title="ثبت نتیجه"
                onClick={() => {
                  setReload(() => list.reload);
                  setResultFor(r);
                }}
              >
                <FaFlaskVial />
              </button>
            )}
            {r.status === "completed" && (
              <button className="icon-btn hover:text-cyan-700" title="چاپ نتیجه" onClick={() => setReport(r)}>
                <FaPrint />
              </button>
            )}
            {canBill && (
              <button
                className="icon-btn hover:text-cyan-700"
                title="صورتحساب"
                onClick={() =>
                  navigate("/invoices", {
                    state: {
                      prefill: {
                        patient: r.patient,
                        items: [{ type: "lab", description: r.labTest?.name, quantity: 1, unitPrice: Number(r.labTest?.price || 0) }],
                      },
                    },
                  })
                }
              >
                <FaFileInvoiceDollar />
              </button>
            )}
          </>
        )}
        defaults={() => ({ orderDate: todayISO(), status: "pending" })}
        fields={[
          patientField,
          {
            name: "labTestId",
            label: "تست",
            type: "search",
            required: true,
            endpoint: "/lab-tests",
            getLabel: (t) => t.name,
            initialLabel: (row) => row?.labTest?.name,
          },
          doctorField(false),
          { name: "orderDate", label: "تاریخ", type: "date", required: true },
          { name: "status", label: "وضعیت", type: "select", options: options("labStatus"), required: true },
          { name: "remarks", label: "ملاحظات", type: "textarea", full: true },
        ]}
      />
      <FormModal
        open={!!resultFor}
        onClose={() => setResultFor(null)}
        title={`نتیجه: ${resultFor?.labTest?.name || ""} – ${resultFor?.patient?.fullname || ""}`}
        initial={{ result: resultFor?.result || "", remarks: resultFor?.remarks || "", resultDate: resultFor?.resultDate || todayISO() }}
        size="md"
        onSubmit={saveResult}
        fields={[
          {
            name: "result",
            label: "نتیجه",
            type: "textarea",
            required: true,
            full: true,
            help: resultFor?.labTest?.normalRange ? `محدوده نورمال: ${resultFor.labTest.normalRange} ${resultFor.labTest.unit || ""}` : undefined,
          },
          { name: "resultDate", label: "تاریخ نتیجه", type: "date" },
          { name: "remarks", label: "ملاحظات", type: "textarea", full: true },
        ]}
      />
      <LabReport order={report} onClose={() => setReport(null)} />
    </>
  );
}

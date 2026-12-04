import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { FaPills, FaBoxesStacked } from "react-icons/fa6";
import CrudPage from "../components/CrudPage";
import { Badge } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatDate, formatMoney, formatNumber, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";

const expiryBadge = (date) => {
  if (!date) return "—";
  const label = formatDate(date);
  if (date < todayISO()) return <Badge color="red" label={`منقضی: ${label}`} />;
  if (date < todayISO(90)) return <Badge color="amber" label={label} />;
  return label;
};

export default function Medicines() {
  const user = useSelector((s) => s.user.currentUser);
  const canWrite = can(user, "medicines", "write");

  const adjust = async (row, list) => {
    const { value, isConfirmed } = await Swal.fire({
      title: `تغییر موجودی ${row.name}`,
      html: `موجودی فعلی: <b>${formatNumber(row.quantity)}</b><br/><small>برای ورود عدد مثبت (مثلاً 100) و برای کسر عدد منفی (مثلاً -5) بنویسید</small>`,
      input: "number",
      showCancelButton: true,
      confirmButtonText: "ثبت",
      cancelButtonText: "لغو",
      confirmButtonColor: "#0e7490",
    });
    if (!isConfirmed || !value) return;
    try {
      await api.patch(`/medicines/${row.id}/stock`, { change: Number(value) });
      toast.success("موجودی به‌روزرسانی شد.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <CrudPage
      title="دواخانه"
      subtitle="موجودی دواها، تاریخ انقضا و قیمت‌ها"
      icon={FaPills}
      resource="medicines"
      endpoint="/medicines"
      newLabel="دوای جدید"
      searchPlaceholder="جستجوی نام تجارتی، نام علمی، کتگوری یا بچ..."
      filters={[{ name: "form", label: "شکل دوا", options: options("medicineForm") }]}
      columns={[
        {
          key: "name",
          label: "نام دوا",
          render: (r) => (
            <div dir="ltr" className="text-right">
              <p className="font-medium text-slate-800">{r.name}</p>
              <p className="text-xs text-slate-400">{r.genericName}</p>
            </div>
          ),
        },
        { key: "category", label: "کتگوری" },
        { key: "form", label: "شکل", render: (r) => LABELS.medicineForm[r.form] || r.form || "—" },
        {
          key: "quantity",
          label: "موجودی",
          render: (r) =>
            r.quantity <= r.reorderLevel ? (
              <Badge color="red" label={`${formatNumber(r.quantity)} (کم)`} />
            ) : (
              <span className="font-semibold">{formatNumber(r.quantity)}</span>
            ),
        },
        { key: "salePrice", label: "قیمت فروش", render: (r) => formatMoney(r.salePrice) },
        { key: "expiryDate", label: "تاریخ انقضا", render: (r) => expiryBadge(r.expiryDate) },
        { key: "batchNo", label: "نمبر بچ", render: (r) => <span dir="ltr">{r.batchNo || "—"}</span> },
      ]}
      rowActions={(r, list) =>
        canWrite && (
          <button className="icon-btn hover:text-cyan-700" title="ورود / کسر موجودی" onClick={() => adjust(r, list)}>
            <FaBoxesStacked />
          </button>
        )
      }
      defaults={{ reorderLevel: 10, quantity: 0 }}
      fields={[
        { name: "name", label: "نام تجارتی", required: true },
        { name: "genericName", label: "نام علمی" },
        { name: "category", label: "کتگوری", placeholder: "انتی‌بیوتیک، مسکن..." },
        { name: "form", label: "شکل دوا", type: "select", options: options("medicineForm") },
        { name: "quantity", label: "موجودی", type: "number", min: 0, required: true },
        { name: "reorderLevel", label: "حد هشدار موجودی", type: "number", min: 0 },
        { name: "purchasePrice", label: "قیمت خرید", type: "number", min: 0, step: "0.01" },
        { name: "salePrice", label: "قیمت فروش", type: "number", min: 0, step: "0.01", required: true },
        { name: "batchNo", label: "نمبر بچ" },
        { name: "expiryDate", label: "تاریخ انقضا", type: "date" },
      ]}
    />
  );
}

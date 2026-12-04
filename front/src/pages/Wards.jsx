import { useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { FaHospital, FaPlus, FaPen, FaTrash, FaBed } from "react-icons/fa6";
import { FormModal, useList } from "../components/CrudPage";
import { Badge, Empty, PageHeader, Spinner, confirmDelete } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatMoney, formatNumber } from "../utils/format";
import api, { errorMessage } from "../api/client";

const bedColors = {
  available: "border-emerald-300 bg-emerald-50 text-emerald-800",
  occupied: "border-red-300 bg-red-50 text-red-800",
  maintenance: "border-amber-300 bg-amber-50 text-amber-800",
};

export default function Wards() {
  const user = useSelector((s) => s.user.currentUser);
  const canWrite = can(user, "wards", "write");
  const list = useList("/wards", { limit: 100 });
  const [editing, setEditing] = useState(null);

  const run = async (fn, msg) => {
    try {
      await fn();
      if (msg) toast.success(msg);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const saveWard = (form) =>
    run(async () => {
      if (editing.id) await api.put(`/wards/${editing.id}`, form);
      else await api.post("/wards", form);
      setEditing(null);
    }, "ذخیره شد.");

  const addBed = async (ward) => {
    const { value } = await Swal.fire({
      title: `بستر جدید در ${ward.name}`,
      input: "text",
      inputLabel: "شماره بستر",
      inputValue: String((ward.beds?.length || 0) + 1),
      showCancelButton: true,
      confirmButtonText: "افزودن",
      cancelButtonText: "لغو",
      confirmButtonColor: "#0e7490",
    });
    if (value) run(() => api.post("/beds", { wardId: ward.id, number: value }), "بستر اضافه شد.");
  };

  const bedClick = async (bed) => {
    if (!canWrite) return;
    if (bed.status === "occupied") return toast.info("این بستر اشغال است. برای آزاد کردن، بیمار را ترخیص کنید.");
    const { isConfirmed, isDenied } = await Swal.fire({
      title: `بستر ${bed.number}`,
      text: `وضعیت فعلی: ${LABELS.bedStatus[bed.status]}`,
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: bed.status === "available" ? "در حال ترمیم" : "خالی (آماده)",
      denyButtonText: "حذف بستر",
      cancelButtonText: "بستن",
      confirmButtonColor: "#0e7490",
    });
    if (isConfirmed) run(() => api.patch(`/beds/${bed.id}`, { status: bed.status === "available" ? "maintenance" : "available" }), "وضعیت بستر تغییر کرد.");
    if (isDenied && (await confirmDelete())) run(() => api.delete(`/beds/${bed.id}`), "بستر حذف شد.");
  };

  const removeWard = async (ward) => {
    if (await confirmDelete("سالون و همه بسترهای آن حذف می‌شود.")) run(() => api.delete(`/wards/${ward.id}`), "حذف شد.");
  };

  const totals = list.rows.reduce(
    (acc, w) => {
      w.beds?.forEach((b) => (acc[b.status] = (acc[b.status] || 0) + 1));
      return acc;
    },
    { available: 0, occupied: 0, maintenance: 0 }
  );

  return (
    <div>
      <PageHeader title="سالون‌ها و بسترها" subtitle="برای تغییر وضعیت، روی بستر کلیک کنید" icon={FaHospital}>
        {canWrite && (
          <button className="btn-primary" onClick={() => setEditing({})}>
            <FaPlus /> سالون جدید
          </button>
        )}
      </PageHeader>

      <div className="mb-5 flex flex-wrap gap-2">
        {Object.entries(totals).map(([k, v]) => (
          <Badge key={k} value={k} label={`${LABELS.bedStatus[k]}: ${formatNumber(v)}`} />
        ))}
      </div>

      {list.loading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : !list.rows.length ? (
        <div className="card">
          <Empty text="هنوز سالونی ثبت نشده است." />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {list.rows.map((w) => (
            <div key={w.id} className="card p-5">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-slate-800">{w.name}</h3>
                  <p className="text-sm text-slate-500">
                    {LABELS.wardType[w.type]} {w.floor && `• منزل ${w.floor}`} • {formatMoney(w.dailyRate)} در روز
                  </p>
                </div>
                {canWrite && (
                  <div className="flex gap-1">
                    <button className="icon-btn hover:text-cyan-700" title="افزودن بستر" onClick={() => addBed(w)}>
                      <FaPlus />
                    </button>
                    <button className="icon-btn hover:text-cyan-700" title="ویرایش" onClick={() => setEditing(w)}>
                      <FaPen />
                    </button>
                    <button className="icon-btn hover:text-red-600" title="حذف" onClick={() => removeWard(w)}>
                      <FaTrash />
                    </button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {[...(w.beds || [])]
                  .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
                  .map((b) => (
                    <button
                      key={b.id}
                      onClick={() => bedClick(b)}
                      title={LABELS.bedStatus[b.status]}
                      className={`flex flex-col items-center rounded-lg border p-2 text-xs transition hover:shadow ${bedColors[b.status]}`}
                    >
                      <FaBed className="text-lg" />
                      {b.number}
                    </button>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <FormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? "ویرایش سالون" : "سالون جدید"}
        initial={editing?.id ? editing : { type: "general", bedCount: 5 }}
        row={editing}
        onSubmit={saveWard}
        size="md"
        fields={[
          { name: "name", label: "نام سالون", required: true },
          { name: "type", label: "نوع", type: "select", options: options("wardType"), required: true },
          { name: "dailyRate", label: "کرایه روزانه بستر (افغانی)", type: "number", min: 0 },
          { name: "floor", label: "منزل" },
          { name: "bedCount", label: "تعداد بستر", type: "number", min: 0, showIf: (f, row) => !row?.id, help: "بسترها به صورت خودکار شماره‌گذاری می‌شوند" },
        ]}
      />
    </div>
  );
}

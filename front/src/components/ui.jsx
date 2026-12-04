import { useEffect } from "react";
import { FaXmark, FaChevronRight, FaChevronLeft } from "react-icons/fa6";
import Swal from "sweetalert2";
import { STATUS_COLORS } from "../config/constants";
import { formatNumber } from "../utils/format";

export function Modal({ open, onClose, title, children, size = "lg", footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-[2px]">
      <div className={`print-area my-8 w-full ${widths[size]} rounded-2xl bg-white shadow-2xl`}>
        <div className="no-print flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-bold text-slate-800">{title}</h3>
          <button className="icon-btn" onClick={onClose} aria-label="بستن">
            <FaXmark />
          </button>
        </div>
        <div className="p-6">{children}</div>
        {footer && <div className="no-print flex justify-end gap-2 border-t border-slate-200 px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

const colorClasses = {
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
  cyan: "bg-cyan-50 text-cyan-700 ring-cyan-200",
};

export function Badge({ value, label, color }) {
  const c = color || STATUS_COLORS[value] || "slate";
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${colorClasses[c]}`}>
      {label ?? value}
    </span>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-600">
      <span>مجموع: {formatNumber(total)} رکورد</span>
      <div className="flex items-center gap-2">
        <button className="icon-btn" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="قبلی">
          <FaChevronRight />
        </button>
        <span>
          صفحه {formatNumber(page)} از {formatNumber(pages)}
        </span>
        <button className="icon-btn" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="بعدی">
          <FaChevronLeft />
        </button>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, icon: Icon, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-700 text-lg text-white shadow">
            <Icon />
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, color = "cyan", hint }) {
  const bg = {
    cyan: "bg-cyan-600",
    blue: "bg-blue-600",
    green: "bg-emerald-600",
    amber: "bg-amber-500",
    red: "bg-red-500",
    violet: "bg-violet-600",
  }[color];
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl text-white ${bg}`}>
        {Icon && <Icon />}
      </div>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="truncate text-xl font-bold text-slate-800">{value}</p>
        {hint && <p className="text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

export function Spinner({ className = "" }) {
  return <div className={`h-6 w-6 animate-spin rounded-full border-2 border-cyan-700 border-t-transparent ${className}`} />;
}

export function Empty({ text = "هیچ رکوردی پیدا نشد." }) {
  return <div className="py-12 text-center text-sm text-slate-400">{text}</div>;
}

export const confirmDelete = (text = "این رکورد برای همیشه حذف می‌شود.") =>
  Swal.fire({
    title: "آیا مطمئن هستید؟",
    text,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#64748b",
    confirmButtonText: "بله، حذف شود",
    cancelButtonText: "لغو",
  }).then((r) => r.isConfirmed);

export const confirmAction = (title, text, confirmText = "بله") =>
  Swal.fire({
    title,
    text,
    icon: "question",
    showCancelButton: true,
    confirmButtonColor: "#0e7490",
    cancelButtonColor: "#64748b",
    confirmButtonText: confirmText,
    cancelButtonText: "لغو",
  }).then((r) => r.isConfirmed);

/** Label/value row used in detail views. */
export function Info({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium text-slate-800">{children || "—"}</dd>
    </div>
  );
}

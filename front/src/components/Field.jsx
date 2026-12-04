import { useEffect, useRef, useState } from "react";
import { FaChevronDown, FaXmark } from "react-icons/fa6";
import api from "../api/client";
import ShamsiDate from "./ShamsiDate";

/**
 * Searchable select backed by an API list endpoint.
 * - endpoint: e.g. "/patients" or "/beds?status=available"
 * - getLabel(row): text shown for a row
 * - initialLabel: text to show for the current value before anything is loaded
 */
export function SearchSelect({ endpoint, value, onChange, getLabel, initialLabel, placeholder = "جستجو و انتخاب...", disabled, required }) {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [label, setLabel] = useState(initialLabel || "");
  const box = useRef(null);

  const picked = useRef(null); // last option chosen by the user

  // Keep the visible text in sync with the value (also when the value is set from outside).
  useEffect(() => {
    if (!value) setLabel("");
    else if (picked.current?.id === value) setLabel(picked.current.label);
    else setLabel(initialLabel || "");
  }, [value, initialLabel]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const sep = endpoint.includes("?") ? "&" : "?";
        const { data } = await api.get(`${endpoint}${sep}limit=50&search=${encodeURIComponent(term)}`);
        setRows(data.data || data);
      } catch {
        setRows([]);
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [open, term, endpoint]);

  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const filtered = term ? rows.filter((r) => getLabel(r).toLowerCase().includes(term.toLowerCase())) : rows;

  return (
    <div className="relative" ref={box}>
      <div className="relative">
        <input
          className="input pl-14"
          value={open ? term : label}
          placeholder={label || placeholder}
          onFocus={() => {
            setTerm("");
            setOpen(true);
          }}
          onChange={(e) => setTerm(e.target.value)}
          disabled={disabled}
          required={required && !value}
        />
        <div className="absolute inset-y-0 left-2 flex items-center gap-1 text-slate-400">
          {value && !disabled && (
            <button
              type="button"
              className="p-1 hover:text-red-500"
              onClick={() => {
                onChange(null, null);
                setLabel("");
              }}
              aria-label="پاک کردن"
            >
              <FaXmark />
            </button>
          )}
          <FaChevronDown className="text-xs" />
        </div>
      </div>
      {open && (
        <ul className="custom-scrollbar absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {loading && <li className="px-3 py-2 text-sm text-slate-400">در حال بارگذاری...</li>}
          {!loading && filtered.length === 0 && <li className="px-3 py-2 text-sm text-slate-400">موردی پیدا نشد</li>}
          {!loading &&
            filtered.map((r) => (
              <li
                key={r.id}
                className={`cursor-pointer px-3 py-2 text-sm hover:bg-cyan-50 ${r.id === value ? "bg-cyan-50 font-medium text-cyan-800" : ""}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  picked.current = { id: r.id, label: getLabel(r) };
                  onChange(r.id, r);
                  setLabel(getLabel(r));
                  setOpen(false);
                }}
              >
                {getLabel(r)}
              </li>
            ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Generic form field.
 * field: { name, label, type, required, options, endpoint, getLabel, placeholder, full, min, step, help }
 */
export default function Field({ field, value, onChange, row, form }) {
  const { name, label, type = "text", required, options = [], placeholder, full, help } = field;
  const set = (v) => onChange(name, v);
  let control;

  if (type === "select") {
    control = (
      <select className="input" value={value ?? ""} onChange={(e) => set(e.target.value)} required={required}>
        <option value="">— انتخاب کنید —</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else if (type === "textarea") {
    control = <textarea className="input min-h-20" value={value ?? ""} onChange={(e) => set(e.target.value)} required={required} placeholder={placeholder} />;
  } else if (type === "date") {
    control = <ShamsiDate value={value} onChange={set} required={required} clearable={!required} />;
  } else if (type === "checkbox") {
    control = (
      <label className="flex h-[38px] items-center gap-2 text-sm">
        <input type="checkbox" className="h-4 w-4 accent-cyan-700" checked={!!value} onChange={(e) => set(e.target.checked)} />
        {field.checkboxLabel || "فعال"}
      </label>
    );
  } else if (type === "search") {
    const endpoint = typeof field.endpoint === "function" ? field.endpoint(form) : field.endpoint;
    control = (
      <SearchSelect
        endpoint={endpoint}
        value={value}
        onChange={(id, r) => {
          set(id);
          field.onSelect?.(r, onChange);
        }}
        getLabel={field.getLabel}
        initialLabel={field.initialLabel?.(row)}
        required={required}
        placeholder={placeholder}
      />
    );
  } else {
    control = (
      <input
        className="input"
        type={type}
        value={value ?? ""}
        onChange={(e) => set(e.target.value)}
        required={required}
        placeholder={placeholder}
        min={field.min}
        step={field.step}
        dir={["email", "tel", "number", "time"].includes(type) ? "ltr" : undefined}
        style={["email", "tel", "number", "time"].includes(type) ? { textAlign: "right" } : undefined}
      />
    );
  }

  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="label">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {control}
      {help && <p className="mt-1 text-xs text-slate-400">{help}</p>}
    </div>
  );
}

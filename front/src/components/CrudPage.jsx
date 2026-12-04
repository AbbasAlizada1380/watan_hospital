import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaPlus, FaPen, FaTrash, FaMagnifyingGlass } from "react-icons/fa6";
import api, { errorMessage } from "../api/client";
import { can } from "../config/constants";
import Field from "./Field";
import ShamsiDate from "./ShamsiDate";
import { Modal, Pagination, PageHeader, Spinner, Empty, confirmDelete } from "./ui";

/** Loads a paginated list from the API and keeps it in sync with filters. */
export function useList(endpoint, initialParams = {}) {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useState({ page: 1, limit: 10, search: "", ...initialParams });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));
      const { data } = await api.get(endpoint, { params: clean });
      setRows(data.data);
      setPagination(data.pagination);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [endpoint, params]);

  useEffect(() => {
    load();
  }, [load]);

  const update = (patch) => setParams((p) => ({ ...p, page: 1, ...patch }));
  return { rows, pagination, loading, params, setParams, update, reload: load };
}

/** Search box + select filters + optional date range. */
export function Toolbar({ list, filters = [], dateRange, searchPlaceholder = "جستجو...", children }) {
  const [term, setTerm] = useState(list.params.search || "");
  useEffect(() => {
    const t = setTimeout(() => term !== list.params.search && list.update({ search: term }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  return (
    <div className="flex flex-wrap items-end gap-3 border-b border-slate-200 p-4">
      <div className="relative min-w-56 flex-1">
        <FaMagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pr-9" placeholder={searchPlaceholder} value={term} onChange={(e) => setTerm(e.target.value)} />
      </div>
      {filters.map((f) => (
        <select key={f.name} className="input w-auto min-w-36" value={list.params[f.name] ?? ""} onChange={(e) => list.update({ [f.name]: e.target.value })}>
          <option value="">{f.label}: همه</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      {dateRange && (
        <>
          <label className="text-xs text-slate-500">
            از تاریخ
            <ShamsiDate className="mt-1 w-44" placeholder="همه" value={list.params.from || ""} onChange={(v) => list.update({ from: v })} />
          </label>
          <label className="text-xs text-slate-500">
            تا تاریخ
            <ShamsiDate className="mt-1 w-44" placeholder="همه" value={list.params.to || ""} onChange={(v) => list.update({ to: v })} />
          </label>
        </>
      )}
      {children}
    </div>
  );
}

export function DataTable({ columns, rows, loading, actions }) {
  if (loading)
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    );
  if (!rows.length) return <Empty />;
  return (
    <div className="custom-scrollbar overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {columns.map((c) => (
              <th key={c.key} className="whitespace-nowrap px-4 py-3 text-right font-medium">
                {c.label}
              </th>
            ))}
            {actions && <th className="px-4 py-3 text-left font-medium">عملیات</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-slate-50/70">
              {columns.map((c) => (
                <td key={c.key} className={`px-4 py-3 ${c.className || ""}`}>
                  {c.render ? c.render(row) : row[c.key] ?? "—"}
                </td>
              ))}
              {actions && (
                <td className="px-4 py-2">
                  <div className="flex justify-end gap-1">{actions(row)}</div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Form modal used for create / edit. */
export function FormModal({ open, onClose, title, fields, initial, onSubmit, row, size = "lg" }) {
  const [form, setForm] = useState(initial || {});
  const [saving, setSaving] = useState(false);
  // Reset the form only when the modal opens (initial is often rebuilt on every render).
  useEffect(() => {
    if (open) setForm(initial || {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, row?.id]);

  const onChange = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(form);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size={size}>
      <form onSubmit={submit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields
            .filter((f) => !f.showIf || f.showIf(form, row))
            .map((f) => (
              <Field key={f.name} field={f} value={form[f.name]} onChange={onChange} row={row} form={form} />
            ))}
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn-light" onClick={onClose}>
            لغو
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? "در حال ذخیره..." : "ذخیره"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * Complete list + create/edit/delete page driven by configuration.
 *  resource     – key in PERMISSIONS
 *  endpoint     – API path ("/patients")
 *  columns      – table columns
 *  fields       – form fields
 *  filters      – select filters for the toolbar
 *  defaults     – initial form values for "new"
 *  toForm(row)  – row → form values (edit)
 *  rowActions(row, list) – extra buttons per row
 */
export default function CrudPage({
  title,
  subtitle,
  icon,
  resource,
  endpoint,
  columns,
  fields,
  filters,
  dateRange,
  defaults = {},
  toForm,
  rowActions,
  headerActions,
  searchPlaceholder,
  initialParams,
  newLabel = "ثبت جدید",
  formSize,
  allowDelete = true,
}) {
  const user = useSelector((s) => s.user.currentUser);
  const canWrite = can(user, resource, "write");
  const list = useList(endpoint, initialParams);
  const [editing, setEditing] = useState(null); // null | {} (new) | row

  const initial = editing?.id ? (toForm ? toForm(editing) : editing) : typeof defaults === "function" ? defaults() : defaults;

  const save = async (form) => {
    try {
      if (editing?.id) await api.put(`${endpoint}/${editing.id}`, form);
      else await api.post(endpoint, form);
      toast.success("با موفقیت ذخیره شد.");
      setEditing(null);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const remove = async (row) => {
    if (!(await confirmDelete())) return;
    try {
      await api.delete(`${endpoint}/${row.id}`);
      toast.success("حذف شد.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} icon={icon}>
        {headerActions}
        {canWrite && fields && (
          <button className="btn-primary" onClick={() => setEditing({})}>
            <FaPlus /> {newLabel}
          </button>
        )}
      </PageHeader>

      <div className="card overflow-hidden">
        <Toolbar list={list} filters={filters} dateRange={dateRange} searchPlaceholder={searchPlaceholder} />
        <DataTable
          columns={columns}
          rows={list.rows}
          loading={list.loading}
          actions={(row) => (
            <>
              {rowActions?.(row, list)}
              {canWrite && fields && (
                <button className="icon-btn hover:text-cyan-700" title="ویرایش" onClick={() => setEditing(row)}>
                  <FaPen />
                </button>
              )}
              {canWrite && allowDelete && (
                <button className="icon-btn hover:text-red-600" title="حذف" onClick={() => remove(row)}>
                  <FaTrash />
                </button>
              )}
            </>
          )}
        />
        <Pagination pagination={list.pagination} onPage={(page) => list.setParams((p) => ({ ...p, page }))} />
      </div>

      {fields && (
        <FormModal
          open={!!editing}
          onClose={() => setEditing(null)}
          title={editing?.id ? `ویرایش – ${title}` : `${newLabel} – ${title}`}
          fields={fields}
          initial={initial}
          row={editing}
          onSubmit={save}
          size={formSize}
        />
      )}
    </div>
  );
}

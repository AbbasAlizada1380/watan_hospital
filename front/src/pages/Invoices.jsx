import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { FaFileInvoiceDollar, FaPlus, FaTrash, FaEye, FaPrint, FaMoneyBillWave } from "react-icons/fa6";
import { DataTable, Toolbar, useList } from "../components/CrudPage";
import Field, { SearchSelect } from "../components/Field";
import { Badge, Info, Modal, PageHeader, Pagination, Spinner, confirmDelete } from "../components/ui";
import { LABELS, can, options } from "../config/constants";
import { formatDate, formatMoney, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { PatientCell, patientField } from "./Patients";

/** For each item type, where to pick the service from and how to price it. */
const PICKERS = {
  consultation: { endpoint: "/doctors?isActive=true", label: (d) => `${d.fullname} – ${d.specialization}`, describe: (d) => `ویزیت ${d.fullname}`, price: (d) => d.fee },
  lab: { endpoint: "/lab-tests", label: (t) => t.name, describe: (t) => t.name, price: (t) => t.price },
  medicine: { endpoint: "/medicines", label: (m) => `${m.name} (موجود: ${m.quantity})`, describe: (m) => m.name, price: (m) => m.salePrice },
  bed: { endpoint: "/wards", label: (w) => `${w.name}`, describe: (w) => `بستر ${w.name}`, price: (w) => w.dailyRate },
};
const newItem = (type = "consultation") => ({ key: Math.random(), type, description: "", quantity: 1, unitPrice: 0, medicineId: null });

function InvoiceForm({ open, onClose, prefill, onSaved }) {
  const [form, setForm] = useState({});
  const [items, setItems] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm({ date: todayISO(), discount: 0, paid: 0, method: "cash", patientId: prefill?.patient?.id, patient: prefill?.patient });
    setItems(prefill?.items?.length ? prefill.items.map((i) => ({ ...newItem(i.type), ...i })) : [newItem()]);
  }, [open, prefill]);

  const setItem = (key, patch) => setItems((l) => l.map((i) => (i.key === key ? { ...i, ...patch } : i)));
  const subtotal = items.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.unitPrice || 0), 0);
  const total = Math.max(subtotal - Number(form.discount || 0), 0);

  const submit = async (e) => {
    e.preventDefault();
    if (Number(form.paid) > total) return toast.error("مبلغ پرداختی بیشتر از مجموع است.");
    setSaving(true);
    try {
      const { data } = await api.post("/invoices", { ...form, items });
      toast.success(`صورتحساب ${data.number} ثبت شد.`);
      onSaved(data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onChange = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal open={open} onClose={onClose} title="صورتحساب جدید" size="xl">
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field field={patientField} value={form.patientId} onChange={onChange} row={form} />
          <Field field={{ name: "date", label: "تاریخ", type: "date", required: true }} value={form.date} onChange={onChange} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h4 className="font-bold text-cyan-900">اقلام صورتحساب</h4>
            <button type="button" className="btn-light py-1.5" onClick={() => setItems((l) => [...l, newItem()])}>
              <FaPlus /> قلم جدید
            </button>
          </div>
          <div className="space-y-2">
            {items.map((it) => {
              const picker = PICKERS[it.type];
              return (
                <div key={it.key} className="grid grid-cols-2 items-end gap-2 rounded-xl border border-slate-200 p-3 sm:grid-cols-12">
                  <div className="sm:col-span-2">
                    <label className="label text-xs">نوع</label>
                    <select className="input" value={it.type} onChange={(e) => setItem(it.key, { type: e.target.value, medicineId: null })}>
                      {options("itemType").map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-2 sm:col-span-5">
                    <label className="label text-xs">شرح</label>
                    {picker && (
                      <div className="mb-1">
                        <SearchSelect
                          key={it.type}
                          endpoint={picker.endpoint}
                          value={it.type === "medicine" ? it.medicineId : null}
                          getLabel={picker.label}
                          placeholder="انتخاب از لیست..."
                          onChange={(id, r) =>
                            r &&
                            setItem(it.key, {
                              description: picker.describe(r),
                              unitPrice: Number(picker.price(r) || 0),
                              medicineId: it.type === "medicine" ? id : null,
                            })
                          }
                        />
                      </div>
                    )}
                    <input className="input" value={it.description} onChange={(e) => setItem(it.key, { description: e.target.value })} placeholder="شرح خدمت" required />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="label text-xs">تعداد</label>
                    <input className="input" type="number" min="1" value={it.quantity} onChange={(e) => setItem(it.key, { quantity: e.target.value })} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label text-xs">قیمت واحد</label>
                    <input className="input" type="number" min="0" step="0.01" value={it.unitPrice} onChange={(e) => setItem(it.key, { unitPrice: e.target.value })} />
                  </div>
                  <div className="text-sm font-semibold sm:col-span-1">{formatMoney(Number(it.quantity || 0) * Number(it.unitPrice || 0))}</div>
                  <div className="sm:col-span-1">
                    <button type="button" className="icon-btn hover:text-red-600" onClick={() => setItems((l) => l.filter((x) => x.key !== it.key))} title="حذف">
                      <FaTrash />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="grid grid-cols-2 gap-3">
            <Field field={{ name: "discount", label: "تخفیف", type: "number", min: 0 }} value={form.discount} onChange={onChange} />
            <Field field={{ name: "paid", label: "مبلغ پرداخت شده", type: "number", min: 0 }} value={form.paid} onChange={onChange} />
            <Field field={{ name: "method", label: "روش پرداخت", type: "select", options: options("paymentMethod") }} value={form.method} onChange={onChange} />
            <Field field={{ name: "notes", label: "یادداشت" }} value={form.notes} onChange={onChange} />
          </div>
          <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
            <Row label="جمع اقلام" value={formatMoney(subtotal)} />
            <Row label="تخفیف" value={formatMoney(form.discount)} />
            <Row label="مجموع قابل پرداخت" value={formatMoney(total)} bold />
            <Row label="پرداخت شده" value={formatMoney(form.paid)} />
            <Row label="باقی‌مانده" value={formatMoney(Math.max(total - Number(form.paid || 0), 0))} bold />
            <button type="button" className="btn-light mt-2 w-full" onClick={() => onChange("paid", total)}>
              پرداخت کامل
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-light" onClick={onClose}>
            لغو
          </button>
          <button className="btn-primary" disabled={saving}>
            {saving ? "در حال ذخیره..." : "ثبت صورتحساب"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

const Row = ({ label, value, bold }) => (
  <div className={`flex justify-between ${bold ? "border-t border-slate-200 pt-2 text-base font-bold text-slate-800" : "text-slate-600"}`}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

function InvoiceView({ id, onClose, onChanged }) {
  const user = useSelector((s) => s.user.currentUser);
  const [inv, setInv] = useState(null);
  const [pay, setPay] = useState({ amount: "", method: "cash" });

  useEffect(() => {
    if (!id) return setInv(null);
    api
      .get(`/invoices/${id}`)
      .then((r) => setInv(r.data))
      .catch((err) => toast.error(errorMessage(err)));
  }, [id]);

  const addPayment = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/invoices/${id}/payments`, pay);
      setInv(data);
      setPay({ amount: "", method: "cash" });
      toast.success("پرداخت ثبت شد.");
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (!id) return null;
  return (
    <Modal
      open
      onClose={onClose}
      title="صورتحساب"
      size="lg"
      footer={
        <button className="btn-primary" onClick={() => window.print()} disabled={!inv}>
          <FaPrint /> چاپ
        </button>
      }
    >
      {!inv ? (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      ) : (
        <div>
          <div className="flex items-start justify-between border-b-2 border-cyan-800 pb-4">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" className="h-14 w-14" alt="" />
              <div>
                <p className="text-xl font-bold text-cyan-900">شفاخانه وطن</p>
                <p className="text-sm text-slate-500">صورتحساب بیمار</p>
              </div>
            </div>
            <div className="text-left text-sm">
              <p className="font-bold" dir="ltr">
                {inv.number}
              </p>
              <p className="text-slate-500">{formatDate(inv.date)}</p>
              <Badge value={inv.status} label={LABELS.invoiceStatus[inv.status]} />
            </div>
          </div>
          <dl className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Info label="بیمار">{inv.patient?.fullname}</Info>
            <Info label="کود بیمار">{inv.patient?.code}</Info>
            <Info label="تلفن">
              <span dir="ltr">{inv.patient?.phone}</span>
            </Info>
          </dl>
          <table className="w-full border text-sm">
            <thead className="bg-slate-50">
              <tr>
                {["#", "نوع", "شرح", "تعداد", "قیمت واحد", "مبلغ"].map((h) => (
                  <th key={h} className="border p-2 text-right font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {inv.items.map((i, idx) => (
                <tr key={i.id}>
                  <td className="border p-2">{idx + 1}</td>
                  <td className="border p-2">{LABELS.itemType[i.type]}</td>
                  <td className="border p-2">{i.description}</td>
                  <td className="border p-2">{i.quantity}</td>
                  <td className="border p-2">{formatMoney(i.unitPrice)}</td>
                  <td className="border p-2">{formatMoney(i.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mr-auto mt-4 max-w-xs space-y-1.5 text-sm">
            <Row label="جمع اقلام" value={formatMoney(inv.subtotal)} />
            <Row label="تخفیف" value={formatMoney(inv.discount)} />
            <Row label="مجموع" value={formatMoney(inv.total)} bold />
            <Row label="پرداخت شده" value={formatMoney(inv.paid)} />
            <Row label="باقی‌مانده" value={formatMoney(inv.remaining)} bold />
          </div>
          {inv.notes && <p className="mt-3 text-sm text-slate-600">یادداشت: {inv.notes}</p>}

          {inv.payments?.length > 0 && (
            <div className="mt-6">
              <h4 className="mb-2 text-sm font-bold text-slate-700">تاریخچه پرداخت‌ها</h4>
              <ul className="divide-y divide-slate-100 rounded-lg border text-sm">
                {inv.payments.map((p) => (
                  <li key={p.id} className="flex justify-between px-3 py-2">
                    <span>
                      {formatDate(p.date)} – {LABELS.paymentMethod[p.method]}
                    </span>
                    <span className="font-medium">{formatMoney(p.amount)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {Number(inv.remaining) > 0 && can(user, "invoices", "write") && (
            <form onSubmit={addPayment} className="no-print mt-6 flex flex-wrap items-end gap-2 rounded-xl bg-cyan-50 p-4">
              <div className="flex-1">
                <label className="label">مبلغ پرداخت جدید</label>
                <input className="input" type="number" min="0.01" step="0.01" max={inv.remaining} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} required />
              </div>
              <select className="input w-auto" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                {options("paymentMethod").map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <button type="button" className="btn-light" onClick={() => setPay({ ...pay, amount: inv.remaining })}>
                تمام باقی‌مانده
              </button>
              <button className="btn-primary">
                <FaMoneyBillWave /> ثبت پرداخت
              </button>
            </form>
          )}
          <div className="mt-12 hidden justify-between text-xs text-slate-500 print:flex">
            <span>امضای صندوق</span>
            <span>مهر شفاخانه</span>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Invoices() {
  const user = useSelector((s) => s.user.currentUser);
  const location = useLocation();
  const navigate = useNavigate();
  const list = useList("/invoices");
  const [creating, setCreating] = useState(null);
  const [viewId, setViewId] = useState(null);

  useEffect(() => {
    if (location.state?.prefill) {
      setCreating(location.state.prefill);
      navigate(".", { replace: true, state: null });
    }
  }, [location.state, navigate]);

  const remove = async (row) => {
    if (!(await confirmDelete("صورتحساب و پرداخت‌های آن حذف می‌شود و دواها به گدام برمی‌گردند."))) return;
    try {
      await api.delete(`/invoices/${row.id}`);
      toast.success("حذف شد.");
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader title="صورتحساب‌ها" subtitle="بل بیماران، پرداخت‌ها و باقی‌داری" icon={FaFileInvoiceDollar}>
        {can(user, "invoices", "write") && (
          <button className="btn-primary" onClick={() => setCreating({})}>
            <FaPlus /> صورتحساب جدید
          </button>
        )}
      </PageHeader>
      <div className="card overflow-hidden">
        <Toolbar list={list} dateRange searchPlaceholder="جستجوی شماره بل یا بیمار..." filters={[{ name: "status", label: "وضعیت", options: options("invoiceStatus") }]} />
        <DataTable
          rows={list.rows}
          loading={list.loading}
          columns={[
            { key: "number", label: "شماره", render: (r) => <span dir="ltr" className="font-medium">{r.number}</span> },
            { key: "date", label: "تاریخ", render: (r) => formatDate(r.date) },
            { key: "patient", label: "بیمار", render: (r) => <PatientCell p={r.patient} /> },
            { key: "total", label: "مجموع", render: (r) => formatMoney(r.total) },
            { key: "paid", label: "پرداخت شده", render: (r) => formatMoney(r.paid) },
            { key: "remaining", label: "باقی‌مانده", render: (r) => <span className={Number(r.remaining) > 0 ? "font-semibold text-red-600" : ""}>{formatMoney(r.remaining)}</span> },
            { key: "status", label: "وضعیت", render: (r) => <Badge value={r.status} label={LABELS.invoiceStatus[r.status]} /> },
          ]}
          actions={(r) => (
            <>
              <button className="icon-btn hover:text-cyan-700" title="نمایش / پرداخت / چاپ" onClick={() => setViewId(r.id)}>
                <FaEye />
              </button>
              {can(user, "invoiceDelete", "write") && (
                <button className="icon-btn hover:text-red-600" title="حذف" onClick={() => remove(r)}>
                  <FaTrash />
                </button>
              )}
            </>
          )}
        />
        <Pagination pagination={list.pagination} onPage={(page) => list.setParams((p) => ({ ...p, page }))} />
      </div>
      <InvoiceForm
        open={!!creating}
        prefill={creating}
        onClose={() => setCreating(null)}
        onSaved={(inv) => {
          setCreating(null);
          list.reload();
          setViewId(inv.id);
        }}
      />
      <InvoiceView id={viewId} onClose={() => setViewId(null)} onChanged={list.reload} />
    </div>
  );
}

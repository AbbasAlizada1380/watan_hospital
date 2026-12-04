import { useState } from "react";
import { toast } from "react-toastify";
import { FaUserDoctor, FaBuilding, FaIdBadge, FaMoneyBillWave, FaFlask, FaUserGear, FaPlus, FaPen, FaKey } from "react-icons/fa6";
import CrudPage, { DataTable, FormModal, useList } from "../components/CrudPage";
import { Badge, PageHeader } from "../components/ui";
import { LABELS, options } from "../config/constants";
import { formatDate, formatMoney, todayISO } from "../utils/format";
import api, { errorMessage } from "../api/client";
import { useSelector } from "react-redux";

const deptField = {
  name: "departmentId",
  label: "بخش",
  type: "search",
  endpoint: "/departments",
  getLabel: (r) => r.name,
  initialLabel: (row) => row?.department?.name,
};
const activeBadge = (r) => <Badge value={r.isActive ? "available" : "cancelled"} label={r.isActive ? "فعال" : "غیرفعال"} />;

export function Doctors() {
  return (
    <CrudPage
      title="داکتران"
      subtitle="داکتران شفاخانه و فیس معاینه"
      icon={FaUserDoctor}
      resource="doctors"
      endpoint="/doctors"
      searchPlaceholder="جستجوی نام، تخصص یا شماره..."
      filters={[{ name: "isActive", label: "وضعیت", options: [{ value: "true", label: "فعال" }, { value: "false", label: "غیرفعال" }] }]}
      columns={[
        { key: "fullname", label: "نام", className: "font-medium" },
        { key: "specialization", label: "تخصص" },
        { key: "department", label: "بخش", render: (r) => r.department?.name || "—" },
        { key: "phone", label: "تلفن", render: (r) => <span dir="ltr">{r.phone || "—"}</span> },
        { key: "fee", label: "فیس معاینه", render: (r) => formatMoney(r.fee) },
        { key: "schedule", label: "اوقات کاری" },
        { key: "isActive", label: "وضعیت", render: activeBadge },
      ]}
      defaults={{ isActive: true }}
      fields={[
        { name: "fullname", label: "نام کامل", required: true },
        { name: "specialization", label: "تخصص", required: true },
        deptField,
        { name: "fee", label: "فیس معاینه (افغانی)", type: "number", min: 0 },
        { name: "phone", label: "تلفن", type: "tel" },
        { name: "email", label: "ایمیل", type: "email" },
        { name: "schedule", label: "اوقات کاری", placeholder: "مثلاً: شنبه تا چهارشنبه ۸ الی ۱۲" },
        { name: "isActive", label: "وضعیت", type: "checkbox" },
      ]}
    />
  );
}

export function Departments() {
  return (
    <CrudPage
      title="بخش‌ها"
      icon={FaBuilding}
      resource="departments"
      endpoint="/departments"
      columns={[
        { key: "name", label: "نام بخش", className: "font-medium" },
        { key: "description", label: "توضیحات" },
      ]}
      fields={[
        { name: "name", label: "نام بخش", required: true },
        { name: "description", label: "توضیحات", type: "textarea", full: true },
      ]}
      formSize="md"
    />
  );
}

export function Staff() {
  return (
    <CrudPage
      title="کارمندان"
      subtitle="نرس‌ها، تکنیشن‌ها و سایر کارمندان"
      icon={FaIdBadge}
      resource="staff"
      endpoint="/staff"
      columns={[
        { key: "fullname", label: "نام", className: "font-medium" },
        { key: "position", label: "وظیفه" },
        { key: "department", label: "بخش", render: (r) => r.department?.name || "—" },
        { key: "phone", label: "تلفن", render: (r) => <span dir="ltr">{r.phone || "—"}</span> },
        { key: "salary", label: "معاش", render: (r) => formatMoney(r.salary) },
        { key: "hireDate", label: "تاریخ استخدام", render: (r) => formatDate(r.hireDate) },
        { key: "isActive", label: "وضعیت", render: activeBadge },
      ]}
      defaults={{ isActive: true }}
      fields={[
        { name: "fullname", label: "نام کامل", required: true },
        { name: "position", label: "وظیفه", required: true, placeholder: "نرس، تکنیشن، محافظ..." },
        deptField,
        { name: "phone", label: "تلفن", type: "tel" },
        { name: "salary", label: "معاش ماهانه", type: "number", min: 0 },
        { name: "hireDate", label: "تاریخ استخدام", type: "date" },
        { name: "isActive", label: "وضعیت", type: "checkbox" },
      ]}
    />
  );
}

export function Expenses() {
  return (
    <CrudPage
      title="مصارف"
      subtitle="ثبت مصارف روزمره شفاخانه"
      icon={FaMoneyBillWave}
      resource="expenses"
      endpoint="/expenses"
      dateRange
      filters={[{ name: "category", label: "کتگوری", options: options("expenseCategory") }]}
      columns={[
        { key: "date", label: "تاریخ", render: (r) => formatDate(r.date) },
        { key: "title", label: "عنوان", className: "font-medium" },
        { key: "category", label: "کتگوری", render: (r) => <Badge color="cyan" label={LABELS.expenseCategory[r.category]} /> },
        { key: "amount", label: "مبلغ", render: (r) => <span className="font-semibold">{formatMoney(r.amount)}</span> },
        { key: "paidTo", label: "پرداخت به" },
        { key: "notes", label: "یادداشت" },
      ]}
      defaults={() => ({ date: todayISO(), category: "other" })}
      fields={[
        { name: "title", label: "عنوان", required: true },
        { name: "category", label: "کتگوری", type: "select", options: options("expenseCategory"), required: true },
        { name: "amount", label: "مبلغ (افغانی)", type: "number", min: 0, step: "0.01", required: true },
        { name: "date", label: "تاریخ", type: "date", required: true },
        { name: "paidTo", label: "پرداخت به" },
        { name: "notes", label: "یادداشت", type: "textarea", full: true },
      ]}
    />
  );
}

export function LabTests() {
  return (
    <CrudPage
      title="انواع تست‌های لابراتوار"
      icon={FaFlask}
      resource="labTests"
      endpoint="/lab-tests"
      columns={[
        { key: "name", label: "نام تست", className: "font-medium" },
        { key: "category", label: "کتگوری" },
        { key: "normalRange", label: "محدوده نورمال", render: (r) => <span dir="ltr">{r.normalRange || "—"}</span> },
        { key: "unit", label: "واحد", render: (r) => <span dir="ltr">{r.unit || "—"}</span> },
        { key: "price", label: "قیمت", render: (r) => formatMoney(r.price) },
      ]}
      fields={[
        { name: "name", label: "نام تست", required: true },
        { name: "category", label: "کتگوری", placeholder: "بیوشیمی، هماتولوژی..." },
        { name: "price", label: "قیمت (افغانی)", type: "number", min: 0, required: true },
        { name: "normalRange", label: "محدوده نورمال" },
        { name: "unit", label: "واحد" },
      ]}
    />
  );
}

/** System users – uses /auth/users (not the generic CRUD). */
export function Users() {
  const me = useSelector((s) => s.user.currentUser);
  const list = useList("/auth/users");
  const [editing, setEditing] = useState(null);

  const save = async (form) => {
    try {
      if (editing.id) await api.patch(`/auth/users/${editing.id}`, { ...form, isActive: !!form.isActive });
      else await api.post("/auth/users", form);
      toast.success("ذخیره شد.");
      setEditing(null);
      list.reload();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const isNew = editing && !editing.id;
  const fields = [
    { name: "fullname", label: "نام کامل", required: true },
    { name: "email", label: "ایمیل", type: "email", required: true },
    { name: "role", label: "نقش", type: "select", options: options("role"), required: true },
    {
      name: "password",
      label: isNew ? "رمز عبور" : "رمز عبور جدید (اختیاری)",
      type: "password",
      required: isNew,
      help: "حداقل ۶ حرف",
    },
    ...(isNew ? [] : [{ name: "isActive", label: "وضعیت حساب", type: "checkbox" }]),
  ];

  return (
    <div>
      <PageHeader title="کاربران سیستم" subtitle="حساب‌های ورود و نقش‌ها" icon={FaUserGear}>
        <button className="btn-primary" onClick={() => setEditing({})}>
          <FaPlus /> کاربر جدید
        </button>
      </PageHeader>
      <div className="card overflow-hidden">
        <DataTable
          rows={list.rows}
          loading={list.loading}
          columns={[
            { key: "fullname", label: "نام", className: "font-medium" },
            { key: "email", label: "ایمیل", render: (r) => <span dir="ltr">{r.email}</span> },
            { key: "role", label: "نقش", render: (r) => <Badge color="cyan" label={LABELS.role[r.role]} /> },
            { key: "isActive", label: "وضعیت", render: activeBadge },
            { key: "createdAt", label: "تاریخ ایجاد", render: (r) => formatDate(r.createdAt) },
          ]}
          actions={(r) => (
            <button className="icon-btn hover:text-cyan-700" title={r.id === me.id ? "ویرایش (پروفایل خودتان)" : "ویرایش"} onClick={() => setEditing(r)}>
              {r.id === me.id ? <FaKey /> : <FaPen />}
            </button>
          )}
        />
      </div>
      <FormModal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={isNew ? "کاربر جدید" : "ویرایش کاربر"}
        fields={fields}
        initial={isNew ? { role: "reception" } : { ...editing, password: "" }}
        row={editing}
        onSubmit={save}
        size="md"
      />
    </div>
  );
}

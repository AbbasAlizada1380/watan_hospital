import {
  FaGaugeHigh,
  FaUserInjured,
  FaCalendarCheck,
  FaStethoscope,
  FaBed,
  FaHospital,
  FaFlask,
  FaVial,
  FaPills,
  FaFileInvoiceDollar,
  FaMoneyBillWave,
  FaUserDoctor,
  FaBuilding,
  FaIdBadge,
  FaChartPie,
  FaUserGear,
} from "react-icons/fa6";

/** Sidebar sections. `resource` is checked against PERMISSIONS (read). */
export const MENU = [
  {
    title: "عمومی",
    items: [{ to: "/dashboard", label: "داشبورد", icon: FaGaugeHigh, resource: "dashboard" }],
  },
  {
    title: "بیماران",
    items: [
      { to: "/patients", label: "بیماران", icon: FaUserInjured, resource: "patients" },
      { to: "/appointments", label: "نوبت‌ها", icon: FaCalendarCheck, resource: "appointments" },
      { to: "/visits", label: "معاینات و نسخه‌ها", icon: FaStethoscope, resource: "visits" },
      { to: "/admissions", label: "بستری و ترخیص", icon: FaBed, resource: "admissions" },
    ],
  },
  {
    title: "خدمات",
    items: [
      { to: "/lab-orders", label: "درخواست‌های لابراتوار", icon: FaVial, resource: "labOrders" },
      { to: "/lab-tests", label: "انواع تست‌ها", icon: FaFlask, resource: "labTests" },
      { to: "/medicines", label: "دواخانه", icon: FaPills, resource: "medicines" },
      { to: "/wards", label: "سالون‌ها و بسترها", icon: FaHospital, resource: "wards" },
    ],
  },
  {
    title: "مالی",
    items: [
      { to: "/invoices", label: "صورتحساب‌ها", icon: FaFileInvoiceDollar, resource: "invoices" },
      { to: "/expenses", label: "مصارف", icon: FaMoneyBillWave, resource: "expenses" },
      { to: "/reports", label: "گزارش‌ها", icon: FaChartPie, resource: "reports" },
    ],
  },
  {
    title: "مدیریت",
    items: [
      { to: "/doctors", label: "داکتران", icon: FaUserDoctor, resource: "doctors" },
      { to: "/departments", label: "بخش‌ها", icon: FaBuilding, resource: "departments" },
      { to: "/staff", label: "کارمندان", icon: FaIdBadge, resource: "staff" },
      { to: "/users", label: "کاربران سیستم", icon: FaUserGear, resource: "users" },
    ],
  },
];

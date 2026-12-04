/** Dari labels for every enum used by the API. */
export const LABELS = {
  role: {
    admin: "مدیر سیستم",
    doctor: "داکتر",
    reception: "پذیرش",
    pharmacist: "دواخانه",
    lab: "لابراتوار",
    accountant: "حسابداری",
  },
  gender: { male: "مرد", female: "زن" },
  appointmentStatus: { scheduled: "تعیین شده", completed: "انجام شده", cancelled: "لغو شده", no_show: "حاضر نشد" },
  admissionStatus: { admitted: "بستری", discharged: "ترخیص شده" },
  bedStatus: { available: "خالی", occupied: "اشغال", maintenance: "در حال ترمیم" },
  wardType: {
    general: "عمومی",
    private: "خصوصی",
    icu: "مراقبت‌های ویژه (ICU)",
    emergency: "عاجل",
    maternity: "ولادی",
    pediatric: "اطفال",
    surgical: "جراحی",
  },
  labStatus: { pending: "در انتظار", completed: "تکمیل شده", cancelled: "لغو شده" },
  invoiceStatus: { unpaid: "پرداخت نشده", partial: "قسمتی پرداخت", paid: "پرداخت شده" },
  itemType: {
    consultation: "ویزیت داکتر",
    lab: "لابراتوار",
    medicine: "دوا",
    bed: "بستر",
    procedure: "عملیات / پروسیجر",
    other: "سایر",
  },
  paymentMethod: { cash: "نقد", card: "کارت", bank: "بانکی", insurance: "بیمه" },
  expenseCategory: {
    salary: "معاش",
    medicine_purchase: "خرید دوا",
    equipment: "تجهیزات",
    utilities: "برق و آب",
    rent: "کرایه",
    maintenance: "ترمیمات",
    other: "سایر",
  },
  medicineForm: {
    tablet: "تابلیت",
    capsule: "کپسول",
    syrup: "شربت",
    injection: "پیچکاری",
    infusion: "سیروم",
    ointment: "پماد",
    drops: "قطره",
    sachet: "ساشه",
    other: "سایر",
  },
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/** Turns a LABELS group into select options. */
export const options = (group) => Object.entries(LABELS[group]).map(([value, label]) => ({ value, label }));

export const STATUS_COLORS = {
  scheduled: "blue",
  completed: "green",
  cancelled: "slate",
  no_show: "amber",
  admitted: "blue",
  discharged: "green",
  available: "green",
  occupied: "red",
  maintenance: "amber",
  pending: "amber",
  unpaid: "red",
  partial: "amber",
  paid: "green",
};

/**
 * Who can see / change what. Mirrors the API permissions; admin can do everything.
 * read: [] means only admin.
 */
const ALL = ["doctor", "reception", "pharmacist", "lab", "accountant"];
export const PERMISSIONS = {
  dashboard: { read: ALL, write: [] },
  patients: { read: ALL, write: ["reception", "doctor"] },
  appointments: { read: ["doctor", "reception"], write: ["reception", "doctor"] },
  visits: { read: ["doctor", "reception", "pharmacist"], write: ["doctor"] },
  admissions: { read: ["doctor", "reception"], write: ["reception", "doctor"] },
  wards: { read: ["doctor", "reception"], write: [] },
  labOrders: { read: ["doctor", "reception", "lab"], write: ["lab", "doctor", "reception"] },
  labResults: { read: ["lab"], write: ["lab"] },
  labTests: { read: ["lab", "doctor"], write: ["lab"] },
  medicines: { read: ["pharmacist", "doctor"], write: ["pharmacist"] },
  invoices: { read: ["reception", "accountant", "pharmacist"], write: ["reception", "accountant", "pharmacist"] },
  invoiceDelete: { read: ["accountant"], write: ["accountant"] },
  expenses: { read: ["accountant"], write: ["accountant"] },
  doctors: { read: ["reception", "accountant"], write: [] },
  departments: { read: ["reception", "accountant"], write: [] },
  staff: { read: ["accountant"], write: ["accountant"] },
  reports: { read: ["accountant"], write: ["accountant"] },
  users: { read: [], write: [] },
  finance: { read: ["accountant"], write: ["accountant"] },
};

export const can = (user, resource, action = "read") => {
  if (!user) return false;
  if (user.role === "admin") return true;
  const p = PERMISSIONS[resource];
  if (!p) return false;
  return action === "write" ? p.write.includes(user.role) : p.read.includes(user.role) || p.write.includes(user.role);
};

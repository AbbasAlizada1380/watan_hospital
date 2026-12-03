import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const { STRING, TEXT, INTEGER, DECIMAL, BOOLEAN, DATEONLY, DATE, ENUM } = DataTypes;
const money = (extra = {}) => ({ type: DECIMAL(12, 2), allowNull: false, defaultValue: 0, ...extra });

export const ROLES = ["admin", "doctor", "reception", "pharmacist", "lab", "accountant"];

/* ───────────── Users (system accounts) ───────────── */
export const User = sequelize.define(
  "User",
  {
    fullname: { type: STRING, allowNull: false },
    email: { type: STRING, allowNull: false, unique: true, validate: { isEmail: true } },
    password: { type: STRING, allowNull: false },
    role: { type: ENUM(...ROLES), allowNull: false, defaultValue: "reception" },
    isActive: { type: BOOLEAN, allowNull: false, defaultValue: true },
    resetToken: { type: STRING },
    resetExpires: { type: DATE },
  },
  {
    defaultScope: { attributes: { exclude: ["password", "resetToken", "resetExpires"] } },
    scopes: { withSecrets: { attributes: { include: ["password", "resetToken", "resetExpires"] } } },
  }
);

/* ───────────── Organisation ───────────── */
export const Department = sequelize.define("Department", {
  name: { type: STRING, allowNull: false, unique: true },
  description: { type: TEXT },
});

export const Doctor = sequelize.define("Doctor", {
  fullname: { type: STRING, allowNull: false },
  specialization: { type: STRING, allowNull: false },
  phone: { type: STRING },
  email: { type: STRING },
  fee: money(),
  schedule: { type: STRING },
  isActive: { type: BOOLEAN, allowNull: false, defaultValue: true },
});

export const Staff = sequelize.define("Staff", {
  fullname: { type: STRING, allowNull: false },
  position: { type: STRING, allowNull: false },
  phone: { type: STRING },
  salary: money(),
  hireDate: { type: DATEONLY },
  isActive: { type: BOOLEAN, allowNull: false, defaultValue: true },
});

/* ───────────── Patients & clinical ───────────── */
export const Patient = sequelize.define("Patient", {
  code: { type: STRING, unique: true },
  fullname: { type: STRING, allowNull: false },
  fatherName: { type: STRING },
  gender: { type: ENUM("male", "female"), allowNull: false },
  dateOfBirth: { type: DATEONLY },
  phone: { type: STRING },
  nationalId: { type: STRING },
  address: { type: STRING },
  bloodGroup: { type: STRING(5) },
  allergies: { type: TEXT },
  notes: { type: TEXT },
});

export const Appointment = sequelize.define("Appointment", {
  date: { type: DATEONLY, allowNull: false },
  time: { type: STRING(5) },
  reason: { type: STRING },
  status: {
    type: ENUM("scheduled", "completed", "cancelled", "no_show"),
    allowNull: false,
    defaultValue: "scheduled",
  },
  notes: { type: TEXT },
});

export const Visit = sequelize.define("Visit", {
  date: { type: DATEONLY, allowNull: false },
  complaint: { type: TEXT },
  diagnosis: { type: TEXT },
  bloodPressure: { type: STRING(20) },
  temperature: { type: STRING(10) },
  pulse: { type: STRING(10) },
  weight: { type: STRING(10) },
  notes: { type: TEXT },
});

export const PrescriptionItem = sequelize.define("PrescriptionItem", {
  medicineName: { type: STRING, allowNull: false },
  dosage: { type: STRING },
  frequency: { type: STRING },
  duration: { type: STRING },
  quantity: { type: INTEGER, defaultValue: 1 },
  instructions: { type: STRING },
});

/* ───────────── In-patient ───────────── */
export const Ward = sequelize.define("Ward", {
  name: { type: STRING, allowNull: false, unique: true },
  type: {
    type: ENUM("general", "private", "icu", "emergency", "maternity", "pediatric", "surgical"),
    allowNull: false,
    defaultValue: "general",
  },
  dailyRate: money(),
  floor: { type: STRING },
});

export const Bed = sequelize.define("Bed", {
  number: { type: STRING, allowNull: false },
  status: {
    type: ENUM("available", "occupied", "maintenance"),
    allowNull: false,
    defaultValue: "available",
  },
});

export const Admission = sequelize.define("Admission", {
  admissionDate: { type: DATEONLY, allowNull: false },
  dischargeDate: { type: DATEONLY },
  reason: { type: TEXT },
  diagnosis: { type: TEXT },
  status: { type: ENUM("admitted", "discharged"), allowNull: false, defaultValue: "admitted" },
  dischargeNotes: { type: TEXT },
});

/* ───────────── Pharmacy ───────────── */
export const Medicine = sequelize.define("Medicine", {
  name: { type: STRING, allowNull: false },
  genericName: { type: STRING },
  category: { type: STRING },
  form: { type: STRING },
  batchNo: { type: STRING },
  expiryDate: { type: DATEONLY },
  quantity: { type: INTEGER, allowNull: false, defaultValue: 0 },
  reorderLevel: { type: INTEGER, allowNull: false, defaultValue: 10 },
  purchasePrice: money(),
  salePrice: money(),
});

/* ───────────── Laboratory ───────────── */
export const LabTest = sequelize.define("LabTest", {
  name: { type: STRING, allowNull: false },
  category: { type: STRING },
  price: money(),
  normalRange: { type: STRING },
  unit: { type: STRING },
});

export const LabOrder = sequelize.define("LabOrder", {
  orderDate: { type: DATEONLY, allowNull: false },
  status: {
    type: ENUM("pending", "completed", "cancelled"),
    allowNull: false,
    defaultValue: "pending",
  },
  result: { type: TEXT },
  resultDate: { type: DATEONLY },
  remarks: { type: TEXT },
});

/* ───────────── Billing & finance ───────────── */
export const Invoice = sequelize.define("Invoice", {
  number: { type: STRING, unique: true },
  date: { type: DATEONLY, allowNull: false },
  subtotal: money(),
  discount: money(),
  total: money(),
  paid: money(),
  remaining: money(),
  status: { type: ENUM("unpaid", "partial", "paid"), allowNull: false, defaultValue: "unpaid" },
  notes: { type: TEXT },
});

export const InvoiceItem = sequelize.define("InvoiceItem", {
  type: {
    type: ENUM("consultation", "lab", "medicine", "bed", "procedure", "other"),
    allowNull: false,
    defaultValue: "other",
  },
  description: { type: STRING, allowNull: false },
  quantity: { type: INTEGER, allowNull: false, defaultValue: 1 },
  unitPrice: money(),
  amount: money(),
});

export const Payment = sequelize.define("Payment", {
  amount: money(),
  date: { type: DATEONLY, allowNull: false },
  method: { type: ENUM("cash", "card", "bank", "insurance"), allowNull: false, defaultValue: "cash" },
  note: { type: STRING },
});

export const Expense = sequelize.define("Expense", {
  title: { type: STRING, allowNull: false },
  category: {
    type: ENUM("salary", "medicine_purchase", "equipment", "utilities", "rent", "maintenance", "other"),
    allowNull: false,
    defaultValue: "other",
  },
  amount: money(),
  date: { type: DATEONLY, allowNull: false },
  paidTo: { type: STRING },
  notes: { type: TEXT },
});

/* ───────────── Associations ───────────── */
// Required links are RESTRICT (a doctor/patient with records can't be deleted);
// optional links become NULL when the parent is deleted.
const fk = (name, allowNull = false) => ({
  foreignKey: { name, allowNull },
  onDelete: allowNull ? "SET NULL" : "RESTRICT",
  onUpdate: "CASCADE",
});

Department.hasMany(Doctor, fk("departmentId", true));
Doctor.belongsTo(Department, { as: "department", ...fk("departmentId", true) });
Department.hasMany(Staff, fk("departmentId", true));
Staff.belongsTo(Department, { as: "department", ...fk("departmentId", true) });

Patient.hasMany(Appointment, fk("patientId"));
Appointment.belongsTo(Patient, { as: "patient", ...fk("patientId") });
Doctor.hasMany(Appointment, fk("doctorId"));
Appointment.belongsTo(Doctor, { as: "doctor", ...fk("doctorId") });

Patient.hasMany(Visit, fk("patientId"));
Visit.belongsTo(Patient, { as: "patient", ...fk("patientId") });
Doctor.hasMany(Visit, fk("doctorId"));
Visit.belongsTo(Doctor, { as: "doctor", ...fk("doctorId") });
Visit.hasMany(PrescriptionItem, { as: "prescriptions", foreignKey: { name: "visitId", allowNull: false }, onDelete: "CASCADE" });
PrescriptionItem.belongsTo(Visit, { foreignKey: { name: "visitId", allowNull: false }, onDelete: "CASCADE" });
PrescriptionItem.belongsTo(Medicine, { as: "medicine", ...fk("medicineId", true) });

Ward.hasMany(Bed, { as: "beds", foreignKey: { name: "wardId", allowNull: false }, onDelete: "CASCADE" });
Bed.belongsTo(Ward, { as: "ward", foreignKey: { name: "wardId", allowNull: false }, onDelete: "CASCADE" });

Patient.hasMany(Admission, fk("patientId"));
Admission.belongsTo(Patient, { as: "patient", ...fk("patientId") });
Doctor.hasMany(Admission, fk("doctorId", true));
Admission.belongsTo(Doctor, { as: "doctor", ...fk("doctorId", true) });
Bed.hasMany(Admission, fk("bedId"));
Admission.belongsTo(Bed, { as: "bed", ...fk("bedId") });

LabTest.hasMany(LabOrder, fk("labTestId"));
LabOrder.belongsTo(LabTest, { as: "labTest", ...fk("labTestId") });
Patient.hasMany(LabOrder, fk("patientId"));
LabOrder.belongsTo(Patient, { as: "patient", ...fk("patientId") });
Doctor.hasMany(LabOrder, fk("doctorId", true));
LabOrder.belongsTo(Doctor, { as: "doctor", ...fk("doctorId", true) });

Patient.hasMany(Invoice, fk("patientId"));
Invoice.belongsTo(Patient, { as: "patient", ...fk("patientId") });
Invoice.hasMany(InvoiceItem, { as: "items", foreignKey: { name: "invoiceId", allowNull: false }, onDelete: "CASCADE" });
InvoiceItem.belongsTo(Invoice, { foreignKey: { name: "invoiceId", allowNull: false }, onDelete: "CASCADE" });
InvoiceItem.belongsTo(Medicine, { as: "medicine", ...fk("medicineId", true) });
Invoice.hasMany(Payment, { as: "payments", foreignKey: { name: "invoiceId", allowNull: false }, onDelete: "CASCADE" });
Payment.belongsTo(Invoice, { as: "invoice", foreignKey: { name: "invoiceId", allowNull: false }, onDelete: "CASCADE" });

export { sequelize };

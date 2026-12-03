import { Router } from "express";
import crudRouter, { HttpError } from "../utils/crud.js";
import { allow } from "../middleware/auth.js";
import { today } from "../utils/date.js";
import {
  sequelize,
  Department,
  Doctor,
  Staff,
  Patient,
  Appointment,
  Visit,
  PrescriptionItem,
  Ward,
  Bed,
  Admission,
  LabTest,
  LabOrder,
  Invoice,
  InvoiceItem,
  Payment,
  Medicine,
} from "../models/index.js";

const ALL = ["doctor", "reception", "pharmacist", "lab", "accountant"];
const patientInc = { model: Patient, as: "patient", attributes: ["id", "code", "fullname", "phone", "gender"] };
const doctorInc = { model: Doctor, as: "doctor", attributes: ["id", "fullname", "specialization"] };
const deptInc = { model: Department, as: "department", attributes: ["id", "name"] };

const r = Router();

/* ───────────── Departments / Doctors / Staff ───────────── */
r.use("/departments", crudRouter(Department, { read: ALL, search: ["name"], order: [["name", "ASC"]] }));

r.use(
  "/doctors",
  crudRouter(Doctor, {
    read: ALL,
    search: ["fullname", "specialization", "phone"],
    filters: ["departmentId", "isActive"],
    include: [deptInc],
    order: [["fullname", "ASC"]],
  })
);

r.use(
  "/staff",
  crudRouter(Staff, {
    read: ["accountant"],
    write: ["accountant"],
    search: ["fullname", "position", "phone"],
    filters: ["departmentId", "isActive"],
    include: [deptInc],
  })
);

/* ───────────── Patients ───────────── */
const patients = Router();
patients.get("/:id/history", allow(...ALL), async (req, res, next) => {
  try {
    const patient = await Patient.findByPk(req.params.id);
    if (!patient) return res.status(404).json({ message: "بیمار پیدا نشد." });
    const where = { patientId: patient.id };
    const [appointments, visits, admissions, labOrders, invoices] = await Promise.all([
      Appointment.findAll({ where, include: [doctorInc], order: [["date", "DESC"]] }),
      Visit.findAll({
        where,
        include: [doctorInc, { model: PrescriptionItem, as: "prescriptions" }],
        order: [["date", "DESC"]],
      }),
      Admission.findAll({
        where,
        include: [doctorInc, { model: Bed, as: "bed", include: [{ model: Ward, as: "ward" }] }],
        order: [["admissionDate", "DESC"]],
      }),
      LabOrder.findAll({ where, include: [{ model: LabTest, as: "labTest" }], order: [["orderDate", "DESC"]] }),
      Invoice.findAll({ where, order: [["date", "DESC"]] }),
    ]);
    res.json({ patient, appointments, visits, admissions, labOrders, invoices });
  } catch (err) {
    next(err);
  }
});
patients.use(
  crudRouter(Patient, {
    read: ALL,
    write: ["reception", "doctor"],
    search: ["fullname", "code", "phone", "fatherName", "nationalId"],
    filters: ["gender", "bloodGroup"],
    fields: ["fullname", "fatherName", "gender", "dateOfBirth", "phone", "nationalId", "address", "bloodGroup", "allergies", "notes"],
    hooks: {
      afterCreate: (p, req, t) => p.update({ code: `P-${String(p.id).padStart(5, "0")}` }, { transaction: t }),
    },
  })
);
r.use("/patients", patients);

/* ───────────── Appointments ───────────── */
r.use(
  "/appointments",
  crudRouter(Appointment, {
    read: ALL,
    write: ["reception", "doctor"],
    search: ["patient.fullname", "patient.code", "doctor.fullname", "reason"],
    filters: ["status", "doctorId", "patientId", "date"],
    dateField: "date",
    include: [patientInc, doctorInc],
    order: [["date", "DESC"], ["time", "ASC"]],
  })
);

/* ───────────── Visits & prescriptions ───────────── */
const visitInclude = [patientInc, doctorInc, { model: PrescriptionItem, as: "prescriptions" }];
const cleanItems = (items = []) =>
  items
    .filter((i) => i && i.medicineName)
    .map((i) => ({
      medicineName: i.medicineName,
      medicineId: i.medicineId || null,
      dosage: i.dosage || null,
      frequency: i.frequency || null,
      duration: i.duration || null,
      quantity: Number(i.quantity) || 1,
      instructions: i.instructions || null,
    }));
const visitFields = ["patientId", "doctorId", "date", "complaint", "diagnosis", "bloodPressure", "temperature", "pulse", "weight", "notes"];
const pickVisit = (b) => Object.fromEntries(visitFields.filter((k) => b[k] !== undefined).map((k) => [k, b[k] === "" ? null : b[k]]));

const visits = Router();
visits.post("/", allow("doctor"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const visit = await Visit.create({ date: today(), ...pickVisit(req.body) }, { transaction: t });
    const items = cleanItems(req.body.prescriptions).map((i) => ({ ...i, visitId: visit.id }));
    if (items.length) await PrescriptionItem.bulkCreate(items, { transaction: t });
    if (req.body.appointmentId) {
      await Appointment.update({ status: "completed" }, { where: { id: req.body.appointmentId }, transaction: t });
    }
    await t.commit();
    res.status(201).json(await Visit.findByPk(visit.id, { include: visitInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});
visits.put("/:id", allow("doctor"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const visit = await Visit.findByPk(req.params.id, { transaction: t });
    if (!visit) throw new HttpError(404, "ویزیت پیدا نشد.");
    await visit.update(pickVisit(req.body), { transaction: t });
    if (Array.isArray(req.body.prescriptions)) {
      await PrescriptionItem.destroy({ where: { visitId: visit.id }, transaction: t });
      const items = cleanItems(req.body.prescriptions).map((i) => ({ ...i, visitId: visit.id }));
      if (items.length) await PrescriptionItem.bulkCreate(items, { transaction: t });
    }
    await t.commit();
    res.json(await Visit.findByPk(visit.id, { include: visitInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});
visits.use(
  crudRouter(Visit, {
    read: ["reception", "pharmacist"],
    write: ["doctor"],
    search: ["patient.fullname", "patient.code", "doctor.fullname", "diagnosis"],
    filters: ["doctorId", "patientId"],
    dateField: "date",
    include: visitInclude,
    order: [["date", "DESC"], ["id", "DESC"]],
  })
);
r.use("/visits", visits);

/* ───────────── Wards, beds & admissions ───────────── */
r.use(
  "/wards",
  crudRouter(Ward, {
    read: ALL,
    search: ["name"],
    filters: ["type"],
    include: [{ model: Bed, as: "beds" }],
    order: [["name", "ASC"]],
    hooks: {
      afterCreate: async (ward, req, t) => {
        const count = Math.min(parseInt(req.body.bedCount) || 0, 200);
        if (count > 0) {
          const beds = Array.from({ length: count }, (_, i) => ({ wardId: ward.id, number: String(i + 1) }));
          await Bed.bulkCreate(beds, { transaction: t });
        }
      },
    },
  })
);

r.use(
  "/beds",
  crudRouter(Bed, {
    read: ALL,
    filters: ["wardId", "status"],
    include: [{ model: Ward, as: "ward", attributes: ["id", "name", "type", "dailyRate"] }],
    order: [["wardId", "ASC"], ["id", "ASC"]],
    hooks: {
      beforeDelete: (bed) => {
        if (bed.status === "occupied") throw new HttpError(400, "این بستر اشغال است و حذف نمی‌شود.");
      },
    },
  })
);

const admissionInclude = [
  patientInc,
  doctorInc,
  { model: Bed, as: "bed", include: [{ model: Ward, as: "ward", attributes: ["id", "name", "dailyRate"] }] },
];
const admissions = Router();
admissions.post("/", allow("reception", "doctor"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { patientId, doctorId, bedId, admissionDate, reason, diagnosis } = req.body;
    const bed = await Bed.findByPk(bedId, { transaction: t, lock: t.LOCK?.UPDATE });
    if (!bed) throw new HttpError(400, "بستر انتخاب نشده یا وجود ندارد.");
    if (bed.status !== "available") throw new HttpError(400, "این بستر خالی نیست.");
    const open = await Admission.findOne({ where: { patientId, status: "admitted" }, transaction: t });
    if (open) throw new HttpError(400, "این بیمار هم‌اکنون بستری است.");

    const adm = await Admission.create(
      { patientId, doctorId: doctorId || null, bedId, admissionDate: admissionDate || today(), reason, diagnosis },
      { transaction: t }
    );
    await bed.update({ status: "occupied" }, { transaction: t });
    await t.commit();
    res.status(201).json(await Admission.findByPk(adm.id, { include: admissionInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});
admissions.patch("/:id/discharge", allow("reception", "doctor"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const adm = await Admission.findByPk(req.params.id, { transaction: t });
    if (!adm) throw new HttpError(404, "پذیرش پیدا نشد.");
    if (adm.status === "discharged") throw new HttpError(400, "این بیمار قبلاً ترخیص شده است.");
    await adm.update(
      { status: "discharged", dischargeDate: req.body.dischargeDate || today(), dischargeNotes: req.body.dischargeNotes || null },
      { transaction: t }
    );
    await Bed.update({ status: "available" }, { where: { id: adm.bedId }, transaction: t });
    await t.commit();
    res.json(await Admission.findByPk(adm.id, { include: admissionInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});
admissions.use(
  crudRouter(Admission, {
    read: ALL,
    write: ["reception", "doctor"],
    search: ["patient.fullname", "patient.code", "doctor.fullname"],
    filters: ["status", "patientId", "doctorId"],
    dateField: "admissionDate",
    include: admissionInclude,
    fields: ["doctorId", "admissionDate", "reason", "diagnosis", "dischargeNotes"],
    hooks: {
      beforeDelete: async (adm, req, t) => {
        if (adm.status === "admitted") {
          await Bed.update({ status: "available" }, { where: { id: adm.bedId }, transaction: t });
        }
      },
    },
  })
);
r.use("/admissions", admissions);

/* ───────────── Laboratory ───────────── */
r.use(
  "/lab-tests",
  crudRouter(LabTest, {
    read: ALL,
    write: ["lab"],
    search: ["name", "category"],
    filters: ["category"],
    order: [["name", "ASC"]],
  })
);

const labInclude = [patientInc, doctorInc, { model: LabTest, as: "labTest" }];
const labOrders = Router();
labOrders.patch("/:id/result", allow("lab"), async (req, res, next) => {
  try {
    const order = await LabOrder.findByPk(req.params.id);
    if (!order) return res.status(404).json({ message: "درخواست پیدا نشد." });
    await order.update({
      result: req.body.result,
      remarks: req.body.remarks || null,
      resultDate: req.body.resultDate || today(),
      status: "completed",
    });
    res.json(await LabOrder.findByPk(order.id, { include: labInclude }));
  } catch (err) {
    next(err);
  }
});
labOrders.use(
  crudRouter(LabOrder, {
    read: ALL,
    write: ["lab", "doctor", "reception"],
    search: ["patient.fullname", "patient.code", "labTest.name"],
    filters: ["status", "patientId", "labTestId", "doctorId"],
    dateField: "orderDate",
    include: labInclude,
    fields: ["patientId", "doctorId", "labTestId", "orderDate", "status", "result", "resultDate", "remarks"],
  })
);
r.use("/lab-orders", labOrders);

/* ───────────── Pharmacy ───────────── */
const medicines = Router();
medicines.patch("/:id/stock", allow("pharmacist"), async (req, res, next) => {
  try {
    const med = await Medicine.findByPk(req.params.id);
    if (!med) return res.status(404).json({ message: "دوا پیدا نشد." });
    const change = parseInt(req.body.change);
    if (!change) return res.status(400).json({ message: "مقدار تغییر را وارد کنید." });
    if (med.quantity + change < 0) return res.status(400).json({ message: "موجودی کافی نیست." });
    await med.update({ quantity: med.quantity + change });
    res.json(med);
  } catch (err) {
    next(err);
  }
});
medicines.use(
  crudRouter(Medicine, {
    read: ALL,
    write: ["pharmacist"],
    search: ["name", "genericName", "category", "batchNo"],
    filters: ["category", "form"],
    order: [["name", "ASC"]],
  })
);
r.use("/medicines", medicines);

/* ───────────── Billing ───────────── */
const invoiceInclude = [
  { model: Patient, as: "patient", attributes: ["id", "code", "fullname", "phone", "gender", "address"] },
  { model: InvoiceItem, as: "items" },
  { model: Payment, as: "payments" },
];
const round = (n) => Math.round(Number(n) * 100) / 100;
const statusFor = (total, paid) => (paid <= 0 ? "unpaid" : paid >= total ? "paid" : "partial");

const invoices = Router();
invoices.post("/", allow("reception", "accountant", "pharmacist"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { patientId, date, notes, method } = req.body;
    const items = (req.body.items || []).filter((i) => i && i.description);
    if (!patientId) throw new HttpError(400, "بیمار را انتخاب کنید.");
    if (!items.length) throw new HttpError(400, "حداقل یک قلم به صورتحساب اضافه کنید.");

    const rows = [];
    for (const i of items) {
      const quantity = Math.max(parseInt(i.quantity) || 1, 1);
      const unitPrice = round(i.unitPrice || 0);
      if (i.type === "medicine" && i.medicineId) {
        const med = await Medicine.findByPk(i.medicineId, { transaction: t });
        if (!med) throw new HttpError(400, "دوای انتخاب‌شده وجود ندارد.");
        if (med.quantity < quantity) throw new HttpError(400, `موجودی «${med.name}» کافی نیست (موجود: ${med.quantity}).`);
        await med.update({ quantity: med.quantity - quantity }, { transaction: t });
      }
      rows.push({
        type: i.type || "other",
        description: i.description,
        medicineId: i.type === "medicine" ? i.medicineId || null : null,
        quantity,
        unitPrice,
        amount: round(quantity * unitPrice),
      });
    }
    const subtotal = round(rows.reduce((s, i) => s + i.amount, 0));
    const discount = Math.min(round(req.body.discount || 0), subtotal);
    const total = round(subtotal - discount);
    const paid = Math.min(round(req.body.paid || 0), total);

    const invoice = await Invoice.create(
      { patientId, date: date || today(), notes, subtotal, discount, total, paid, remaining: round(total - paid), status: statusFor(total, paid) },
      { transaction: t }
    );
    await invoice.update({ number: `INV-${String(invoice.id).padStart(6, "0")}` }, { transaction: t });
    await InvoiceItem.bulkCreate(rows.map((i) => ({ ...i, invoiceId: invoice.id })), { transaction: t });
    if (paid > 0) {
      await Payment.create({ invoiceId: invoice.id, amount: paid, date: invoice.date, method: method || "cash" }, { transaction: t });
    }
    await t.commit();
    res.status(201).json(await Invoice.findByPk(invoice.id, { include: invoiceInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});

invoices.post("/:id/payments", allow("reception", "accountant", "pharmacist"), async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const invoice = await Invoice.findByPk(req.params.id, { transaction: t });
    if (!invoice) throw new HttpError(404, "صورتحساب پیدا نشد.");
    const amount = round(req.body.amount);
    const remaining = round(invoice.remaining);
    if (!(amount > 0)) throw new HttpError(400, "مبلغ پرداخت را وارد کنید.");
    if (amount > remaining) throw new HttpError(400, `مبلغ بیشتر از باقی‌مانده (${remaining}) است.`);

    await Payment.create(
      { invoiceId: invoice.id, amount, date: req.body.date || today(), method: req.body.method || "cash", note: req.body.note },
      { transaction: t }
    );
    const paid = round(Number(invoice.paid) + amount);
    const total = Number(invoice.total);
    await invoice.update({ paid, remaining: round(total - paid), status: statusFor(total, paid) }, { transaction: t });
    await t.commit();
    res.json(await Invoice.findByPk(invoice.id, { include: invoiceInclude }));
  } catch (err) {
    await t.rollback();
    next(err);
  }
});

invoices.use(
  crudRouter(Invoice, {
    read: ["reception", "accountant", "pharmacist"],
    write: ["accountant"],
    search: ["number", "patient.fullname", "patient.code"],
    filters: ["status", "patientId"],
    dateField: "date",
    include: [{ model: Patient, as: "patient", attributes: ["id", "code", "fullname", "phone"] }],
    detailInclude: invoiceInclude,
    fields: ["notes"],
    hooks: {
      // Deleting an invoice returns sold medicines to stock.
      beforeDelete: async (invoice, req, t) => {
        const items = await InvoiceItem.findAll({ where: { invoiceId: invoice.id, type: "medicine" }, transaction: t });
        for (const i of items) {
          if (i.medicineId) await Medicine.increment("quantity", { by: i.quantity, where: { id: i.medicineId }, transaction: t });
        }
      },
    },
  })
);
r.use("/invoices", invoices);

r.use(
  "/payments",
  crudRouter(Payment, {
    read: ["accountant"],
    search: ["invoice.number"],
    filters: ["method", "invoiceId"],
    dateField: "date",
    include: [{ model: Invoice, as: "invoice", attributes: ["id", "number"], include: [{ model: Patient, as: "patient", attributes: ["id", "fullname"] }] }],
    order: [["date", "DESC"], ["id", "DESC"]],
    readOnly: true, // payments are only created through invoices
  })
);

export default r;

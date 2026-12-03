import { Router } from "express";
import { Op } from "sequelize";
import crudRouter from "../utils/crud.js";
import { allow } from "../middleware/auth.js";
import {
  Expense,
  Payment,
  Invoice,
  Patient,
  Doctor,
  Appointment,
  Admission,
  Bed,
  Medicine,
  LabOrder,
  InvoiceItem,
  Department,
} from "../models/index.js";

const r = Router();
import { isoDate as iso } from "../utils/date.js";

const num = (v) => Number(v || 0);

r.use(
  "/expenses",
  crudRouter(Expense, {
    read: ["accountant"],
    write: ["accountant"],
    search: ["title", "paidTo"],
    filters: ["category"],
    dateField: "date",
    order: [["date", "DESC"], ["id", "DESC"]],
  })
);

/** Dashboard numbers. Everyone signed in can see the operational part; money only for admin/accountant. */
r.get("/reports/summary", async (req, res, next) => {
  try {
    const now = new Date();
    const today = iso(now);
    const monthStart = iso(new Date(now.getFullYear(), now.getMonth(), 1));
    const yearAgo = iso(new Date(now.getFullYear(), now.getMonth() - 11, 1));

    const [
      patients,
      doctors,
      todayAppointments,
      admitted,
      bedsTotal,
      bedsFree,
      pendingLabs,
      lowStock,
      expiringSoon,
      apptByStatus,
      upcoming,
    ] = await Promise.all([
      Patient.count(),
      Doctor.count({ where: { isActive: true } }),
      Appointment.count({ where: { date: today } }),
      Admission.count({ where: { status: "admitted" } }),
      Bed.count(),
      Bed.count({ where: { status: "available" } }),
      LabOrder.count({ where: { status: "pending" } }),
      Medicine.findAll({
        where: { quantity: { [Op.lte]: Medicine.sequelize.col("reorderLevel") } },
        attributes: ["id", "name", "quantity", "reorderLevel"],
        order: [["quantity", "ASC"]],
        limit: 8,
      }),
      Medicine.count({
        where: { expiryDate: { [Op.between]: [today, iso(new Date(Date.now() + 90 * 864e5))] } },
      }),
      Appointment.findAll({
        attributes: ["status", [Appointment.sequelize.fn("COUNT", Appointment.sequelize.col("id")), "count"]],
        where: { date: { [Op.gte]: monthStart } },
        group: ["status"],
        raw: true,
      }),
      Appointment.findAll({
        where: { date: { [Op.gte]: today }, status: "scheduled" },
        include: [
          { model: Patient, as: "patient", attributes: ["id", "fullname", "code"] },
          { model: Doctor, as: "doctor", attributes: ["id", "fullname"] },
        ],
        order: [["date", "ASC"], ["time", "ASC"]],
        limit: 6,
      }),
    ]);

    const result = {
      counts: { patients, doctors, todayAppointments, admitted, bedsTotal, bedsFree, pendingLabs, expiringSoon },
      lowStock,
      appointmentsByStatus: apptByStatus.map((a) => ({ status: a.status, count: num(a.count) })),
      upcoming,
    };

    if (["admin", "accountant"].includes(req.user.role)) {
      const [payments, expenses, receivable] = await Promise.all([
        Payment.findAll({ where: { date: { [Op.gte]: yearAgo } }, attributes: ["date", "amount"], raw: true }),
        Expense.findAll({ where: { date: { [Op.gte]: yearAgo } }, attributes: ["date", "amount"], raw: true }),
        Invoice.sum("remaining"),
      ]);
      const months = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({ key: iso(d).slice(0, 7), income: 0, expense: 0 });
      }
      const byKey = Object.fromEntries(months.map((m) => [m.key, m]));
      payments.forEach((p) => byKey[String(p.date).slice(0, 7)] && (byKey[String(p.date).slice(0, 7)].income += num(p.amount)));
      expenses.forEach((e) => byKey[String(e.date).slice(0, 7)] && (byKey[String(e.date).slice(0, 7)].expense += num(e.amount)));

      const sumWhere = (rows, from) => rows.filter((x) => String(x.date) >= from).reduce((s, x) => s + num(x.amount), 0);
      result.finance = {
        incomeToday: sumWhere(payments, today),
        incomeMonth: sumWhere(payments, monthStart),
        expenseMonth: sumWhere(expenses, monthStart),
        receivable: num(receivable),
        monthly: months,
      };
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/** Income/expense report for a date range. */
r.get("/reports/financial", allow("accountant"), async (req, res, next) => {
  try {
    const now = new Date();
    const from = req.query.from || iso(new Date(now.getFullYear(), now.getMonth(), 1));
    const to = req.query.to || iso(now);
    const range = { [Op.between]: [from, to] };

    const [payments, expenses, invoices] = await Promise.all([
      Payment.findAll({ where: { date: range }, attributes: ["amount", "method", "date"], raw: true }),
      Expense.findAll({ where: { date: range }, attributes: ["amount", "category"], raw: true }),
      Invoice.findAll({
        where: { date: range },
        attributes: ["id", "total", "discount", "paid", "remaining"],
        include: [{ model: InvoiceItem, as: "items", attributes: ["type", "amount"] }],
      }),
    ]);

    const group = (rows, key) =>
      Object.entries(
        rows.reduce((acc, r0) => {
          acc[r0[key]] = (acc[r0[key]] || 0) + num(r0.amount);
          return acc;
        }, {})
      ).map(([k, amount]) => ({ [key]: k, amount }));

    const items = invoices.flatMap((i) => i.items.map((x) => x.get({ plain: true })));
    const income = payments.reduce((s, p) => s + num(p.amount), 0);
    const expense = expenses.reduce((s, e) => s + num(e.amount), 0);

    // daily series
    const daily = {};
    payments.forEach((p) => {
      daily[p.date] = daily[p.date] || { date: p.date, income: 0 };
      daily[p.date].income += num(p.amount);
    });

    res.json({
      from,
      to,
      income,
      expense,
      net: income - expense,
      invoices: {
        count: invoices.length,
        billed: invoices.reduce((s, i) => s + num(i.total), 0),
        discount: invoices.reduce((s, i) => s + num(i.discount), 0),
        outstanding: invoices.reduce((s, i) => s + num(i.remaining), 0),
      },
      incomeByMethod: group(payments, "method"),
      revenueByService: group(items, "type"),
      expenseByCategory: group(expenses, "category"),
      daily: Object.values(daily).sort((a, b) => (a.date < b.date ? -1 : 1)),
    });
  } catch (err) {
    next(err);
  }
});

/** Patients per department (via doctors' appointments) – small helper for reports. */
r.get("/reports/departments", allow("accountant", "doctor", "reception"), async (req, res, next) => {
  try {
    const depts = await Department.findAll({ include: [{ model: Doctor, attributes: ["id"] }] });
    const result = [];
    for (const d of depts) {
      const ids = d.Doctors.map((x) => x.id);
      const count = ids.length ? await Appointment.count({ where: { doctorId: ids } }) : 0;
      result.push({ department: d.name, appointments: count, doctors: ids.length });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default r;

/**
 * Fills an empty database with starter data (departments, doctors, wards & beds,
 * lab tests, medicines, a few patients) and a default admin account.
 *
 *   npm run seed
 *
 * Default admin: admin@watan.af / admin123  ← change it after the first login.
 */
import bcrypt from "bcryptjs";
import {
  sequelize,
  User,
  Department,
  Doctor,
  Ward,
  Bed,
  LabTest,
  Medicine,
  Patient,
  Appointment,
} from "../models/index.js";

import { isoDate } from "../utils/date.js";

const iso = (offsetDays = 0) => isoDate(new Date(Date.now() + offsetDays * 864e5));

try {
  await sequelize.authenticate();
  await sequelize.sync();

  if (!(await User.count())) {
    await User.create({
      fullname: "مدیر سیستم",
      email: "admin@watan.af",
      password: await bcrypt.hash("admin123", 10),
      role: "admin",
    });
    console.log("👤 Admin created: admin@watan.af / admin123");
  }

  if (await Department.count()) {
    console.log("ℹ️  Data already exists – skipping starter data.");
  } else {
    const depts = await Department.bulkCreate(
      [
        { name: "داخله", description: "امراض داخلی" },
        { name: "اطفال", description: "امراض اطفال و نوزادان" },
        { name: "نسایی و ولادی", description: "زنان و زایمان" },
        { name: "جراحی عمومی", description: "عملیات‌های جراحی" },
        { name: "عاجل", description: "بخش عاجل ۲۴ ساعته" },
        { name: "دندان", description: "دندان‌پزشکی" },
      ],
      { returning: true }
    );
    const d = Object.fromEntries(depts.map((x) => [x.name, x.id]));

    const doctors = await Doctor.bulkCreate(
      [
        { fullname: "داکتر احمد رحیمی", specialization: "متخصص داخله", departmentId: d["داخله"], fee: 300, phone: "0700000001", schedule: "شنبه تا چهارشنبه ۸-۱۲" },
        { fullname: "داکتر مریم کریمی", specialization: "متخصص اطفال", departmentId: d["اطفال"], fee: 250, phone: "0700000002", schedule: "همه روزه ۸-۲" },
        { fullname: "داکتر فریبا نوری", specialization: "متخصص نسایی و ولادی", departmentId: d["نسایی و ولادی"], fee: 350, phone: "0700000003" },
        { fullname: "داکتر جاوید حسینی", specialization: "جراح عمومی", departmentId: d["جراحی عمومی"], fee: 400, phone: "0700000004" },
        { fullname: "داکتر سجاد عزیزی", specialization: "طب عاجل", departmentId: d["عاجل"], fee: 200, phone: "0700000005" },
      ],
      { returning: true }
    );

    const wards = [
      { name: "سالون عمومی مردانه", type: "general", dailyRate: 500, floor: "اول", beds: 10 },
      { name: "سالون عمومی زنانه", type: "general", dailyRate: 500, floor: "اول", beds: 10 },
      { name: "اطاق خصوصی", type: "private", dailyRate: 1500, floor: "دوم", beds: 4 },
      { name: "ICU", type: "icu", dailyRate: 3000, floor: "دوم", beds: 4 },
      { name: "ولادی", type: "maternity", dailyRate: 800, floor: "سوم", beds: 6 },
    ];
    for (const w of wards) {
      const ward = await Ward.create(w);
      await Bed.bulkCreate(Array.from({ length: w.beds }, (_, i) => ({ wardId: ward.id, number: String(i + 1) })));
    }

    await LabTest.bulkCreate([
      { name: "CBC (شمارش کامل خون)", category: "هماتولوژی", price: 250, normalRange: "—" },
      { name: "قند خون ناشتا (FBS)", category: "بیوشیمی", price: 100, normalRange: "70-100", unit: "mg/dL" },
      { name: "HbA1c", category: "بیوشیمی", price: 400, normalRange: "< 5.7", unit: "%" },
      { name: "کریاتینین", category: "بیوشیمی", price: 150, normalRange: "0.6-1.2", unit: "mg/dL" },
      { name: "کلسترول تام", category: "بیوشیمی", price: 150, normalRange: "< 200", unit: "mg/dL" },
      { name: "معاینه ادرار (Urine R/E)", category: "میکروبیولوژی", price: 100 },
      { name: "تست ملاریا", category: "پارازیتولوژی", price: 120 },
      { name: "تست تایفوئید (Widal)", category: "سرولوژی", price: 150 },
      { name: "گروپ خون", category: "هماتولوژی", price: 80 },
      { name: "HBsAg", category: "سرولوژی", price: 200 },
    ]);

    await Medicine.bulkCreate([
      { name: "Paracetamol 500mg", genericName: "Paracetamol", category: "مسکن", form: "tablet", quantity: 500, reorderLevel: 100, purchasePrice: 2, salePrice: 3, expiryDate: iso(400) },
      { name: "Amoxicillin 500mg", genericName: "Amoxicillin", category: "انتی‌بیوتیک", form: "capsule", quantity: 300, reorderLevel: 50, purchasePrice: 5, salePrice: 8, expiryDate: iso(300) },
      { name: "Ibuprofen 400mg", genericName: "Ibuprofen", category: "مسکن", form: "tablet", quantity: 200, reorderLevel: 50, purchasePrice: 3, salePrice: 5, expiryDate: iso(500) },
      { name: "ORS", genericName: "Oral Rehydration Salts", category: "مایعات", form: "sachet", quantity: 40, reorderLevel: 50, purchasePrice: 10, salePrice: 15, expiryDate: iso(60) },
      { name: "Metformin 500mg", genericName: "Metformin", category: "دیابت", form: "tablet", quantity: 250, reorderLevel: 60, purchasePrice: 4, salePrice: 6, expiryDate: iso(600) },
      { name: "Normal Saline 500ml", genericName: "NaCl 0.9%", category: "مایعات", form: "infusion", quantity: 8, reorderLevel: 20, purchasePrice: 60, salePrice: 90, expiryDate: iso(700) },
      { name: "Omeprazole 20mg", genericName: "Omeprazole", category: "معده", form: "capsule", quantity: 150, reorderLevel: 40, purchasePrice: 4, salePrice: 7, expiryDate: iso(45) },
    ]);

    const patients = [];
    const people = [
      ["محمد علیزاده", "male", "احمد"],
      ["فاطمه حسینی", "female", "رضا"],
      ["عبدالله کریمی", "male", "محمود"],
      ["زهرا رحمانی", "female", "حسن"],
      ["حمید نظری", "male", "یوسف"],
    ];
    for (const [i, [fullname, gender, fatherName]] of people.entries()) {
      const p = await Patient.create({
        fullname,
        gender,
        fatherName,
        phone: `079${String(1000000 + i * 1371).slice(0, 7)}`,
        dateOfBirth: `19${80 + i * 3}-0${(i % 9) + 1}-15`,
        address: "کابل",
        bloodGroup: ["A+", "O+", "B+", "AB+", "O-"][i],
      });
      await p.update({ code: `P-${String(p.id).padStart(5, "0")}` });
      patients.push(p);
    }

    await Appointment.bulkCreate([
      { patientId: patients[0].id, doctorId: doctors[0].id, date: iso(0), time: "09:00", reason: "سردردی و تب" },
      { patientId: patients[1].id, doctorId: doctors[2].id, date: iso(0), time: "10:30", reason: "معاینه دوره‌ای" },
      { patientId: patients[2].id, doctorId: doctors[3].id, date: iso(1), time: "11:00", reason: "مشوره جراحی" },
      { patientId: patients[3].id, doctorId: doctors[1].id, date: iso(2), time: "08:30", reason: "واکسین طفل" },
    ]);
    console.log("🌱 Starter data created.");
  }
} catch (err) {
  console.error("❌ Seed failed:", err.message);
  process.exitCode = 1;
} finally {
  await sequelize.close();
}

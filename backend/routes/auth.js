import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { Op } from "sequelize";
import { User, ROLES } from "../models/index.js";
import { authenticate, allow, JWT_SECRET } from "../middleware/auth.js";

const router = Router();

const publicUser = (u) => ({
  id: u.id,
  fullname: u.fullname,
  email: u.email,
  role: u.role,
  isActive: u.isActive,
  createdAt: u.createdAt,
});

/* ───────────── Public ───────────── */

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "ایمیل و رمز عبور الزامی است." });

    const user = await User.scope("withSecrets").findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "ایمیل یا رمز عبور نادرست است." });
    }
    if (!user.isActive) return res.status(403).json({ message: "حساب شما غیرفعال شده است." });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || "1d",
    });
    res.json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post("/forgot-password", async (req, res, next) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const user = await User.findOne({ where: { email } });
    // Same answer whether or not the email exists, so accounts can't be discovered.
    const reply = { message: "اگر این ایمیل ثبت شده باشد، لینک بازیابی ارسال شد." };
    if (!user) return res.json(reply);

    if (!process.env.EMAIL || !process.env.EMAIL_PASSWORD) {
      return res.status(500).json({ message: "تنظیمات ایمیل سرور کامل نیست." });
    }

    const token = crypto.randomBytes(32).toString("hex");
    await user.update({ resetToken: token, resetExpires: new Date(Date.now() + 60 * 60 * 1000) });

    const link = `${process.env.FRONT_URL}/reset-password/${token}`;
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.EMAIL, pass: process.env.EMAIL_PASSWORD },
    });
    await transporter.sendMail({
      from: process.env.EMAIL,
      to: user.email,
      subject: "بازیابی رمز عبور - شفاخانه وطن",
      html: `<div dir="rtl"><p>برای تعیین رمز عبور جدید <a href="${link}">اینجا کلیک کنید</a>.</p><p>این لینک تا یک ساعت معتبر است.</p></div>`,
    });
    res.json(reply);
  } catch (err) {
    next(err);
  }
});

router.post("/reset-password/:token", async (req, res, next) => {
  try {
    const { password } = req.body;
    if (!password || password.length < 6) {
      return res.status(400).json({ message: "رمز عبور باید حداقل ۶ حرف باشد." });
    }
    const user = await User.scope("withSecrets").findOne({
      where: { resetToken: req.params.token, resetExpires: { [Op.gt]: new Date() } },
    });
    if (!user) return res.status(400).json({ message: "لینک نامعتبر یا منقضی شده است." });

    await user.update({
      password: await bcrypt.hash(password, 10),
      resetToken: null,
      resetExpires: null,
    });
    res.json({ message: "رمز عبور با موفقیت تغییر کرد." });
  } catch (err) {
    next(err);
  }
});

/* ───────────── Signed-in user ───────────── */

router.get("/me", authenticate, (req, res) => res.json(publicUser(req.user)));

router.patch("/me", authenticate, async (req, res, next) => {
  try {
    const { fullname, email, currentPassword, newPassword } = req.body;
    const user = await User.scope("withSecrets").findByPk(req.user.id);
    if (!currentPassword || !(await bcrypt.compare(currentPassword, user.password))) {
      return res.status(400).json({ message: "رمز عبور فعلی نادرست است." });
    }
    const data = {};
    if (fullname) data.fullname = fullname;
    if (email) data.email = email.trim().toLowerCase();
    if (newPassword) {
      if (newPassword.length < 6) return res.status(400).json({ message: "رمز عبور جدید باید حداقل ۶ حرف باشد." });
      data.password = await bcrypt.hash(newPassword, 10);
    }
    await user.update(data);
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

/* ───────────── User management (admin) ───────────── */

router.get("/users", authenticate, allow(), async (req, res, next) => {
  try {
    const users = await User.findAll({ order: [["id", "ASC"]] });
    res.json({ data: users.map(publicUser) });
  } catch (err) {
    next(err);
  }
});

router.post("/users", authenticate, allow(), async (req, res, next) => {
  try {
    const { fullname, email, password, role } = req.body;
    if (!fullname || !email || !password) {
      return res.status(400).json({ message: "نام، ایمیل و رمز عبور الزامی است." });
    }
    if (password.length < 6) return res.status(400).json({ message: "رمز عبور باید حداقل ۶ حرف باشد." });
    if (role && !ROLES.includes(role)) return res.status(400).json({ message: "نقش نامعتبر است." });

    const normalized = email.trim().toLowerCase();
    if (await User.findOne({ where: { email: normalized } })) {
      return res.status(400).json({ message: "این ایمیل قبلاً ثبت شده است." });
    }
    const user = await User.create({
      fullname,
      email: normalized,
      password: await bcrypt.hash(password, 10),
      role: role || "reception",
    });
    res.status(201).json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

router.patch("/users/:id", authenticate, allow(), async (req, res, next) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "کاربر پیدا نشد." });

    const { fullname, email, role, isActive, password } = req.body;
    if (user.id === req.user.id && (isActive === false || (role && role !== "admin"))) {
      return res.status(400).json({ message: "نمی‌توانید حساب یا نقش خودتان را غیرفعال/تغییر دهید." });
    }
    const data = {};
    if (fullname) data.fullname = fullname;
    if (email) data.email = email.trim().toLowerCase();
    if (role) {
      if (!ROLES.includes(role)) return res.status(400).json({ message: "نقش نامعتبر است." });
      data.role = role;
    }
    if (typeof isActive === "boolean") data.isActive = isActive;
    if (password) {
      if (password.length < 6) return res.status(400).json({ message: "رمز عبور باید حداقل ۶ حرف باشد." });
      data.password = await bcrypt.hash(password, 10);
    }
    await user.update(data);
    res.json(publicUser(user));
  } catch (err) {
    next(err);
  }
});

export default router;

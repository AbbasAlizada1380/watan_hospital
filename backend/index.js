import "dotenv/config";
import express from "express";
import cors from "cors";
import { sequelize } from "./models/index.js";
import { authenticate } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import clinicalRoutes from "./routes/clinical.js";
import financeRoutes from "./routes/finance.js";

const app = express();
const PORT = Number(process.env.PORT) || 8038;

const allowedOrigins = (process.env.FRONT_URL || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) =>
      !origin || allowedOrigins.includes(origin) ? cb(null, true) : cb(new Error("CORS: origin not allowed")),
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Public auth routes + user management (protected inside)
app.use("/api/auth", authRoutes);

// Everything else needs a signed-in user
app.use("/api", authenticate, clinicalRoutes, financeRoutes);

app.use("/api", (req, res) => res.status(404).json({ message: "مسیر پیدا نشد." }));

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.message?.startsWith("CORS")) return res.status(403).json({ message: err.message });
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.name === "SequelizeValidationError" || err.name === "SequelizeUniqueConstraintError") {
    const unique = err.name === "SequelizeUniqueConstraintError";
    return res.status(400).json({
      message: unique ? "این مقدار قبلاً ثبت شده است." : "اطلاعات وارد شده معتبر نیست.",
      errors: err.errors?.map((e) => ({ field: e.path, message: e.message })),
    });
  }
  if (err.name === "SequelizeForeignKeyConstraintError") {
    return res.status(400).json({ message: "این رکورد به اطلاعات دیگری وصل است و قابل حذف/ثبت نیست." });
  }
  if (err.name === "SequelizeDatabaseError") {
    console.error(err);
    return res.status(400).json({ message: "اطلاعات ارسال‌شده معتبر نیست." });
  }
  console.error(err);
  res.status(500).json({ message: "خطای داخلی سرور." });
});

const start = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: process.env.DB_ALTER === "true" });
    console.log("✅ Database connected");
    app.listen(PORT, () => console.log(`✅ Watan Hospital API running on http://localhost:${PORT}`));
  } catch (err) {
    console.error("❌ Unable to start:", err.message);
    process.exit(1);
  }
};

start();

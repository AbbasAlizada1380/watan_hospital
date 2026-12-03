import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

export const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret";

/** Verifies the Bearer token and loads the (active) user into req.user. */
export const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : header;
    if (!token) return res.status(401).json({ message: "لطفاً وارد سیستم شوید." });

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return res.status(401).json({ message: "نشست شما منقضی شده است. دوباره وارد شوید." });
    }

    const user = await User.findByPk(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: "حساب کاربری غیرفعال است." });
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/** Allows the request only for the given roles. Admin is always allowed. */
export const allow = (...roles) => (req, res, next) => {
  if (req.user?.role === "admin" || roles.includes(req.user?.role)) return next();
  return res.status(403).json({ message: "شما اجازه انجام این کار را ندارید." });
};

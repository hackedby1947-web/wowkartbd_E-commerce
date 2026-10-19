// adminMiddleware.js
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { adminSecret, accessSecret } from "../config/secrets.js";

const bearer = (req) =>
  req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null;

// token valid admin এর হলে admin return করে, না হলে null
const verifyAdmin = async (token) => {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, adminSecret());
    const admin = await Admin.findById(decoded.id).select("-password");
    // password বদলানোর আগের token হলে বাতিল
    if (admin?.passwordChangedAt && decoded.iat * 1000 < admin.passwordChangedAt.getTime()) return null;
    return admin;
  } catch {
    return null;
  }
};

// 🔒 শুধু admin
export const protectAdmin = async (req, res, next) => {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: "Unauthorized" });
  const admin = await verifyAdmin(token);
  if (!admin) return res.status(403).json({ message: "Not an admin" });
  req.admin = admin;
  next();
};

// Admin হলে req.admin সেট করে, না হলেও চলতে দেয় (public route এ admin কে বেশি data দেওয়ার জন্য)
export const optionalAdmin = async (req, res, next) => {
  const admin = await verifyAdmin(bearer(req));
  if (admin) req.admin = admin;
  next();
};

// Admin অথবা logged-in customer — দুজনের যেকোনো একজন (live chat এর জন্য)
export const protectAdminOrUser = async (req, res, next) => {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  const admin = await verifyAdmin(token);
  if (admin) {
    req.admin = admin;
    return next();
  }
  try {
    const decoded = jwt.verify(token, accessSecret());
    if (decoded.id && /^[0-9a-fA-F]{24}$/.test(decoded.id)) {
      req.user = { id: decoded.id };
      return next();
    }
  } catch {
    /* invalid */
  }
  return res.status(401).json({ message: "Unauthorized" });
};

// প্রথম admin বানানোর সময় কোনো admin থাকে না — তখন খোলা, এরপর শুধু admin ই নতুন admin বানাতে পারবে
export const allowFirstAdminOrProtect = async (req, res, next) => {
  const count = await Admin.estimatedDocumentCount();
  if (count === 0) return next();
  return protectAdmin(req, res, next);
};

// Login থাকলে চিনে নেয় (admin হলে req.admin, customer হলে req.user), না থাকলেও চলতে দেয়
export const optionalAuth = async (req, res, next) => {
  const token = bearer(req);
  if (!token) return next();
  const admin = await verifyAdmin(token);
  if (admin) {
    req.admin = admin;
    return next();
  }
  try {
    const decoded = jwt.verify(token, accessSecret());
    if (decoded.id && /^[0-9a-fA-F]{24}$/.test(decoded.id)) req.user = { id: decoded.id };
  } catch {
    req.authExpired = true; // token ছিল কিন্তু মেয়াদ শেষ/ভুল
  }
  next();
};

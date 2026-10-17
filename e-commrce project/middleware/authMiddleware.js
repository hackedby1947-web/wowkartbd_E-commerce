import jwt from "jsonwebtoken";
import { accessSecret } from "../config/secrets.js";

const bearer = (req) =>
  req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.split(" ")[1] : null;

// Customer login লাগবে
export const protect = (req, res, next) => {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, accessSecret());

    if (!decoded.id || !/^[0-9a-fA-F]{24}$/.test(decoded.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    req.user = { id: decoded.id };
    next();
  } catch {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

export default protect;

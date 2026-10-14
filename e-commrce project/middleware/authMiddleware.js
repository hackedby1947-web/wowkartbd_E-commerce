import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET || "ACCESS_SECRET");

    if (!decoded.id || !/^[0-9a-fA-F]{24}$/.test(decoded.id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    req.user = { id: decoded.id };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Unauthorized" });
  }
};

// export const protect = (req, res, next) => {
//   const token = req.cookies.token;

//   if (!token) return res.status(401).json({ message: "Unauthorized" });

//   try {
//     const decoded = jwt.verify(token, "SECRET_KEY");

//     // MongoDB compatible 24-char hex string check
//     if (!decoded.id || !/^[0-9a-fA-F]{24}$/.test(decoded.id)) {
//       return res.status(400).json({ message: "Invalid user ID" });
//     }

//     req.user = { id: decoded.id };
//     next();
//   } catch (err) {
//     return res.status(401).json({ message: "Unauthorized" });
//   }
// };

export default protect;
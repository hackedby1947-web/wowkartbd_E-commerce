// import User from "../models/User.js";
// import bcrypt from "bcryptjs";
// import jwt from "jsonwebtoken";

// // 📌 Register
// export const registerUser = async (req, res) => {
//   try {
//     const { name, mobile, password } = req.body;

//     // check existing user
//     const existingUser = await User.findOne({ mobile });
//     if (existingUser) {
//       return res.status(400).json({ message: "User already exists" });
//     }

//     // hash password
//     const hashedPassword = await bcrypt.hash(password, 10);

//     const user = await User.create({
//       name,
//       mobile,
//       password: hashedPassword,
//     });

//         // ✅ 🔥 ADD TOKEN + COOKIE
//     const token = jwt.sign(
//       { id: user._id },
//       "SECRET_KEY",
//       { expiresIn: "7d" }
//     );

// //    res.cookie("token", token, {
// //   httpOnly: true,
// //   secure: false,
// //   sameSite: "lax", // 🔹 lax দিলে cookie cross-origin পাঠানো যাবে dev এ
// //   maxAge: 7 * 24 * 60 * 60 * 1000
// // });

// const isProduction = process.env.NODE_ENV === "production";

// res.cookie("token", token, {
//   httpOnly: true,
//   secure: isProduction,                 // 🔥 production এ true হবে
//   sameSite: isProduction ? "none" : "lax", // 🔥 cross-site fix
//   maxAge: 7 * 24 * 60 * 60 * 1000,
// });

//     res.status(201).json({
//       message: "User registered successfully",
//       user: {
//         id: user._id,
//         name: user.name,
//         mobile: user.mobile,
//       },
//     });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };

// // 📌 Login
// export const loginUser = async (req, res) => {
//   try {
//     const { mobile, password } = req.body;

//     const user = await User.findOne({ mobile });
//     if (!user) {
//       return res.status(400).json({ message: "Invalid credentials" });
//     }

//     // compare password
//     const isMatch = await bcrypt.compare(password, user.password);
//     if (!isMatch) {
//       return res.status(400).json({ message: "Invalid credentials" });
//     }

//      // ✅ 🔥 ADD TOKEN + COOKIE
//     const token = jwt.sign(
//       { id: user._id },
//       "SECRET_KEY",
//       { expiresIn: "7d" }
//     );

// //    res.cookie("token", token, {
// //   httpOnly: true,
// //   secure: false,
// //   sameSite: "lax", // 🔹 lax দিলে cookie cross-origin পাঠানো যাবে dev এ
// //   maxAge: 7 * 24 * 60 * 60 * 1000
// // });
// const isProduction = process.env.NODE_ENV === "production";

// const cookieOptions = {
//   httpOnly: true,
//   secure: isProduction, // 🔥 production এ true
//   sameSite: isProduction ? "none" : "lax", // 🔥 cross-site fix
//   maxAge: 7 * 24 * 60 * 60 * 1000,
// };
//     res.json({
//       message: "Login successful",
//       token,
//       user: {
//         id: user._id,
//         name: user.name,
//         mobile: user.mobile,
//       },
//     });
//   } catch (error) {
//     res.status(500).json({ message: error.message });
//   }
// };




// export const googleLogin = async (req, res) => {
//   try {
//     const { name, email, mobile } = req.body; // mobile optional

//     if (!email) {
//       return res.status(400).json({ message: "Email is required" });
//     }

//     // check user by email
//     let user = await User.findOne({ email });

//     if (!user) {
//       // ✅ mobile optional, only add if present
//       const userData = { name, email, password: "google-login" };
//       if (mobile) userData.mobile = mobile;

//       user = await User.create(userData);
//     }

//     // 🔥 JWT Token
//     const token = jwt.sign(
//       { id: user._id },
//       "SECRET_KEY",
//       { expiresIn: "7d" }
//     );

//     // 🔹 Cookie set
//     // res.cookie("token", token, {
//     //   httpOnly: true,
//     //   secure: false,
//     //   sameSite: "lax",
//     //   maxAge: 7 * 24 * 60 * 60 * 1000,
//     // });

//     const isProduction = process.env.NODE_ENV === "production";

// res.cookie("token", token, {
//   httpOnly: true,
//   secure: isProduction,
//   sameSite: isProduction ? "none" : "lax",
//   maxAge: 7 * 24 * 60 * 60 * 1000,
// });

  
//     res.status(200).json({
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         mobile: user.mobile || null, // optional
//       },
//       token,
//     });

//   } catch (error) {
//     console.error("Google Login Error:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// };

// export const getMe = async (req, res) => {
//   try {
//     const user = await User.findById(req.user.id).select("-password");

//     res.json(user);
//   } catch (error) {
//     res.status(500).json({ message: "Server error" });
//   }
// };

// // Example Controller in Backend
// export const getTotalUsers = async (req, res) => {
//   try {
//     // ডাটাবেস থেকে সব ইউজার খুঁজে বের করা (পাসওয়ার্ড ছাড়া)
//     const users = await User.find().select("-password").sort({ createdAt: -1 });
    
//     res.status(200).json({
//       success: true,
//       totalUsers: users.length,
//       users: users // এই লাইনটি জরুরি, কারণ ফ্রন্টএন্ডে এই অ্যারেটাই দরকার
//     });
//   } catch (error) {
//     res.status(500).json({ message: "Server Error", error });
//   }
// };



// // Update user profile
// // export const updateUserProfile = async (req, res) => {
// //   try {
// //     const userId = req.user.id; // assume authentication middleware থেকে userId পাওয়া যাবে
// //     const { name, mobile, email, dateOfBirth, gender } = req.body;

// //     // Validate input (optional)
// //     if (!name) {
// //       return res.status(400).json({ message: "Name is required" });
// //     }

// //     // Update user
// //     const updatedUser = await User.findByIdAndUpdate(
// //       userId,
// //       {
// //         name,
// //         mobile,
// //         email,
// //         dateOfBirth,
// //         gender,
// //       },
// //       { new: true, runValidators: true } // updated doc return করবে + validation run করবে
// //     );

// //     if (!updatedUser) {
// //       return res.status(404).json({ message: "User not found" });
// //     }

// //     return res.status(200).json({
// //       message: "Profile updated successfully",
// //       user: updatedUser,
// //     });
// //   } catch (error) {
// //     console.error("Update user error:", error);
// //     // যদি uniqueness বা validation error হয়
// //     if (error.code === 11000) {
// //       const field = Object.keys(error.keyValue)[0];
// //       return res.status(400).json({ message: `${field} already exists` });
// //     }
// //     return res.status(500).json({ message: "Server error" });
// //   }
// // };




// // Update user profile (all or partial fields)
// export const updateUserProfile = async (req, res) => {
//   try {
//     const userId = req.user.id;
//     const { name, email, mobile, dateOfBirth, gender } = req.body;

//     // Build an object with only fields that are present
//     const updateFields = {};
//     if (name) updateFields.name = name;
//     if (email) updateFields.email = email;
//     if (mobile) updateFields.mobile = mobile;
//     if (dateOfBirth) updateFields.dateOfBirth = dateOfBirth;
//     if (gender) updateFields.gender = gender;

//     // Update user
//     const updatedUser = await User.findByIdAndUpdate(
//       userId,
//       updateFields,
//       {  returnDocument: 'after', runValidators: true, context: 'query' } // context needed for unique validation
//     );

//     res.status(200).json({ user: updatedUser });
//   } catch (err) {
//     console.error("Update user error:", err);

//     // Handle duplicate key (email/mobile) error
//     if (err.code === 11000) {
//       const field = Object.keys(err.keyValue)[0];
//       return res.status(400).json({ message: `${field} already exists` });
//     }

//     res.status(500).json({ message: "Server error" });
//   }
// };

// // Logout controller
// export const logoutUser = (req, res) => {
//   // token cookie মুছে দাও
//   res.clearCookie("token", {
//     httpOnly: true,
//     secure: false, // localhost এ HTTPS না থাকলে false
//     sameSite: "lax",
//   });

//   res.json({ message: "Logged out successfully" });
// };


// const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
// const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;

// export const refreshTokenController = (req, res) => {
//   const token = req.cookies.refreshToken; // HttpOnly cookie
//   if (!token) return res.status(401).json({ message: "No refresh token" });

//   try {
//     const payload = jwt.verify(token, REFRESH_TOKEN_SECRET);
//     const user = getUserById(payload.id); // database থেকে user fetch

//     if (!user) return res.status(401).json({ message: "User not found" });

//     const accessToken = jwt.sign({ id: user.id }, ACCESS_TOKEN_SECRET, { expiresIn: "15m" });

//     res.json({ accessToken });
//   } catch (err) {
//     res.status(401).json({ message: "Invalid refresh token" });
//   }
// };


import User from "../models/User.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { accessSecret, refreshSecret } from "../config/secrets.js";

const isProduction = process.env.NODE_ENV === "production";

// 🔒 secret .env থেকে (কোনো default নেই) — config/secrets.js দেখুন
// Utility functions
const generateAccessToken = (userId) =>
  jwt.sign({ id: userId }, accessSecret(), { expiresIn: "15m" });

const generateRefreshToken = (userId) =>
  jwt.sign({ id: userId }, refreshSecret(), { expiresIn: "7d" });

// =================== Register ===================
export const registerUser = async (req, res) => {
  try {
    const { name, mobile, password } = req.body;

    const existingUser = await User.findOne({ mobile });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ name, mobile, password: hashedPassword });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    // Set refresh token cookie
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      message: "User registered successfully",
      accessToken,
      user: { id: user._id, name: user.name, mobile: user.mobile },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// =================== Login ===================
export const loginUser = async (req, res) => {
  try {
    const { mobile, password } = req.body;

    const user = await User.findOne({ mobile });
    if (!user) return res.status(400).json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid credentials" });

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      message: "Login successful",
      accessToken,
      user: { id: user._id, name: user.name, mobile: user.mobile },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// =================== Google Login ===================
export const googleLogin = async (req, res) => {
  try {
    const { name, email, mobile } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    let user = await User.findOne({ email });
    if (!user) {
      const userData = { name, email, password: "google-login" };
      if (mobile) userData.mobile = mobile;
      user = await User.create(userData);
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile || null,
      },
      accessToken,
    });
  } catch (error) {
    console.error("Google Login Error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// =================== Logout ===================
export const logoutUser = (req, res) => {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
  });

  res.json({ message: "Logged out successfully" });
};

// =================== Refresh Token ===================
export const refreshTokenController = async (req, res) => {
  try {
    const token = req.cookies.refreshToken;
    if (!token) return res.status(401).json({ message: "No refresh token" });

    const payload = jwt.verify(token, refreshSecret());
    const user = await User.findById(payload.id);
    if (!user) return res.status(401).json({ message: "User not found" });
    // password বদলানোর আগের login হলে বাতিল
    if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
      return res.status(401).json({ message: "Password changed, please login again" });
    }

    const accessToken = generateAccessToken(user._id);
    res.json({ accessToken });
  } catch (err) {
    res.status(401).json({ message: "Invalid refresh token" });
  }
};

// =================== Get Me ===================
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
};

// =================== Update Profile ===================
export const updateUserProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name, email, mobile, dateOfBirth, gender } = req.body;

    const updateFields = {};
    if (name) updateFields.name = name;
    if (email) updateFields.email = email;
    if (mobile) updateFields.mobile = mobile;
    if (dateOfBirth) updateFields.dateOfBirth = dateOfBirth;
    if (gender) updateFields.gender = gender;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateFields,
      { returnDocument: "after", runValidators: true, context: "query" }
    );

    res.status(200).json({ user: updatedUser });
  } catch (err) {
    console.error("Update user error:", err);
    if (err.code === 11000) {
      const field = Object.keys(err.keyValue)[0];
      return res.status(400).json({ message: `${field} already exists` });
    }
    res.status(500).json({ message: "Server error" });
  }
};

// =================== Get Total Users ===================
export const getTotalUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      totalUsers: users.length,
      users: users,
    });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// =====================================================================
// 🔐 Password ভুলে গেলে — মোবাইলে SMS OTP
// =====================================================================
import crypto from "crypto";
import { sendSms, smsEnabled } from "../services/sms.js";

const normMobile = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};
const hashOtp = (otp) => crypto.createHash("sha256").update(String(otp)).digest("hex");

// POST /api/auth/forgot-password { mobile }
export const forgotPassword = async (req, res) => {
  try {
    const mobile = normMobile(req.body.mobile);
    if (!mobile) return res.status(400).json({ message: "সঠিক মোবাইল নম্বর দিন" });
    if (!smsEnabled()) {
      return res.status(503).json({ message: "এখন SMS পাঠানো যাচ্ছে না। আমাদের সাথে যোগাযোগ করুন।" });
    }

    // নম্বর থাকুক বা না থাকুক একই উত্তর — কার account আছে বোঝা যাবে না
    const generic = { message: "এই নম্বরে account থাকলে ৬ সংখ্যার কোড SMS এ পাঠানো হয়েছে" };

    const user = await User.findOne({ mobile }).select("+resetOtpExpires");
    if (!user) return res.json(generic);

    // ১ মিনিটের মধ্যে আবার না
    if (user.resetOtpExpires && user.resetOtpExpires.getTime() - 9 * 60 * 1000 > Date.now()) {
      return res.json(generic);
    }

    const otp = String(crypto.randomInt(100000, 1000000));
    user.resetOtpHash = hashOtp(otp);
    user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetOtpAttempts = 0;
    await user.save({ validateModifiedOnly: true });

    const shop = process.env.SHOP_NAME || "WowkartBD";
    const sent = await sendSms(mobile, `${shop}: আপনার password reset কোড ${otp}। ১০ মিনিট চলবে। কাউকে বলবেন না।`);
    if (!sent.ok) console.error("Reset OTP SMS failed:", sent.error);

    res.json(generic);
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// POST /api/auth/reset-password { mobile, otp, newPassword }
export const resetPassword = async (req, res) => {
  try {
    const mobile = normMobile(req.body.mobile);
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!mobile || !/^\d{6}$/.test(otp)) return res.status(400).json({ message: "নম্বর আর ৬ সংখ্যার কোড দিন" });
    if (newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ message: "নতুন password কমপক্ষে ৬ অক্ষরের হতে হবে" });
    }

    const user = await User.findOne({ mobile }).select("+resetOtpHash +resetOtpExpires +resetOtpAttempts");
    const invalid = { message: "কোড ভুল বা মেয়াদ শেষ। আবার কোড চান।" };
    if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) {
      return res.status(400).json(invalid);
    }

    // ৫ বার ভুল হলে কোড বাতিল
    if (user.resetOtpAttempts >= 5) {
      user.resetOtpHash = undefined;
      await user.save({ validateModifiedOnly: true });
      return res.status(400).json(invalid);
    }

    const ok = crypto.timingSafeEqual(Buffer.from(hashOtp(otp)), Buffer.from(user.resetOtpHash));
    if (!ok) {
      user.resetOtpAttempts += 1;
      await user.save({ validateModifiedOnly: true });
      return res.status(400).json({ message: `কোড ভুল। আর ${Math.max(0, 5 - user.resetOtpAttempts)} বার চেষ্টা করতে পারবেন।` });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.provider = user.provider || "local";
    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    user.resetOtpAttempts = 0;
    user.passwordChangedAt = new Date(Date.now() - 1000);
    await user.save({ validateModifiedOnly: true });

    res.json({ message: "Password বদলানো হয়েছে। এখন নতুন password দিয়ে login করুন।" });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// 🔒 একই IP থেকে বারবার request আটকানো (password guess, ভুয়া order spam ইত্যাদি)
// server.js এ app.set("trust proxy", 1) আছে, তাই Render এর পেছনে আসল customer IP ধরা হয়
import rateLimit from "express-rate-limit";

const make = (windowMinutes, limit, message) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { message },
    // কেউ আটকালে log এ দেখা যাবে — যদি সব customer একই IP দেখায়, TRUST_PROXY ঠিক করতে হবে
    handler: (req, res, next, options) => {
      console.warn(`⛔ Rate limit: ${req.method} ${req.originalUrl} ip=${req.ip}`);
      res.status(options.statusCode).json(options.message);
    },
  });

// Admin login: ১৫ মিনিটে ৫ বার ভুল/চেষ্টা
export const adminLoginLimiter = make(15, 5, "অনেকবার চেষ্টা করা হয়েছে, ১৫ মিনিট পর আবার চেষ্টা করুন");

// Customer login/register/google: ১৫ মিনিটে ২০ বার
export const authLimiter = make(15, 20, "অনেকবার চেষ্টা করা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন");

// Order: ১০ মিনিটে ১৫টা order এক IP থেকে
// (বাংলাদেশে mobile data তে অনেক মানুষ একই IP শেয়ার করে, তাই খুব কম রাখা হয়নি)
export const orderLimiter = make(10, 15, "অল্প সময়ে অনেক অর্ডার হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন");

// Chat message: ১ মিনিটে ৩০টা
export const messageLimiter = make(1, 30, "খুব দ্রুত message পাঠানো হচ্ছে, একটু অপেক্ষা করুন");

// Review / stock request: ১ ঘণ্টায় ২০টা
export const reviewLimiter = make(60, 20, "অনেকবার চেষ্টা করা হয়েছে, পরে আবার চেষ্টা করুন");

// Order tracking: ১৫ মিনিটে ২০ বার (অন্যের order অনুমান করা আটকাতে)
export const trackLimiter = make(15, 20, "অনেকবার চেষ্টা করা হয়েছে, ১৫ মিনিট পর আবার চেষ্টা করুন");

// Coupon যাচাই: ১০ মিনিটে ১৫ বার
export const couponLimiter = make(10, 15, "অনেকবার coupon চেষ্টা করা হয়েছে, কিছুক্ষণ পর আবার চেষ্টা করুন");

// Abandoned cart save: ১০ মিনিটে ৩০ বার
export const abandonedLimiter = make(10, 30, "Too many requests");

// Password reset: ১৫ মিনিটে ১০ বার
export const otpLimiter = make(15, 10, "অনেকবার চেষ্টা করা হয়েছে, ১৫ মিনিট পর আবার চেষ্টা করুন");

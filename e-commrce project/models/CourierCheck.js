import mongoose from "mongoose";

// Steadfast (ফ্রি) আর/অথবা FraudBD থেকে আনা courier history — একই নম্বর বারবার check না করে ২৪ ঘণ্টা ব্যবহার (credit বাঁচে)
const courierCheckSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true },
    couriers: [
      {
        _id: false,
        name: String,
        type: { type: String }, // delivery | rating
        total: Number,
        success: Number,
        cancel: Number,
        rating: String, // Pathao: excellent_customer, risky_customer ...
        // Steadfast (শতাংশ দেয়)
        deliveryRatio: Number,
        cancelRatio: Number,
        returnRatio: Number,
        volumeRange: String, // "10+"
        volumeBand: String, // low | medium | high
        hasHistory: Boolean,
        score: Number,
        sfLevel: String,
        riskLevel: String, // low | medium | high | very_high | unknown
        message: String,
      },
    ],
    total: { type: Number, default: 0 },
    success: { type: Number, default: 0 },
    cancel: { type: Number, default: 0 },
    successRate: { type: Number, default: null },
    level: { type: String }, // good | medium | high | new
    sources: [String], // steadfast | fraudbd
    reportCount: { type: Number, default: 0 }, // অন্য merchant দের অভিযোগ (Steadfast)
    doubtfulReports: { type: Boolean, default: false },
    fraudCategories: [String],
    parserVersion: { type: Number, default: 1 },
    reports: [{ _id: false, text: String, date: String }],
    raw: { type: mongoose.Schema.Types.Mixed, select: false }, // Steadfast এর আসল উত্তর (যাচাইয়ের জন্য)
    reasons: [String],
    checkedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

// ৩০ দিন পর মুছে যাবে
courierCheckSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export default mongoose.model("CourierCheck", courierCheckSchema);

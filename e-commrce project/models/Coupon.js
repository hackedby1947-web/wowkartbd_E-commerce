import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 30 },
    description: { type: String, trim: true, maxlength: 200 }, // admin এর নিজের জন্য (যেমন "Eid offer FB ad")

    // percent = %, fixed = টাকা, free_delivery = delivery charge ফ্রি
    type: { type: String, enum: ["percent", "fixed", "free_delivery"], required: true },
    value: { type: Number, default: 0, min: 0 },
    maxDiscount: { type: Number, min: 0 }, // percent হলে সর্বোচ্চ কত টাকা ছাড়

    minOrderAmount: { type: Number, default: 0, min: 0 },
    startsAt: { type: Date },
    expiresAt: { type: Date },

    usageLimit: { type: Number, min: 1 }, // মোট কতবার (খালি = সীমাহীন)
    usedCount: { type: Number, default: 0 },
    perPhoneLimit: { type: Number, default: 1, min: 1 }, // এক ফোন নম্বর কতবার
    newCustomerOnly: { type: Boolean, default: false }, // শুধু যারা আগে কখনো অর্ডার করেনি

    active: { type: Boolean, default: true },

    // 🎯 কোন product এ চলবে: all = সব product, products = শুধু নিচের গুলো
    appliesTo: { type: String, enum: ["all", "products"], default: "all" },
    productIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

export default mongoose.model("Coupon", couponSchema);

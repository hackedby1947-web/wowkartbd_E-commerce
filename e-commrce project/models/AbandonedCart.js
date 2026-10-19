import mongoose from "mongoose";

// Checkout এ ফোন নম্বর দিয়েছে কিন্তু অর্ডার করেনি — call করে sale করার জন্য
const abandonedCartSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, index: true },
    name: { type: String, trim: true, maxlength: 100 },
    district: { type: String, trim: true, maxlength: 100 },
    items: [
      {
        _id: false,
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        title: String,
        price: Number,
        quantity: Number,
        variantLabel: String,
        selectedColor: String,
        image: String,
      },
    ],
    total: { type: Number, default: 0 },
    status: { type: String, enum: ["new", "called", "converted", "dismissed"], default: "new", index: true },
    note: { type: String, trim: true, maxlength: 500 },
    convertedOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order" },
    lastActivityAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// ৬০ দিন পর নিজে থেকে মুছে যাবে
abandonedCartSchema.index({ updatedAt: 1 }, { expireAfterSeconds: 60 * 24 * 60 * 60 });

export default mongoose.model("AbandonedCart", abandonedCartSchema);

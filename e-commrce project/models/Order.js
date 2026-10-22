import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    user: { type: String, default: "guest" }, // user ID বা guest

    // Products in the order
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        title: { type: String, required: true },
        price: { type: Number, required: true },
        profit: { type: Number }, // ✅ এখানে রাখতে হবে
        quantity: { type: Number, default: 1 },
        selectedColor: { type: String, default: null },
        variantId: { type: mongoose.Schema.Types.ObjectId }, // size/মডেল (থাকলে)
        variantLabel: { type: String },
        deliveryEnabled: { type: Boolean, default: true },
        images: [{ type: String }], // multiple product images
      },
    ],

    
    // Delivery info
    deliveryInfo: {
      fullName: { type: String, required: true },
      phoneNumber: { type: String, required: true },
      // জেলা না দিয়েও অর্ডার করা যায় — admin call করে জেনে নেবে
      region: { type: String, default: "" },
      city: { type: String, default: "" },
      buildingNo: { type: String }, // Building / House No / Floor / Street
      area: { type: String }, // Area / Upazila
      address: { type: String }, // optional detailed address
      landmark: { type: String }, // Nearby Place / Landmark
    },

    // Order amounts
    totalAmount: { type: Number, required: true }, // subtotal + deliveryFee - discount
    deliveryFee: { type: Number, default: 0 },
    subtotal: { type: Number }, // শুধু product এর দাম
    discount: { type: Number, default: 0 }, // coupon এর ছাড়

    // 🎟️ Coupon
    coupon: {
      code: String,
      type: { type: String },
      discount: Number,
      released: { type: Boolean, default: false }, // cancel/return এ ব্যবহার ফেরত দেওয়া হয়েছে
    },

    // 🔁 একই অর্ডার দুইবার না হওয়ার চাবি (network গেলে customer আবার চাপলে)
    clientKey: { type: String, index: { unique: true, sparse: true } },

    // 📱 কোন কোন SMS গেছে
    smsLog: [
      {
        _id: false,
        event: String,
        ok: Boolean,
        error: String,
        at: Date,
      },
    ],

    // 

   paymentStatus: {
        type: String,
        enum: ['Unpaid', 'Paid', 'Failed', 'Refunded'],
        default: 'Unpaid'
    },
    isPaid: {
        type: Boolean,
        default: false // নতুন অর্ডার হলে এটি মিথ্যা (false) থাকবে
    },
     paymentMethod: {
        type: String
    },
    paidAt: {
        type: Date
    },
   

    // Order status
    // pending = নতুন (এখনো sale না) | processing/shipped = confirmed | delivered | cancelled (ship এর আগে বাতিল) | returned (courier থেকে ফেরত)
    status: { type: String,
      enum: ["pending", "processing", "shipped", "delivered", "cancelled", "returned"],
      default: "pending"
     },

    // ⏱️ প্রতিটা ধাপ কখন হয়েছে
    confirmedAt: { type: Date },
    deliveredAt: { type: Date },
    cancelledAt: { type: Date },
    returnedAt: { type: Date },
    statusHistory: [
      {
        _id: false,
        from: String,
        to: String,
        source: String, // admin / steadfast / steadfast-webhook
        at: { type: Date, default: Date.now },
      },
    ],
    stockRestored: { type: Boolean, default: false }, // cancel/return এ stock ফেরত দেওয়া হয়েছে কিনা

    // 📊 Meta Conversions API এর জন্য browser info (order এর সময় save হয়)
    // select:false → public API তে customer এর IP ইত্যাদি যাবে না
    meta: {
      type: new mongoose.Schema(
        {
          fbp: String,
          fbc: String,
          clientIp: String,
          userAgent: String,
          eventSourceUrl: String,
          email: String,
        },
        { _id: false }
      ),
      select: false,
    },

    // Meta তে কোন কোন event গেছে (admin panel এ দেখার জন্য, আর যেন দুইবার না যায়)
    metaEvents: [
      {
        _id: false,
        name: String,
        eventId: String,
        ok: Boolean,
        error: String,
        sentAt: Date,
      },
    ],

    tracking_code: String,
    consignment_id: Number,

  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;
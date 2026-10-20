import mongoose from "mongoose"

import  DeliveryFee  from "./DeliveryFee.js";


// Review sub-schema
const reviewSchema = new mongoose.Schema(
  {
    // website থেকে customer নিজে দিলে user + order থাকে
    // admin panel থেকে যোগ করলে (Facebook/WhatsApp/ফোনে পাওয়া মতামত) user থাকে না, name থাকে
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    name: { type: String, trim: true, maxlength: 60 },
    source: {
      type: String,
      enum: ["website", "facebook", "whatsapp", "messenger", "phone", "in_person", "other"],
      default: "website",
    },
    addedByAdmin: { type: Boolean, default: false },
    // সত্যিই এই product কিনে delivered পেয়েছে (order দিয়ে মিলানো)
    verifiedPurchase: { type: Boolean, default: false },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true },
    images: { type: [String], default: [] }, // 🔹 image URLs

  },
  { timestamps: true }
);

// Main Product schema
const productSchema = new mongoose.Schema({

//   productId: {
//   type: Number,
//   unique: true
// },
  title: {
    type: String,
    required: true
  },

  price: {
    type: Number,
    required: true
  },
  
   costPrice: {
    type: Number,
    required: true
  },

  oldprice: {
    type: Number
  },

  inStock: {
    type: Boolean,
    default: true
  },

  stock: {               // New
    type: Number,
    default: 0
  },

  discount: {            // New
    type: Number,
    default: 0
  },

  brand: {               // New
    type: String
  },

  // sold: {                // New
  //   type: Number,
  //   default: 0
  // },
  totalSold: {
    type: Number,
    default: 0
  },

  rating: {
    type: Number,
    default: 0
  },

  totalRatings: {
    type: Number,
    default: 0
  },

  category: {
    type: String,
    required: true
  },

  deliveryEnabled: { 
    type: Boolean, 
    default: true },

  deliveryFee: { 
    type: DeliveryFee.schema },

  images: [
    {
      type: String
    }
  ],

  colors: [
    {
      type: String
    }
  ],

  specifications: [
    {
      type: String
    }
  ],

  description: {
    type: String
  },


  status: {
  type: String,
  enum: ["published", "unpublished", "deleted"],
  default: "published"
},

stockRequestStatus: {
    type: String,
    enum: ["pending", "notified", "fulfilled"],
    default: "pending"
  },
  
totalStockRequests: {
    type: Number,
    default: 0
  },


  reviews: [reviewSchema] ,

  // 🎛️ Variant — যেমন size/মডেল অনুযায়ী আলাদা দাম ও stock
  // variant থাকলে product এর price = সবচেয়ে কম দাম, stock = সব variant এর যোগফল (server নিজে হিসাব করে)
  variants: [
    new mongoose.Schema(
      {
        label: { type: String, required: true, trim: true, maxlength: 60 }, // যেমন "18 cm", "XL", "500ml"
        price: { type: Number, required: true, min: 0 },
        oldprice: { type: Number, min: 0 },
        costPrice: { type: Number, min: 0 }, // না দিলে product এর costPrice ধরা হবে
        stock: { type: Number, default: 0, min: 0 },
      },
      { _id: true }
    ),
  ],
  variantLabel: { type: String, trim: true, maxlength: 30 }, // যেমন "Size", "সাইজ", "মডেল"

  // ⚠️ Low stock: এর সমান বা কম হলে admin কে জানানো হবে (খালি = .env এর LOW_STOCK_THRESHOLD বা ৫)
  lowStockThreshold: { type: Number, min: 0 },
  lowStockNotifiedAt: { type: Date },

  // ⭐ Home page এর একদম উপরে দেখানো (admin থেকে) — যেটা পরে pin করা হয় সেটা আগে
  featuredAt: { type: Date, default: null },

  // 🔢 Category র ভেতরে কোনটা আগে (admin এর "Product সাজান" থেকে) — ছোট সংখ্যা আগে
  sortOrder: { type: Number, default: null },



}, { timestamps: true })

// ⚡ Index — product list, category, trending query দ্রুত হবে
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, featuredAt: -1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, sortOrder: 1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, createdAt: -1 });
productSchema.index({ status: 1, totalSold: -1 });
productSchema.index({ "reviews.user": 1 });

export default mongoose.model("Product", productSchema)
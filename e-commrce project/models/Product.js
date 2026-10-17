import mongoose from "mongoose"

import  DeliveryFee  from "./DeliveryFee.js";


// Review sub-schema
const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true }, // 🔹 Add order reference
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



}, { timestamps: true })

// ⚡ Index — product list, category, trending query দ্রুত হবে
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ status: 1, category: 1, createdAt: -1 });
productSchema.index({ status: 1, totalSold: -1 });
productSchema.index({ "reviews.user": 1 });

export default mongoose.model("Product", productSchema)
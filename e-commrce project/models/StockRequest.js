import mongoose from "mongoose";

const stockRequestSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true
  },
    userName: {
    type: String,
    default: "guest"
  },

   stockRequest: {                  // ✅ আলাদা status field
    type: String,
    enum: ["pending", "instock"],
    default: "pending"
  },
  

  createdAt: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model("StockRequest", stockRequestSchema);
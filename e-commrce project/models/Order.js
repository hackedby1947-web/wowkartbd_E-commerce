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
        deliveryEnabled: { type: Boolean, default: true },
        images: [{ type: String }], // multiple product images
      },
    ],

    
    // Delivery info
    deliveryInfo: {
      fullName: { type: String, required: true },
      phoneNumber: { type: String, required: true },
      region: { type: String, required: true },
      city: { type: String, required: true },
      buildingNo: { type: String }, // Building / House No / Floor / Street
      area: { type: String }, // Area / Upazila
      address: { type: String }, // optional detailed address
      landmark: { type: String }, // Nearby Place / Landmark
    },

    // Order amounts
    totalAmount: { type: Number, required: true },
    deliveryFee: { type: Number, default: 0 },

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
    status: { type: String, 
      enum: ["pending", "processing", "shipped", "delivered", "cancelled"],
      default: "pending"
     }, // Pending, Confirmed, Shipped, Delivered

    tracking_code: String,
    consignment_id: Number,

  },
  { timestamps: true }
);

const Order = mongoose.model("Order", orderSchema);

export default Order;

import mongoose from "mongoose";

const deliveryFeeSchema = new mongoose.Schema({
  region: { type: String, required: true },
  fee: { type: Number, required: true, default: 0 }
}, { _id: false,
  timestamps: true 
 });

const DeliveryFee = mongoose.model("DeliveryFee", deliveryFeeSchema);

export default DeliveryFee;
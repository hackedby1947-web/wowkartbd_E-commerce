import mongoose from "mongoose";

// const deliveryAddressSchema = new mongoose.Schema({
//   user: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "User",
//     required: true,
//     index: true
//   },

//   fullName: {
//     type: String,
//     required: true
//   },

//   phone: {
//     type: String,
//     required: true
//   },

//   house: String,
//   upazila: String,
//   district: String,
//   division: String,

//   isDefault: {
//     type: Boolean,
//     default: false
//   }

// }, { timestamps: true });

const deliveryAddressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  fullName: { type: String, required: true },
  phone: { type: String, required: true },
  division: { type: mongoose.Schema.Types.ObjectId, ref: "Division", required: true },
  district: { type: mongoose.Schema.Types.ObjectId, ref: "District", required: true },
  upazila: { type: mongoose.Schema.Types.ObjectId, ref: "Upazila", required: true },
  house: String,
  address: String,
});

export default mongoose.model("DeliveryAddress", deliveryAddressSchema);
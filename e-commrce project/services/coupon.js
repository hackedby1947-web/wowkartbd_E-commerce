// services/coupon.js — coupon যাচাই আর ছাড়ের হিসাব (সবসময় server এ)
import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";

export const normalizeCode = (c) => String(c || "").trim().toUpperCase().replace(/\s+/g, "");

const phoneVariants = (phone) => (phone ? [phone, "+88" + phone, "88" + phone] : []);

/**
 * @returns {{ ok: true, coupon, discount, freeDelivery } | { ok: false, message }}
 */
/**
 * @param items [{ productId, price, quantity }] — নির্দিষ্ট product এর coupon হলে শুধু সেই product এর দামে ছাড়
 */
export async function evaluateCoupon({ code, subtotal, deliveryFee = 0, phone = null, items = null }) {
  const clean = normalizeCode(code);
  if (!clean) return { ok: false, message: "Coupon code দিন" };

  const coupon = await Coupon.findOne({ code: clean }).lean();
  const now = new Date();

  if (!coupon || !coupon.active) return { ok: false, message: "এই coupon টি সঠিক নয়" };
  if (coupon.startsAt && now < coupon.startsAt) return { ok: false, message: "এই coupon এখনো চালু হয়নি" };
  if (coupon.expiresAt && now > coupon.expiresAt) return { ok: false, message: "এই coupon এর মেয়াদ শেষ" };
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, message: "এই coupon এর ব্যবহার শেষ হয়ে গেছে" };
  }
  // 🎯 নির্দিষ্ট product এর coupon — cart এ সেই product না থাকলে চলবে না
  if (coupon.appliesTo === "products") {
    const allowed = new Set((coupon.productIds || []).map(String));
    const eligible = (items || []).filter((i) => allowed.has(String(i.productId)));
    if (!eligible.length) return { ok: false, message: "এই coupon আপনার cart এর product এ চলবে না" };
    // ছাড় আর minimum শুধু ওই product গুলোর দামের উপর
    subtotal = eligible.reduce((a, i) => a + Number(i.price) * (Number(i.quantity) || 1), 0);
  }

  if (subtotal < (coupon.minOrderAmount || 0)) {
    return { ok: false, message: `কমপক্ষে ৳${coupon.minOrderAmount} এর অর্ডারে এই coupon চলবে` };
  }

  // ফোন নম্বর জানা থাকলে — এক নম্বরে কতবার, নতুন customer কিনা
  if (phone) {
    const phones = phoneVariants(phone);
    if (coupon.newCustomerOnly) {
      const previous = await Order.exists({
        "deliveryInfo.phoneNumber": { $in: phones },
        status: { $ne: "cancelled" },
      });
      if (previous) return { ok: false, message: "এই coupon শুধু নতুন customer দের জন্য" };
    }
    const used = await Order.countDocuments({
      "deliveryInfo.phoneNumber": { $in: phones },
      "coupon.code": clean,
      status: { $nin: ["cancelled"] },
    });
    if (used >= (coupon.perPhoneLimit || 1)) {
      return { ok: false, message: "এই নম্বরে coupon টি আগেই ব্যবহার করা হয়েছে" };
    }
  }

  let discount = 0;
  if (coupon.type === "percent") {
    discount = Math.floor((subtotal * Math.min(coupon.value, 100)) / 100);
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  } else if (coupon.type === "fixed") {
    discount = Math.min(coupon.value, subtotal);
  } else if (coupon.type === "free_delivery") {
    discount = deliveryFee;
  }

  return { ok: true, coupon, discount: Math.max(0, Math.round(discount)), freeDelivery: coupon.type === "free_delivery" };
}

// Order হওয়ার সময় একটা ব্যবহার আটকে রাখা (একসাথে অনেকে দিলেও limit পার হবে না)
export async function reserveCoupon(couponId) {
  const updated = await Coupon.findOneAndUpdate(
    {
      _id: couponId,
      active: true,
      $or: [
        { usageLimit: null },
        { usageLimit: { $exists: false } },
        { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
      ],
    },
    { $inc: { usedCount: 1 } },
    { returnDocument: "after" }
  );
  return Boolean(updated);
}

export async function releaseCoupon(code) {
  if (!code) return;
  await Coupon.updateOne({ code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
}


// 🎟️ এই product গুলোর জন্য এখন কোনো চালু coupon আছে কিনা (code দেখানো হয় না — শুধু হ্যাঁ/না)
export async function hasAvailableCoupon(productIds = []) {
  const now = new Date();
  const ids = productIds.map(String);
  const list = await Coupon.find({
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $exists: false } }, { startsAt: { $lte: now } }] },
      { $or: [{ expiresAt: null }, { expiresAt: { $exists: false } }, { expiresAt: { $gte: now } }] },
      { $or: [{ appliesTo: { $ne: "products" } }, { productIds: { $in: ids } }] },
    ],
  })
    .select("usageLimit usedCount")
    .lean();
  return list.some((c) => !c.usageLimit || c.usedCount < c.usageLimit);
}

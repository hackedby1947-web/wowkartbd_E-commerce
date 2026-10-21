import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import Product from "../models/Product.js";
import { evaluateCoupon, normalizeCode } from "../services/coupon.js";
import { getDeliveryFeeForCity } from "./deliveryFeeController.js";

const normalizePhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

// admin form থেকে আসা data পরিষ্কার করা
const cleanBody = (b) => {
  const num = (v) => (v === "" || v === null || v === undefined ? undefined : Number(v));
  const date = (v) => (v ? new Date(v) : undefined);
  const out = {
    code: normalizeCode(b.code),
    description: typeof b.description === "string" ? b.description.trim().slice(0, 200) : undefined,
    type: b.type,
    value: num(b.value) ?? 0,
    maxDiscount: num(b.maxDiscount),
    minOrderAmount: num(b.minOrderAmount) ?? 0,
    startsAt: date(b.startsAt),
    expiresAt: date(b.expiresAt),
    usageLimit: num(b.usageLimit),
    perPhoneLimit: num(b.perPhoneLimit) ?? 1,
    newCustomerOnly: Boolean(b.newCustomerOnly),
    active: b.active === undefined ? true : Boolean(b.active),
  };
  return out;
};

const validate = (c) => {
  if (!/^[A-Z0-9_-]{3,30}$/.test(c.code)) return "Code ৩-৩০ অক্ষরের হবে (A-Z, 0-9, - _)";
  if (!["percent", "fixed", "free_delivery"].includes(c.type)) return "Coupon এর ধরন select করুন";
  if (c.type === "percent" && !(c.value > 0 && c.value <= 90)) return "Percent ১ থেকে ৯০ এর মধ্যে দিন";
  if (c.type === "fixed" && !(c.value > 0)) return "ছাড়ের পরিমাণ (টাকা) দিন";
  if (c.startsAt && c.expiresAt && c.expiresAt <= c.startsAt) return "শেষের তারিখ শুরুর তারিখের পরে হতে হবে";
  for (const k of ["maxDiscount", "minOrderAmount", "usageLimit", "perPhoneLimit"]) {
    if (c[k] !== undefined && (Number.isNaN(c[k]) || c[k] < 0)) return `${k} সঠিক নয়`;
  }
  return null;
};

// GET /api/coupons (admin)
export const listCoupons = async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json(coupons);
};

// POST /api/coupons (admin)
export const createCoupon = async (req, res) => {
  try {
    const data = cleanBody(req.body);
    const err = validate(data);
    if (err) return res.status(400).json({ message: err });
    if (await Coupon.exists({ code: data.code })) return res.status(400).json({ message: "এই code আগে থেকেই আছে" });

    const coupon = await Coupon.create(data);
    res.status(201).json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PUT /api/coupons/:id (admin)
export const updateCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Coupon not found" });
    const data = cleanBody(req.body);
    const err = validate(data);
    if (err) return res.status(400).json({ message: err });
    if (await Coupon.exists({ code: data.code, _id: { $ne: req.params.id } })) {
      return res.status(400).json({ message: "এই code আগে থেকেই আছে" });
    }

    // খালি রাখা field গুলো মুছে ফেলা (যেমন মেয়াদ তুলে দেওয়া)
    const unset = {};
    for (const k of ["maxDiscount", "startsAt", "expiresAt", "usageLimit", "description"]) {
      if (data[k] === undefined) {
        unset[k] = "";
        delete data[k];
      }
    }

    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      { $set: data, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { returnDocument: "after", runValidators: true }
    );
    if (!coupon) return res.status(404).json({ message: "Coupon not found" });
    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/coupons/:id (admin)
export const deleteCoupon = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Coupon not found" });
  await Coupon.deleteOne({ _id: req.params.id });
  res.json({ message: "Coupon মুছে ফেলা হয়েছে" });
};

// POST /api/coupons/validate (public) — checkout এ "Apply" চাপলে
// body: { code, items: [{productId, quantity}], city, phone }
export const validateCoupon = async (req, res) => {
  try {
    const { code, items, city } = req.body;
    if (!Array.isArray(items) || !items.length || items.length > 20) {
      return res.status(400).json({ message: "Cart খালি" });
    }

    // দাম সবসময় database থেকে
    const ids = items.map((i) => i.productId).filter((id) => mongoose.Types.ObjectId.isValid(id));
    const products = await Product.find({ _id: { $in: ids }, status: "published" })
      .select("price deliveryEnabled variants")
      .lean();
    const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));

    let subtotal = 0;
    let chargeDelivery = false;
    for (const it of items) {
      const p = byId[String(it.productId)];
      const q = Number(it.quantity);
      if (!p || !Number.isInteger(q) || q < 1 || q > 20) continue;
      const v = it.variantId ? (p.variants || []).find((x) => String(x._id) === String(it.variantId)) : null;
      subtotal += (v ? v.price : p.price) * q;
      if (p.deliveryEnabled !== false) chargeDelivery = true;
    }

    const deliveryFee = chargeDelivery && city ? await getDeliveryFeeForCity(String(city)) : 0;
    const result = await evaluateCoupon({
      code,
      subtotal,
      deliveryFee,
      phone: normalizePhone(req.body.phone),
    });

    if (!result.ok) return res.status(400).json({ message: result.message });

    res.json({
      code: result.coupon.code,
      type: result.coupon.type,
      discount: result.discount,
      freeDelivery: result.freeDelivery,
      message:
        result.coupon.type === "free_delivery"
          ? "ডেলিভারি চার্জ ফ্রি!"
          : `৳${result.discount} ছাড় পেয়েছেন!`,
    });
  } catch (error) {
    console.error("Coupon validate error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

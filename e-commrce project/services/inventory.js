// services/inventory.js — variant, stock কমানো/বাড়ানো, low stock alert
import mongoose from "mongoose";
import Product from "../models/Product.js";
import { notifyLowStock } from "./notify.js";

export const globalThreshold = () => {
  const n = Number(process.env.LOW_STOCK_THRESHOLD);
  return Number.isFinite(n) && n >= 0 ? n : 5;
};
export const thresholdOf = (p) => (Number.isFinite(p?.lowStockThreshold) ? p.lowStockThreshold : globalThreshold());

// Admin form থেকে আসা variants (JSON string বা array) পরিষ্কার করা
export function parseVariants(raw) {
  if (raw === undefined) return undefined;
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw || "[]");
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((v) => ({
      ...(v._id && mongoose.Types.ObjectId.isValid(v._id) ? { _id: v._id } : {}),
      label: String(v.label || "").trim().slice(0, 60),
      price: Number(v.price),
      oldprice: v.oldprice === "" || v.oldprice == null ? undefined : Number(v.oldprice),
      costPrice: v.costPrice === "" || v.costPrice == null ? undefined : Number(v.costPrice),
      stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
    }))
    .filter((v) => v.label && Number.isFinite(v.price) && v.price >= 0)
    .slice(0, 30);
}

// Variant থাকলে product এর দাম/stock variant থেকে হিসাব
export function applyVariantRules(data) {
  if (Array.isArray(data.variants) && data.variants.length) {
    const cheapest = data.variants.reduce((a, b) => (b.price < a.price ? b : a));
    data.price = cheapest.price;
    data.oldprice = cheapest.oldprice;
    data.stock = data.variants.reduce((s, v) => s + (v.stock || 0), 0);
  }
  if (data.stock !== undefined) {
    data.stock = Math.max(0, Number(data.stock) || 0);
    data.inStock = data.stock > 0;
  }
  return data;
}

// Order এ stock কমানো (variant হলে variant + মোট দুটোই)
export async function deductItemStock(item) {
  const qty = item.quantity || 1;
  if (item.variantId) {
    await Product.updateOne(
      { _id: item.productId, "variants._id": item.variantId },
      { $inc: { "variants.$.stock": -qty, stock: -qty } }
    );
  } else {
    await Product.updateOne({ _id: item.productId }, { $inc: { stock: -qty } });
  }
  // ঋণাত্মক হলে 0, inStock ঠিক করা
  const p = await Product.findById(item.productId).select("stock variants").lean();
  if (!p) return;
  const set = {};
  if (p.stock < 0) set.stock = 0;
  (p.variants || []).forEach((v, i) => v.stock < 0 && (set[`variants.${i}.stock`] = 0));
  set.inStock = Math.max(0, p.stock) > 0;
  await Product.updateOne({ _id: item.productId }, { $set: set });
}

export async function restoreItemStock(item) {
  const qty = item.quantity || 1;
  const filter = item.variantId ? { _id: item.productId, "variants._id": item.variantId } : { _id: item.productId };
  const inc = item.variantId ? { "variants.$.stock": qty, stock: qty } : { stock: qty };
  await Product.updateOne(filter, { $inc: inc, $set: { inStock: true } });
}

// Stock কম হলে admin কে জানানো (একই product এর জন্য ২৪ ঘণ্টায় একবার)
export async function checkLowStock(productIds) {
  try {
    const ids = [...new Set(productIds.map(String))];
    const products = await Product.find({ _id: { $in: ids } })
      .select("title stock variants lowStockThreshold lowStockNotifiedAt status")
      .lean();
    const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    const lines = [];
    const notified = [];

    for (const p of products) {
      if (p.status !== "published") continue;
      if (p.lowStockNotifiedAt && new Date(p.lowStockNotifiedAt).getTime() > dayAgo) continue;
      const th = thresholdOf(p);
      const low = p.variants?.length
        ? p.variants.filter((v) => v.stock <= th).map((v) => ({ title: p.title, variant: v.label, stock: v.stock }))
        : p.stock <= th
        ? [{ title: p.title, stock: p.stock }]
        : [];
      if (low.length) {
        lines.push(...low);
        notified.push(p._id);
      }
    }

    if (notified.length) {
      await Product.updateMany({ _id: { $in: notified } }, { $set: { lowStockNotifiedAt: new Date() } });
      notifyLowStock(lines);
    }
  } catch (err) {
    console.error("Low stock check error:", err.message);
  }
}

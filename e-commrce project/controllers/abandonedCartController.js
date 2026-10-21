import mongoose from "mongoose";
import AbandonedCart from "../models/AbandonedCart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

const normalizePhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};
const clean = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : undefined);

// POST /api/abandoned-carts (public) — checkout এ সঠিক ফোন নম্বর লিখলে
export const saveAbandonedCart = async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    if (!phone || !Array.isArray(req.body.items) || !req.body.items.length) return res.json({ ok: true });

    // দাম/নাম database থেকে
    const raw = req.body.items.slice(0, 20).filter((i) => mongoose.Types.ObjectId.isValid(i.productId));
    const products = await Product.find({ _id: { $in: raw.map((i) => i.productId) } })
      .select("title price images variants")
      .lean();
    const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));

    const items = raw
      .map((i) => {
        const p = byId[String(i.productId)];
        if (!p) return null;
        const v = i.variantId ? (p.variants || []).find((x) => String(x._id) === String(i.variantId)) : null;
        return {
          productId: p._id,
          title: p.title,
          price: v ? v.price : p.price,
          quantity: Math.min(20, Math.max(1, Math.floor(Number(i.quantity) || 1))),
          variantLabel: v?.label,
          selectedColor: clean(i.selectedColor, 50),
          image: p.images?.[0],
        };
      })
      .filter(Boolean);
    if (!items.length) return res.json({ ok: true });

    const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

    await AbandonedCart.findOneAndUpdate(
      { phone, status: { $in: ["new", "called"] } },
      {
        $set: {
          phone,
          name: clean(req.body.name, 100),
          district: clean(req.body.district, 100),
          items,
          total,
          lastActivityAt: new Date(),
        },
        $setOnInsert: { status: "new" },
      },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (error) {
    console.error("Abandoned cart error:", error.message);
    res.json({ ok: true }); // customer এর checkout কখনো আটকাবে না
  }
};

// GET /api/abandoned-carts?status=new (admin)
// শুধু ৩০ মিনিটের বেশি পুরনো (তখনো অর্ডার না করলে "abandoned")
export const listAbandonedCarts = async (req, res) => {
  try {
    const status = ["new", "called", "converted", "dismissed"].includes(req.query.status) ? req.query.status : "new";
    // ৩০ মিনিটের কম হলে customer হয়তো এখনো checkout এ — দেখানো হয়, তবে "এখনো checkout এ" চিহ্ন সহ
    const freshAfter = Date.now() - 30 * 60 * 1000;
    const carts = (await AbandonedCart.find({ status }).sort({ lastActivityAt: -1 }).limit(200).lean()).map((c) => ({
      ...c,
      fresh: (status === "new" || status === "called") && new Date(c.lastActivityAt).getTime() > freshAfter,
    }));

    // এই নম্বরে আগে কয়টা order delivered হয়েছে — কাকে আগে call দেবেন বুঝতে
    const phones = carts.map((c) => c.phone);
    const history = await Order.aggregate([
      { $match: { "deliveryInfo.phoneNumber": { $in: phones.flatMap((p) => [p, "+88" + p, "88" + p]) } } },
      { $group: { _id: "$deliveryInfo.phoneNumber", orders: { $sum: 1 }, delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } } } },
    ]);
    const hist = {};
    history.forEach((h) => {
      const k = normalizePhone(h._id);
      if (!k) return;
      hist[k] = { orders: (hist[k]?.orders || 0) + h.orders, delivered: (hist[k]?.delivered || 0) + h.delivered };
    });

    const counts = await AbandonedCart.aggregate([{ $group: { _id: "$status", n: { $sum: 1 } } }]);

    res.json({
      carts: carts.map((c) => ({ ...c, history: hist[c.phone] || { orders: 0, delivered: 0 } })),
      counts: Object.fromEntries(counts.map((c) => [c._id, c.n])),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// PATCH /api/abandoned-carts/:id (admin) — { status, note }
export const updateAbandonedCart = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Not found" });
  const set = {};
  if (["new", "called", "converted", "dismissed"].includes(req.body.status)) set.status = req.body.status;
  if (typeof req.body.note === "string") set.note = req.body.note.slice(0, 500);
  const cart = await AbandonedCart.findByIdAndUpdate(req.params.id, { $set: set }, { returnDocument: "after" });
  if (!cart) return res.status(404).json({ message: "Not found" });
  res.json(cart);
};

// DELETE /api/abandoned-carts/:id (admin)
export const deleteAbandonedCart = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) return res.status(404).json({ message: "Not found" });
  await AbandonedCart.deleteOne({ _id: req.params.id });
  res.json({ message: "Deleted" });
};

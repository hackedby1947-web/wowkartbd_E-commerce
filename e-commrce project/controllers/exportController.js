// 📥 Order CSV download (admin)
// GET /api/orders/export?status=all|delivered&type=orders|meta&from=2026-01-01&to=2026-12-31
//
// type=orders → প্রতিটা order এক লাইনে (সব তথ্য, Excel এ খোলা যায়)
// type=meta   → প্রতিটা customer এক লাইনে, Facebook "Customer list" audience এর format এ
//              (phone, fn, ln, ct, country, value) — Meta নিজে upload এর সময় hash করে নেয়

import Order from "../models/Order.js";

// Excel এ ফোন নম্বরের শুরুর 0 যেন না হারায় → ="01712345678" (Excel এটা লেখা হিসেবে দেখায়)
const excelText = (v) => ({ __raw: `"=""${String(v).replace(/"/g, "")}"""` });

const csvCell = (v) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "object" && v.__raw) return v.__raw;
  let s = String(v);
  // Excel এ "=", "+", "-", "@" দিয়ে শুরু হলে formula হিসেবে চলে — আটকানো
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (rows) => "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n"); // BOM → Excel এ বাংলা ঠিক দেখায়

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "";

const normPhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

const STATUS_BN = {
  pending: "Pending",
  processing: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  returned: "Returned",
};

export const exportOrders = async (req, res) => {
  try {
    const status = req.query.status === "delivered" ? "delivered" : "all";
    const type = req.query.type === "meta" ? "meta" : "orders";

    const filter = {};
    if (status === "delivered") filter.status = "delivered";
    if (req.query.from || req.query.to) {
      filter.createdAt = {};
      if (req.query.from) filter.createdAt.$gte = new Date(`${req.query.from}T00:00:00+06:00`);
      if (req.query.to) filter.createdAt.$lte = new Date(`${req.query.to}T23:59:59.999+06:00`);
    }

    const orders = await Order.find(filter).select("+meta").sort({ createdAt: -1 }).limit(50000).lean();
    const stamp = new Date().toISOString().slice(0, 10);

    // -----------------------------------------------------------------
    // 1) প্রতিটা order
    // -----------------------------------------------------------------
    if (type === "orders") {
      const rows = [
        [
          "Order ID", "তারিখ", "Status", "নাম", "ফোন", "জেলা", "এলাকা", "ঠিকানা",
          "Product", "মোট পরিমাণ", "Product এর দাম", "Delivery charge", "Coupon", "ছাড়", "মোট টাকা",
          "Payment", "Paid", "Tracking code", "Confirmed", "Delivered", "Cancelled/Returned", "Customer ধরন",
        ],
        ...orders.map((o) => {
          const i = o.deliveryInfo || {};
          const items = (o.items || [])
            .map((it) => `${it.title}${it.variantLabel ? ` (${it.variantLabel})` : ""}${it.selectedColor ? ` [${it.selectedColor}]` : ""} x${it.quantity}`)
            .join(" | ");
          const qty = (o.items || []).reduce((a, it) => a + (it.quantity || 1), 0);
          const subtotal = o.subtotal ?? (o.items || []).reduce((a, it) => a + it.price * (it.quantity || 1), 0);
          return [
            String(o._id).slice(-8).toUpperCase(),
            fmtDate(o.createdAt),
            STATUS_BN[o.status] || o.status,
            i.fullName,
            excelText(normPhone(i.phoneNumber) || i.phoneNumber || ""),
            i.city,
            i.area,
            [i.buildingNo, i.address, i.landmark].filter(Boolean).join(", "),
            items,
            qty,
            subtotal,
            o.deliveryFee || 0,
            o.coupon?.code || "",
            o.discount || 0,
            o.totalAmount,
            o.paymentMethod || "COD",
            o.isPaid ? "Yes" : "No",
            o.tracking_code || "",
            fmtDate(o.confirmedAt),
            fmtDate(o.deliveredAt),
            fmtDate(o.cancelledAt || o.returnedAt),
            o.user && o.user !== "guest" ? "Registered" : "Guest",
          ];
        }),
      ];
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="orders-${status}-${stamp}.csv"`);
      return res.send(toCsv(rows));
    }

    // -----------------------------------------------------------------
    // 2) Facebook Customer List — এক customer এক লাইন (ফোন দিয়ে মিলিয়ে)
    // -----------------------------------------------------------------
    const byPhone = new Map();
    for (const o of orders) {
      const phone = normPhone(o.deliveryInfo?.phoneNumber);
      if (!phone) continue;
      const c =
        byPhone.get(phone) ||
        { phone, name: "", city: "", email: "", orders: 0, delivered: 0, returned: 0, cancelled: 0, value: 0, first: o.createdAt, last: o.createdAt, products: new Set() };
      c.orders += 1;
      if (o.status === "delivered") {
        c.delivered += 1;
        c.value += o.totalAmount || 0;
      }
      if (o.status === "returned") c.returned += 1;
      if (o.status === "cancelled") c.cancelled += 1;
      // সবচেয়ে নতুন order এর নাম/জেলা রাখা (list টা নতুন থেকে পুরনো)
      if (!c.name) c.name = o.deliveryInfo?.fullName || "";
      if (!c.city) c.city = o.deliveryInfo?.city || "";
      if (!c.email && o.meta?.email) c.email = o.meta.email;
      if (o.createdAt < c.first) c.first = o.createdAt;
      if (o.createdAt > c.last) c.last = o.createdAt;
      (o.items || []).forEach((it) => c.products.add(it.title));
      byPhone.set(phone, c);
    }

    // Meta যেভাবে নাম চেনে: ছোট হাতের, শুধু অক্ষর
    const clean = (s) => String(s || "").trim().toLowerCase().replace(/[^a-z\u0980-\u09ff]/g, "");

    const rows = [
      // প্রথম ৬টা column Meta নিজে চিনে নেয়; বাকিগুলো আপনার নিজের দেখার জন্য (upload এর সময় "Do not upload" দিন)
      ["phone", "fn", "ln", "ct", "country", "value", "email", "orders", "delivered", "returned", "cancelled", "first_order", "last_order", "products"],
      ...[...byPhone.values()]
        .sort((a, b) => b.value - a.value)
        .map((c) => {
          // "Md Robiul Islam" → fn: robiul, ln: islam (Md/Mst বাদ — Facebook এ সাধারণত থাকে না)
          let parts = String(c.name).trim().split(/\s+/).filter(Boolean);
          if (parts.length > 1 && /^(md|mst|mosammat|mohd)\.?$/i.test(parts[0])) parts = parts.slice(1);
          const fn = parts[0] || "";
          const ln = parts.length > 1 ? parts[parts.length - 1] : "";
          return [
            "88" + c.phone, // 8801712345678 — Meta এর format (দেশের code সহ)
            clean(fn),
            clean(ln),
            clean(c.city),
            "BD",
            c.value,
            c.email || "",
            c.orders,
            c.delivered,
            c.returned,
            c.cancelled,
            fmtDate(c.first).slice(0, 10),
            fmtDate(c.last).slice(0, 10),
            [...c.products].slice(0, 5).join(" | "),
          ];
        }),
    ];

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="facebook-audience-${status}-${stamp}.csv"`);
    res.send(toCsv(rows));
  } catch (error) {
    console.error("Export error:", error);
    res.status(500).json({ message: "CSV তৈরি করা যায়নি" });
  }
};

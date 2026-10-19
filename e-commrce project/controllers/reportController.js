import Order from "../models/Order.js";

const TZ = "Asia/Dhaka";

// GET /api/reports/sales?from=2026-10-01&to=2026-10-31&group=day|month (admin)
export const getSalesReport = async (req, res) => {
  try {
    const group = req.query.group === "month" ? "month" : "day";
    const to = req.query.to ? new Date(`${req.query.to}T23:59:59.999+06:00`) : new Date();
    const from = req.query.from
      ? new Date(`${req.query.from}T00:00:00+06:00`)
      : new Date(to.getTime() - (group === "month" ? 365 : 30) * 24 * 60 * 60 * 1000);

    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      return res.status(400).json({ message: "তারিখ সঠিক নয়" });
    }

    const fmt = group === "month" ? "%Y-%m" : "%Y-%m-%d";
    const match = { createdAt: { $gte: from, $lte: to } };
    const isConfirmed = { $or: [{ $ifNull: ["$confirmedAt", false] }, { $in: ["$status", ["processing", "shipped", "delivered"]] }] };

    // 📈 দিন/মাস অনুযায়ী
    const series = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: fmt, date: "$createdAt", timezone: TZ } },
          orders: { $sum: 1 },
          orderValue: { $sum: "$totalAmount" },
          confirmed: { $sum: { $cond: [isConfirmed, 1, 0] } },
          confirmedValue: { $sum: { $cond: [isConfirmed, "$totalAmount", 0] } },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          deliveredValue: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$totalAmount", 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // 🏆 সবচেয়ে বেশি বিক্রি (confirmed order, cancel/return বাদ)
    const topProducts = await Order.aggregate([
      { $match: { ...match, status: { $in: ["processing", "shipped", "delivered"] } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          title: { $last: "$items.title" },
          image: { $last: { $arrayElemAt: ["$items.images", 0] } },
          quantity: { $sum: "$items.quantity" },
          revenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          profit: { $sum: { $ifNull: ["$items.profit", 0] } },
          orders: { $sum: 1 },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: 15 },
    ]);

    // 📍 কোন জেলা থেকে বেশি অর্ডার
    const topCities = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$deliveryInfo.city",
          orders: { $sum: 1 },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
        },
      },
      { $sort: { orders: -1 } },
      { $limit: 10 },
    ]);

    // 💰 মোট হিসাব (delivered = আসল আয়)
    const [totals] = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          orderValue: { $sum: "$totalAmount" },
          confirmed: { $sum: { $cond: [isConfirmed, 1, 0] } },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          deliveredValue: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$totalAmount", 0] } },
          deliveredProfit: {
            $sum: {
              $cond: [
                { $eq: ["$status", "delivered"] },
                { $subtract: [{ $sum: "$items.profit" }, { $ifNull: ["$discount", 0] }] },
                0,
              ],
            },
          },
          discount: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, { $ifNull: ["$discount", 0] }, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
        },
      },
    ]);

    const t = totals || { orders: 0, orderValue: 0, confirmed: 0, delivered: 0, deliveredValue: 0, deliveredProfit: 0, discount: 0, cancelled: 0, returned: 0 };
    delete t._id;

    res.json({
      from,
      to,
      group,
      totals: {
        ...t,
        avgOrderValue: t.delivered ? Math.round(t.deliveredValue / t.delivered) : 0,
        confirmationRate: t.orders ? Math.round((t.confirmed / t.orders) * 100) : 0,
        deliveryRate: t.delivered + t.returned ? Math.round((t.delivered / (t.delivered + t.returned)) * 100) : 0,
      },
      series: series.map((s) => ({ period: s._id, ...s, _id: undefined })),
      topProducts: topProducts.map((p) => ({ productId: p._id, ...p, _id: undefined })),
      topCities: topCities.map((c) => ({ city: c._id || "অজানা", ...c, _id: undefined })),
    });
  } catch (error) {
    console.error("Report error:", error);
    res.status(500).json({ message: "Report তৈরি করা যায়নি" });
  }
};

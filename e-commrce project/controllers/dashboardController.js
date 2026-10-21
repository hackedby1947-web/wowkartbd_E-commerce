import Order from "../models/Order.js";


export const getDashboardStats = async (req, res) => {
  try {
    // 1️⃣ Delivered orders aggregation
    const result = await Order.aggregate([
      { $match: { status: "delivered" } },
      { $unwind: "$items" },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: { $multiply: ["$items.price", "$items.quantity"] } },
          totalProfit: { $sum: "$items.profit" },
          orderIds: { $addToSet: "$_id" } // আগে $sum:1 ছিল — unwind এর পরে সেটা item গুনত, order না
        }
      },
      { $project: { totalRevenue: 1, totalProfit: 1, totalSales: { $size: "$orderIds" } } }
    ]);

    // 🎟️ Coupon এর ছাড় আয় আর লাভ থেকে বাদ
    const discountAgg = await Order.aggregate([
      { $match: { status: "delivered", discount: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: "$discount" } } },
    ]);
    const totalDiscount = discountAgg[0]?.total || 0;

    const revenue = (result[0]?.totalRevenue || 0) - totalDiscount;
    const profit = (result[0]?.totalProfit || 0) - totalDiscount;
    const sales = result[0]?.totalSales || 0;

    // 2️⃣ Success Rate calculation
    const deliveredCount = await Order.countDocuments({ status: "delivered" });
    const cancelledCount = await Order.countDocuments({ status: "cancelled" });
    const totalProcessed = deliveredCount + cancelledCount;

    let successRate = 0;
    if (totalProcessed > 0) {
      successRate = ((deliveredCount / totalProcessed) * 100).toFixed(2); // 2 decimal
    }

    // 3️⃣ Send response
    res.status(200).json({
      totalRevenue: revenue,
      totalSales: sales,
      totalProfit: profit,
      successRate: Number(successRate) // frontend এ number or string চাইলে `${successRate}%` ব্যবহার করতে পারেন
    });

  } catch (error) {
    res.status(500).json({
      message: "Dashboard stats error",
      error: error.message
    });
  }
};

// export const getDashboardStats = async (req, res) => {
//   try {

//     const result = await Order.aggregate([
//       { $match: { status: "delivered" } },

//       { $unwind: "$items" },

//       {
//         $group: {
//           _id: null,

//           totalRevenue: {
//             $sum: {
//               $multiply: ["$items.price", "$items.quantity"]
//             }
//           },

//           totalProfit: {
//             $sum: "$items.profit"   // ✅ এখানেই profit sum হবে
//           },

//           totalSales: { $sum: 1 }
//         }
//       }
//     ]);

//     const revenue = result[0]?.totalRevenue || 0;
//     const profit = result[0]?.totalProfit || 0;
//     const sales = result[0]?.totalSales || 0;

//     res.status(200).json({
//       totalRevenue: revenue,
//       totalSales: sales,
//       totalProfit: profit
//     });

//   } catch (error) {
//     res.status(500).json({
//       message: "Dashboard stats error",
//       error: error.message
//     });
//   }
// };

// =====================================================================
// 📊 GET /api/dashboard/overview?months=6 (admin) — Dashboard এর সব live তথ্য একসাথে
// =====================================================================
const TZ = "Asia/Dhaka";
const DAY = 24 * 60 * 60 * 1000;

const normPhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

// delivered order এর আয়/লাভ (coupon ছাড় বাদ) — যেকোনো সময়সীমার জন্য
async function deliveredTotals(match = {}) {
  const [r] = await Order.aggregate([
    { $match: { status: "delivered", ...match } },
    {
      $group: {
        _id: null,
        revenue: {
          $sum: {
            $subtract: [
              { $ifNull: ["$subtotal", { $sum: { $map: { input: "$items", as: "i", in: { $multiply: ["$$i.price", "$$i.quantity"] } } } }] },
              { $ifNull: ["$discount", 0] },
            ],
          },
        },
        profit: { $sum: { $subtract: [{ $sum: "$items.profit" }, { $ifNull: ["$discount", 0] }] } },
        sales: { $sum: 1 },
      },
    },
  ]);
  return r || { revenue: 0, profit: 0, sales: 0 };
}

async function successRateOf(match = {}) {
  const [r] = await Order.aggregate([
    { $match: { status: { $in: ["delivered", "cancelled", "returned"] }, ...match } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
    { $group: { _id: null, rows: { $push: { k: "$_id", v: "$n" } } } },
    { $project: { _id: 0, m: { $arrayToObject: "$rows" } } },
  ]);
  const m = r?.m || {};
  const done = (m.delivered || 0) + (m.cancelled || 0) + (m.returned || 0);
  return done ? Math.round(((m.delivered || 0) / done) * 1000) / 10 : 0;
}

const pct = (now, before) => (before > 0 ? Math.round(((now - before) / before) * 1000) / 10 : now > 0 ? null : 0);

export const getDashboardOverview = async (req, res) => {
  try {
    const months = Number(req.query.months) === 12 ? 12 : 6;
    const now = new Date();
    const last30 = new Date(now.getTime() - 30 * DAY);
    const prev30 = new Date(now.getTime() - 60 * DAY);

    // কখন delivered হয়েছে (পুরনো order এ deliveredAt না থাকলে order এর তারিখ)
    const deliveredIn = (from, to) => ({
      $expr: {
        $and: [
          { $gte: [{ $ifNull: ["$deliveredAt", "$createdAt"] }, from] },
          { $lt: [{ $ifNull: ["$deliveredAt", "$createdAt"] }, to] },
        ],
      },
    });

    const seriesStart = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);

    const [all, cur, prev, rateAll, rateCur, ratePrev, seriesRaw, topRaw, recentRaw, todayRaw, pending] = await Promise.all([
      deliveredTotals(),
      deliveredTotals(deliveredIn(last30, now)),
      deliveredTotals(deliveredIn(prev30, last30)),
      successRateOf(),
      successRateOf({ createdAt: { $gte: last30 } }),
      successRateOf({ createdAt: { $gte: prev30, $lt: last30 } }),

      // 📈 মাস অনুযায়ী (delivered আয় + মোট order)
      Order.aggregate([
        { $match: { createdAt: { $gte: seriesStart } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: { $ifNull: ["$deliveredAt", "$createdAt"] }, timezone: TZ } },
            orders: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [
                  { $eq: ["$status", "delivered"] },
                  {
                    $subtract: [
                      { $ifNull: ["$subtotal", { $sum: { $map: { input: "$items", as: "i", in: { $multiply: ["$$i.price", "$$i.quantity"] } } } }] },
                      { $ifNull: ["$discount", 0] },
                    ],
                  },
                  0,
                ],
              },
            },
            profit: {
              $sum: { $cond: [{ $eq: ["$status", "delivered"] }, { $subtract: [{ $sum: "$items.profit" }, { $ifNull: ["$discount", 0] }] }, 0] },
            },
          },
        },
      ]),

      // 👑 সবচেয়ে বেশি কেনা customer (ফোন দিয়ে মিলিয়ে)
      Order.aggregate([
        { $match: { "deliveryInfo.phoneNumber": { $exists: true, $ne: "" } } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: "$deliveryInfo.phoneNumber",
            name: { $first: "$deliveryInfo.fullName" },
            city: { $first: "$deliveryInfo.city" },
            orders: { $sum: 1 },
            delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
            returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
            spent: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$totalAmount", 0] } },
            lastOrderAt: { $max: "$createdAt" },
          },
        },
        { $sort: { spent: -1, orders: -1 } },
        { $limit: 30 },
      ]),

      // 🕒 সাম্প্রতিক order
      Order.find().sort({ createdAt: -1 }).limit(6).select("deliveryInfo.fullName deliveryInfo.city items.title items.quantity totalAmount status createdAt").lean(),

      // আজকের order (বাংলাদেশ সময়)
      Order.aggregate([
        {
          $match: {
            $expr: {
              $eq: [
                { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: TZ } },
                { $dateToString: { format: "%Y-%m-%d", date: "$$NOW", timezone: TZ } },
              ],
            },
          },
        },
        { $group: { _id: null, orders: { $sum: 1 }, value: { $sum: "$totalAmount" } } },
      ]),
      Order.countDocuments({ status: "pending" }),
    ]);

    // একই নম্বর আলাদা format এ থাকলে যোগ করা
    const merged = new Map();
    for (const c of topRaw) {
      const key = normPhone(c._id) || c._id;
      const m = merged.get(key);
      if (!m) merged.set(key, { ...c, phone: key });
      else {
        m.orders += c.orders;
        m.delivered += c.delivered;
        m.returned += c.returned;
        m.spent += c.spent;
        if (c.lastOrderAt > m.lastOrderAt) {
          m.lastOrderAt = c.lastOrderAt;
          m.name = c.name || m.name;
        }
      }
    }
    const topCustomers = [...merged.values()]
      .sort((a, b) => b.spent - a.spent || b.orders - a.orders)
      .slice(0, 6)
      .map(({ _id, ...c }) => c);

    // মাসের তালিকা (ফাঁকা মাস 0 দিয়ে)
    const byMonth = Object.fromEntries(seriesRaw.map((r) => [r._id, r]));
    const series = Array.from({ length: months }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (months - 1) + i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const r = byMonth[key] || {};
      return {
        name: d.toLocaleString("en-US", { month: "short" }) + (months === 12 ? ` ${String(d.getFullYear()).slice(2)}` : ""),
        revenue: Math.round(r.revenue || 0),
        profit: Math.round(r.profit || 0),
        orders: r.orders || 0,
      };
    });

    res.json({
      totals: {
        revenue: Math.round(all.revenue),
        profit: Math.round(all.profit),
        sales: all.sales,
        successRate: rateAll,
      },
      // গত ৩০ দিন বনাম তার আগের ৩০ দিন
      trends: {
        revenue: pct(cur.revenue, prev.revenue),
        profit: pct(cur.profit, prev.profit),
        sales: pct(cur.sales, prev.sales),
        successRate: Math.round((rateCur - ratePrev) * 10) / 10,
      },
      last30: { revenue: Math.round(cur.revenue), profit: Math.round(cur.profit), sales: cur.sales },
      today: { orders: todayRaw[0]?.orders || 0, value: todayRaw[0]?.value || 0 },
      pending,
      series,
      topCustomers,
      recent: recentRaw.map((o) => ({
        id: String(o._id).slice(-8).toUpperCase(),
        name: o.deliveryInfo?.fullName,
        city: o.deliveryInfo?.city,
        title: o.items?.[0]?.title + (o.items?.length > 1 ? ` +${o.items.length - 1}` : ""),
        amount: o.totalAmount,
        status: o.status,
        createdAt: o.createdAt,
      })),
      updatedAt: now,
    });
  } catch (error) {
    console.error("Dashboard overview error:", error);
    res.status(500).json({ message: "Dashboard তথ্য আনা যায়নি" });
  }
};

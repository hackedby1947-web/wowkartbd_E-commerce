import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { getDeliveryFeeForCity } from "./deliveryFeeController.js";
import axios from "axios";
import mongoose from "mongoose";
import { changeOrderStatus, trackMetaEvent, META_EVENTS } from "../services/orderLifecycle.js";
import { sendOrderSms } from "../services/sms.js";
import { evaluateCoupon, reserveCoupon, releaseCoupon } from "../services/coupon.js";
import { deductItemStock, checkLowStock } from "../services/inventory.js";
import { notifyNewOrder } from "../services/notify.js";
import { checkCourier, autoCheckCourier, getCachedCourierChecks, courierCheckEnabled, getRawCourierCheck } from "../services/courierCheck.js";
import AbandonedCart from "../models/AbandonedCart.js";

// Facebook cookie গুলো সঠিক format এ আছে কিনা (fb.1.<time>.<id>)
// ---------- Order input validation ----------
const MAX_ITEMS = 20;      // একটা order এ সর্বোচ্চ আলাদা item
const MAX_QTY = 20;        // একটা item সর্বোচ্চ কয়টা

// 01712345678 / +8801712345678 / 01712-345678 → 01712345678 (ভুল হলে null)
const normalizePhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

const cleanStr = (v, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

const safeFbCookie = (v) => (typeof v === "string" && /^fb\.\d\.\d+\.[\w-]+$/.test(v) ? v.slice(0, 300) : undefined);


// export const createOrder = async (req, res) => {
//   try {

//     const { user, items, deliveryInfo } = req.body;

//     if (!items || items.length === 0) {
//       return res.status(400).json({
//         message: "No items in order"
//       });
//     }

//     if (
//       !deliveryInfo ||
//       !deliveryInfo.fullName ||
//       !deliveryInfo.phoneNumber ||
//       !deliveryInfo.region ||
//       !deliveryInfo.city
//     ) {
//       return res.status(400).json({
//         message: "Delivery info incomplete"
//       });
//     }

//     let orderItems = [];
//     let subtotal = 0;
//     let totalProfit = 0;

//     // 🔒 STOCK CHECK + PROFIT CALCULATION
//     for (let item of items) {

//       const product = await Product.findById(item.productId);

//       if (!product) {
//         return res.status(404).json({
//           message: "Product not found"
//         });
//       }

//       if (!product.inStock || product.stock < item.quantity) {
//         return res.status(400).json({
//           message: `${product.title} is out of stock`
//         });
//       }

//       const price = product.price;
//       const costPrice = product.costPrice;


//       const itemTotal = price * item.quantity;
//       const profit = (price - costPrice) * item.quantity;

//       subtotal += itemTotal;
//       totalProfit += profit;

//       orderItems.push({
//         productId: product._id,
//         title: product.title,
//         price,
//         costPrice,
//         quantity: item.quantity,
//         profit,
//         selectedColor: item.selectedColor || null,
//         images: product.images || []
//       });
//     }

//     // 🚚 DELIVERY FEE FROM DATABASE
//     const deliveryZone = await DeliveryFee.findOne({
//       region: deliveryInfo.region
//     });

//     const deliveryFee = deliveryZone ? deliveryZone.fee : 0;

//     const totalAmount = subtotal + deliveryFee;

//     // 📦 CREATE ORDER
//     const newOrder = new Order({
//       user: user || "guest",
//       items: orderItems,
//       totalAmount,
//       deliveryFee,
//       deliveryInfo
//     });

//     await newOrder.save();

//     // 📉 UPDATE STOCK
//     for (let item of orderItems) {

//       const product = await Product.findById(item.productId);

//       product.stock -= item.quantity;

//       if (product.stock <= 0) {
//         product.stock = 0;
//         product.inStock = false;
//       }

//       await product.save();
//     }
  
//        global.io.emit("new-order", newOrder);

//     res.status(201).json({
//       message: "Order confirmed",
//       order: newOrder
//     });

//   } catch (error) {

//     console.error("Order error:", error);

//     res.status(500).json({
//       message: "Server error",
//       error: error.message
//     });
//   }
// };

export const createOrder = async (req, res) => {
  // ❗ order কেন বাতিল হলো — server log এ থাকে (ফোনের শেষ ৩ সংখ্যা ছাড়া বাকিটা লুকানো)
  const reject = (code, body) => {
    const ph = String(req.body?.deliveryInfo?.phoneNumber || "").replace(/.(?=.{3})/g, "*");
    console.warn(`🚫 Order rejected (${code}): ${body.message} · phone=${ph} · ua=${String(req.get("user-agent") || "").slice(0, 80)}`);
    return res.status(code).json(body);
  };
  try {
    const { user, items, deliveryInfo: rawInfo, fbp, fbc, eventSourceUrl, email, couponCode } = req.body;

    // 🔁 network সমস্যায় customer আবার চাপলে — আগেই হয়ে যাওয়া অর্ডারটাই ফেরত (দুইবার অর্ডার হবে না)
    const clientKey = typeof req.body.clientKey === "string" && /^[A-Za-z0-9_-]{10,80}$/.test(req.body.clientKey) ? req.body.clientKey : undefined;
    if (clientKey) {
      const existing = await Order.findOne({ clientKey }).lean();
      if (existing) {
        console.log(`🔁 Same order retried (${clientKey.slice(0, 8)}…) — আগের অর্ডার ফেরত`);
        return res.status(200).json({ message: "Order confirmed", order: existing, repeated: true });
      }
    }

    // 🔒 কার order — body থেকে না, login token থেকে।
    // আগে body তে অন্য কারো user id দিলে order তার "My Orders" এ চলে যেত।
    if (user && user !== "guest" && !req.user) {
      // logged-in customer এর token এর মেয়াদ শেষ → 401 দিলে website নিজে token refresh করে আবার পাঠায়
      return reject(401, { message: "Session expired, please try again" });
    }
    const orderUser = req.user?.id || "guest";

    // 🔒 Items check
    if (!Array.isArray(items) || items.length === 0) {
      return reject(400, { message: "No items in order" });
    }
    if (items.length > MAX_ITEMS) {
      return reject(400, { message: `একটা অর্ডারে সর্বোচ্চ ${MAX_ITEMS}টি আইটেম দেওয়া যাবে` });
    }
    for (const item of items) {
      const q = Number(item?.quantity);
      if (!mongoose.Types.ObjectId.isValid(item?.productId)) {
        return reject(400, { message: "Invalid product" });
      }
      if (item.variantId && !mongoose.Types.ObjectId.isValid(item.variantId)) {
        return reject(400, { message: "Invalid size/variant" });
      }
      // আগে -5, 0, 1.5 ইত্যাদি quantity দিলে total negative হতো আর stock বেড়ে যেত
      if (!Number.isInteger(q) || q < 1 || q > MAX_QTY) {
        return reject(400, { message: `পরিমাণ ১ থেকে ${MAX_QTY} এর মধ্যে হতে হবে` });
      }
      item.quantity = q;
    }

    // 🔒 Delivery info check + পরিষ্কার করা
    const phone = normalizePhone(rawInfo?.phoneNumber);
    const deliveryInfo = {
      fullName: cleanStr(rawInfo?.fullName, 100),
      phoneNumber: phone,
      region: cleanStr(rawInfo?.region, 100),
      city: cleanStr(rawInfo?.city, 100),
      buildingNo: cleanStr(rawInfo?.buildingNo, 200),
      area: cleanStr(rawInfo?.area, 100),
      address: cleanStr(rawInfo?.address, 500),
      landmark: cleanStr(rawInfo?.landmark, 200),
    };
    // জেলা এখন ঐচ্ছিক (না দিলে default delivery charge, admin call করে জেনে নেবে) — শুধু নাম লাগবে
    if (deliveryInfo.fullName.length < 2) {
      return reject(400, { message: "আপনার নাম লিখুন" });
    }
    if (!phone) {
      return reject(400, { message: "সঠিক মোবাইল নম্বর দিন (যেমন 01712345678)" });
    }

    let orderItems = [];
    let subtotal = 0;
    let totalProfit = 0;

    // একই product/variant একাধিক লাইনে (আলাদা রঙ) থাকলে মোট পরিমাণ দিয়ে stock check
    const qtyByProduct = {};
    const qtyByVariant = {};
    for (const item of items) {
      const key = String(item.productId);
      qtyByProduct[key] = (qtyByProduct[key] || 0) + item.quantity;
      if (item.variantId) {
        const vk = `${key}:${item.variantId}`;
        qtyByVariant[vk] = (qtyByVariant[vk] || 0) + item.quantity;
      }
    }

    // 🔒 STOCK CHECK + PROFIT CALCULATION
    for (let item of items) {
      const product = await Product.findById(item.productId);
      // unpublished / deleted product অর্ডার করা যাবে না
      if (!product || product.status !== "published") {
        return reject(404, { message: "Product not found" });
      }

      // 🎛️ Variant (size/মডেল) — variant থাকা product এ variant বাছাই বাধ্যতামূলক
      let variant = null;
      if (product.variants?.length) {
        variant = item.variantId ? product.variants.id(item.variantId) : null;
        if (!variant) {
          return reject(400, { message: `${product.title} এর ${product.variantLabel || "size"} বাছাই করুন` });
        }
        if (variant.stock < qtyByVariant[`${product._id}:${variant._id}`]) {
          return reject(400, { message: `${product.title} (${variant.label}) stock এ নেই` });
        }
      } else if (!product.inStock || product.stock < qtyByProduct[String(product._id)]) {
        return reject(400, {
          message: `${product.title} is out of stock`
        });
      }

      const price = variant ? variant.price : product.price;
      const costPrice = variant?.costPrice ?? product.costPrice ?? 0;

      const itemTotal = price * item.quantity;
      const profit = (price - costPrice) * item.quantity;

      subtotal += itemTotal;
      totalProfit += profit;

      orderItems.push({
        productId: product._id,
        title: product.title,
        price,
        costPrice,
        quantity: item.quantity,
        profit,
        selectedColor: cleanStr(item.selectedColor, 50) || null,
        variantId: variant?._id,
        variantLabel: variant?.label,
        deliveryEnabled: product.deliveryEnabled !== false, // false হলেই Free Delivery
        images: product.images || []
      });
    }

    // 🚚 DELIVERY FEE (সবসময় backend থেকে হিসাব হয়)
    // জেলা "Dhaka" হলে ঢাকার ভেতরের fee, নাহলে বাইরের fee — admin panel এর Delivery Fee পেজ থেকে বদলানো যায়
    // যে product এ deliveryEnabled নেই সেটা free delivery; সব product free হলে fee 0
    const chargeDelivery = orderItems.some((it) => it.deliveryEnabled);
    const deliveryFee = chargeDelivery ? await getDeliveryFeeForCity(deliveryInfo.city) : 0;

    // 🎟️ COUPON (সবসময় server এ যাচাই — browser এর হিসাব বিশ্বাস করা হয় না)
    let discount = 0;
    let couponInfo;
    if (couponCode) {
      const result = await evaluateCoupon({ code: couponCode, subtotal, deliveryFee, phone, items: orderItems });
      if (!result.ok) return reject(400, { message: result.message, couponError: true });

      const reserved = await reserveCoupon(result.coupon._id);
      if (!reserved) {
        return reject(400, { message: "এই coupon এর ব্যবহার শেষ হয়ে গেছে", couponError: true });
      }
      discount = result.discount;
      couponInfo = { code: result.coupon.code, type: result.coupon.type, discount };
    }

    // Calculate totalAmount backend-side
    const totalAmount = Math.max(0, subtotal + deliveryFee - discount);

    // 📦 CREATE ORDER
    const newOrder = new Order({
      user: orderUser,
      items: orderItems,
      subtotal,
      discount,
      coupon: couponInfo,
      clientKey,
      totalAmount,
      deliveryFee,
      deliveryInfo,

      // 📊 Meta Conversions API এর জন্য (পরে confirm/deliver হলে server থেকে event যাবে)
      meta: {
        fbp: safeFbCookie(fbp),
        fbc: safeFbCookie(fbc),
        clientIp: req.ip,
        userAgent: req.get("user-agent")?.slice(0, 500),
        eventSourceUrl: typeof eventSourceUrl === "string" ? eventSourceUrl.slice(0, 500) : undefined,
        email: typeof email === "string" ? email.slice(0, 200) : undefined,
      },
    });

    try {
      await newOrder.save();
    } catch (err) {
      if (couponInfo) await releaseCoupon(couponInfo.code); // order না হলে coupon এর ব্যবহার ফেরত
      // একই সময়ে দুইবার এসে গেলে — প্রথমটাই ফেরত
      if (err?.code === 11000 && clientKey) {
        const existing = await Order.findOne({ clientKey }).lean();
        if (existing) return res.status(200).json({ message: "Order confirmed", order: existing, repeated: true });
      }
      throw err;
    }

    // 📉 UPDATE STOCK (variant হলে variant এর stock ও কমে)
    for (const item of orderItems) {
      await deductItemStock(item);
    }

    // ⚠️ Stock কম হলে admin কে জানানো, 🔔 নতুন order এর খবর, 🛒 abandoned cart "converted"
    checkLowStock(orderItems.map((i) => i.productId));
    notifyNewOrder(newOrder);
    autoCheckCourier(phone); // 🚚 সব courier এর history (FraudBD) — চালু থাকলে
    AbandonedCart.updateMany(
      { phone, status: { $in: ["new", "called"] } },
      { $set: { status: "converted", convertedOrder: newOrder._id } }
    ).catch(() => {});

    // 📊 Meta: শুধু "OrderSubmitted" (এটা sale না)। browser pixel ও একই event_id দেয়, তাই Meta একবারই গোনে।
    trackMetaEvent(newOrder._id, META_EVENTS.SUBMITTED, { eventId: `submitted_${newOrder._id}` }).catch(() => {});

    // 📱 Customer কে "অর্ডার পেয়েছি" SMS (background এ)
    sendOrderSms(newOrder._id, "placed");

    // response এ customer এর IP/browser info পাঠানো হবে না
    newOrder.meta = undefined;

    // Emit new order event
    global.io.to("admins").emit("new-order", newOrder); // 🔒 শুধু admin (customer এর ঠিকানা/ফোন আছে)

    res.status(201).json({
      message: "Order confirmed",
      order: newOrder
    });

  } catch (error) {
    console.error("Order error:", error);
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};

export const getOrders = async (req, res) => {
  try {

    const { status } = req.query;

    let filter = {};

    // status থাকলে filter apply
    if (status) {
      filter.status = status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });



    res.status(200).json(orders);

  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};
// controllers/orderController.js

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    // ডাটাবেজে _id অথবা tran_id (অনলাইন পেমেন্টের জন্য) দিয়ে খোঁজা
    const order = await Order.findOne({
      $or: [
        { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }, // MongoDB ID ফরম্যাট চেক
        { tran_id: id } // SSLCommerz এর ট্রানজেকশন আইডি
      ].filter(Boolean)
    }).lean();

    if (!order) {
      return res.status(404).json({ message: "অর্ডার পাওয়া যায়নি" });
    }

    // Admin বা order এর মালিক → পুরো order
    const isOwner = req.user && order.user === req.user.id;
    if (req.admin || isOwner) return res.status(200).json(order);

    // 🔒 বাকিরা (শুধু order id জানে) → নাম/ফোন/ঠিকানা ছাড়া, শুধু success page এর তথ্য
    res.status(200).json({
      _id: order._id,
      status: order.status,
      isPaid: order.isPaid,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      totalAmount: order.totalAmount,
      deliveryFee: order.deliveryFee,
      createdAt: order.createdAt,
      items: (order.items || []).map((i) => ({
        productId: i.productId,
        title: i.title,
        price: i.price,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        images: (i.images || []).slice(0, 1),
      })),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get orders for a specific user

export const getMyOrders = async (req, res) => {
  try {
    console.log("USER FROM TOKEN:", req.user); // 🔥 debug

    const orders = await Order.find({ user: req.user.id });

    res.json({ success: true, orders });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: err.message });
  }
};



export const updateOrderStatus = async (req, res) => {
  try {

    const { id } = req.params;
    const { status } = req.body;

    // ✅ সব status change এখন একটা জায়গা দিয়ে — confirmed/delivered/cancelled/returned আলাদা track হয়
    const order = await changeOrderStatus(id, status, { source: "admin" });

    if (!order) {
      return res.status(404).json({
        message: "Order not found"
      });
    }

       // 🔴 REALTIME UPDATE
    global.io.to("admins").emit("order-updated", order);

    res.status(200).json({
      message: "Order status updated",
      order
    });

  } catch (error) {
    res.status(error.statusCode || 500).json({
      message: "Failed to update order",
      error: error.message
    });
  }
};


// export const getOrderStats = async (req, res) => {
//   try {

//     const totalOrders = await Order.countDocuments();

//     const pending = await Order.countDocuments({ status: "pending" });

//     const delivered = await Order.countDocuments({ status: "delivered" });

//     const cancelled = await Order.countDocuments({ status: "cancelled" });

//     res.status(200).json({
//       totalOrders,
//       pending,
//       delivered,
//       cancelled
//     });

//   } catch (error) {

//     res.status(500).json({
//       message: "Failed to get stats",
//       error: error.message
//     });

//   }
// };



// export const getOrderStats = async (req, res) => {
//   try {

//     const totalOrders = await Order.countDocuments();

//     const pending = await Order.countDocuments({ status: "pending" });

//     const delivered = await Order.countDocuments({ status: "delivered" });

//     const cancelled = await Order.countDocuments({ status: "cancelled" });

//     // success rate calculation
//     const totalProcessed = delivered + cancelled;

//     let successRate = 0;

//     if (totalProcessed > 0) {
//       successRate = ((delivered / totalProcessed) * 100).toFixed(2);
//     }

//     res.status(200).json({
//       totalOrders,
//       pending,
//       delivered,
//       cancelled,
//       successRate: Number(successRate)
//     });

//   } catch (error) {

//     res.status(500).json({
//       message: "Failed to get stats",
//       error: error.message
//     });

//   }
// };



export const getOrderStats = async (req, res) => {
  try {
    const stats = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
          processing: { $sum: { $cond: [{ $eq: ["$status", "processing"] }, 1, 0] } },
          shipped: { $sum: { $cond: [{ $eq: ["$status", "shipped"] }, 1, 0] } },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
          // কখনো confirm হয়েছিল এমন order (পরে cancel/return হলেও)
          confirmed: { $sum: { $cond: [{ $ifNull: ["$confirmedAt", false] }, 1, 0] } },
          deliveredValue: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, "$totalAmount", 0] } }
        }
      }
    ]);

    // যদি ডাটাবেজ খালি থাকে তবে ডিফল্ট ভ্যালু সেট করা
    const data = stats[0] || { 
      totalOrders: 0, 
      pending: 0, 
      processing: 0, 
      shipped: 0, 
      delivered: 0, 
      cancelled: 0,
      returned: 0,
      confirmed: 0,
      deliveredValue: 0
    };

    // Success Rate ক্যালকুলেশন (আপনার আগের লজিক অনুযায়ী)
    const totalProcessed = data.delivered + data.cancelled + data.returned;
    let successRate = 0;

    if (totalProcessed > 0) {
      successRate = ((data.delivered / totalProcessed) * 100).toFixed(2);
    }

    res.status(200).json({
      totalOrders: data.totalOrders,
      pending: data.pending,
      processing: data.processing,
      shipped: data.shipped,
      delivered: data.delivered,
      cancelled: data.cancelled,
      returned: data.returned,
      confirmed: data.confirmed,
      deliveredValue: data.deliveredValue,
      // courier এ যাওয়ার পর কত % delivered হয়েছে (return বাদে)
      deliveryRate: data.delivered + data.returned > 0
        ? Number(((data.delivered / (data.delivered + data.returned)) * 100).toFixed(2))
        : 0,
      // নতুন order এর মধ্যে কত % confirm হয়েছে
      confirmationRate: data.totalOrders > 0
        ? Number(((data.confirmed / data.totalOrders) * 100).toFixed(2))
        : 0,
      successRate: Number(successRate)
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to get stats",
      error: error.message
    });
  }
};



export const sendToSteadfast = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findById(id);

    if (!order) return res.status(404).json({ message: "Order not found" });

    // ✅ ডাইনামিক এবং পরিষ্কার অ্যাড্রেস ফরম্যাটিং
  
const info = order.deliveryInfo;

// ১. সবগুলো ফিল্ডকে আগে একটা লম্বা স্ট্রিংয়ে নিয়ে নিন
const rawAddress = [
  info.buildingNo, 
  info.landmark, 
  info.area, 
  info.city, 
  info.region
].filter(Boolean).join(", ");

// ২. কমা দিয়ে ভেঙে শব্দগুলো আলাদা করুন
const words = rawAddress.split(",").map(word => word.trim());

// ৩. Case-insensitive ভাবে ডুপ্লিকেট চেক করা
const seen = new Set();
const finalAddressParts = [];

for (const word of words) {
  const lowerWord = word.toLowerCase();
  // যদি শব্দটি আগে না দেখা হয়ে থাকে (ছোট/বড় হাতের পার্থক্য না করে)
  if (!seen.has(lowerWord)) {
    seen.add(lowerWord);
    finalAddressParts.push(word); // অরিজিনাল শব্দটি পুশ করুন
  }
}

const finalAddress = finalAddressParts.filter(Boolean).join(", ");

console.log("Final Clean Address:", finalAddress);

    // ইনভয়েস জেনারেট
    // const invoice = "ORD-" + order._id.toString().slice(-6);

    // API Credentials (এগুলো .env এ রাখা ভালো, তবে আপনার চাহিদা অনুযায়ী এখানে আপডেট করলাম)
    // const apiKey = "<removed — .env থেকে নিন>";
    // const secretKey = "<removed — .env থেকে নিন>";
    // const baseURL = "https://portal.packzy.com/api/v1/create_order";

    const apiKey = process.env.STEADFAST_API_KEY;
    const secretKey = process.env.STEADFAST_SECRET_KEY;
    const baseURL = process.env.STEADFAST_BASE_URL;

    const response = await axios.post(
      baseURL,
      {
        invoice: order._id.toString(),
        recipient_name: info.fullName,
        recipient_phone: info.phoneNumber,
        recipient_address: finalAddress, // সুন্দরভাবে সাজানো অ্যাড্রেস
        // bKash এ আগেই টাকা দিলে courier কে টাকা তুলতে হবে না
        cod_amount: order.isPaid ? 0 : Math.round(order.totalAmount),
        note: "Babu's Father Ecommerce Order"
      },
      {
        headers: {
          "Api-Key": apiKey,
          "Secret-Key": secretKey,
          "Content-Type": "application/json"
        }
      }
    );

    console.log("Steadfast Success:", response.data);

    if (response.data.status === 200) {
      const { tracking_code, consignment_id } = response.data.consignment;
      
      // ✅ Courier এ পাঠানো মানে order confirmed → Meta তে Purchase যাবে
      const updated = await changeOrderStatus(order._id, "shipped", {
        source: "steadfast",
        extra: { tracking_code, consignment_id },
      });
      global.io?.to("admins").emit("order-updated", updated);
      
      return res.json({ 
        message: "Sent to Steadfast 🚚", 
        tracking_code: tracking_code 
      });
    } else {
      return res.status(400).json({ message: response.data.message });
    }

  } catch (error) {
    if (error.response) {
      console.log("Server Error Data:", error.response.data);
    } else {
      console.log("Request Error:", error.message);
    }
    res.status(500).json({ message: "Failed to connect to Steadfast" });
  }
};

// export const sendToSteadfast = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const order = await Order.findById(id);

//     if (!order) return res.status(404).json({ message: "Order not found" });

//     const invoice = "ORD-" + order._id.toString().slice(-6);
//     const addressDetails = `${order.deliveryInfo.address}, ${order.deliveryInfo.city}`;

//     // সরাসরি ভ্যালু বসিয়ে টেস্ট (ডিবাগিং এর জন্য)
//     const apiKey = "<removed — .env থেকে নিন>";
//     const secretKey = "<removed — .env থেকে নিন>";
//     const baseURL = "https://portal.packzy.com/api/v1/create_order";

//     console.log("Sending to:", baseURL);

//     const response = await axios.post(
//       baseURL,
//       {
//         invoice: invoice,
//         recipient_name: order.deliveryInfo.fullName,
//         recipient_phone: order.deliveryInfo.phoneNumber,
//         recipient_address: addressDetails,
//         cod_amount: Math.round(order.totalAmount),
//         note: "E-commerce Order"
//       },
//       {
//         headers: {
//           "Api-Key": apiKey,
//           "Secret-Key": secretKey,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     console.log("Steadfast Success:", response.data);

//     if (response.data.status === 200) {
//         order.tracking_code = response.data.consignment.tracking_code;
//         order.status = "shipped";
//         await order.save();
//         return res.json({ message: "Sent!", tracking_code: order.tracking_code });
//     } else {
//         return res.status(400).json({ message: response.data.message });
//     }

//   } catch (error) {
//     // এখানে এরর ডিটেইলস প্রিন্ট হবে
//     if (error.response) {
//       console.log("Server Error Data:", error.response.data);
//       console.log("Server Error Status:", error.response.status);
//     } else if (error.request) {
//       console.log("No response received from Steadfast. Network issue?");
//     } else {
//       console.log("Request Error:", error.message);
//     }

//     res.status(500).json({ message: "Failed to connect to Steadfast" });
//   }
// };

// export const sendToSteadfast = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const order = await Order.findById(id);

//     if (!order) {
//       return res.status(404).json({ message: "Order not found" });
//     }

//     if (order.tracking_code) {
//       return res.status(400).json({ message: "Already sent to Steadfast" });
//     }

//     // ✅ এড্রেস ফরম্যাট সুন্দর করা (অপ্রয়োজনীয় স্পেস রিমুভ)
//     const addressDetails = [
//       order.deliveryInfo.buildingNo,
//       order.deliveryInfo.area,
//       order.deliveryInfo.city
//     ].filter(Boolean).join(", "); // সবগুলোকে কমা দিয়ে জোড়া দিবে

//     const invoice = "ORD-" + order._id.toString().slice(-6);

//     // 🚀 Steadfast API call
//     const response = await axios.post(
//       `${process.env.STEADFAST_BASE_URL}/create_order`,
//       {
//         invoice: invoice,
//         recipient_name: order.deliveryInfo.fullName,
//         recipient_phone: order.deliveryInfo.phoneNumber,
//         recipient_address: addressDetails || order.deliveryInfo.address,
//         cod_amount: order.totalAmount,
//         note: "Ecommerce order"
//       },
//       {
//         headers: {
//           "Api-Key": process.env.STEADFAST_API_KEY,
//           "Secret-Key": process.env.STEADFAST_SECRET_KEY,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     // স্টেডফাস্টের রেসপন্স চেক (অবশ্যই status code ২০০ হতে হবে)
//     if (response.data && response.data.status === 200) {
//       const data = response.data.consignment;

//       order.tracking_code = data.tracking_code;
//       order.consignment_id = data.consignment_id;
//       order.status = "shipped"; // ✅ স্ট্যাটাস আপডেট

//       await order.save();

//       if (req.io) {
//         req.io.emit("order-updated", order);
//       }

//       return res.json({
//         message: "Sent to Steadfast 🚚",
//         tracking_code: data.tracking_code
//       });
//     } else {
//       throw new Error(response.data.message || "Steadfast API error");
//     }

//   } catch (error) {
//     console.error("Steadfast Error:", error.response?.data || error.message);
//     res.status(500).json({
//       message: error.response?.data?.message || "Delivery request failed"
//     });
//   }
// };

// =====================================================================
// 📦 Order tracking (login ছাড়া) — POST /api/orders/track { orderId, phone }
// =====================================================================
export const trackOrder = async (req, res) => {
  try {
    const phone = normalizePhone(req.body.phone);
    const rawId = String(req.body.orderId || "").trim().replace(/^#/, "").toLowerCase();

    if (!phone) return res.status(400).json({ message: "সঠিক মোবাইল নম্বর দিন" });
    if (!/^[0-9a-f]{6,24}$/.test(rawId)) return res.status(400).json({ message: "সঠিক Order ID দিন" });

    const phones = [phone, "+88" + phone, "88" + phone];
    let order = null;

    if (rawId.length === 24) {
      order = await Order.findOne({ _id: rawId, "deliveryInfo.phoneNumber": { $in: phones } }).lean();
    } else {
      // ছোট ID (#AB12CD34) — এই নম্বরের order গুলোর মধ্যে খোঁজা
      const list = await Order.find({ "deliveryInfo.phoneNumber": { $in: phones } })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
      order = list.find((o) => String(o._id).endsWith(rawId)) || null;
    }

    // নম্বর আর ID না মিললে একই উত্তর — কারো order আছে কিনা বোঝা যাবে না
    if (!order) return res.status(404).json({ message: "এই Order ID আর ফোন নম্বরে কোনো অর্ডার পাওয়া যায়নি" });

    res.json({
      id: String(order._id).slice(-8).toUpperCase(),
      status: order.status,
      createdAt: order.createdAt,
      confirmedAt: order.confirmedAt,
      deliveredAt: order.deliveredAt,
      cancelledAt: order.cancelledAt,
      returnedAt: order.returnedAt,
      customerName: String(order.deliveryInfo?.fullName || "").split(" ")[0],
      city: order.deliveryInfo?.city,
      items: (order.items || []).map((i) => ({
        productId: i.productId,
        title: i.title,
        price: i.price,
        quantity: i.quantity,
        selectedColor: i.selectedColor,
        image: i.images?.[0],
      })),
      subtotal: order.subtotal ?? (order.items || []).reduce((a, i) => a + i.price * i.quantity, 0),
      deliveryFee: order.deliveryFee || 0,
      discount: order.discount || 0,
      totalAmount: order.totalAmount,
      isPaid: Boolean(order.isPaid),
      trackingCode: order.tracking_code || null,
      courierTrackingUrl: order.tracking_code ? `https://steadfast.com.bd/t/${order.tracking_code}` : null,
    });
  } catch (error) {
    console.error("Track order error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// =====================================================================
// 🚩 Customer history (admin) — GET /api/orders/customer-history?phones=017..,018..
// এই নম্বরে আগে কয়টা order, কয়টা delivered, কয়টা return/cancel — fake order চেনার জন্য
// =====================================================================
export const getCustomerHistory = async (req, res) => {
  try {
    const list = [...new Set(String(req.query.phones || "").split(",").map(normalizePhone).filter(Boolean))].slice(0, 100);
    if (!list.length) return res.json({});

    const variants = list.flatMap((p) => [p, "+88" + p, "88" + p]);
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const rows = await Order.aggregate([
      { $match: { "deliveryInfo.phoneNumber": { $in: variants } } },
      {
        $group: {
          _id: "$deliveryInfo.phoneNumber",
          total: { $sum: 1 },
          delivered: { $sum: { $cond: [{ $eq: ["$status", "delivered"] }, 1, 0] } },
          returned: { $sum: { $cond: [{ $eq: ["$status", "returned"] }, 1, 0] } },
          cancelled: { $sum: { $cond: [{ $eq: ["$status", "cancelled"] }, 1, 0] } },
          open: { $sum: { $cond: [{ $in: ["$status", ["pending", "processing", "shipped"]] }, 1, 0] } },
          recent: { $sum: { $cond: [{ $gte: ["$createdAt", dayAgo] }, 1, 0] } },
          lastOrderAt: { $max: "$createdAt" },
        },
      },
    ]);

    // একই নম্বর আলাদা format এ থাকলে যোগ করা
    const out = {};
    for (const r of rows) {
      const key = normalizePhone(r._id);
      if (!key) continue;
      const acc = out[key] || { total: 0, delivered: 0, returned: 0, cancelled: 0, open: 0, recent: 0, lastOrderAt: null };
      for (const k of ["total", "delivered", "returned", "cancelled", "open", "recent"]) acc[k] += r[k];
      if (!acc.lastOrderAt || r.lastOrderAt > acc.lastOrderAt) acc.lastOrderAt = r.lastOrderAt;
      out[key] = acc;
    }

    // ঝুঁকির মাত্রা
    for (const [key, h] of Object.entries(out)) {
      const bad = h.returned + h.cancelled;
      const finished = h.delivered + bad;
      const reasons = [];
      let level = h.total <= 1 ? "new" : "good";

      if (h.returned >= 2 && h.returned >= h.delivered) {
        level = "high";
        reasons.push(`${h.returned}টা return`);
      } else if (finished >= 3 && h.delivered / finished < 0.5) {
        level = "high";
        reasons.push(`সফল মাত্র ${Math.round((h.delivered / finished) * 100)}%`);
      } else if (h.returned >= 1 || h.cancelled >= 2) {
        level = "medium";
        if (h.returned) reasons.push(`${h.returned}টা return`);
        if (h.cancelled) reasons.push(`${h.cancelled}টা cancel`);
      }
      if (h.recent >= 3 || h.open >= 3) {
        if (level !== "high") level = "medium";
        reasons.push(`২৪ ঘণ্টায় ${h.recent}টা order`);
      }

      out[key] = { ...h, level, reasons, successRate: finished ? Math.round((h.delivered / finished) * 100) : null };
    }

    // 🚚 সব courier এর history (FraudBD cache থেকে — নতুন credit খরচ হয় না)
    const enabled = courierCheckEnabled();
    const cached = enabled ? await getCachedCourierChecks(list) : {};
    const RANK = { new: 0, good: 1, medium: 2, high: 3 };
    for (const p of list) {
      const own = out[p] || { total: 0, delivered: 0, returned: 0, cancelled: 0, open: 0, recent: 0, level: "new", reasons: [], successRate: null };
      const c = cached[p];
      if (c) {
        own.courier = { total: c.total, success: c.success, cancel: c.cancel, successRate: c.successRate, level: c.level, reasons: c.reasons, couriers: c.couriers, reportCount: c.reportCount || 0, checkedAt: c.checkedAt };
        // দুটোর মধ্যে বেশি ঝুঁকিরটা ধরা (নিজের site এ নতুন কিন্তু courier এ খারাপ হলে সতর্ক)
        if (RANK[c.level] > RANK[own.level] && c.level !== "good") {
          own.level = c.level;
          own.reasons = [...own.reasons, ...c.reasons];
        } else if (own.level === "new" && c.level === "good") {
          own.level = "good";
        }
      }
      own.courierEnabled = enabled;
      out[p] = own;
    }

    res.json(out);
  } catch (error) {
    console.error("Customer history error:", error);
    res.status(500).json({ message: "Server error" });
  }
};


// 🚚 GET /api/orders/courier-check?phone=017..&refresh=1 (admin) — সব courier এর history (FraudBD)
export const courierCheck = async (req, res) => {
  try {
    if (!courierCheckEnabled()) {
      return res.status(503).json({ message: "Courier check চালু নেই (Steadfast key বা FRAUDBD_API_KEY দিন)" });
    }
    const phone = normalizePhone(req.query.phone);
    if (!phone) return res.status(400).json({ message: "সঠিক নম্বর দিন" });

    const data = await checkCourier(phone, { refresh: req.query.refresh === "1" });
    res.json(data);
  } catch (error) {
    console.error("Courier check error:", error.message);
    res.status(error.statusCode || 500).json({ message: error.message || "Courier check হয়নি" });
  }
};


// 🔍 GET /api/orders/courier-check/raw?phone= (admin) — Steadfast এর আসল উত্তর (field ঠিক পড়া হচ্ছে কিনা দেখতে)
export const courierCheckRaw = async (req, res) => {
  const doc = await getRawCourierCheck(req.query.phone);
  if (!doc) return res.status(404).json({ message: "এই নম্বর এখনো check হয়নি" });
  res.json(doc);
};

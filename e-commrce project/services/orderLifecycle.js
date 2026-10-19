// services/orderLifecycle.js
// Order এর status যেখান থেকেই বদলাক (admin panel, Steadfast, courier webhook) — সব এখান দিয়ে যায়।
// এতে করে:
//   ✅ Confirmed / Delivered / Cancelled / Returned আলাদা ভাবে সময়সহ রেকর্ড হয়
//   ✅ Meta এ প্রতিটা event শুধু একবারই যায়
//   ✅ Cancel / Return হলে stock ফেরত আসে

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { sendOrderEvent } from "./metaCapi.js";
import { sendOrderSms } from "./sms.js";
import Coupon from "../models/Coupon.js";
import { deductItemStock, restoreItemStock } from "./inventory.js";

export const ORDER_STATUSES = ["pending", "processing", "shipped", "delivered", "cancelled", "returned"];

// এই status গুলোর যেকোনো একটায় গেলে order "confirmed" ধরা হয় (admin call করে কনফার্ম করেছে / courier এ দিয়েছে)
const CONFIRMED = ["processing", "shipped", "delivered"];
const CLOSED = ["cancelled", "returned"]; // এই অবস্থায় product stock এ ফেরত থাকে

// Meta event নাম
export const META_EVENTS = {
  SUBMITTED: "OrderSubmitted", // custom — customer order submit করেছে (এখনো sale না)
  CONFIRMED: "Purchase", // standard — admin confirm করলে, এটাই আসল sale
  DELIVERED: "OrderDelivered", // custom — টাকা হাতে এসেছে
  CANCELLED: "OrderCancelled", // custom
  RETURNED: "OrderReturned", // custom
};

const hasSent = (order, name) => (order.metaEvents || []).some((e) => e.name === name && e.ok);

// Meta event পাঠিয়ে order এ log রাখে (admin panel এ দেখা যাবে কোনটা গেছে)
export async function trackMetaEvent(orderId, name, opts = {}) {
  const order = await Order.findById(orderId).select("+meta");
  if (!order || hasSent(order, name)) return;

  const result = await sendOrderEvent(order, name, {
    eventId: opts.eventId || `${name.toLowerCase()}_${order._id}`,
    customData: opts.customData,
  });
  if (result.skipped) return; // Meta setup না থাকলে log ও রাখবে না

  await Order.updateOne(
    { _id: order._id },
    {
      $push: {
        metaEvents: {
          name,
          eventId: opts.eventId || `${name.toLowerCase()}_${order._id}`,
          ok: result.ok,
          error: result.error,
          sentAt: new Date(),
        },
      },
    }
  );
}

// background এ চালায় — admin এর response কখনো Meta এর জন্য অপেক্ষা করবে না
const fireAndForget = (promise) => promise.catch((e) => console.error("Meta tracking error:", e.message));

async function restoreStock(items) {
  for (const it of items) await restoreItemStock(it); // variant হলে variant এর stock ও ফেরত
}

async function deductStock(items) {
  for (const it of items) await deductItemStock(it);
}

/**
 * Order status বদলায় + সব side effect (timestamp, stock, Meta event) সামলায়।
 * @param {string} orderId
 * @param {string} newStatus
 * @param {{ source?: string, extra?: object }} opts  extra = tracking_code ইত্যাদি একসাথে save করার জন্য
 * @returns updated order (বা null যদি না পাওয়া যায়)
 */
export async function changeOrderStatus(orderId, newStatus, { source = "admin", extra = {} } = {}) {
  if (!ORDER_STATUSES.includes(newStatus)) {
    const err = new Error(`Invalid status: ${newStatus}`);
    err.statusCode = 400;
    throw err;
  }

  const order = await Order.findById(orderId);
  if (!order) return null;

  const prev = order.status;
  Object.assign(order, extra);

  if (prev === newStatus) {
    if (Object.keys(extra).length) await order.save();
    return order;
  }

  const now = new Date();
  order.status = newStatus;
  order.statusHistory.push({ from: prev, to: newStatus, source, at: now });

  if (CONFIRMED.includes(newStatus) && !order.confirmedAt) order.confirmedAt = now;
  if (newStatus === "delivered") order.deliveredAt = now;
  if (newStatus === "cancelled") order.cancelledAt = now;
  if (newStatus === "returned") order.returnedAt = now;

  // 📦 Stock: cancel/return হলে ফেরত, আবার চালু করলে আবার কমবে
  if (CLOSED.includes(newStatus) && !order.stockRestored) {
    await restoreStock(order.items);
    order.stockRestored = true;
  } else if (!CLOSED.includes(newStatus) && order.stockRestored) {
    await deductStock(order.items);
    order.stockRestored = false;
  }

  // 🎟️ Coupon: cancel/return হলে ব্যবহার ফেরত, আবার চালু করলে আবার গোনা
  if (order.coupon?.code) {
    if (CLOSED.includes(newStatus) && !order.coupon.released) {
      await Coupon.updateOne({ code: order.coupon.code, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
      order.coupon.released = true;
    } else if (!CLOSED.includes(newStatus) && order.coupon.released) {
      await Coupon.updateOne({ code: order.coupon.code }, { $inc: { usedCount: 1 } });
      order.coupon.released = false;
    }
  }

  await order.save();

  // 📱 Customer SMS (প্রতিটা একবারই যায়)
  if (CONFIRMED.includes(newStatus)) sendOrderSms(order._id, "confirmed");
  if (newStatus === "delivered") sendOrderSms(order._id, "delivered");

  // 📊 Meta events (প্রতিটা একবারই যায়)
  const wasConfirmed = Boolean(order.confirmedAt);
  if (CONFIRMED.includes(newStatus)) {
    fireAndForget(trackMetaEvent(order._id, META_EVENTS.CONFIRMED, { eventId: `purchase_${order._id}` }));
  }
  if (newStatus === "delivered") {
    fireAndForget(trackMetaEvent(order._id, META_EVENTS.DELIVERED));
  }
  if (newStatus === "cancelled") {
    fireAndForget(
      trackMetaEvent(order._id, META_EVENTS.CANCELLED, {
        customData: { previous_status: prev, was_confirmed: wasConfirmed },
      })
    );
  }
  if (newStatus === "returned") {
    fireAndForget(
      trackMetaEvent(order._id, META_EVENTS.RETURNED, { customData: { previous_status: prev } })
    );
  }

  return order;
}

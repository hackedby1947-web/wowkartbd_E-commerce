// services/sms.js
// Customer কে order এর SMS — যেকোনো SMS company দিয়ে (env থেকে ঠিক হয়)
//
// .env:
//   SMS_PROVIDER=bulksmsbd        (bulksmsbd | smsnetbd | off)
//   SMS_API_KEY=xxxxxxxx
//   SMS_SENDER_ID=8809XXXXXXXX    (company থেকে পাওয়া sender id; smsnetbd তে optional)
//   SMS_EVENTS=placed,confirmed,delivered   (কোন কোন সময় SMS যাবে)
//   SHOP_NAME=WowkartBD
//   FRONTEND_URL=https://www.wowkartbd.com
//
// ⚠️ SMS company ভেদে API একটু আলাদা হতে পারে — company এর docs এর সাথে মিলিয়ে নিন।

import axios from "axios";
import Order from "../models/Order.js";

const SHOP = () => process.env.SHOP_NAME || "WowkartBD";
const SITE = () => (process.env.FRONTEND_URL || "").replace(/\/$/, "");
const shortId = (order) => String(order._id).slice(-8).toUpperCase();

// 01712345678 → 8801712345678
const toIntl = (phone) => {
  let d = String(phone || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? "88" + d : null;
};

// SMS এর লেখা — বাংলা SMS এ ৭০ অক্ষরে ১টা SMS ধরা হয়, তাই ছোট রাখা
const TEMPLATES = {
  placed: (o) =>
    `${SHOP()}: আপনার অর্ডার #${shortId(o)} পেয়েছি। মোট ৳${o.totalAmount}। কনফার্ম করতে শীঘ্রই কল করা হবে।`,
  confirmed: (o) =>
    `${SHOP()}: অর্ডার #${shortId(o)} কনফার্ম হয়েছে, শীঘ্রই পাঠানো হবে।${SITE() ? ` ট্র্যাক: ${SITE()}/track-order` : ""}`,
  delivered: (o) => `${SHOP()}: অর্ডার #${shortId(o)} ডেলিভারি হয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ!`,
};

const enabledEvents = () =>
  (process.env.SMS_EVENTS || "placed,confirmed")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

async function sendRaw(to, message) {
  const provider = (process.env.SMS_PROVIDER || "off").toLowerCase();
  const key = process.env.SMS_API_KEY;
  const sender = process.env.SMS_SENDER_ID;

  if (provider === "off" || !key) return { ok: false, skipped: true };

  if (provider === "bulksmsbd") {
    const { data } = await axios.get("https://bulksmsbd.net/api/smsapi", {
      params: { api_key: key, type: "text", number: to, senderid: sender, message },
      timeout: 10000,
    });
    const ok = Number(data?.response_code) === 202;
    return { ok, error: ok ? undefined : data?.error_message || JSON.stringify(data).slice(0, 200) };
  }

  if (provider === "smsnetbd") {
    const body = new URLSearchParams({ api_key: key, msg: message, to });
    if (sender) body.append("sender_id", sender);
    const { data } = await axios.post("https://api.sms.net.bd/sendsms", body, { timeout: 10000 });
    const ok = Number(data?.error) === 0;
    return { ok, error: ok ? undefined : data?.msg || JSON.stringify(data).slice(0, 200) };
  }

  return { ok: false, error: `Unknown SMS_PROVIDER: ${provider}` };
}

/**
 * Order এর SMS পাঠায় — প্রতিটা event একবারই। কখনো throw করে না।
 * @param {string} orderId
 * @param {"placed"|"confirmed"|"delivered"} event
 */
export async function sendOrderSms(orderId, event) {
  try {
    if (!enabledEvents().includes(event) || !TEMPLATES[event]) return;

    const order = await Order.findById(orderId).select("deliveryInfo totalAmount smsLog").lean();
    if (!order) return;
    if ((order.smsLog || []).some((l) => l.event === event && l.ok)) return; // আগেই গেছে

    const to = toIntl(order.deliveryInfo?.phoneNumber);
    if (!to) return;

    let result;
    try {
      result = await sendRaw(to, TEMPLATES[event](order));
    } catch (err) {
      result = { ok: false, error: err.response?.data ? JSON.stringify(err.response.data).slice(0, 200) : err.message };
    }
    if (result.skipped) return;

    if (result.ok) console.log(`📱 SMS (${event}) sent for order ${orderId}`);
    else console.error(`⚠️ SMS (${event}) failed for ${orderId}:`, result.error);

    await Order.updateOne(
      { _id: orderId },
      { $push: { smsLog: { event, ok: result.ok, error: result.error, at: new Date() } } }
    );
  } catch (err) {
    console.error("SMS error:", err.message);
  }
}


// যেকোনো SMS (যেমন password reset OTP) — { ok, skipped, error }
export async function sendSms(phone, message) {
  const to = toIntl(phone);
  if (!to) return { ok: false, error: "Invalid phone" };
  try {
    return await sendRaw(to, message);
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export const smsEnabled = () =>
  (process.env.SMS_PROVIDER || "off").toLowerCase() !== "off" && Boolean(process.env.SMS_API_KEY);

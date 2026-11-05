// services/notify.js — admin কে খবর দেওয়া (নতুন order, stock কম)
// যেকোনো একটা বা সবগুলো চালু করা যায় (.env):
//
// 📧 Email (Gmail হলে App Password লাগবে)
//   ADMIN_EMAIL=you@gmail.com            (কয়েকজন হলে কমা দিয়ে)
//   SMTP_HOST=smtp.gmail.com
//   SMTP_PORT=465
//   SMTP_USER=you@gmail.com
//   SMTP_PASS=xxxx xxxx xxxx xxxx         (Gmail → Security → App passwords)
//
// 💬 WhatsApp (CallMeBot — নিজের নম্বরে ফ্রি notification)
//   CALLMEBOT_PHONE=8801XXXXXXXXX
//   CALLMEBOT_APIKEY=123456
//
// ✈️ Telegram (সবচেয়ে সহজ ও নির্ভরযোগ্য)
//   TELEGRAM_BOT_TOKEN=123:ABC
//   TELEGRAM_CHAT_ID=123456789

import axios from "axios";
import nodemailer from "nodemailer";
import { onSettingsChange } from "./settings.js";

let transporter = null;
// admin থেকে SMTP বদলালে নতুন setting দিয়ে আবার connect
onSettingsChange(() => {
  transporter = null;
});
const getTransporter = () => {
  if (transporter) return transporter;
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  const port = Number(process.env.SMTP_PORT || 465);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
};

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

async function sendEmail(subject, text, html) {
  const t = getTransporter();
  const to = process.env.ADMIN_EMAIL;
  if (!t || !to) return;
  await t.sendMail({ from: `"${process.env.SHOP_NAME || "Shop"}" <${process.env.SMTP_USER}>`, to, subject, text, html });
}

async function sendWhatsApp(text) {
  const { CALLMEBOT_PHONE: phone, CALLMEBOT_APIKEY: apikey } = process.env;
  if (!phone || !apikey) return;
  await axios.get("https://api.callmebot.com/whatsapp.php", { params: { phone, text, apikey }, timeout: 10000 });
}

async function sendTelegram(text) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat_id } = process.env;
  if (!token || !chat_id) return;
  await axios.post(`https://api.telegram.org/bot${token}/sendMessage`, { chat_id, text, disable_web_page_preview: true }, { timeout: 10000 });
}

// সব চালু channel এ পাঠায় — কোনোটা fail করলেও বাকিগুলো যায়, কখনো throw করে না
async function broadcast(subject, text, html) {
  const results = await Promise.allSettled([sendEmail(subject, text, html), sendWhatsApp(text), sendTelegram(text)]);
  results.forEach((r, i) => {
    if (r.status === "rejected") console.error(`⚠️ Notify (${["email", "whatsapp", "telegram"][i]}) failed:`, r.reason?.message);
  });
}

const adminUrl = () => (process.env.ADMIN_URL || "").replace(/\/$/, "");

export function notifyNewOrder(order) {
  const id = String(order._id).slice(-8).toUpperCase();
  const info = order.deliveryInfo || {};
  const items = (order.items || [])
    .map((i) => `• ${i.title}${i.variantLabel ? ` (${i.variantLabel})` : ""}${i.selectedColor ? ` [${i.selectedColor}]` : ""} × ${i.quantity}`)
    .join("\n");

  const text =
    `🛒 নতুন অর্ডার #${id} — ৳${order.totalAmount}\n` +
    `${info.fullName} · ${info.phoneNumber}\n${info.city}${info.area ? ", " + info.area : ""}\n\n${items}` +
    (order.coupon?.code ? `\n\nCoupon: ${order.coupon.code} (-৳${order.discount})` : "") +
    (adminUrl() ? `\n\n${adminUrl()}/orders` : "");

  const html = `<h2>🛒 নতুন অর্ডার #${esc(id)} — ৳${esc(order.totalAmount)}</h2>
<p><b>${esc(info.fullName)}</b> · ${esc(info.phoneNumber)}<br>${esc(info.city)}${info.area ? ", " + esc(info.area) : ""}<br>${esc(info.buildingNo || "")}</p>
<ul>${(order.items || []).map((i) => `<li>${esc(i.title)}${i.variantLabel ? ` (${esc(i.variantLabel)})` : ""} × ${esc(i.quantity)} — ৳${esc(i.price * i.quantity)}</li>`).join("")}</ul>
${adminUrl() ? `<p><a href="${esc(adminUrl())}/orders">Admin panel এ দেখুন</a></p>` : ""}`;

  broadcast(`নতুন অর্ডার #${id} — ৳${order.totalAmount}`, text, html).catch(() => {});
}

export function notifyLowStock(lines) {
  if (!lines.length) return;
  const text = `⚠️ Stock কম:\n${lines.map((l) => `• ${l.title}${l.variant ? ` (${l.variant})` : ""}: ${l.stock}টা বাকি`).join("\n")}` +
    (adminUrl() ? `\n\n${adminUrl()}/lowstock` : "");
  const html = `<h3>⚠️ Stock কম</h3><ul>${lines.map((l) => `<li>${esc(l.title)}${l.variant ? ` (${esc(l.variant)})` : ""}: <b>${esc(l.stock)}</b> টা বাকি</li>`).join("")}</ul>`;
  broadcast("⚠️ Stock কম হয়ে গেছে", text, html).catch(() => {});
}


// 🧪 Admin panel এর "Test" বোতাম — নির্দিষ্ট channel এ পরীক্ষার বার্তা (error হলে throw করে, যাতে কারণ দেখানো যায়)
export async function sendTestNotification(channel) {
  const text = `✅ ${process.env.SHOP_NAME || "Shop"}: notification ঠিকমতো কাজ করছে (${new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })})`;
  if (channel === "telegram") {
    if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) throw new Error("Telegram bot token আর chat ID দিন");
    await sendTelegram(text);
  } else if (channel === "email") {
    if (!getTransporter() || !process.env.ADMIN_EMAIL) throw new Error("SMTP আর Admin email দিন");
    await sendEmail("Test notification", text, `<p>${esc(text)}</p>`);
  } else if (channel === "whatsapp") {
    if (!process.env.CALLMEBOT_PHONE || !process.env.CALLMEBOT_APIKEY) throw new Error("CallMeBot নম্বর আর key দিন");
    await sendWhatsApp(text);
  } else {
    throw new Error("Unknown channel");
  }
}

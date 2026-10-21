// services/metaCapi.js
// Meta Conversions API (server-side) — WowkartBD
//
// কেন server-side?  Browser pixel ad-blocker / iOS এ অনেক event হারায়।
// তাছাড়া "order confirm", "delivered", "returned" এগুলো admin panel / courier থেকে হয়,
// তখন customer এর browser খোলা থাকে না — তাই এগুলো শুধু server থেকেই পাঠানো সম্ভব।
//
// .env এ লাগবে:
//   META_PIXEL_ID=xxxxxxxxxxxxxxx
//   META_CAPI_ACCESS_TOKEN=EAAG....   (Events Manager → Settings → Conversions API → Generate access token)
//   META_TEST_EVENT_CODE=TEST12345    (শুধু test করার সময়; live এ মুছে দিন)
//   META_API_VERSION=v23.0            (optional)

import crypto from "crypto";
import axios from "axios";

const CURRENCY = "BDT";

const sha256 = (v) =>
  v ? crypto.createHash("sha256").update(String(v).trim().toLowerCase()).digest("hex") : undefined;

// 01712345678 / +8801712345678 / 8801712345678 → 8801712345678
export const normalizeBdPhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = "88" + d;
  if (d.startsWith("1") && d.length === 10) d = "880" + d;
  return d;
};

const cleanText = (v) => String(v || "").toLowerCase().replace(/[^a-z\u0980-\u09FF]/g, "") || null;

const isConfigured = () => Boolean(process.env.META_PIXEL_ID && process.env.META_CAPI_ACCESS_TOKEN);

// Order থেকে Meta এর user_data (সব personal info SHA-256 hash করে পাঠানো হয়)
const buildUserData = (order) => {
  const info = order.deliveryInfo || {};
  const meta = order.meta || {};
  const [first, ...rest] = String(info.fullName || "").trim().split(/\s+/);
  const phone = normalizeBdPhone(info.phoneNumber);

  const externalId =
    order.user && order.user !== "guest" ? String(order.user) : phone; // guest হলে phone দিয়ে একই মানুষ চেনা যায়

  const ud = {
    ph: phone ? [sha256(phone)] : undefined,
    em: meta.email ? [sha256(meta.email)] : undefined,
    fn: first ? sha256(cleanText(first)) : undefined,
    ln: rest.length ? sha256(cleanText(rest.join(""))) : undefined,
    ct: info.city ? sha256(cleanText(info.city)) : undefined,
    country: sha256("bd"),
    external_id: externalId ? [sha256(externalId)] : undefined,
    client_ip_address: meta.clientIp || undefined, // hash করা যাবে না
    client_user_agent: meta.userAgent || undefined, // hash করা যাবে না
    fbp: meta.fbp || undefined,
    fbc: meta.fbc || undefined,
  };
  Object.keys(ud).forEach((k) => ud[k] === undefined && delete ud[k]);
  return ud;
};

const buildCustomData = (order, extra = {}) => {
  const items = order.items || [];
  return {
    currency: CURRENCY,
    value: Number(order.totalAmount) || 0,
    content_type: "product",
    content_ids: items.map((i) => String(i.productId)),
    contents: items.map((i) => ({
      id: String(i.productId),
      quantity: i.quantity || 1,
      item_price: Number(i.price) || 0,
    })),
    num_items: items.reduce((n, i) => n + (i.quantity || 1), 0),
    order_id: String(order._id),
    ...extra,
  };
};

/**
 * একটা event Meta তে পাঠায়। কখনো throw করে না — tracking এর জন্য order কখনো আটকাবে না।
 * @returns {{ ok: boolean, error?: string, skipped?: boolean }}
 */
export async function sendOrderEvent(order, eventName, { eventId, customData = {} } = {}) {
  if (!isConfigured()) return { ok: false, skipped: true, error: "META env not set" };

  const meta = order.meta || {};
  const hasBrowserInfo = Boolean(meta.userAgent);

  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId || `${eventName.toLowerCase()}_${order._id}`,
    // Browser এর তথ্য (user agent) থাকলে website event; পুরনো order এ না থাকলে system_generated
    action_source: hasBrowserInfo ? "website" : "system_generated",
    user_data: buildUserData(order),
    custom_data: buildCustomData(order, customData),
  };
  if (hasBrowserInfo && meta.eventSourceUrl) event.event_source_url = meta.eventSourceUrl;

  const body = { data: [event] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  const version = process.env.META_API_VERSION || "v23.0";
  const url = `https://graph.facebook.com/${version}/${process.env.META_PIXEL_ID}/events`;

  try {
    await axios.post(url, body, {
      params: { access_token: process.env.META_CAPI_ACCESS_TOKEN },
      timeout: 8000,
    });
    console.log(`📊 Meta CAPI: ${eventName} sent for order ${order._id}`);
    return { ok: true };
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error(`⚠️ Meta CAPI ${eventName} failed for ${order._id}:`, msg);
    return { ok: false, error: String(msg).slice(0, 300) };
  }
}

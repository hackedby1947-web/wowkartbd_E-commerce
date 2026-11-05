// services/metaCapi.js
// Meta Conversions API (server-side) — WowkartBD
//
// দুই ধরনের event এখান থেকে যায়:
//   1) Order event (OrderSubmitted / Purchase / Delivered / Cancelled / Returned) — sendOrderEvent()
//   2) Browsing event (ViewContent / AddToCart / InitiateCheckout / Search / Contact) — sendWebEvent()
//      browser pixel একই event_id দিয়ে পাঠায়, তাই Meta একটাই গোনে; ad-blocker এ browser এরটা হারালেও server এরটা পৌঁছায়।
//
// .env এ লাগবে:
//   META_PIXEL_ID=xxxxxxxxxxxxxxx
//   META_CAPI_ACCESS_TOKEN=EAAG....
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
  return /^8801[3-9]\d{8}$/.test(d) ? d : null; // অসম্পূর্ণ নম্বর পাঠালে match quality কমে
};

const cleanText = (v) => String(v || "").toLowerCase().replace(/[^a-z\u0980-\u09FF]/g, "") || null;

const isConfigured = () => Boolean(process.env.META_PIXEL_ID && process.env.META_CAPI_ACCESS_TOKEN);

// যেকোনো customer info থেকে Meta এর user_data (সব personal info SHA-256 hash)
const buildUserData = ({ phone, email, name, city, userId, ip, ua, fbp, fbc }) => {
  const [first, ...rest] = String(name || "").trim().split(/\s+/);
  const ph = normalizeBdPhone(phone);
  // login থাকলে user id, না থাকলে phone — browser (metaPixel.js) ও একই নিয়ম মানে
  const externalId = userId && userId !== "guest" ? String(userId) : ph;

  const ud = {
    ph: ph ? [sha256(ph)] : undefined,
    em: email && /@/.test(email) ? [sha256(email)] : undefined,
    fn: first && cleanText(first) ? [sha256(cleanText(first))] : undefined,
    ln: rest.length && cleanText(rest.join("")) ? [sha256(cleanText(rest.join("")))] : undefined,
    ct: city && cleanText(city) ? [sha256(cleanText(city))] : undefined,
    country: [sha256("bd")],
    external_id: externalId ? [sha256(externalId)] : undefined,
    client_ip_address: ip || undefined, // hash করা যাবে না
    client_user_agent: ua || undefined, // hash করা যাবে না
    fbp: fbp || undefined,
    fbc: fbc || undefined,
  };
  Object.keys(ud).forEach((k) => ud[k] === undefined && delete ud[k]);
  return ud;
};

const orderUserData = (order) => {
  const info = order.deliveryInfo || {};
  const meta = order.meta || {};
  return buildUserData({
    phone: info.phoneNumber,
    email: meta.email,
    name: info.fullName,
    city: info.city,
    userId: order.user,
    ip: meta.clientIp,
    ua: meta.userAgent,
    fbp: meta.fbp,
    fbc: meta.fbc,
  });
};

// ✅ Value = শুধু product এর দাম (discount বাদে), delivery charge ছাড়া → Ads Manager এ ROAS সঠিক দেখাবে
export const productValueOf = (order) => {
  const items = order.items || [];
  const subtotal =
    Number(order.subtotal) ||
    items.reduce((s, i) => s + (Number(i.price) || 0) * (i.quantity || 1), 0);
  return Math.max(0, subtotal - (Number(order.discount) || 0));
};

const buildOrderCustomData = (order, extra = {}) => {
  const items = order.items || [];
  return {
    currency: CURRENCY,
    value: productValueOf(order),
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

// Meta তে আসল POST — কখনো throw করে না
async function postToMeta(event, label) {
  const body = { data: [event] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;

  const version = process.env.META_API_VERSION || "v23.0";
  const url = `https://graph.facebook.com/${version}/${process.env.META_PIXEL_ID}/events`;

  try {
    await axios.post(url, body, {
      // token header এ — query string এ দিলে log/proxy তে ফাঁস হতে পারে
      headers: { Authorization: `Bearer ${process.env.META_CAPI_ACCESS_TOKEN}` },
      timeout: 8000,
    });
    return { ok: true };
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error(`⚠️ Meta CAPI ${event.event_name} failed (${label}):`, msg);
    return { ok: false, error: String(msg).slice(0, 300) };
  }
}

/**
 * Order event পাঠায়। কখনো throw করে না — tracking এর জন্য order কখনো আটকাবে না।
 * @returns {{ ok: boolean, error?: string, skipped?: boolean }}
 */
export async function sendOrderEvent(order, eventName, { eventId, customData = {}, value } = {}) {
  if (!isConfigured()) return { ok: false, skipped: true, error: "META env not set" };

  const meta = order.meta || {};
  const hasBrowserInfo = Boolean(meta.userAgent);
  const cd = buildOrderCustomData(order, customData);
  if (typeof value === "number") cd.value = value; // refund এ negative value

  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId || `${eventName.toLowerCase()}_${order._id}`,
    action_source: hasBrowserInfo ? "website" : "system_generated",
    user_data: orderUserData(order),
    custom_data: cd,
  };
  if (hasBrowserInfo && meta.eventSourceUrl) event.event_source_url = meta.eventSourceUrl;

  const result = await postToMeta(event, `order ${order._id}`);
  if (result.ok) console.log(`📊 Meta CAPI: ${eventName} sent for order ${order._id}`);
  return result;
}

/**
 * Browser pixel এর event এর server কপি (একই event_id → Meta duplicate বাদ দেয়)।
 * কখনো throw করে না।
 */
export async function sendWebEvent({ eventName, eventId, sourceUrl, user = {}, customData = {} }) {
  if (!isConfigured()) return { ok: false, skipped: true };

  const event = {
    event_name: eventName,
    event_time: Math.floor(Date.now() / 1000),
    event_id: eventId,
    action_source: "website",
    event_source_url: sourceUrl || undefined,
    user_data: buildUserData(user),
    custom_data: { currency: CURRENCY, ...customData },
  };
  if (!event.event_source_url) delete event.event_source_url;

  return postToMeta(event, eventId);
}

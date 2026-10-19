// Meta Pixel (browser) event helper — WowkartBD
// Pixel base code index.html এ আছে (fbq আগে থেকেই queue করে, তাই এখানে অপেক্ষা করার দরকার নেই)

const CURRENCY = "BDT";
const num = (v) => Number(v) || 0;
const idOf = (p) => String(p?._id || p?.id || p?.productId || "");

const contentsOf = (items = []) =>
  items.map((i) => ({ id: idOf(i), quantity: i.quantity || 1, item_price: num(i.price) }));

const totalQty = (items = []) => items.reduce((n, i) => n + (i.quantity || 1), 0);

// =====================================================================
// 🎯 Advanced Matching — customer এর ফোন/নাম/ইমেইল Meta কে দেওয়া (browser নিজে SHA-256 hash করে পাঠায়)
// এতে Meta ঠিক মানুষকে চিনতে পারে → retargeting ও ad optimization ভালো হয়
// =====================================================================
const PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || "1594545995745658";
let matchData = {};

// 01712345678 / +8801712345678 → 8801712345678 (Meta এর format)
const bdPhone = (raw) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? "88" + d : null;
};
const clean = (v) => String(v || "").trim().toLowerCase();

// server (Conversions API) এর মতো একই hash — যাতে browser আর server এর customer মিলে যায়
const sha256 = async (text) => {
  try {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return null;
  }
};

/**
 * @param {{ phone?, email?, name?, city?, userId? }} info
 */
export const setPixelUser = async ({ phone, email, name, city, userId } = {}) => {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  const next = { ...matchData, country: "bd" };

  const ph = bdPhone(phone);
  if (ph) next.ph = ph;
  if (email && /@/.test(email)) next.em = clean(email);
  if (name) {
    const [first, ...rest] = String(name).trim().split(/\s+/);
    if (first) next.fn = clean(first).replace(/[^a-z\u0980-\u09ff]/g, "");
    if (rest.length) next.ln = clean(rest.join("")).replace(/[^a-z\u0980-\u09ff]/g, "");
  }
  if (city) next.ct = clean(city).replace(/[^a-z\u0980-\u09ff]/g, "");

  // external_id: login থাকলে user id, না থাকলে ফোন (server ও একই নিয়মে পাঠায়)
  const ext = userId ? String(userId) : ph;
  if (ext) {
    const h = await sha256(clean(ext));
    if (h) next.external_id = h;
  }

  if (JSON.stringify(next) === JSON.stringify(matchData)) return; // বদল না হলে আবার পাঠানো হবে না
  matchData = next;
  try {
    window.fbq("init", PIXEL_ID, matchData); // একই pixel আবার init = customer data update
  } catch {
    /* ignore */
  }
};

// tracking কখনো site ভাঙবে না
const track = (event, params = {}, eventId) => {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  try {
    if (eventId) window.fbq("track", event, params, { eventID: eventId });
    else window.fbq("track", event, params);
  } catch {
    /* ignore */
  }
};

// প্রোডাক্ট পেজ দেখলে
export const trackViewContent = (product) => {
  if (!product) return;
  track("ViewContent", {
    content_type: "product",
    content_ids: [idOf(product)],
    content_name: product.title,
    content_category: product.category,
    contents: contentsOf([{ ...product, quantity: 1 }]),
    value: num(product.price),
    currency: CURRENCY,
  });
};

// কার্টে যোগ করলে
export const trackAddToCart = (product, quantity = 1) => {
  if (!product) return;
  const qty = quantity || 1;
  track("AddToCart", {
    content_type: "product",
    content_ids: [idOf(product)],
    content_name: product.title,
    content_category: product.category,
    contents: contentsOf([{ ...product, quantity: qty }]),
    value: num(product.price) * qty,
    currency: CURRENCY,
  });
};

// চেকআউট পেজ খুললে
export const trackInitiateCheckout = (items = [], value = 0) => {
  track("InitiateCheckout", {
    content_type: "product",
    content_ids: items.map(idOf),
    contents: contentsOf(items),
    num_items: totalQty(items),
    value: num(value),
    currency: CURRENCY,
  });
};

// ⚠️ অর্ডার submit = এখনো SALE না। তাই এখানে "Purchase" পাঠানো হয় না।
//   Browser:  OrderSubmitted (custom event)
//   Server:   একই event_id (submitted_<orderId>) দিয়ে OrderSubmitted → Meta duplicate বাদ দেয়
//   "Purchase" যায় শুধু backend থেকে, যখন admin order confirm করে / courier এ পাঠায়।
//   Delivered / Cancelled / Returned ও backend থেকে আলাদা event হিসেবে যায়।
const trackCustom = (event, params = {}, eventId) => {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  try {
    if (eventId) window.fbq("trackCustom", event, params, { eventID: eventId });
    else window.fbq("trackCustom", event, params);
  } catch {
    /* ignore */
  }
};

export const trackOrderSubmitted = (order) => {
  if (!order?._id) return;
  const key = `fb_submitted_${order._id}`;
  try {
    if (localStorage.getItem(key)) return; // refresh করলে দ্বিতীয়বার যাবে না
    localStorage.setItem(key, "1");
  } catch {
    /* ignore */
  }
  const items = order.items || [];
  trackCustom(
    "OrderSubmitted",
    {
      content_type: "product",
      content_ids: items.map(idOf),
      contents: contentsOf(items),
      num_items: totalQty(items),
      value: num(order.totalAmount),
      currency: CURRENCY,
      order_id: String(order._id),
    },
    `submitted_${order._id}`
  );
};

// সার্চ করলে
export const trackSearch = (query) => {
  if (!query) return;
  track("Search", { search_string: query, content_type: "product" });
};

// Call / WhatsApp / Messenger / Live Chat এ ক্লিক করলে
export const trackContact = (method) => {
  track("Contact", { content_name: method });
};

// অর্ডারের সাথে backend এ পাঠানোর জন্য (Conversions API এ match quality বাড়ায়)
const readCookie = (name) =>
  document.cookie.split("; ").find((row) => row.startsWith(name + "="))?.split("=")[1] || null;

// Facebook ad থেকে এলে প্রথম page এর URL এ fbclid থাকে, কিন্তু checkout এ পৌঁছাতে সেটা হারিয়ে যায়।
// তাই site খোলার সাথে সাথে (main.jsx থেকে) এটা save করে রাখা হয় — ৭ দিন পর্যন্ত কাজে লাগে।
const FBC_KEY = "wk_fbc";
export const captureFbclid = () => {
  if (typeof window === "undefined") return;
  try {
    const clid = new URLSearchParams(window.location.search).get("fbclid");
    if (clid) {
      localStorage.setItem(FBC_KEY, JSON.stringify({ v: `fb.1.${Date.now()}.${clid}`, t: Date.now() }));
    }
  } catch {
    /* ignore */
  }
};

const savedFbc = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(FBC_KEY) || "null");
    if (raw && Date.now() - raw.t < 7 * 24 * 60 * 60 * 1000) return raw.v;
  } catch {
    /* ignore */
  }
  return null;
};

export const getFbCookies = () => {
  if (typeof document === "undefined") return { fbp: null, fbc: null };
  const fbc = readCookie("_fbc") || savedFbc();
  return { fbp: readCookie("_fbp"), fbc };
};

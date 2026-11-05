// controllers/metaEventController.js
// Browser pixel এর event গুলোর server কপি (Conversions API) — POST /api/meta/event
// সবসময় 204 ফেরত দেয়: tracking এর সমস্যা কখনো customer দেখবে না।

import { sendWebEvent } from "../services/metaCapi.js";

const ALLOWED = new Set(["ViewContent", "AddToCart", "InitiateCheckout", "Search", "Contact", "AddPaymentInfo"]);

const str = (v, n) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : undefined);
const num = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : undefined);
const safeFbCookie = (v) => (typeof v === "string" && /^fb\.\d\.\d+\.[\w-]+$/.test(v) ? v.slice(0, 300) : undefined);

const cleanContents = (list) =>
  Array.isArray(list)
    ? list.slice(0, 40).map((c) => ({
        id: String(c?.id || "").slice(0, 100),
        quantity: Math.min(99, Math.max(1, parseInt(c?.quantity, 10) || 1)),
        item_price: num(c?.item_price) || 0,
      })).filter((c) => c.id)
    : undefined;

export const trackWebEvent = (req, res) => {
  res.status(204).end(); // আগে উত্তর, তারপর background এ Meta তে পাঠানো

  try {
    const b = req.body || {};
    const eventName = str(b.eventName, 40);
    const eventId = str(b.eventId, 120);
    if (!eventName || !ALLOWED.has(eventName) || !eventId) return;

    const contents = cleanContents(b.contents);
    const customData = {
      value: num(b.value),
      content_type: contents?.length ? "product" : undefined,
      content_ids: contents?.length ? contents.map((c) => c.id) : undefined,
      contents: contents?.length ? contents : undefined,
      content_name: str(b.contentName, 200),
      content_category: str(b.contentCategory, 100),
      num_items: contents?.length ? contents.reduce((n, c) => n + c.quantity, 0) : undefined,
      search_string: str(b.searchString, 200),
    };
    Object.keys(customData).forEach((k) => customData[k] === undefined && delete customData[k]);

    const u = b.user || {};
    sendWebEvent({
      eventName,
      eventId,
      sourceUrl: str(b.sourceUrl, 500),
      user: {
        phone: str(u.phone, 30),
        email: str(u.email, 200),
        name: str(u.name, 120),
        city: str(u.city, 80),
        userId: str(u.userId, 60),
        ip: req.ip, // browser সরাসরি backend এ আসে, তাই এটাই customer এর IP
        ua: req.get("user-agent")?.slice(0, 500),
        fbp: safeFbCookie(b.fbp),
        fbc: safeFbCookie(b.fbc),
      },
      customData,
    }).catch(() => {});
  } catch {
    /* ignore */
  }
};

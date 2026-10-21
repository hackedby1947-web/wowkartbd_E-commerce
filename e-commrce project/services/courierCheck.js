// services/courierCheck.js — customer এর courier history (fake order চেনার জন্য)
//
// দুইটা উৎস — যেকোনো একটা বা দুটোই:
//
// 1) Steadfast (ফ্রি) — আপনার Steadfast merchant key দিয়েই চলে
//    GET {root}/fraud_check/score/{phone}
//    root = STEADFAST_API_ROOT, না দিলে STEADFAST_BASE_URL থেকে "/create_order" বাদ দিয়ে
//    (যেমন https://portal.packzy.com/api/v1)
//
// 2) FraudBD (টাকা লাগে) — Steadfast, Pathao, RedX, Paperfly সব একসাথে
//    FRAUDBD_API_KEY=...   FRAUDBD_SANDBOX=false
//
// .env:
//   COURIER_CHECK_PROVIDER=steadfast      (steadfast | fraudbd | both)
//   COURIER_CHECK_AUTO=true               (নতুন order এলে নিজে থেকে check)

import axios from "axios";
import CourierCheck from "../models/CourierCheck.js";

const CACHE_HOURS = 24;

const steadfastRoot = () =>
  (process.env.STEADFAST_API_ROOT || String(process.env.STEADFAST_BASE_URL || "").replace(/\/create_order\/?$/, "")).replace(/\/$/, "");

const steadfastReady = () => Boolean(process.env.STEADFAST_API_KEY && process.env.STEADFAST_SECRET_KEY && steadfastRoot());
const fraudbdReady = () => Boolean(process.env.FRAUDBD_API_KEY);

const providers = () => {
  const want = (process.env.COURIER_CHECK_PROVIDER || (fraudbdReady() && !steadfastReady() ? "fraudbd" : "steadfast")).toLowerCase();
  const list = [];
  if ((want === "steadfast" || want === "both") && steadfastReady()) list.push("steadfast");
  if ((want === "fraudbd" || want === "both") && fraudbdReady()) list.push("fraudbd");
  return list;
};

export const courierCheckEnabled = () => providers().length > 0;

const normPhone = (raw) => {
  let d = String(raw || "").replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c)).replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

// ---------------------------------------------------------------------
// Steadfast — GET /fraud_check/score/{phone}
// উত্তর (উদাহরণ):
//   delivery_ratio: 94, cancellation_ratio: 5, return_ratio: 5,      ← শতাংশ (%)
//   volume_band: "medium", volume_range: "10+",                      ← মোটামুটি কয়টা parcel
//   delivered_count / cancelled_count: null (সংখ্যা সবসময় দেয় না)
//   total_reports, doubtful_reports, fraud_categories                ← অন্য merchant দের অভিযোগ
//   score, level, scoring_disabled                                   ← Steadfast এর নিজের score (চালু থাকলে)
// ---------------------------------------------------------------------
export const PARSER_VERSION = 2;

const num = (v) => (v === null || v === undefined || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

export function parseSteadfast(raw) {
  const d = raw?.data && typeof raw.data === "object" && !Array.isArray(raw.data) ? { ...raw, ...raw.data } : raw || {};

  const delivered = num(d.delivered_count);
  const cancelled = num(d.cancelled_count);
  const deliveryRatio = num(d.delivery_ratio);
  const cancelRatio = num(d.cancellation_ratio);
  const returnRatio = num(d.return_ratio);
  const volumeRange = d.volume_range ? String(d.volume_range) : null; // "10+", "1-5" ...
  const volumeBand = d.volume_band ? String(d.volume_band) : null; // low | medium | high

  // parcel আছে কিনা: সংখ্যা, শতাংশ, বা volume থেকে বোঝা
  const hasHistory =
    (delivered || 0) + (cancelled || 0) > 0 ||
    (deliveryRatio !== null && deliveryRatio > 0) ||
    (cancelRatio !== null && cancelRatio > 0) ||
    (volumeRange && !/^0$|^none$/i.test(volumeRange));

  const reportsList = Array.isArray(d.reports)
    ? d.reports.slice(0, 20).map((r) => ({
        text: typeof r === "string" ? r : String(r?.details || r?.reason || r?.note || r?.message || JSON.stringify(r)).slice(0, 300),
        date: r?.created_at || r?.date || undefined,
      }))
    : [];

  return {
    courier: {
      name: "Steadfast",
      type: "ratio",
      total: delivered !== null || cancelled !== null ? (delivered || 0) + (cancelled || 0) : 0,
      success: delivered || 0,
      cancel: cancelled || 0,
      deliveryRatio,
      cancelRatio,
      returnRatio,
      volumeRange,
      volumeBand,
      hasHistory: Boolean(hasHistory),
      score: num(d.score),
      sfLevel: d.level || null,
    },
    reportCount: num(d.total_reports) || reportsList.length || 0,
    doubtfulReports: Boolean(d.doubtful_reports),
    fraudCategories: Array.isArray(d.fraud_categories) ? d.fraud_categories.map(String).slice(0, 10) : [],
    reports: reportsList,
  };
}

async function fromSteadfast(phone) {
  const { data } = await axios.get(`${steadfastRoot()}/fraud_check/score/${phone}`, {
    headers: {
      "Api-Key": process.env.STEADFAST_API_KEY,
      "Secret-Key": process.env.STEADFAST_SECRET_KEY,
      "Content-Type": "application/json",
    },
    timeout: 20000,
  });
  return { ...parseSteadfast(data), raw: data };
}

// ---------------------------------------------------------------------
// FraudBD — https://fraudbd.com/api-documentation
// ---------------------------------------------------------------------
const RATING_LABEL = {
  excellent_customer: "Excellent",
  good_customer: "Good",
  moderate_customer: "Moderate",
  risky_customer: "Risky",
  new_customer: "New",
};

async function fromFraudbd(phone) {
  const sandbox = String(process.env.FRAUDBD_SANDBOX).toLowerCase() === "true";
  const { data } = await axios.post(
    `https://fraudbd.com/api${sandbox ? "/sandbox" : ""}/check-courier-info`,
    { phone_number: phone },
    { headers: { "Content-Type": "application/json", api_key: process.env.FRAUDBD_API_KEY }, timeout: 20000 }
  );
  if (!data?.status) throw new Error(data?.message || "unknown error");

  const couriers = Object.entries(data.data?.Summaries || {}).map(([name, s]) => ({
    name,
    type: s.data_type === "rating" ? "rating" : "delivery",
    total: Number(s.total) || 0,
    success: Number(s.success) || 0,
    cancel: Number(s.cancel) || 0,
    rating: s.customer_rating ? RATING_LABEL[s.customer_rating] || s.customer_rating : undefined,
    riskLevel: s.risk_level,
    message: s.message,
  }));
  return { couriers };
}

// ---------------------------------------------------------------------
// দুটো মিলিয়ে ঝুঁকির মাত্রা
// ---------------------------------------------------------------------
function assess({ couriers, reportCount, doubtfulReports, fraudCategories = [] }) {
  // সংখ্যা আছে এমন courier (FraudBD এর Pathao/RedX ইত্যাদি, বা Steadfast যদি সংখ্যা দেয়)
  const counted = couriers.filter((c) => c.type === "delivery" || (c.type === "ratio" && c.total > 0));
  const total = counted.reduce((a, c) => a + c.total, 0);
  const success = counted.reduce((a, c) => a + c.success, 0);
  const cancel = counted.reduce((a, c) => a + c.cancel, 0);
  let successRate = total ? Math.round((success / total) * 100) : null;

  // Steadfast শুধু % দিলে সেটাই সফলতার হার
  const sf = couriers.find((c) => c.type === "ratio");
  if (successRate === null && sf?.hasHistory && sf.deliveryRatio !== null) successRate = Math.round(sf.deliveryRatio);

  const ratingRisk = couriers.find((c) => c.type === "rating" && ["high", "very_high"].includes(c.riskLevel));
  const ratingMedium = couriers.find((c) => c.type === "rating" && c.riskLevel === "medium");
  const enough = total >= 3 || Boolean(sf?.hasHistory);

  const reasons = [];
  let level = "new";
  if (enough && successRate !== null && successRate < 60) {
    level = "high";
    reasons.push(`courier এ সফল মাত্র ${successRate}%`);
  } else if (ratingRisk) {
    level = "high";
    reasons.push(`${ratingRisk.name}: ${ratingRisk.rating || "Risky"}`);
  } else if ((enough && successRate !== null && successRate < 80) || ratingMedium) {
    level = "medium";
    reasons.push(enough && successRate !== null && successRate < 80 ? `courier এ সফল ${successRate}%` : `${ratingMedium.name}: ${ratingMedium.rating}`);
  } else if (total > 0 || sf?.hasHistory || couriers.some((c) => c.type === "rating" && c.riskLevel === "low")) {
    level = "good";
  }

  // খুব অল্প parcel (Steadfast "low" volume) হলে % দিয়ে "ঝুঁকিপূর্ণ" না বলে "সতর্ক"
  if (level === "high" && !ratingRisk && total < 3 && sf?.volumeBand?.toLowerCase() === "low") level = "medium";

  // অন্য merchant রা অভিযোগ করেছে
  if (reportCount > 0) {
    reasons.push(`${reportCount}টা fraud অভিযোগ${fraudCategories.length ? ` (${fraudCategories.join(", ")})` : ""}`);
    if (level !== "high") level = reportCount >= 2 ? "high" : "medium";
  } else if (doubtfulReports) {
    reasons.push("সন্দেহজনক অভিযোগ আছে");
    if (level === "good" || level === "new") level = "medium";
  }

  return { total, success, cancel, successRate, level, reasons };
}

/**
 * একটা নম্বরের courier history — cache থাকলে সেটা, না হলে চালু থাকা উৎস থেকে
 */
export async function checkCourier(phone, { refresh = false } = {}) {
  const p = normPhone(phone);
  const list = providers();
  if (!p || !list.length) return null;

  if (!refresh) {
    const cached = await CourierCheck.findOne({ phone: p }).select("+raw").lean();
    if (cached && Date.now() - new Date(cached.checkedAt).getTime() < CACHE_HOURS * 3600 * 1000) {
      const fresh = await upgradeCached(cached);
      delete fresh.raw;
      return fresh;
    }
  }

  const results = await Promise.allSettled(list.map((name) => (name === "steadfast" ? fromSteadfast(p) : fromFraudbd(p))));
  const errors = [];
  let couriers = [];
  let reports = [];
  let reportCount = 0;
  let doubtfulReports = false;
  let fraudCategories = [];
  let raw;
  const sources = [];

  results.forEach((r, i) => {
    const name = list[i];
    if (r.status === "rejected") {
      const msg = r.reason?.response?.data?.message || r.reason?.message;
      errors.push(`${name}: ${msg}`);
      return;
    }
    sources.push(name);
    if (name === "steadfast") {
      couriers.push(r.value.courier);
      reports = r.value.reports;
      reportCount = r.value.reportCount;
      doubtfulReports = r.value.doubtfulReports;
      fraudCategories = r.value.fraudCategories;
      raw = r.value.raw;
    } else {
      couriers.push(...r.value.couriers);
    }
  });

  if (!sources.length) {
    const e = new Error(errors.join(" | ") || "Courier check হয়নি");
    e.statusCode = 502;
    throw e;
  }

  // দুটো চালু থাকলে Steadfast এর হিসাব একবারই (সরাসরি Steadfast এরটা রাখা)
  const seen = new Set();
  couriers = couriers.filter((c) => {
    const k = c.name.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const doc = {
    phone: p,
    couriers,
    ...assess({ couriers, reportCount, doubtfulReports, fraudCategories }),
    reportCount,
    doubtfulReports,
    fraudCategories,
    reports,
    sources,
    raw,
    parserVersion: PARSER_VERSION,
    checkedAt: new Date(),
  };
  await CourierCheck.updateOne({ phone: p }, { $set: doc }, { upsert: true });
  if (errors.length) console.error("⚠️ Courier check partial:", errors.join(" | "));
  delete doc.raw;
  return doc;
}

// নতুন order এ background check — কখনো throw করে না
export function autoCheckCourier(phone) {
  const flag = process.env.COURIER_CHECK_AUTO ?? process.env.FRAUDBD_AUTO_CHECK ?? "true";
  if (!courierCheckEnabled() || String(flag).toLowerCase() !== "true") return;
  checkCourier(phone).catch((err) => console.error("⚠️ Courier auto-check:", err.message));
}

// পুরনো নিয়মে পড়া cache → নতুন নিয়মে আবার হিসাব (save করা আসল উত্তর থেকে, নতুন request ছাড়া)
async function upgradeCached(doc) {
  if (doc.parserVersion === PARSER_VERSION || !doc.raw || !doc.sources?.includes("steadfast")) return doc;
  const sf = parseSteadfast(doc.raw);
  const couriers = [sf.courier, ...(doc.couriers || []).filter((c) => c.name.toLowerCase() !== "steadfast")];
  const next = {
    couriers,
    ...assess({ couriers, reportCount: sf.reportCount, doubtfulReports: sf.doubtfulReports, fraudCategories: sf.fraudCategories }),
    reportCount: sf.reportCount,
    doubtfulReports: sf.doubtfulReports,
    fraudCategories: sf.fraudCategories,
    reports: sf.reports,
    parserVersion: PARSER_VERSION,
  };
  await CourierCheck.updateOne({ _id: doc._id }, { $set: next });
  return { ...doc, ...next };
}

// cache এ থাকা গুলো (নতুন request হয় না)
export async function getCachedCourierChecks(phones) {
  const list = await CourierCheck.find({ phone: { $in: phones } }).select("+raw").lean();
  const out = {};
  for (const c of list) {
    const fresh = await upgradeCached(c);
    delete fresh.raw;
    out[c.phone] = fresh;
  }
  return out;
}

// Admin: Steadfast এর আসল উত্তর দেখা (field ঠিকমতো পড়া হচ্ছে কিনা যাচাই)
export async function getRawCourierCheck(phone) {
  const p = normPhone(phone);
  if (!p) return null;
  return CourierCheck.findOne({ phone: p }).select("+raw phone checkedAt sources").lean();
}

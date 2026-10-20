import { useEffect, useState } from "react";
import api from "../../api";

// 🚩 একই page এ অনেক order থাকলেও server এ একবারই request যায় (৫০ms এর ভেতরের সব নম্বর একসাথে)
const cache = new Map(); // phone -> history | null
const listeners = new Map(); // phone -> Set<fn>
let queue = new Set();
let timer = null;

const norm = (p) => {
  let d = String(p || "").replace(/\D/g, "");
  if (d.startsWith("88")) d = d.slice(2);
  return /^01[3-9]\d{8}$/.test(d) ? d : null;
};

const flush = async () => {
  const phones = [...queue];
  queue = new Set();
  timer = null;
  if (!phones.length) return;
  try {
    const { data } = await api.get("/api/orders/customer-history", { params: { phones: phones.join(",") } });
    phones.forEach((p) => cache.set(p, data?.[p] || null));
  } catch {
    phones.forEach((p) => cache.set(p, null));
  }
  phones.forEach((p) => listeners.get(p)?.forEach((fn) => fn(cache.get(p))));
};

const load = (phone, fn) => {
  if (!listeners.has(phone)) listeners.set(phone, new Set());
  listeners.get(phone).add(fn);
  if (cache.has(phone)) return fn(cache.get(phone));
  queue.add(phone);
  if (!timer) timer = setTimeout(flush, 50);
};

// order status বদলালে পুরনো হিসাব মুছে ফেলা
export const clearCustomerHistoryCache = () => cache.clear();

// একটা নম্বর আবার আনা (courier check এর পর)
export const reloadCustomerHistory = (phone) => {
  const key = norm(phone);
  if (!key) return;
  cache.delete(key);
  queue.add(key);
  if (!timer) timer = setTimeout(flush, 50);
};

// 🚚 FraudBD দিয়ে সব courier এর history আনা (১টা credit)
export const runCourierCheck = async (phone, refresh = false) => {
  const { data } = await api.get("/api/orders/courier-check", { params: { phone, ...(refresh ? { refresh: 1 } : {}) } });
  reloadCustomerHistory(phone);
  return data;
};

const STYLE = {
  high: "bg-red-50 text-red-700 border-red-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  good: "bg-emerald-50 text-emerald-700 border-emerald-200",
  new: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function CustomerRiskBadge({ phone }) {
  const key = norm(phone);
  const [h, setH] = useState(key && cache.has(key) ? cache.get(key) : undefined);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!key) return;
    const fn = (v) => setH(v);
    load(key, fn);
    return () => listeners.get(key)?.delete(fn);
  }, [key]);

  if (!key || h === undefined) return null;
  if (h === null) return null;

  const label =
    h.level === "high"
      ? `⚠ ঝুঁকি: ${h.reasons.join(", ")}`
      : h.level === "medium"
      ? `সতর্ক: ${h.reasons.join(", ")}`
      : h.level === "new"
      ? "নতুন customer"
      : `✓ ${h.delivered}টা delivered`;

  const title = `এই site এ: মোট ${h.total}টা order · delivered ${h.delivered} · return ${h.returned} · cancel ${h.cancelled} · চলমান ${h.open}${
    h.successRate !== null ? ` · সফল ${h.successRate}%` : ""
  }`;

  const c = h.courier;
  const courierStyle = c ? STYLE[c.level] || STYLE.new : "";
  const courierTitle = c
    ? (c.couriers || [])
        .map((x) =>
          x.type === "rating"
            ? `${x.name}: ${x.rating || "-"}`
            : x.type === "ratio"
            ? `${x.name}: ${x.hasHistory ? `${x.deliveryRatio}% সফল, ${x.returnRatio ?? 0}% ফেরত (${x.volumeRange || "?"} parcel)` : "নতুন"}`
            : `${x.name}: ${x.success}/${x.total}`
        )
        .join(" · ") + ` (check: ${new Date(c.checkedAt).toLocaleString("en-GB")})`
    : "";

  const check = async (e) => {
    e.stopPropagation(); // row খুলবে না
    if (checking) return;
    setChecking(true);
    try {
      await runCourierCheck(phone);
    } catch (err) {
      alert(err.response?.data?.message || "Courier check হয়নি");
    } finally {
      setChecking(false);
    }
  };

  return (
    <span className="mt-1 flex flex-col gap-0.5">
      <span
        title={title}
        className={`inline-flex w-fit max-w-[220px] items-center text-[10px] font-semibold px-1.5 py-0.5 rounded border ${STYLE[h.level]}`}
      >
        <span className="truncate">{label}</span>
      </span>

      {/* 🚚 সব courier এর history */}
      {c ? (
        <span title={courierTitle} className={`inline-flex w-fit max-w-[220px] items-center text-[10px] font-semibold px-1.5 py-0.5 rounded border ${courierStyle}`}>
          <span className="truncate">
            🚚 {(() => {
              const sf = c.couriers?.find((x) => x.type === "ratio");
              if (c.total > 0) return `${c.total}টা parcel · ${c.successRate}% সফল`;
              if (sf?.hasHistory) return `${sf.volumeRange || ""} parcel · ${sf.deliveryRatio}% সফল`;
              const rating = c.couriers?.find((x) => x.type === "rating");
              if (rating) return `Pathao: ${rating.rating || "-"}`;
              return "courier এ নতুন";
            })()}
            {c.reportCount > 0 && ` · ⚠️ ${c.reportCount} অভিযোগ`}
          </span>
        </span>
      ) : (
        h.courierEnabled && (
          <button
            type="button"
            onClick={check}
            disabled={checking}
            className="w-fit text-[10px] font-semibold text-indigo-600 hover:underline disabled:text-gray-400"
          >
            {checking ? "Checking..." : "🚚 Courier check"}
          </button>
        )
      )}
    </span>
  );
}

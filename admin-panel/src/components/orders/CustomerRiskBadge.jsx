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

const STYLE = {
  high: "bg-red-50 text-red-700 border-red-200",
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  good: "bg-emerald-50 text-emerald-700 border-emerald-200",
  new: "bg-sky-50 text-sky-700 border-sky-200",
};

export default function CustomerRiskBadge({ phone }) {
  const key = norm(phone);
  const [h, setH] = useState(key && cache.has(key) ? cache.get(key) : undefined);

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

  const title = `মোট ${h.total}টা order · delivered ${h.delivered} · return ${h.returned} · cancel ${h.cancelled} · চলমান ${h.open}${
    h.successRate !== null ? ` · সফল ${h.successRate}%` : ""
  }`;

  return (
    <span
      title={title}
      className={`mt-1 inline-flex w-fit max-w-[220px] items-center text-[10px] font-semibold px-1.5 py-0.5 rounded border ${STYLE[h.level]}`}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}

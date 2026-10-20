import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { runCourierCheck } from "./CustomerRiskBadge";
import api from "../../api";

const LEVEL = {
  high: { icon: "🔴", text: "ঝুঁকিপূর্ণ customer", cls: "bg-red-50 text-red-700 border-red-200" },
  medium: { icon: "🟡", text: "সতর্ক থাকুন", cls: "bg-amber-50 text-amber-800 border-amber-200" },
  good: { icon: "🟢", text: "ভালো customer", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  new: { icon: "🔵", text: "Courier এ নতুন (আগে কোনো parcel নেয়নি)", cls: "bg-sky-50 text-sky-800 border-sky-200" },
};

const VOLUME = { low: "অল্প", medium: "মাঝারি", high: "অনেক" };

// রং: সফলতার হার অনুযায়ী
const rateColor = (r) => (r === null || r === undefined ? "text-slate-500" : r >= 80 ? "text-emerald-700" : r >= 60 ? "text-amber-700" : "text-red-600");

// একটা courier এর হিসাব সহজ ভাষায়
function CourierBox({ c }) {
  // Steadfast (শতাংশ)
  if (c.type === "ratio") {
    if (!c.hasHistory) {
      return (
        <Box name={c.name}>
          <p className="text-xs text-slate-500">এখানে আগে কোনো parcel নেয়নি</p>
        </Box>
      );
    }
    return (
      <Box name={c.name}>
        <p className={`text-2xl font-bold leading-none ${rateColor(c.deliveryRatio)}`}>{c.deliveryRatio ?? "-"}%</p>
        <p className="text-[11px] text-slate-500 mt-1">ডেলিভারি সফল</p>
        <div className="mt-2 space-y-0.5 text-xs text-slate-600">
          {c.volumeRange && (
            <p>
              মোট parcel: <b>{c.volumeRange}</b>
              {c.volumeBand && VOLUME[c.volumeBand] ? ` (${VOLUME[c.volumeBand]})` : ""}
            </p>
          )}
          {c.total > 0 && (
            <p>
              পেয়েছে <b>{c.success}</b> · বাতিল <b>{c.cancel}</b>
            </p>
          )}
          {c.cancelRatio !== null && c.cancelRatio !== undefined && <p>বাতিল: {c.cancelRatio}%</p>}
          {c.returnRatio !== null && c.returnRatio !== undefined && <p>ফেরত: {c.returnRatio}%</p>}
        </div>
      </Box>
    );
  }

  // Pathao (rating)
  if (c.type === "rating") {
    const risky = ["high", "very_high"].includes(c.riskLevel);
    return (
      <Box name={c.name}>
        <p className={`text-base font-bold ${risky ? "text-red-600" : c.riskLevel === "medium" ? "text-amber-700" : "text-emerald-700"}`}>
          {c.rating || "-"}
        </p>
        <p className="text-[11px] text-slate-500 mt-1">{c.message || "Pathao এর rating"}</p>
      </Box>
    );
  }

  // সংখ্যা (RedX, Paperfly …)
  if (!c.total) {
    return (
      <Box name={c.name}>
        <p className="text-xs text-slate-500">এখানে আগে কোনো parcel নেয়নি</p>
      </Box>
    );
  }
  const rate = Math.round((c.success / c.total) * 100);
  return (
    <Box name={c.name}>
      <p className={`text-2xl font-bold leading-none ${rateColor(rate)}`}>{rate}%</p>
      <p className="text-[11px] text-slate-500 mt-1">ডেলিভারি সফল</p>
      <p className="text-xs text-slate-600 mt-2">
        {c.total}টা parcel: পেয়েছে <b>{c.success}</b> · বাতিল/ফেরত <b className={c.cancel ? "text-red-600" : ""}>{c.cancel}</b>
      </p>
    </Box>
  );
}

const Box = ({ name, children }) => (
  <div className="rounded-xl border border-slate-100 p-3">
    <p className="text-xs font-bold text-slate-700 mb-1.5">{name}</p>
    {children}
  </div>
);

// এক লাইনে পুরো অবস্থা
const summaryLine = (d) => {
  const sf = (d.couriers || []).find((c) => c.type === "ratio");
  const parts = [];
  if (d.total > 0) parts.push(`${d.total}টা parcel এর মধ্যে ${d.success}টা পেয়েছে (${d.successRate}%)`);
  else if (sf?.hasHistory) parts.push(`Steadfast এ ${sf.volumeRange || "কিছু"} parcel, ${sf.deliveryRatio}% ডেলিভারি সফল, ${sf.returnRatio ?? sf.cancelRatio ?? 0}% ফেরত`);
  if (d.reportCount > 0) parts.push(`অন্য merchant দের ${d.reportCount}টা অভিযোগ`);
  else if (d.doubtfulReports) parts.push("সন্দেহজনক অভিযোগ আছে");
  else if (d.sources?.includes("steadfast")) parts.push("কোনো অভিযোগ নেই");
  return parts.join("। ");
};

// 🚚 Fraud check এর state — button আর ফলাফল আলাদা জায়গায় রাখার জন্য
export function useCourierCheck(phone) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = async (refresh = false) => {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      setData(await runCourierCheck(phone, refresh));
    } catch (err) {
      setError(err.response?.data?.message || "Courier check হয়নি");
    } finally {
      setLoading(false);
    }
  };

  return { phone, data, loading, error, load };
}

// ফলাফল — check করার আগে কিছুই দেখায় না
export default function CourierHistory({ check }) {
  const { phone, data, loading, error, load } = check;
  const [raw, setRaw] = useState(null);

  const showRaw = async () => {
    if (raw) return setRaw(null);
    try {
      const { data: d } = await api.get("/api/orders/courier-check/raw", { params: { phone } });
      setRaw(d.raw ?? d);
    } catch (err) {
      alert(err.response?.data?.message || "পাওয়া যায়নি");
    }
  };

  if (!data && !error) return null;
  const lv = data ? LEVEL[data.level] || LEVEL.new : null;

  return (
    <div className="mt-4 bg-white p-4 rounded-2xl border border-slate-100">
      <div className="flex items-center justify-between gap-2 mb-3">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">🚚 Fraud Check</p>
        {data && (
          <button
            type="button"
            onClick={() => load(true)}
            disabled={loading}
            className="flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600"
          >
            <RefreshCw size={12} className={loading ? "animate-spin" : ""} /> নতুন করে check
          </button>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {data && (
        <>
          {/* 1 লাইনে সিদ্ধান্ত */}
          <div className={`rounded-xl border px-3 py-2.5 mb-3 ${lv.cls}`}>
            <p className="text-sm font-bold">
              {lv.icon} {lv.text}
            </p>
            {summaryLine(data) && <p className="text-xs mt-0.5 opacity-90">{summaryLine(data)}।</p>}
            {data.reasons?.length > 0 && data.level !== "good" && (
              <p className="text-xs mt-0.5 font-semibold">কারণ: {data.reasons.join(", ")}</p>
            )}
          </div>

          {/* প্রতিটা courier */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(data.couriers || []).map((c) => (
              <CourierBox key={c.name} c={c} />
            ))}
          </div>

          {/* অন্য merchant দের অভিযোগ */}
          {data.reportCount > 0 && (
            <div className="mt-3 bg-red-50 border border-red-100 rounded-xl p-3">
              <p className="text-xs font-bold text-red-700">
                ⚠️ অন্য merchant দের {data.reportCount}টা অভিযোগ
                {data.fraudCategories?.length > 0 && ` — ${data.fraudCategories.join(", ")}`}
              </p>
              {data.reports?.length > 0 && (
                <ul className="mt-1.5 space-y-1">
                  {data.reports.map((rep, i) => (
                    <li key={i} className="text-xs text-red-700/90">
                      • {rep.text}
                      {rep.date && <span className="text-red-400"> ({String(rep.date).slice(0, 10)})</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
            <p className="text-[10px] text-slate-400">
              {(data.sources || []).map((x) => (x === "steadfast" ? "Steadfast (ফ্রি)" : "FraudBD")).join(" + ")} ·{" "}
              {new Date(data.checkedAt).toLocaleString("en-GB")} এ check করা
              {!(data.sources || []).includes("fraudbd") && " · Pathao/RedX এর হিসাব FraudBD চালু করলে দেখাবে"}
            </p>
            {data.sources?.includes("steadfast") && (
              <button type="button" onClick={showRaw} className="text-[10px] text-slate-300 hover:text-slate-500">
                {raw ? "লুকান" : "technical"}
              </button>
            )}
          </div>
          {raw && (
            <pre className="mt-2 max-h-60 overflow-auto bg-slate-50 rounded-lg p-2 text-[10px] text-slate-600">{JSON.stringify(raw, null, 2)}</pre>
          )}
        </>
      )}
    </div>
  );
}

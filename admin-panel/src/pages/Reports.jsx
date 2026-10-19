import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { BarChart3, Download } from "lucide-react";
import api from "../api";

const ymd = (d) => {
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
};
const tk = (n) => `৳${Math.round(n || 0).toLocaleString("en-IN")}`;

const PRESETS = [
  { key: "7d", label: "৭ দিন", days: 7, group: "day" },
  { key: "30d", label: "৩০ দিন", days: 30, group: "day" },
  { key: "90d", label: "৩ মাস", days: 90, group: "day" },
  { key: "12m", label: "১২ মাস", days: 365, group: "month" },
];

export default function Reports() {
  const today = new Date();
  const [from, setFrom] = useState(ymd(new Date(today.getTime() - 29 * 864e5)));
  const [to, setTo] = useState(ymd(today));
  const [group, setGroup] = useState("day");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async (f = from, t = to, g = group) => {
    setLoading(true);
    setError("");
    try {
      const r = await api.get("/api/reports/sales", { params: { from: f, to: t, group: g } });
      setData(r.data);
    } catch (err) {
      setError(err.response?.data?.message || "Report আনা যায়নি");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPreset = (p) => {
    const f = ymd(new Date(Date.now() - (p.days - 1) * 864e5));
    const t = ymd(new Date());
    setFrom(f);
    setTo(t);
    setGroup(p.group);
    load(f, t, p.group);
  };

  // CSV download (Excel এ খোলা যায়)
  const downloadCsv = () => {
    if (!data) return;
    const rows = [
      ["Period", "Orders", "Order value", "Confirmed", "Delivered", "Delivered value", "Cancelled", "Returned"],
      ...data.series.map((s) => [s.period, s.orders, s.orderValue, s.confirmed, s.delivered, s.deliveredValue, s.cancelled, s.returned]),
      [],
      ["Top products", "Qty", "Revenue", "Profit"],
      ...data.topProducts.map((p) => [`"${String(p.title).replace(/"/g, '""')}"`, p.quantity, p.revenue, p.profit]),
    ];
    const blob = new Blob(["\ufeff" + rows.map((r) => r.join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sales-report-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const t = data?.totals;
  const cards = t
    ? [
        { label: "মোট অর্ডার", value: t.orders, sub: tk(t.orderValue) },
        { label: "Confirmed", value: t.confirmed, sub: `${t.confirmationRate}% অর্ডার` },
        { label: "Delivered (আসল বিক্রি)", value: tk(t.deliveredValue), sub: `${t.delivered}টা · গড় ${tk(t.avgOrderValue)}` },
        { label: "লাভ (delivered)", value: tk(t.deliveredProfit), sub: t.discount ? `Coupon ছাড় ${tk(t.discount)} বাদে` : "costPrice অনুযায়ী" },
        { label: "Delivery rate", value: `${t.deliveryRate}%`, sub: `Return ${t.returned}টা` },
        { label: "Cancel", value: t.cancelled, sub: "ship এর আগে বাতিল" },
      ]
    : [];

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <BarChart3 size={22} className="text-indigo-600" /> Sales Report
          </h1>
          <p className="text-sm text-gray-500 mt-1">অর্ডার, আসল বিক্রি (delivered), লাভ আর সবচেয়ে বেশি বিক্রি হওয়া product</p>
        </div>
        <button
          onClick={downloadCsv}
          disabled={!data}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 disabled:opacity-50"
        >
          <Download size={15} /> CSV (Excel)
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.key} onClick={() => applyPreset(p)} className="px-3 py-1.5 rounded-lg bg-gray-100 text-xs font-semibold text-gray-700 hover:bg-indigo-50 hover:text-indigo-700">
              {p.label}
            </button>
          ))}
        </div>
        <label className="text-xs text-gray-500">
          শুরু
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="block border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs text-gray-500">
          শেষ
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="block border border-gray-200 rounded-lg px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs text-gray-500">
          দেখাও
          <select value={group} onChange={(e) => setGroup(e.target.value)} className="block border border-gray-200 rounded-lg px-2 py-1.5 text-sm">
            <option value="day">দিন অনুযায়ী</option>
            <option value="month">মাস অনুযায়ী</option>
          </select>
        </label>
        <button onClick={() => load()} className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold">
          দেখুন
        </button>
      </div>

      {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">{error}</p>}
      {loading && <p className="text-sm text-gray-400">Loading...</p>}

      {data && !loading && (
        <>
          {/* Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            {cards.map((c) => (
              <div key={c.label} className="bg-white rounded-2xl border border-gray-100 p-4">
                <p className="text-xs text-gray-500">{c.label}</p>
                <p className="text-xl font-bold text-gray-900 mt-1">{c.value}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{c.sub}</p>
              </div>
            ))}
          </div>

          {/* Chart */}
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-sm font-bold text-gray-800 mb-3">{group === "month" ? "মাস" : "দিন"} অনুযায়ী অর্ডার</p>
            {data.series.length === 0 ? (
              <p className="text-sm text-gray-400">এই সময়ে কোনো অর্ডার নেই</p>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.series} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef0f3" />
                    <XAxis dataKey="period" tick={{ fontSize: 11 }} tickFormatter={(v) => (group === "month" ? v : v.slice(5))} />
                    <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="orders" name="অর্ডার" fill="#c7d2fe" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="confirmed" name="Confirmed" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="delivered" name="Delivered" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Top products */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-4 overflow-x-auto">
              <p className="text-sm font-bold text-gray-800 mb-3">সবচেয়ে বেশি বিক্রি (confirmed order)</p>
              {data.topProducts.length === 0 ? (
                <p className="text-sm text-gray-400">এখনো নেই</p>
              ) : (
                <table className="w-full text-sm min-w-[460px]">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                      <th className="py-2">#</th>
                      <th className="py-2">Product</th>
                      <th className="py-2 text-right">বিক্রি</th>
                      <th className="py-2 text-right">টাকা</th>
                      <th className="py-2 text-right">লাভ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProducts.map((p, i) => (
                      <tr key={p.productId} className="border-b border-gray-50 last:border-0">
                        <td className="py-2 text-gray-400">{i + 1}</td>
                        <td className="py-2">
                          <div className="flex items-center gap-2">
                            <img src={p.image} alt="" className="w-8 h-8 rounded object-contain bg-gray-50" />
                            <span className="text-gray-800 line-clamp-1">{p.title}</span>
                          </div>
                        </td>
                        <td className="py-2 text-right font-semibold">{p.quantity}টা</td>
                        <td className="py-2 text-right">{tk(p.revenue)}</td>
                        <td className="py-2 text-right text-emerald-700">{tk(p.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Top cities */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4">
              <p className="text-sm font-bold text-gray-800 mb-3">কোন জেলা থেকে বেশি অর্ডার</p>
              <div className="space-y-2">
                {data.topCities.map((c) => {
                  const max = data.topCities[0]?.orders || 1;
                  return (
                    <div key={c.city}>
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-700">{c.city}</span>
                        <span className="text-gray-500">
                          {c.orders}টা{c.returned ? ` · return ${c.returned}` : ""}
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full mt-1">
                        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(c.orders / max) * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
                {data.topCities.length === 0 && <p className="text-sm text-gray-400">এখনো নেই</p>}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

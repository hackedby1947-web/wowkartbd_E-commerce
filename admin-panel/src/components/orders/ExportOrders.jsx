import { useEffect, useRef, useState } from "react";
import { Download, Loader2, FileSpreadsheet, Users } from "lucide-react";
import api from "../../api";

// 📥 Order / Facebook audience CSV download
const OPTIONS = [
  { status: "all", type: "orders", icon: FileSpreadsheet, label: "সব Order", sub: "প্রতিটা order এর সব তথ্য (Excel)" },
  { status: "delivered", type: "orders", icon: FileSpreadsheet, label: "Delivered Order", sub: "শুধু যেগুলো delivered (Excel)" },
  { status: "delivered", type: "meta", icon: Users, label: "Facebook: কিনেছে এমন customer", sub: "Retargeting ও Lookalike এর জন্য সেরা" },
  { status: "all", type: "meta", icon: Users, label: "Facebook: সব customer", sub: "যারা কখনো order করেছে" },
];

export default function ExportOrders() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const download = async (o) => {
    const key = `${o.status}-${o.type}`;
    if (busy) return;
    setBusy(key);
    try {
      const res = await api.get("/api/orders/export", {
        params: { status: o.status, type: o.type, ...(from ? { from } : {}), ...(to ? { to } : {}) },
        responseType: "blob",
      });
      const name =
        res.headers["content-disposition"]?.match(/filename="(.+?)"/)?.[1] ||
        `${o.type === "meta" ? "facebook-audience" : "orders"}-${o.status}.csv`;
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err.response?.status === 401 || err.response?.status === 403 ? "আবার login করুন" : "Download হয়নি");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold text-slate-700 hover:border-indigo-300"
      >
        <Download size={16} /> CSV Download
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 p-3">
          <p className="text-[11px] font-semibold text-gray-500 mb-1.5">সময় (খালি = সব সময়ের)</p>
          <div className="flex gap-2 mb-3">
            <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="শুরু" className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs" />
            <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="শেষ" className="flex-1 min-w-0 border border-gray-200 rounded-lg px-2 py-1.5 text-xs" />
          </div>

          <div className="space-y-1">
            {OPTIONS.map((o) => {
              const key = `${o.status}-${o.type}`;
              const Icon = o.icon;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => download(o)}
                  disabled={Boolean(busy)}
                  className="w-full flex items-start gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-gray-50 disabled:opacity-60"
                >
                  {busy === key ? (
                    <Loader2 size={18} className="animate-spin text-indigo-600 mt-0.5 shrink-0" />
                  ) : (
                    <Icon size={18} className={`${o.type === "meta" ? "text-blue-600" : "text-emerald-600"} mt-0.5 shrink-0`} />
                  )}
                  <span>
                    <span className="block text-sm font-semibold text-gray-800">{o.label}</span>
                    <span className="block text-[11px] text-gray-500">{o.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
            Facebook file টা Excel এ খুলে save করবেন না (নম্বর নষ্ট হয়ে যায়) — সরাসরি Ads Manager এ upload করুন।
          </p>
        </div>
      )}
    </div>
  );
}

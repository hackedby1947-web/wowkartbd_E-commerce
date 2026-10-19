import { useEffect, useState } from "react";
import { ShoppingCart, Phone, MessageCircle, Check, X, Trash2 } from "lucide-react";
import api from "../api";

const TABS = [
  { key: "new", label: "নতুন" },
  { key: "called", label: "Call করা হয়েছে" },
  { key: "converted", label: "অর্ডার করেছে" },
  { key: "dismissed", label: "বাদ" },
];

const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d).getTime()) / 60000);
  if (m < 60) return `${m} মিনিট আগে`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} ঘণ্টা আগে`;
  return `${Math.round(h / 24)} দিন আগে`;
};

export default function AbandonedCarts() {
  const [tab, setTab] = useState("new");
  const [data, setData] = useState({ carts: [], counts: {} });
  const [loading, setLoading] = useState(true);

  const load = async (status = tab) => {
    setLoading(true);
    try {
      const r = await api.get("/api/abandoned-carts", { params: { status } });
      setData(r.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const update = async (id, body) => {
    await api.patch(`/api/abandoned-carts/${id}`, body);
    load();
  };

  const remove = async (id) => {
    if (!window.confirm("মুছে ফেলবেন?")) return;
    await api.delete(`/api/abandoned-carts/${id}`);
    load();
  };

  const waText = (c) =>
    encodeURIComponent(
      `আসসালামু আলাইকুম${c.name ? " " + c.name : ""}, WowkartBD থেকে বলছি। আপনি ${c.items.map((i) => i.title).join(", ")} অর্ডার করতে চেয়েছিলেন। কোনো সাহায্য লাগলে জানাবেন 🙂`
    );

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <ShoppingCart size={22} className="text-indigo-600" /> Abandoned Cart
      </h1>
      <p className="text-sm text-gray-500 mt-1 mb-4">
        Checkout এ ফোন নম্বর দিয়েছে কিন্তু অর্ডার করেনি। Call বা WhatsApp করে অর্ডার নিন। পরে অর্ডার করলে নিজে থেকেই “অর্ডার করেছে” তে চলে যায়।
        ৩০ মিনিটের কম হলে “এখনো checkout এ” দেখাবে — তখনই call না করে একটু অপেক্ষা করুন।
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-xl text-sm font-semibold ${
              tab === t.key ? "bg-indigo-600 text-white" : "bg-white border border-gray-200 text-gray-600"
            }`}
          >
            {t.label} {data.counts?.[t.key] ? `(${data.counts[t.key]})` : ""}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading...</p>
      ) : data.carts.length === 0 ? (
        <p className="bg-white rounded-2xl border border-gray-100 p-6 text-sm text-gray-500">এখানে কিছু নেই</p>
      ) : (
        <div className="grid gap-3">
          {data.carts.map((c) => (
            <div key={c._id} className="bg-white rounded-2xl border border-gray-100 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-900">
                    {c.name || "নাম দেয়নি"} <span className="font-semibold text-gray-600">· {c.phone}</span>
                  </p>
                  <p className="text-xs text-gray-500">
                    {c.fresh && (
                      <span className="mr-2 inline-block px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold">এখনো checkout এ</span>
                    )}
                    {c.district || "জেলা দেয়নি"} · {ago(c.lastActivityAt)}
                    {c.history?.orders > 0 && (
                      <span className="ml-2 text-emerald-700 font-semibold">
                        আগে {c.history.orders}টা order ({c.history.delivered}টা delivered)
                      </span>
                    )}
                  </p>
                </div>
                <p className="text-lg font-bold text-indigo-700">৳{c.total}</p>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {c.items.map((i, k) => (
                  <div key={k} className="flex items-center gap-2 bg-gray-50 rounded-xl pr-3">
                    <img src={i.image} alt="" className="w-10 h-10 rounded-xl object-contain bg-white" />
                    <span className="text-xs text-gray-700">
                      {i.title}
                      {i.variantLabel ? ` (${i.variantLabel})` : ""} × {i.quantity}
                    </span>
                  </div>
                ))}
              </div>

              {(tab === "new" || tab === "called") && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <a href={`tel:${c.phone}`} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                    <Phone size={13} /> Call
                  </a>
                  <a
                    href={`https://wa.me/88${c.phone}?text=${waText(c)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-semibold"
                  >
                    <MessageCircle size={13} /> WhatsApp
                  </a>
                  {tab === "new" && (
                    <button onClick={() => update(c._id, { status: "called" })} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700">
                      <Check size={13} /> Call করেছি
                    </button>
                  )}
                  <button onClick={() => update(c._id, { status: "dismissed" })} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-500">
                    <X size={13} /> বাদ দিন
                  </button>
                  <input
                    defaultValue={c.note || ""}
                    onBlur={(e) => e.target.value !== (c.note || "") && update(c._id, { note: e.target.value })}
                    placeholder="নোট (যেমন: কাল আবার call)"
                    className="flex-1 min-w-[180px] border border-gray-200 rounded-lg px-2 py-1.5 text-xs outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {tab !== "new" && tab !== "called" && (
                <div className="mt-3 flex justify-end">
                  <button onClick={() => remove(c._id)} aria-label="Delete" className="p-1.5 text-gray-400 hover:text-red-500">
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

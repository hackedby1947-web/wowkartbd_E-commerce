import { useEffect, useRef, useState } from "react";
import { ArrowUpDown, GripVertical, ChevronUp, ChevronDown, ArrowUpToLine, Loader2, Star } from "lucide-react";
import api from "../api";

// 🔢 Category র ভেতরে কোন product আগে দেখাবে — টেনে বা তীর চেপে সাজিয়ে Save
export default function ProductOrder() {
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [items, setItems] = useState([]);
  const [original, setOriginal] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const dragIndex = useRef(null);
  const [overIndex, setOverIndex] = useState(null);

  useEffect(() => {
    api.get("/api/products/categories").then((r) => {
      const list = Array.isArray(r.data) ? r.data : [];
      setCategories(list);
      if (list[0]) setCategory(list[0].name);
    });
  }, []);

  useEffect(() => {
    if (!category) return;
    setLoading(true);
    setMsg(null);
    api
      .get("/api/products", { params: { status: "published", category, lite: true } })
      .then((r) => {
        const list = Array.isArray(r.data) ? r.data : [];
        setItems(list);
        setOriginal(list.map((p) => p._id));
      })
      .finally(() => setLoading(false));
  }, [category]);

  const changed = items.map((p) => p._id).join() !== original.join();

  const move = (from, to) => {
    if (to < 0 || to >= items.length || from === to) return;
    setItems((prev) => {
      const next = [...prev];
      const [it] = next.splice(from, 1);
      next.splice(to, 0, it);
      return next;
    });
    setMsg(null);
  };

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setMsg(null);
    try {
      // featured গুলো সবসময় আগে থাকে, তাই শুধু বাকিগুলোর ক্রম save
      await api.put("/api/products/reorder", { category, ids: items.map((p) => p._id) });
      setOriginal(items.map((p) => p._id));
      setMsg({ type: "ok", text: "সাজানো save হয়েছে ✓ website এ কয়েক মিনিটের মধ্যে দেখাবে।" });
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Save হয়নি" });
    } finally {
      setSaving(false);
    }
  };

  const featuredCount = items.filter((p) => p.featuredAt).length;

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <ArrowUpDown size={22} className="text-indigo-600" /> Product সাজান
      </h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        Category র ভেতরে কোন product আগে দেখাবে ঠিক করুন। টেনে উপরে-নিচে নিন, বা তীর চাপুন। Home page এ প্রথম ৫টা (mobile এ ৬টা) দেখায়।
      </p>

      <div className="flex flex-wrap items-end gap-3 mb-4">
        <label className="text-xs font-semibold text-gray-600">
          Category
          <select
            value={category}
            onChange={(e) => {
              if (changed && !window.confirm("Save না করে category বদলাবেন? পরিবর্তন হারিয়ে যাবে।")) return;
              setCategory(e.target.value);
            }}
            className="block mt-1 min-w-[220px] border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white outline-none focus:border-indigo-500"
          >
            {categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.count})
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={save}
          disabled={!changed || saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? "Saving..." : "Save"}
        </button>
        {changed && (
          <button
            type="button"
            onClick={() => setItems((prev) => original.map((id) => prev.find((p) => p._id === id)).filter(Boolean))}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-600"
          >
            আগের মতো
          </button>
        )}
      </div>

      {msg && (
        <p className={`mb-4 text-sm font-semibold px-3 py-2 rounded-xl ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
          {msg.text}
        </p>
      )}

      {featuredCount > 0 && (
        <p className="mb-3 text-xs text-amber-700 bg-amber-50 rounded-xl px-3 py-2">
          ⭐ চিহ্ন দেওয়া {featuredCount}টা product “Home এর উপরে” চালু আছে, তাই সেগুলো সবসময় সবার আগে দেখাবে।
        </p>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 divide-y divide-gray-50 max-w-3xl">
        {loading ? (
          <p className="p-6 text-sm text-gray-400">Loading...</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">এই category তে কোনো published product নেই।</p>
        ) : (
          items.map((p, i) => (
            <div
              key={p._id}
              draggable
              onDragStart={() => (dragIndex.current = i)}
              onDragOver={(e) => {
                e.preventDefault();
                setOverIndex(i);
              }}
              onDragLeave={() => setOverIndex(null)}
              onDrop={(e) => {
                e.preventDefault();
                move(dragIndex.current, i);
                dragIndex.current = null;
                setOverIndex(null);
              }}
              onDragEnd={() => setOverIndex(null)}
              className={`flex items-center gap-3 px-3 py-2.5 bg-white ${overIndex === i ? "ring-2 ring-indigo-400 ring-inset" : ""}`}
            >
              <GripVertical size={18} className="text-gray-300 cursor-grab shrink-0" aria-hidden="true" />
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                  i < 5 ? "bg-indigo-50 text-indigo-700" : "bg-gray-100 text-gray-500"
                }`}
              >
                {i + 1}
              </span>
              <img src={p.images?.[0]} alt="" className="w-11 h-11 rounded-lg object-contain bg-gray-50 shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-800 truncate flex items-center gap-1">
                  {p.featuredAt && <Star size={13} className="text-amber-400 fill-amber-400 shrink-0" />}
                  {p.title}
                </p>
                <p className="text-xs text-gray-400">
                  ৳{p.price} {!p.inStock && <span className="text-red-500">· Stock নেই</span>}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => move(i, 0)}
                  disabled={i === 0}
                  title="১ নম্বরে নিন"
                  aria-label="১ নম্বরে নিন"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30"
                >
                  <ArrowUpToLine size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label="উপরে"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === items.length - 1}
                  aria-label="নিচে"
                  className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30"
                >
                  <ChevronDown size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

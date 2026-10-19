import { useEffect, useMemo, useState } from "react";
import { Star, Search, Trash2, BadgeCheck, Loader2, ImagePlus, X } from "lucide-react";
import api from "../api";

// মতামত কোথা থেকে পাওয়া — admin শুধু আসল customer এর মতামতই যোগ করবে
const SOURCES = [
  { value: "facebook", label: "Facebook comment/post" },
  { value: "messenger", label: "Messenger" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "phone", label: "ফোনে বলেছে" },
  { value: "in_person", label: "সরাসরি" },
  { value: "other", label: "অন্যান্য" },
];
const SOURCE_LABEL = { website: "Website", ...Object.fromEntries(SOURCES.map((s) => [s.value, s.label])) };

const EMPTY = { name: "", rating: 5, comment: "", source: "", orderId: "", phone: "" };

const Stars = ({ value, onChange, size = 18 }) => (
  <div className="flex gap-1">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        disabled={!onChange}
        onClick={() => onChange?.(n)}
        aria-label={`${n} star`}
        className={onChange ? "cursor-pointer" : "cursor-default"}
      >
        <Star size={size} className={n <= value ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
      </button>
    ))}
  </div>
);

export default function Reviews() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const [data, setData] = useState(null); // { product, reviews }
  const [loadingReviews, setLoadingReviews] = useState(false);

  const [form, setForm] = useState(EMPTY);
  const [images, setImages] = useState([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  // Product list
  useEffect(() => {
    api
      .get("/api/products", { params: { status: "published", lite: true } })
      .then((res) => setProducts(Array.isArray(res.data) ? res.data : []))
      .catch(() => setProducts([]));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? products.filter((p) => p.title?.toLowerCase().includes(q)) : products;
  }, [products, search]);

  const loadReviews = async (id) => {
    setLoadingReviews(true);
    try {
      const res = await api.get(`/api/products/${id}/admin-reviews`);
      setData(res.data);
    } catch {
      setData(null);
    } finally {
      setLoadingReviews(false);
    }
  };

  const selectProduct = (id) => {
    setSelectedId(id);
    setForm(EMPTY);
    setImages([]);
    setMsg(null);
    loadReviews(id);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !selectedId) return;
    setMsg(null);

    if (form.name.trim().length < 2) return setMsg({ type: "error", text: "Customer এর নাম দিন" });
    if (form.comment.trim().length < 3) return setMsg({ type: "error", text: "Customer এর মতামত লিখুন" });
    if (!form.source) return setMsg({ type: "error", text: "মতামত কোথা থেকে পেয়েছেন select করুন" });

    setSaving(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => String(v).trim() && fd.append(k, String(v).trim()));
      images.forEach((img) => fd.append("images", img));

      const res = await api.post(`/api/products/${selectedId}/admin-reviews`, fd);
      setMsg({ type: "ok", text: res.data?.message || "Review যোগ হয়েছে" });
      setForm(EMPTY);
      setImages([]);
      loadReviews(selectedId);
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Review যোগ করা যায়নি" });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm("এই review মুছে ফেলবেন?")) return;
    try {
      await api.delete(`/api/products/${selectedId}/admin-reviews/${reviewId}`);
      loadReviews(selectedId);
    } catch (err) {
      alert(err.response?.data?.message || "মুছে ফেলা যায়নি");
    }
  };

  const input = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500";

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen">
      <h1 className="text-xl font-bold text-gray-900">Customer Reviews</h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        Facebook, WhatsApp বা ফোনে পাওয়া আসল customer এর মতামত এখানে যোগ করুন।
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5">
        {/* Product list */}
        <aside className="bg-white rounded-2xl border border-gray-100 p-3 h-fit lg:sticky lg:top-4">
          <div className="relative mb-3">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Product খুঁজুন"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl outline-none focus:border-indigo-500"
            />
          </div>
          <div className="max-h-[60vh] overflow-y-auto space-y-1">
            {filtered.map((p) => (
              <button
                key={p._id}
                onClick={() => selectProduct(p._id)}
                className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition ${
                  selectedId === p._id ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-gray-50"
                }`}
              >
                <img src={p.images?.[0]} alt="" className="w-10 h-10 rounded-lg object-contain bg-gray-50 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{p.title}</p>
                  <p className="text-xs text-gray-500">
                    ★ {Number(p.rating || 0).toFixed(1)} · {p.totalRatings || 0} review
                  </p>
                </div>
              </button>
            ))}
            {filtered.length === 0 && <p className="text-sm text-gray-400 text-center py-6">কোনো product নেই</p>}
          </div>
        </aside>

        {/* Right side */}
        <section className="space-y-5">
          {!selectedId && (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-10 text-center text-gray-500 text-sm">
              বাম পাশ থেকে একটা product select করুন
            </div>
          )}

          {selectedId && (
            <>
              {/* Add form */}
              <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
                <div className="flex items-center gap-3">
                  {data?.product?.image && (
                    <img src={data.product.image} alt="" className="w-12 h-12 rounded-lg object-contain bg-gray-50" />
                  )}
                  <div>
                    <h2 className="font-bold text-gray-900">{data?.product?.title || "..."}</h2>
                    <p className="text-xs text-gray-500">নতুন review যোগ করুন</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer এর নাম *</label>
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      maxLength={60}
                      className={input}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-600 mb-1 block">কোথা থেকে পেয়েছেন *</label>
                    <select
                      value={form.source}
                      onChange={(e) => setForm({ ...form, source: e.target.value })}
                      className={input}
                    >
                      <option value="">Select করুন</option>
                      {SOURCES.map((s) => (
                        <option key={s.value} value={s.value}>{s.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Rating *</label>
                  <Stars value={form.rating} onChange={(n) => setForm({ ...form, rating: n })} size={24} />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">Customer এর মতামত *</label>
                  <textarea
                    rows={3}
                    value={form.comment}
                    onChange={(e) => setForm({ ...form, comment: e.target.value })}
                    maxLength={1000}
                    placeholder="Customer যা লিখেছে/বলেছে হুবহু লিখুন"
                    className={input}
                  />
                </div>

                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs font-semibold text-emerald-800 mb-2 flex items-center gap-1">
                    <BadgeCheck size={14} /> Verified purchase (ঐচ্ছিক)
                  </p>
                  <p className="text-[11px] text-emerald-700 mb-2">
                    Order ID বা customer এর ফোন নম্বর দিলে order মিলিয়ে দেখা হবে। Delivered হলে website এ “Verified purchase” দেখাবে।
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      value={form.orderId}
                      onChange={(e) => setForm({ ...form, orderId: e.target.value })}
                      placeholder="Order ID"
                      className={input}
                    />
                    <input
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="ফোন নম্বর (01XXXXXXXXX)"
                      className={input}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-600 mb-1 block">ছবি (customer পাঠালে, সর্বোচ্চ ৩টি)</label>
                  <div className="flex flex-wrap gap-2">
                    {images.map((img, i) => (
                      <div key={i} className="relative">
                        <img src={URL.createObjectURL(img)} alt="" className="w-16 h-16 rounded-lg object-cover border" />
                        <button
                          type="button"
                          onClick={() => setImages(images.filter((_, j) => j !== i))}
                          aria-label="Remove image"
                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                    {images.length < 3 && (
                      <label className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-200 flex items-center justify-center cursor-pointer hover:border-indigo-400">
                        <ImagePlus size={20} className="text-gray-400" />
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          hidden
                          onChange={(e) => {
                            const files = Array.from(e.target.files || []);
                            e.target.value = "";
                            setImages((prev) => [...prev, ...files].slice(0, 3));
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {msg && (
                  <p className={`text-sm font-semibold px-3 py-2 rounded-xl ${msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>
                    {msg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  {saving ? "Saving..." : "Add Review"}
                </button>
              </form>

              {/* Existing reviews */}
              <div className="bg-white rounded-2xl border border-gray-100 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-gray-900">সব review ({data?.reviews?.length || 0})</h3>
                  {data?.product && (
                    <span className="text-sm text-gray-600">
                      ★ {Number(data.product.rating || 0).toFixed(1)}
                    </span>
                  )}
                </div>

                {loadingReviews && <p className="text-sm text-gray-400">Loading...</p>}

                {!loadingReviews && data?.reviews?.length === 0 && (
                  <p className="text-sm text-gray-400">এখনো কোনো review নেই</p>
                )}

                <div className="space-y-3">
                  {data?.reviews?.map((r) => (
                    <div key={r._id} className="border border-gray-100 rounded-xl p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-sm text-gray-800">{r.displayName}</span>
                            {r.verifiedPurchase && (
                              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded flex items-center gap-0.5">
                                <BadgeCheck size={11} /> Verified
                              </span>
                            )}
                            <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                              {r.addedByAdmin ? `Admin · ${SOURCE_LABEL[r.source] || r.source}` : "Website"}
                            </span>
                          </div>
                          <div className="mt-1">
                            <Stars value={r.rating} size={13} />
                          </div>
                        </div>
                        <button
                          onClick={() => handleDelete(r._id)}
                          aria-label="Delete review"
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <p className="text-sm text-gray-600 mt-2 whitespace-pre-line">{r.comment}</p>
                      {r.images?.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {r.images.map((img, i) => (
                            <img key={i} src={img} alt="" className="w-14 h-14 rounded-lg object-cover border" />
                          ))}
                        </div>
                      )}
                      <p className="text-[11px] text-gray-400 mt-2">
                        {r.createdAt && new Date(r.createdAt).toLocaleDateString("en-GB")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

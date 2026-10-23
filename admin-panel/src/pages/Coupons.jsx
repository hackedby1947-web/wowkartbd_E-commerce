import { useEffect, useMemo, useState } from "react";
import { TicketPercent, Plus, Pencil, Trash2, Loader2, X, Copy } from "lucide-react";
import api from "../api";

const EMPTY = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  maxDiscount: "",
  minOrderAmount: "",
  startsAt: "",
  expiresAt: "",
  usageLimit: "",
  perPhoneLimit: 1,
  newCustomerOnly: false,
  appliesTo: "all", // all | products
  productIds: [],
  active: true,
};

// Date → <input type="datetime-local"> এর format
const toLocalInput = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  const off = dt.getTimezoneOffset();
  return new Date(dt.getTime() - off * 60000).toISOString().slice(0, 16);
};

// 🎯 কোন product এ coupon চলবে — খুঁজে টিক দিন
function ProductPicker({ products, value, onChange }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? products.filter((p) => p.title?.toLowerCase().includes(t)) : products;
  }, [products, q]);
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gray-50 border-b border-gray-100">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Product খুঁজুন"
          className="flex-1 min-w-0 bg-transparent text-sm outline-none"
        />
        <span className="text-xs font-semibold text-indigo-600 shrink-0">{value.length}টি বাছাই</span>
      </div>
      <div className="max-h-60 overflow-y-auto divide-y divide-gray-50">
        {list.map((p) => (
          <label key={p._id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-50">
            <input
              type="checkbox"
              checked={value.includes(p._id)}
              onChange={() => toggle(p._id)}
              className="w-4 h-4 accent-indigo-600"
            />
            <img src={p.images?.[0]} alt="" className="w-8 h-8 rounded object-contain bg-gray-50" />
            <span className="text-sm text-gray-700 truncate flex-1">{p.title}</span>
            <span className="text-xs text-gray-400">৳{p.price}</span>
          </label>
        ))}
        {list.length === 0 && <p className="px-3 py-4 text-sm text-gray-400">কোনো product নেই</p>}
      </div>
    </div>
  );
}

const describe = (c) => {
  if (c.type === "percent") return `${c.value}% ছাড়${c.maxDiscount ? ` (সর্বোচ্চ ৳${c.maxDiscount})` : ""}`;
  if (c.type === "fixed") return `৳${c.value} ছাড়`;
  return "ফ্রি ডেলিভারি";
};

const statusOf = (c) => {
  const now = new Date();
  if (!c.active) return { text: "বন্ধ", cls: "bg-gray-100 text-gray-500" };
  if (c.expiresAt && new Date(c.expiresAt) < now) return { text: "মেয়াদ শেষ", cls: "bg-red-50 text-red-600" };
  if (c.startsAt && new Date(c.startsAt) > now) return { text: "শুরু হয়নি", cls: "bg-amber-50 text-amber-700" };
  if (c.usageLimit && c.usedCount >= c.usageLimit) return { text: "শেষ", cls: "bg-red-50 text-red-600" };
  return { text: "চালু", cls: "bg-emerald-50 text-emerald-700" };
};

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null); // null = বন্ধ, {...} = খোলা
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const { data } = await api.get("/api/coupons");
      setCoupons(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const [products, setProducts] = useState([]);
  useEffect(() => {
    api
      .get("/api/products", { params: { status: "published", lite: true } })
      .then((r) => setProducts(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
  }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY);
    setError("");
  };

  const openEdit = (c) => {
    setEditingId(c._id);
    setForm({
      ...EMPTY,
      ...c,
      value: c.value ?? "",
      maxDiscount: c.maxDiscount ?? "",
      minOrderAmount: c.minOrderAmount || "",
      usageLimit: c.usageLimit ?? "",
      appliesTo: c.appliesTo || "all",
      productIds: (c.productIds || []).map((p) => String(p?._id || p)),
      startsAt: toLocalInput(c.startsAt),
      expiresAt: toLocalInput(c.expiresAt),
    });
    setError("");
  };

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError("");

    const payload = {
      ...form,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : "",
      expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : "",
      value: form.type === "free_delivery" ? 0 : form.value,
    };

    setSaving(true);
    try {
      if (editingId) await api.put(`/api/coupons/${editingId}`, payload);
      else await api.post("/api/coupons", payload);
      setForm(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || "Save করা যায়নি");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c) => {
    try {
      await api.put(`/api/coupons/${c._id}`, { ...c, active: !c.active });
      load();
    } catch (err) {
      alert(err.response?.data?.message || "বদলানো যায়নি");
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`${c.code} মুছে ফেলবেন?`)) return;
    await api.delete(`/api/coupons/${c._id}`);
    load();
  };

  const input = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500";
  const label = "text-xs font-semibold text-gray-600 mb-1 block";

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <TicketPercent size={22} className="text-indigo-600" /> Coupons
          </h1>
          <p className="text-sm text-gray-500 mt-1">Facebook ad, Eid offer, নতুন customer offer এর জন্য discount code</p>
        </div>
        <button
          onClick={openNew}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700"
        >
          <Plus size={16} /> নতুন Coupon
        </button>
      </div>

      {/* Form */}
      {form && (
        <form onSubmit={save} className="bg-white rounded-2xl border border-gray-100 p-5 mb-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-900">{editingId ? "Coupon বদলান" : "নতুন Coupon"}</h2>
            <button type="button" onClick={() => setForm(null)} aria-label="বন্ধ করুন" className="p-1 rounded-lg hover:bg-gray-100">
              <X size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className={label}>Code *</label>
              <input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })}
                placeholder="EID100"
                maxLength={30}
                className={`${input} uppercase font-bold`}
              />
            </div>
            <div>
              <label className={label}>ধরন *</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={input}>
                <option value="percent">% ছাড়</option>
                <option value="fixed">টাকা ছাড়</option>
                <option value="free_delivery">ফ্রি ডেলিভারি</option>
              </select>
            </div>
            {form.type !== "free_delivery" && (
              <div>
                <label className={label}>{form.type === "percent" ? "কত % *" : "কত টাকা *"}</label>
                <input
                  type="number"
                  min="1"
                  max={form.type === "percent" ? 90 : undefined}
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  className={input}
                />
              </div>
            )}
            {form.type === "percent" && (
              <div>
                <label className={label}>সর্বোচ্চ ছাড় (৳)</label>
                <input
                  type="number"
                  min="0"
                  value={form.maxDiscount}
                  onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })}
                  placeholder="খালি = সীমা নেই"
                  className={input}
                />
              </div>
            )}
            <div>
              <label className={label}>সর্বনিম্ন অর্ডার (৳)</label>
              <input
                type="number"
                min="0"
                value={form.minOrderAmount}
                onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                placeholder="0"
                className={input}
              />
            </div>
            <div>
              <label className={label}>মোট কতবার ব্যবহার</label>
              <input
                type="number"
                min="1"
                value={form.usageLimit}
                onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                placeholder="খালি = সীমাহীন"
                className={input}
              />
            </div>
            <div>
              <label className={label}>এক নম্বরে কতবার</label>
              <input
                type="number"
                min="1"
                value={form.perPhoneLimit}
                onChange={(e) => setForm({ ...form, perPhoneLimit: e.target.value })}
                className={input}
              />
            </div>
            <div>
              <label className={label}>শুরু</label>
              <input
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className={input}
              />
            </div>
            <div>
              <label className={label}>শেষ</label>
              <input
                type="datetime-local"
                value={form.expiresAt}
                onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                className={input}
              />
            </div>
          </div>

          {/* 🎯 কোন product এ চলবে */}
          <div>
            <label className={label}>কোন product এ চলবে *</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {[
                { v: "all", t: "সব product" },
                { v: "products", t: "নির্দিষ্ট product" },
              ].map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setForm({ ...form, appliesTo: o.v })}
                  className={`px-3 py-1.5 rounded-lg text-sm font-semibold border ${
                    form.appliesTo === o.v ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-600 border-gray-200"
                  }`}
                >
                  {o.t}
                </button>
              ))}
            </div>
            {form.appliesTo === "products" && (
              <>
                <ProductPicker products={products} value={form.productIds} onChange={(productIds) => setForm({ ...form, productIds })} />
                <p className="text-[11px] text-gray-400 mt-1">
                  ছাড় আর “সর্বনিম্ন অর্ডার” শুধু এই product গুলোর দামের উপর হিসাব হবে। Checkout এ coupon এর ঘর শুধু এই product থাকলে দেখাবে।
                </p>
              </>
            )}
          </div>

          <div>
            <label className={label}>নোট (শুধু admin দেখবে)</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="যেমন: Eid FB ad campaign"
              maxLength={200}
              className={input}
            />
          </div>

          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.newCustomerOnly}
                onChange={(e) => setForm({ ...form, newCustomerOnly: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              শুধু নতুন customer (আগে কখনো অর্ডার করেনি)
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              চালু
            </label>
          </div>

          {error && <p className="text-sm text-rose-600 bg-rose-50 rounded-xl px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? "Saving..." : "Save Coupon"}
          </button>
        </form>
      )}

      {/* List */}
      <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-gray-400">Loading...</p>
        ) : coupons.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">এখনো কোনো coupon নেই। “নতুন Coupon” চেপে বানান।</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">ছাড়</th>
                <th className="py-3 px-4">শর্ত</th>
                <th className="py-3 px-4">ব্যবহার</th>
                <th className="py-3 px-4">মেয়াদ</th>
                <th className="py-3 px-4">অবস্থা</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {coupons.map((c) => {
                const st = statusOf(c);
                return (
                  <tr key={c._id} className="border-b border-gray-50 last:border-0 align-top">
                    <td className="py-3 px-4">
                      <button
                        onClick={() => navigator.clipboard?.writeText(c.code)}
                        title="Copy"
                        className="font-bold text-indigo-700 flex items-center gap-1"
                      >
                        {c.code} <Copy size={12} className="text-gray-400" />
                      </button>
                      {c.description && <p className="text-xs text-gray-400 mt-0.5">{c.description}</p>}
                    </td>
                    <td className="py-3 px-4 text-gray-700">{describe(c)}</td>
                    <td className="py-3 px-4 text-xs text-gray-500 space-y-0.5">
                      {c.minOrderAmount > 0 && <p>৳{c.minOrderAmount}+ অর্ডারে</p>}
                      <p>এক নম্বরে {c.perPhoneLimit || 1} বার</p>
                      {c.newCustomerOnly && <p>শুধু নতুন customer</p>}
                      <p className={c.appliesTo === "products" ? "text-indigo-600 font-semibold" : ""}>
                        {c.appliesTo === "products"
                          ? `${(c.productIds || []).length}টি product: ${(c.productIds || [])
                              .slice(0, 2)
                              .map((p) => p?.title)
                              .filter(Boolean)
                              .join(", ")}${(c.productIds || []).length > 2 ? "…" : ""}`
                          : "সব product"}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-gray-700">
                      {c.usedCount}
                      {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                    </td>
                    <td className="py-3 px-4 text-xs text-gray-500">
                      {c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-GB") : "সীমা নেই"}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => toggleActive(c)}
                        title={c.active ? "বন্ধ করুন" : "চালু করুন"}
                        className={`text-xs font-semibold px-2 py-1 rounded-lg ${st.cls}`}
                      >
                        {st.text}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-1 justify-end">
                        <button onClick={() => openEdit(c)} aria-label="Edit" className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => remove(c)} aria-label="Delete" className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

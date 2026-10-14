import { useState, useRef, useEffect } from "react";
import { Upload, Trash2, ImagePlus, Loader2, Eye, EyeOff, CheckCircle2, AlertCircle } from "lucide-react";
import api from "../api";

// ─── Toast helper ────────────────────────────────────────────────
function Toast({ msg, type }) {
  if (!msg) return null;
  return (
    <div className={`fixed top-4 right-4 z-9999 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl text-white text-sm font-medium transition-all
      ${type === "success" ? "bg-emerald-500" : "bg-red-500"}`}>
      {type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
      {msg}
    </div>
  );
}

// ─── Single Banner Card ───────────────────────────────────────────
function BannerCard({ banner, onDelete, onToggle, deleting }) {
  return (
    <div className={`group relative bg-white rounded-2xl overflow-hidden shadow-sm border transition-all duration-300
      ${banner.isActive ? "border-indigo-200" : "border-gray-100 opacity-60"}`}>

      {/* Image */}
      <div className="relative h-40 bg-gray-50 overflow-hidden">
        <img
          src={banner.imageUrl}
          alt={banner.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Active badge */}
        <div className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full
          ${banner.isActive ? "bg-emerald-500 text-white" : "bg-gray-400 text-white"}`}>
          {banner.isActive ? "Active" : "Hidden"}
        </div>
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="font-bold text-gray-900 text-sm truncate">{banner.title || "—"}</h3>
        <p className="text-gray-400 text-xs mt-0.5 truncate">{banner.subtitle || "No subtitle"}</p>

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => onToggle(banner)}
            className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl transition-all
              ${banner.isActive
                ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"}`}
          >
            {banner.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
            {banner.isActive ? "Hide" : "Show"}
          </button>

          <button
            onClick={() => onDelete(banner._id)}
            disabled={deleting === banner._id}
            className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-all disabled:opacity-50"
          >
            {deleting === banner._id
              ? <Loader2 size={14} className="animate-spin" />
              : <Trash2 size={14} />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Upload Form ──────────────────────────────────────────────────
function UploadForm({ onSuccess }) {
  const fileRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({ title: "", subtitle: "", btnText: "Live Now", themeColor: "#4f46e5" });
  const [uploading, setUploading] = useState(false);
  const [drag, setDrag] = useState(false);

  const handleFile = (f) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDrag(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      formData.append("title", form.title);
      formData.append("subtitle", form.subtitle);
      formData.append("btnText", form.btnText);
      formData.append("themeColor", form.themeColor);

      await api.post("/api/banners", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Reset
      setFile(null);
      setPreview(null);
      setForm({ title: "", subtitle: "", btnText: "Live Now", themeColor: "#4f46e5" });
      onSuccess("Banner uploaded successfully!");
    } catch (err) {
      onSuccess(err.response?.data?.message || "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 space-y-5">
      <div className="flex items-center gap-3 mb-1">
        <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center">
          <ImagePlus size={18} className="text-white" />
        </div>
        <div>
          <h2 className="font-bold text-gray-900 text-sm">Upload New Banner</h2>
          <p className="text-gray-400 text-xs">JPG, PNG, WebP — recommended 1200×600px</p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={handleDrop}
        className={`relative rounded-2xl border-2 border-dashed cursor-pointer transition-all overflow-hidden
          ${drag ? "border-indigo-400 bg-indigo-50" : "border-gray-200 hover:border-indigo-300 hover:bg-gray-50"}
          ${preview ? "h-48" : "h-36"}`}
      >
        {preview ? (
          <>
            <img src={preview} alt="preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
              <p className="text-white text-xs font-semibold">Click to change image</p>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-2 text-gray-400">
            <Upload size={28} className={drag ? "text-indigo-400" : ""} />
            <p className="text-sm font-medium">Drop image here or <span className="text-indigo-500">browse</span></p>
          </div>
        )}
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
      </div>

      {/* Fields */}
      <div className="grid grid-cols-1 gap-3">
        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1 block">Title (বাংলা/English)</label>
          <input
            type="text"
            placeholder="যেমন: নববর্ষ উৎসব"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-indigo-400 transition-colors"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-500 mb-1 block">Subtitle</label>
          <input
            type="text"
            placeholder="যেমন: সেরা ফ্যাশন, সেরা দামে"
            value={form.subtitle}
            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-indigo-400 transition-colors"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Button Text</label>
            <input
              type="text"
              placeholder="Live Now"
              value={form.btnText}
              onChange={(e) => setForm({ ...form, btnText: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-indigo-400 transition-colors"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Button Color</label>
            <div className="flex items-center gap-2 border border-gray-200 rounded-xl px-3 py-2">
              <input
                type="color"
                value={form.themeColor}
                onChange={(e) => setForm({ ...form, themeColor: e.target.value })}
                className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent"
              />
              <span className="text-xs text-gray-500 font-mono">{form.themeColor}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={!file || uploading}
        className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold py-3 rounded-2xl transition-all text-sm"
      >
        {uploading ? <Loader2 size={18} className="animate-spin" /> : <Upload size={18} />}
        {uploading ? "Uploading..." : "Upload Banner"}
      </button>
    </form>
  );
}

// ─── Main Banner Admin Page ───────────────────────────────────────
export default function Banner() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState({ msg: "", type: "success" });

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 3000);
  };

  // Fetch banners
  const fetchBanners = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/banners");
      setBanners(res.data);
    } catch {
      showToast("Failed to load banners", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBanners(); }, []);

  // Delete
  const handleDelete = async (id) => {
    if (!window.confirm("এই banner টি delete করবেন?")) return;
    setDeleting(id);
    try {
      await api.delete(`/api/banners/${id}`);
      setBanners((prev) => prev.filter((b) => b._id !== id));
      showToast("Banner deleted!");
    } catch {
      showToast("Delete failed", "error");
    } finally {
      setDeleting(null);
    }
  };

  // Toggle active/inactive
  const handleToggle = async (banner) => {
    try {
      await api.patch(`/api/banners/${banner._id}`, { isActive: !banner.isActive });
      setBanners((prev) =>
        prev.map((b) => b._id === banner._id ? { ...b, isActive: !b.isActive } : b)
      );
      showToast(banner.isActive ? "Banner hidden" : "Banner is now active!");
    } catch {
      showToast("Update failed", "error");
    }
  };

  const handleUploadSuccess = (msg, type = "success") => {
    showToast(msg, type);
    if (type === "success") fetchBanners();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <Toast msg={toast.msg} type={toast.type} />

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-black text-gray-900">Banner Management</h1>
        <p className="text-gray-400 text-sm mt-1">Hero section এর banner গুলো এখান থেকে manage করুন</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

        {/* Upload Form — Left side */}
        <div className="lg:col-span-1">
          <UploadForm onSuccess={handleUploadSuccess} />
        </div>

        {/* Banner List — Right side */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-700 text-sm">
              Current Banners
              <span className="ml-2 bg-indigo-100 text-indigo-600 text-xs font-bold px-2 py-0.5 rounded-full">
                {banners.length}
              </span>
            </h2>
            <button
              onClick={fetchBanners}
              className="text-xs text-indigo-500 hover:underline font-medium"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center h-48">
              <Loader2 size={28} className="animate-spin text-indigo-400" />
            </div>
          ) : banners.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 bg-white rounded-2xl border border-dashed border-gray-200">
              <ImagePlus size={32} className="text-gray-300 mb-2" />
              <p className="text-gray-400 text-sm">কোনো banner নেই। উপরে upload করুন।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {banners.map((banner) => (
                <BannerCard
                  key={banner._id}
                  banner={banner}
                  onDelete={handleDelete}
                  onToggle={handleToggle}
                  deleting={deleting}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

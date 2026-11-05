import { useState, useRef, useEffect, useMemo } from "react";
import { PackagePlus, X, Loader2 } from "lucide-react";
import api from "../../api";
import CategorySelect from "./CategorySelect";
import FreeDeliveryToggle from "./FreeDeliveryToggle";
import VariantEditor, { cleanVariants } from "./VariantEditor";

const MAX_IMAGES = 5;

const EMPTY_FORM = {
  title: "",
  price: "",
  costPrice: "",
  oldprice: "",
  brand: "RoyalCartX",
  stock: "",
  category: "Speakers",
  freeDelivery: false,
  specifications: "",
  description: "",
};

// ⚡ Upload এর আগে ছবি ছোট করা (1600px, ~80% quality)
// ফোনের 4-8MB ছবি → 200-400KB, তাই upload অনেক দ্রুত হয়
const compressImage = (file, maxSize = 1600, quality = 0.82) =>
  new Promise((resolve) => {
    if (!file.type.startsWith("image/") || file.type === "image/gif") return resolve(file);

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      // transparent PNG কালো না হয়ে সাদা background পাবে
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          URL.revokeObjectURL(url);
          // ছোট না হলে আসল file ই পাঠাও
          if (!blob || blob.size >= file.size) return resolve(file);
          const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };

    img.src = url;
  });

const AddProductForm = () => {
  const [images, setImages] = useState([]);
  const [colors, setColors] = useState([]);
  const [variants, setVariants] = useState([]);
  const [variantLabel, setVariantLabel] = useState("Size");
  const [lowStockThreshold, setLowStockThreshold] = useState("");
  const [formData, setFormData] = useState(EMPTY_FORM);

  // 🔒 Double click আটকানো
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState("");
  const submittingRef = useRef(false); // state update হতে দেরি হয়, ref সাথে সাথে বদলায়
  const fileInputRef = useRef(null);

  // ছবির preview — প্রতি render এ নতুন URL বানানো হবে না, পুরনোগুলো মুছে যাবে
  const previews = useMemo(() => images.map((f) => URL.createObjectURL(f)), [images]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);

  const handleChange = (e) => {
    setFormData((f) => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleImageSelect = (e) => {
    const selected = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
    e.target.value = ""; // একই ছবি আবার select করা যাবে

    if (images.length + selected.length > MAX_IMAGES) {
      alert(`সর্বোচ্চ ${MAX_IMAGES}টি ছবি দেওয়া যাবে`);
      return;
    }
    setImages((prev) => [...prev, ...selected]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return; // দ্বিতীয় click কিছুই করবে না

    // ✅ Validation — server এ যাওয়ার আগেই ভুল ধরা
    if (!formData.title.trim()) return alert("Product এর নাম লিখুন");
    if (!formData.category.trim()) {
      return alert("Category select করুন, অথবা Other দিলে নতুন ক্যাটাগরির নাম লিখুন");
    }
    // Variant থাকলে দাম/stock variant থেকে (উপরের Price/Stock না দিলেও চলবে)
    const cleanV = cleanVariants(variants);
    if (variants.length && cleanV.length !== variants.length) return alert("প্রতিটা variant এর নাম আর দাম দিন, না হলে লাইনটা মুছে দিন");
    const price = cleanV.length ? Math.min(...cleanV.map((v) => v.price)) : Number(formData.price);
    const costPrice = Number(formData.costPrice);
    const stock = cleanV.length ? cleanV.reduce((s, v) => s + v.stock, 0) : Number(formData.stock);
    const oldprice = formData.oldprice === "" ? null : Number(formData.oldprice);

    if (!(price > 0)) return alert("সঠিক Price দিন");
    if (!(costPrice >= 0) || formData.costPrice === "") return alert("Cost Price দিন");
    if (!Number.isInteger(stock) || stock < 0 || (!cleanV.length && formData.stock === "")) return alert("Stock সংখ্যা দিন");
    if (oldprice !== null && !(oldprice > 0)) return alert("Old Price সঠিক নয়");
    if (images.length === 0) return alert("কমপক্ষে ১টি ছবি দিন");

    submittingRef.current = true;
    setSubmitting(true);

    try {
      // ⚡ ছবি ছোট করা (একসাথে সবগুলো)
      setProgress("ছবি প্রস্তুত হচ্ছে...");
      const compressed = await Promise.all(images.map((img) => compressImage(img)));

      const fd = new FormData();
      fd.append("title", formData.title.trim());
      fd.append("brand", formData.brand.trim());
      fd.append("category", formData.category.trim());
      fd.append("price", price);
      fd.append("costPrice", costPrice);
      fd.append("stock", stock);
      if (cleanV.length) {
        fd.append("variants", JSON.stringify(cleanV));
        fd.append("variantLabel", variantLabel.trim() || "Size");
      }
      if (lowStockThreshold !== "") fd.append("lowStockThreshold", Number(lowStockThreshold));
      if (oldprice !== null) fd.append("oldprice", oldprice);
      fd.append("description", formData.description);
      fd.append("deliveryEnabled", !formData.freeDelivery); // Free Delivery চালু = deliveryEnabled false

      formData.specifications
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => fd.append("specifications", s));

      colors.forEach((color) => fd.append("colors", color));
      compressed.forEach((img) => fd.append("images", img));

      await api.post("/api/products", fd, {
        onUploadProgress: (ev) => {
          if (!ev.total) return;
          const pct = Math.round((ev.loaded / ev.total) * 100);
          setProgress(pct < 100 ? `Upload হচ্ছে... ${pct}%` : "Server এ save হচ্ছে...");
        },
      });

      alert("Product যোগ হয়েছে ✅");

      // Reset
      setFormData(EMPTY_FORM);
      setColors([]);
      setImages([]);
      setVariants([]);
      setLowStockThreshold("");
    } catch (error) {
      console.error("Product upload error:", error);
      // server এর আসল কারণ দেখাবে (যেমন: ছবি 5MB এর বেশি, login শেষ)
      const msg =
        error.response?.status === 401 || error.response?.status === 403
          ? "Login এর মেয়াদ শেষ, আবার login করুন"
          : error.response?.data?.message || error.response?.data?.error || "Product upload হয়নি, আবার চেষ্টা করুন";
      alert(msg);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
      setProgress("");
    }
  };

  const handleColorInput = (value) => {
    const newColor = value.trim();
    if (newColor && !colors.includes(newColor)) {
      setColors([...colors, newColor]);
    }
  };

  const removeColor = (index) => {
    setColors(colors.filter((_, i) => i !== index));
  };

  const inputCls = "w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none disabled:bg-gray-50";

  return (
    <div
      className="w-[92%] sm:w-full max-w-3xl mx-auto ml-0.5 bg-white p-5 sm:p-6 rounded-2xl shadow-xl border border-gray-100 mt-5
   no-scrollbar overflow-y-auto max-h-[90vh] lg:max-h-[95vh]"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <div className="p-1.5 bg-indigo-50 rounded-lg">
          <PackagePlus size={18} className="text-indigo-600" />
        </div>
        <h2 className="text-sm font-semibold text-gray-800">Add New Product</h2>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-1 lg:gap-2">
        {/* upload চলার সময় পুরো form বন্ধ থাকবে */}
        <fieldset disabled={submitting} className="contents">
          {/* Title */}
          <div className="col-span-2">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Product Title</label>
            <input
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="AirPods Pro Max"
              className={inputCls}
            />
          </div>

          {/* Brand */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">Brand</label>
            <input
              name="brand"
              value={formData.brand}
              onChange={handleChange}
              className="w-full bg-gray-50/80 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2 text-sm outline-none transition-all font-semibold text-indigo-600"
            />
          </div>

          {/* Category */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">Category</label>
            <CategorySelect
              value={formData.category}
              onChange={(name) => setFormData((f) => ({ ...f, category: name }))}
            />
          </div>

          {/* Delivery */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">Delivery</label>
            <FreeDeliveryToggle
              free={formData.freeDelivery}
              onChange={(free) => setFormData((f) => ({ ...f, freeDelivery: free }))}
            />
          </div>

          {/* Price */}
          <div>
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Price</label>
            <input type="number" min="0" name="price" value={formData.price} onChange={handleChange} className={inputCls} />
          </div>

          {/* Cost Price */}
          <div>
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Cost Price</label>
            <input type="number" min="0" name="costPrice" value={formData.costPrice} onChange={handleChange} className={inputCls} />
          </div>

          {/* Old Price */}
          <div>
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Old Price</label>
            <input type="number" min="0" name="oldprice" value={formData.oldprice} onChange={handleChange} className={inputCls} />
          </div>

          {/* Stock */}
          <div>
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Stock</label>
            <input type="number" min="0" step="1" name="stock" value={formData.stock} onChange={handleChange} className={inputCls} />
          </div>

          {/* 🎛️ Variants */}
          <div className="col-span-2">
            <VariantEditor
              variants={variants}
              onChange={setVariants}
              variantLabel={variantLabel}
              onLabelChange={setVariantLabel}
            />
          </div>

          {/* ⚠️ Low stock alert */}
          <div className="col-span-2 sm:col-span-1">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Stock কত হলে alert দেবে</label>
            <input
              type="number"
              min="0"
              value={lowStockThreshold}
              onChange={(e) => setLowStockThreshold(e.target.value)}
              placeholder="খালি = ৫"
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none"
            />
          </div>

          {/* Colors */}
          <div className="col-span-2">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Product Colors</label>

            <div className="flex flex-wrap items-center gap-3 p-2 border border-gray-200 rounded-xl bg-gray-50/30 focus-within:border-indigo-500 focus-within:bg-white transition-all">
              <input
                type="text"
                placeholder="Type & Enter"
                className="w-28 sm:w-32 bg-transparent text-sm outline-none px-1 py-1"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (e.target.value.trim() !== "") {
                      handleColorInput(e.target.value);
                      e.target.value = "";
                    }
                  }
                }}
              />

              <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>

              <div className="flex flex-wrap gap-2">
                {colors.map((color, index) => (
                  <div
                    key={color}
                    className="flex items-center gap-1.5 bg-white text-gray-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-gray-200 shadow-sm"
                  >
                    <span className="w-2 h-2 rounded-full shadow-inner" style={{ backgroundColor: color.toLowerCase() }}></span>
                    <span className="capitalize">{color}</span>
                    <button
                      type="button"
                      onClick={() => removeColor(index)}
                      aria-label={`Remove ${color}`}
                      className="text-gray-400 hover:text-red-500 transition-colors ml-1"
                    >
                      <X size={14} strokeWidth={3} />
                    </button>
                  </div>
                ))}

                {colors.length === 0 && <span className="text-[10px] text-gray-400 italic">No colors added yet</span>}
              </div>
            </div>
          </div>

          {/* Images */}
          <div className="col-span-2">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
              Product Images ({images.length}/{MAX_IMAGES})
            </label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleImageSelect}
              disabled={submitting || images.length >= MAX_IMAGES}
              className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none file:mr-3 file:py-1 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100 disabled:opacity-50"
            />
          </div>

          {images.length > 0 && (
            <div className="col-span-2 grid grid-cols-4 sm:grid-cols-5 gap-2">
              {images.map((img, index) => (
                <div key={`${img.name}-${img.lastModified}-${index}`} className="relative">
                  <img src={previews[index]} alt="" className="w-full h-20 object-cover rounded-lg border" />
                  {index === 0 && (
                    <span className="absolute bottom-1 left-1 bg-indigo-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded">
                      Main
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setImages(images.filter((_, i) => i !== index))}
                    aria-label="Remove image"
                    className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Specifications */}
          <div className="col-span-2">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Specifications</label>
            <textarea
              name="specifications"
              rows="2"
              value={formData.specifications}
              onChange={handleChange}
              placeholder="Waterproof, Bluetooth 5.3, 20h Battery"
              className={inputCls}
            />
          </div>

          {/* Description */}
          <div className="col-span-2">
            <label className="text-[11px] font-semibold text-gray-500 mb-1 block">Description</label>
            <textarea
              name="description"
              rows="3"
              value={formData.description}
              onChange={handleChange}
              className={inputCls}
            />
          </div>
        </fieldset>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="col-span-2 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2 rounded-lg transition shadow-md shadow-indigo-200 disabled:bg-indigo-400 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              {progress || "Upload হচ্ছে..."}
            </>
          ) : (
            "Upload Product"
          )}
        </button>
      </form>
    </div>
  );
};

export default AddProductForm;
import { useState } from "react";
import { Star } from "lucide-react";
import api from "../../api";

// ⭐ চাপলে product টা website এর home page এর একদম উপরে দেখাবে (আবার চাপলে সরে যাবে)
export default function FeatureStar({ product, onChange }) {
  const [featured, setFeatured] = useState(Boolean(product.featuredAt));
  const [saving, setSaving] = useState(false);

  const toggle = async (e) => {
    e.stopPropagation();
    if (saving) return;
    const next = !featured;
    setFeatured(next); // সাথে সাথে দেখানো
    setSaving(true);
    try {
      const { data } = await api.patch(`/api/products/feature/${product._id}`, { featured: next });
      onChange?.(data.featuredAt);
    } catch (err) {
      setFeatured(!next);
      alert(err.response?.data?.message || "বদলানো যায়নি");
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={saving}
      aria-pressed={featured}
      title={featured ? "Home এর উপর থেকে সরান" : "Home page এর একদম উপরে দেখান"}
      className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
        featured ? "bg-amber-50 text-amber-500" : "text-gray-300 hover:text-amber-400 hover:bg-amber-50"
      }`}
    >
      <Star size={17} className={featured ? "fill-amber-400" : ""} />
    </button>
  );
}

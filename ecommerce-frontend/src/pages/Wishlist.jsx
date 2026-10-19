import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import ProductCard from "../components/ProductCard";
import { useWishlist } from "../context/WishlistContext";
import useSeo from "../hooks/useSeo";

export default function Wishlist() {
  useSeo({ title: "Wishlist", noindex: true });
  const { items } = useWishlist();

  return (
    <div className="min-h-[70vh] bg-[#FBF4EC] px-3 md:px-6 py-6 md:py-10">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-xl md:text-2xl font-bold text-[#022043] flex items-center gap-2 mb-1">
          <Heart className="text-red-500 fill-red-500" size={22} /> আমার Wishlist
        </h1>
        <p className="text-sm text-gray-500 mb-5">পছন্দের product এখানে রাখা থাকে। দাম কমলে বা stock এ এলে এখান থেকে কিনুন।</p>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#F3E6DA] p-8 text-center">
            <p className="text-gray-600">Wishlist খালি।</p>
            <p className="text-sm text-gray-400 mt-1">Product এর ❤️ চাপলে এখানে আসবে।</p>
            <Link to="/" className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-[#FC6701] text-white font-semibold text-sm">
              কেনাকাটা শুরু করুন
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
            {items.map((p) => (
              <ProductCard key={p._id} prod={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

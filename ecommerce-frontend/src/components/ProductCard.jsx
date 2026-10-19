import { Star, Truck, Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useCart } from "../context/CartContext";
import { thumbImage } from "../utils/imageOptimizer";
import { prefetchProduct, toCartItem } from "../utils/productQueries";

export default function ProductCard({ prod, isPopular = false }) {
  const { addToCart } = useCart();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const wish = useWishlist();
  const wished = wish.has(prod._id);

  const hasDiscount = prod.oldprice && prod.price && prod.oldprice > prod.price;
  const discount = hasDiscount ? Math.round(((prod.oldprice - prod.price) / prod.oldprice) * 100) : 0;

  // ⚡ আঙুল/মাউস card এ আসলেই details page এর data আনা শুরু
  const prefetch = () => prefetchProduct(queryClient, prod._id);

  const hasVariants = prod.variants?.length > 0;

  const handleAdd = () => {
    // size/variant আছে → আগে product page এ গিয়ে বাছাই করতে হবে
    if (hasVariants) {
      prefetch();
      navigate(`/product/${prod._id}`, { state: { preview: prod } });
      return;
    }
    addToCart({
      ...toCartItem(prod),
      quantity: 1,
      selectedColor: prod.colors?.[0],
      selectedImage: prod.images?.[0],
    });
    toast.success("Cart-এ Add করা হয়েছে! 🛍️");
  };

  return (
    <article className="flex flex-col bg-white rounded-2xl border border-[#F3E6DA] p-2.5 font-nova">
      <Link
        to={`/product/${prod._id}`}
        state={{ preview: prod }} // ⚡ details page সাথে সাথে এই data দিয়ে দেখাবে
        onMouseEnter={prefetch}
        onTouchStart={prefetch}
        onFocus={prefetch}
        className="block"
      >
        <div className="relative aspect-square rounded-xl overflow-hidden bg-white">
          <img
            src={thumbImage(prod.images?.[0])}
            alt={prod.title}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-contain p-2 ${prod.deliveryEnabled === false ? "pb-8" : ""}`}
          />
          <div className="absolute top-2 left-0 flex flex-col items-start gap-1">
            {isPopular && (
              <span className="bg-[#1B1B1B] text-white text-[10px] font-bold tracking-wide px-2 py-1 rounded-r-md">
                POPULAR
              </span>
            )}
            {hasDiscount && (
              <span className="bg-[#F26A1B] text-white text-[10px] font-bold px-2 py-1 rounded-r-md">
                -{discount}%
              </span>
            )}
          </div>
          {/* ❤️ Wishlist */}
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault(); // card এর link এ যাবে না
              e.stopPropagation();
              wish.toggle(prod);
            }}
            aria-label={wished ? "Wishlist থেকে সরান" : "Wishlist এ রাখুন"}
            aria-pressed={wished}
            className="absolute top-1.5 right-1.5 w-8 h-8 rounded-full bg-white/90 shadow-sm flex items-center justify-center"
          >
            <Heart size={16} className={wished ? "text-red-500 fill-red-500" : "text-gray-400"} />
          </button>
          {!prod.inStock && (
            <span className="absolute top-11 right-1.5 bg-white/90 text-red-500 text-[10px] font-bold px-2 py-0.5 rounded">
              Out of Stock
            </span>
          )}

          {/* Free Delivery: admin এ product এ Free Delivery চালু থাকলে (deliveryEnabled === false) ছবির নিচে দেখায় */}
          {prod.deliveryEnabled === false && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 py-1.5 bg-gradient-to-r from-emerald-600 to-green-500 text-white shadow-[0_-4px_10px_rgba(0,0,0,0.12)]">
              <Truck size={14} strokeWidth={2.4} />
              <span className="text-[11px] font-extrabold uppercase tracking-wider">Free Delivery</span>
            </div>
          )}
        </div>

        <h3 className="mt-3 text-[13px] font-semibold text-[#1B1B1B] truncate" title={prod.title}>
          {prod.title}
        </h3>
      </Link>

      <div className="mt-1 flex items-center gap-1 text-[11px]">
        <Star size={12} className="fill-[#F26A1B] text-[#F26A1B]" />
        <span className="font-semibold text-[#1B1B1B]">{Number(prod.rating || 0).toFixed(1)}</span>
        <span className="text-[#8A8178]">({prod.totalRatings || 0})</span>
      </div>

      <div className="mt-1.5 flex items-baseline gap-2">
        <span className="text-[17px] font-bold text-[#F26A1B]">৳{prod.price}</span>
        {hasDiscount && <span className="text-[11px] text-[#8A8178] line-through">৳{prod.oldprice}</span>}
      </div>

      <button
        onClick={handleAdd}
        disabled={!prod.inStock}
        className="mt-3 w-full rounded-lg border border-[#F26A1B] text-[#F26A1B] text-[13px] font-semibold py-2 active:bg-orange-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {hasVariants ? "অপশন দেখুন" : "Add to Cart"}
      </button>
    </article>
  );
}

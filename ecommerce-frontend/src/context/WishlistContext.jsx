/* eslint-disable react-refresh/only-export-components */
// ❤️ Wishlist — এই phone/browser এ save থাকে (login ছাড়াও কাজ করে)
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";

const KEY = "wishlist";
const WishlistContext = createContext(null);

// card দেখানোর জন্য যা লাগে শুধু সেটুকু রাখা
const snapshot = (p) => ({
  _id: p._id,
  title: p.title,
  price: p.price,
  oldprice: p.oldprice,
  images: (p.images || []).slice(0, 1),
  inStock: p.inStock,
  rating: p.rating,
  totalRatings: p.totalRatings,
  deliveryEnabled: p.deliveryEnabled,
  colors: p.colors,
  variants: p.variants?.map((v) => ({ _id: v._id, label: v.label, price: v.price, oldprice: v.oldprice, stock: v.stock })),
  addedAt: Date.now(),
});

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      /* storage বন্ধ */
    }
  }, [items]);

  const has = useCallback((id) => items.some((i) => i._id === id), [items]);

  const toggle = useCallback(
    (product) => {
      if (!product?._id) return;
      if (items.some((i) => i._id === product._id)) {
        setItems((prev) => prev.filter((i) => i._id !== product._id));
        toast("Wishlist থেকে সরানো হয়েছে", { icon: "💔", id: "wish" });
      } else {
        setItems((prev) => [snapshot(product), ...prev].slice(0, 100));
        toast.success("Wishlist এ রাখা হয়েছে ❤️", { id: "wish" });
      }
    },
    [items]
  );

  const remove = useCallback((id) => setItems((prev) => prev.filter((i) => i._id !== id)), []);

  return (
    <WishlistContext.Provider value={{ items, has, toggle, remove, count: items.length }}>
      {children}
    </WishlistContext.Provider>
  );
}

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
};

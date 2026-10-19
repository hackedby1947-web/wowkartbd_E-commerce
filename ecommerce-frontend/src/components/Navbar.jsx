import { useCart } from "../context/CartContext";
import { ShoppingCart, ShoppingBag, User, Search, Menu, X, Phone, Heart } from "lucide-react";
import { useWishlist } from "../context/WishlistContext";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useState } from "react";
import BottomNav from "./BottomNav";
import { trackSearch } from "../utils/metaPixel";
import useCategories from "../hooks/useCategories";

// ব্র্যান্ড নাম — লোগো ইমেজ থাকলে নিচের LogoMark এর জায়গায় <img src="/logo.svg" /> বসান
const BRAND = "WowkartBD";

function LogoMark() {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-8 h-8 rounded-md bg-[#F26A1B] text-white flex items-center justify-center text-lg font-extrabold leading-none">
        <img src="/logo.png" alt="" />
      </span>
      <span className="text-[26px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</span>
    </span>
  );
}

// Header এ দেখানো support নম্বর — নিজের নম্বর বসান
const SUPPORT_PHONE = "+8801304895262";

const MENU_LINKS = [
  { to: "/", label: "Home" },
  { to: "/trendingproducts", label: "Products" },
  { to: "/categories", label: "All Categories" },
  { to: "/track-order", label: "Track Order" },
  { to: "/wishlist", label: "Wishlist ❤️" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cartItems } = useCart();
  const { count: wishCount } = useWishlist();
  const { data: categories = [] } = useCategories();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleProfileClick = () => navigate(isAuthenticated ? "/profile" : "/login");

  const executeSearch = () => {
    if (search.trim()) {
      trackSearch(search.trim());
      navigate(`/categories?search=${search.trim()}`);
      setSearchOpen(false);
    }
  };
  const handleKeyDown = (e) => e.key === "Enter" && executeSearch();

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const cartTotal = cartItems.reduce((acc, item) => acc + (Number(item.price) || 0) * (item.quantity || 1), 0);

  return (
    <>
      {/* id="main-navbar" রাখতে হবে — Message.jsx এটা দিয়ে height হিসাব করে */}
      <nav id="main-navbar" className="sticky top-0 z-50 bg-[#FBF4EC] md:bg-white shadow-sm md:shadow-md font-nova">
        {/* ---------- DESKTOP ---------- */}
        <div className="hidden md:block">
          {/* উপরের সাদা বার: logo | search | support | account | cart */}
          <div className="bg-white">
            <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-10">
              <Link to="/" aria-label="home" className="flex items-center gap-2 shrink-0">
                <img src="/logo.png" alt={BRAND} className="h-11 w-11 object-contain" />
                <span className="text-[28px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</span>
              </Link>

              <div className="flex flex-1 max-w-2xl h-12 border border-gray-200 rounded-md overflow-hidden bg-white focus-within:border-[#F26A1B] transition-colors">
                <input
                  type="text"
                  placeholder="Search for products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 px-5 text-[15px] text-gray-800 placeholder:text-gray-500 focus:outline-none bg-transparent"
                />
                <button
                  onClick={executeSearch}
                  aria-label="Search"
                  className="w-16 bg-[#F26A1B] hover:bg-[#e05f14] text-white flex items-center justify-center transition-colors"
                >
                  <Search size={22} />
                </button>
              </div>

              <div className="ml-auto flex items-center gap-8 shrink-0">
                <div className="flex items-center gap-3">
                  <Phone size={26} strokeWidth={1.6} className="text-[#2A2622]" />
                  <div className="leading-tight">
                    <p className="text-[11px] text-gray-500">Support</p>
                    <p className="text-[14px] font-bold text-[#1B1B1B]">{SUPPORT_PHONE}</p>
                  </div>
                </div>

                <button onClick={handleProfileClick} aria-label="প্রোফাইল দেখুন" className="flex items-center gap-3 text-left">
                  <User size={26} strokeWidth={1.6} className="text-[#2A2622]" />
                  <div className="leading-tight">
                    <p className="text-[11px] text-gray-500">Account</p>
                    <p className="text-[14px] font-bold text-[#1B1B1B]">{isAuthenticated ? "My Profile" : "Sign In"}</p>
                  </div>
                </button>

                <Link to="/wishlist" aria-label="Wishlist দেখুন" className="relative w-12 h-12 rounded-full bg-[#FBF4EC] flex items-center justify-center text-[#2A2622]">
                  <Heart size={22} strokeWidth={1.6} />
                  {wishCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-500 text-[11px] font-bold text-white flex items-center justify-center">
                      {wishCount}
                    </span>
                  )}
                </Link>

                <Link to="/cart" aria-label="কার্ট দেখুন" className="flex items-center gap-3">
                  <span className="relative w-12 h-12 rounded-full bg-[#FBF4EC] flex items-center justify-center text-[#2A2622]">
                    <ShoppingBag size={22} strokeWidth={1.6} />
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-white border border-[#F3E6DA] text-[11px] font-bold text-[#1B1B1B] flex items-center justify-center">
                      {cartCount}
                    </span>
                  </span>
                  <div className="leading-tight">
                    <p className="text-[11px] text-gray-500">Cart</p>
                    <p className="text-[14px] font-bold text-[#1B1B1B]">৳{cartTotal}</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>

          {/* নিচের কালো মেনু বার: Home | category গুলো (admin থেকে আসে) | Return & Refund policy */}
          <div className="bg-[#2B2B2B]">
            <ul className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-center gap-10 text-[15px] font-bold text-white">
              <li>
                <Link to="/" className="hover:text-[#F26A1B] transition-colors">Home</Link>
              </li>
              {categories.slice(0, 6).map((c) => (
                <li key={c.name}>
                  <Link to={`/?category=${encodeURIComponent(c.name)}`} className="hover:text-[#F26A1B] transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/track-order" className="hover:text-[#F26A1B] transition-colors">Track Order</Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-[#F26A1B] transition-colors">Return &amp; Refund policy</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* ---------- MOBILE ---------- */}
        <div className="md:hidden">
          <div className="flex items-center justify-between px-4 h-14">
            <button
              onClick={() => setMenuOpen(true)}
              aria-label="Menu"
              className="text-[#8A8178] p-1 -ml-1"
            >
              <Menu size={22} />
            </button>

            <Link to="/" aria-label="home">
              <LogoMark />
            </Link>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setSearchOpen((v) => !v)}
                aria-label="Search"
                className="text-[#8A8178] p-1.5"
              >
                {searchOpen ? <X size={22} /> : <Search size={22} />}
              </button>

              <Link
                to="/wishlist"
                aria-label="Wishlist দেখুন"
                className="relative w-10 h-10 rounded-full border border-[#F3E6DA] bg-white flex items-center justify-center text-[#8A8178]"
              >
                <Heart size={18} />
                {wishCount > 0 && (
                  <span className="absolute -top-1 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {wishCount}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                aria-label="কার্ট দেখুন"
                className="relative w-10 h-10 rounded-full border border-[#F3E6DA] bg-white flex items-center justify-center text-[#8A8178]"
              >
                <ShoppingCart size={18} />
                <span className="absolute -top-1 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#1B1B1B] text-white text-[9px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              </Link>
            </div>
          </div>

          {searchOpen && (
            <div className="px-4 pb-3">
              <div className="flex items-center bg-white border border-[#F3E6DA] rounded-xl overflow-hidden h-10">
                <input
                  autoFocus
                  type="text"
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="flex-1 px-3 text-sm text-gray-700 focus:outline-none bg-transparent"
                />
                <button
                  onClick={executeSearch}
                  aria-label="Search"
                  className="h-full px-4 bg-[#F26A1B] text-white flex items-center justify-center"
                >
                  <Search size={18} />
                </button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* ---------- MOBILE DRAWER ---------- */}
      {menuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMenuOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-[#FBF4EC] p-5 shadow-xl font-nova">
            <div className="flex items-center justify-between mb-6">
              <LogoMark />
              <button onClick={() => setMenuOpen(false)} aria-label="Close menu" className="text-[#8A8178]">
                <X size={22} />
              </button>
            </div>
            <ul className="space-y-1">
              {MENU_LINKS.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3 border-b border-[#F3E6DA] text-[15px] font-semibold text-[#1B1B1B]"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      )}

      {/* ---------- BOTTOM NAV (মোবাইলে থাকছে) ---------- */}
      <BottomNav />
    </>
  );
}
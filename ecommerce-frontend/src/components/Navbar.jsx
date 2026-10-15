import { useCart } from "../context/CartContext";
import { ShoppingCart, User, Search, Menu, X } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useState } from "react";
import BottomNav from "./BottomNav";

// ব্র্যান্ড নাম — লোগো ইমেজ থাকলে নিচের LogoMark এর জায়গায় <img src="/logo.svg" /> বসান
const BRAND = "WowkartBD";

function LogoMark() {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-8 h-8 rounded-md bg-[#F26A1B] text-white flex items-center justify-center text-lg font-extrabold leading-none">
        <img src="/logo.png" />
      </span>
      <span className="text-[26px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</span>
    </span>
  );
}

const MENU_LINKS = [
  { to: "/", label: "Home" },
  { to: "/trendingproducts", label: "Products" },
  { to: "/categories", label: "All Categories" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cartItems } = useCart();
  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleProfileClick = () => navigate(isAuthenticated ? "/profile" : "/login");

  const executeSearch = () => {
    if (search.trim()) {
      navigate(`/categories?search=${search.trim()}`);
      setSearchOpen(false);
    }
  };
  const handleKeyDown = (e) => e.key === "Enter" && executeSearch();

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);

  return (
    <>
      {/* id="main-navbar" রাখতে হবে — Message.jsx এটা দিয়ে height হিসাব করে */}
      <nav id="main-navbar" className="sticky top-0 z-50 bg-[#FBF4EC] md:bg-indigo-900 shadow-sm md:shadow-md font-nova">
        {/* ---------- DESKTOP ---------- */}
        <div className="hidden md:flex max-w-7xl mx-auto px-6 py-3 items-center justify-between border-b border-white/10">
          <Link to="/" aria-label="home" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl overflow-hidden">
              <img src="/logo.png" alt={BRAND} className="w-full h-full object-cover" />
            </div>
            <h1 className="text-xl font-bold text-white">{BRAND}</h1>
          </Link>

          <div className="flex items-center gap-8">
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-80 pl-11 pr-5 py-2 bg-gray-100 rounded-full focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all text-gray-800"
              />
            </div>
            <div className="flex gap-6 font-medium text-white">
              {MENU_LINKS.map((l) => (
                <Link key={l.to} to={l.to} className="hover:text-orange-300">{l.label}</Link>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <Link to="/cart" aria-label="কার্ট দেখুন" className="relative">
              <ShoppingCart size={24} className="text-slate-100 hover:text-orange-300" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#F26A1B] text-white text-xs w-5 h-5 flex items-center justify-center rounded-full border-2 border-indigo-900">
                  {cartCount}
                </span>
              )}
            </Link>
            <button onClick={handleProfileClick} aria-label="প্রোফাইল দেখুন" className="text-white hover:text-orange-300">
              <User size={24} />
            </button>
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

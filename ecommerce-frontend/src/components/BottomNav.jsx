import { Link, useLocation, useNavigate } from "react-router-dom";
import { Home, LayoutGrid, ShoppingCart, User } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useCart } from "../context/CartContext";

// NOTE: height h-14 (56px) — Message.jsx এই মানটা ধরে chat height হিসাব করে, তাই বদলাবেন না।
export default function BottomNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { cartItems } = useCart();

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const handleProfileClick = () => navigate(isAuthenticated ? "/profile" : "/login");

  const itemClass = (active) =>
    `relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[10px] font-medium transition-colors ${
      active ? "text-[#F26A1B]" : "text-[#8A8178]"
    }`;

  return (
    <nav
      aria-label="Bottom navigation"
      className="fixed bottom-0 left-0 w-full z-50 h-14 bg-white border-t border-[#F3E6DA] md:hidden font-nova"
    >
      <div className="flex items-stretch h-full">
        <Link to="/" className={itemClass(pathname === "/")}>
          <Home size={20} />
          <span>Home</span>
        </Link>

        <Link to="/products" className={itemClass(pathname === "/products" || pathname === "/trendingproducts")}>
          <LayoutGrid size={20} />
          <span>Products</span>
        </Link>

        <Link to="/cart" className={itemClass(pathname === "/cart")}>
          <ShoppingCart size={20} />
          <span>Cart</span>
          {cartCount > 0 && (
            <span className="absolute top-1.5 left-1/2 ml-2 bg-[#F26A1B] text-white text-[9px] font-bold min-w-4 h-4 px-1 flex items-center justify-center rounded-full">
              {cartCount}
            </span>
          )}
        </Link>

        <button
          onClick={handleProfileClick}
          aria-label="প্রোফাইল দেখুন"
          className={itemClass(pathname.startsWith("/profile"))}
        >
          <User size={20} />
          <span>Profile</span>
        </button>
      </div>
    </nav>
  );
}

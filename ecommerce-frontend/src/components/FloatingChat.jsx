import { Link, useLocation } from "react-router-dom";
import { MessageCircle } from "lucide-react";

export default function FloatingChat() {
  const { pathname } = useLocation();
  if (pathname === "/profile/live-chat") return null;

  return (
    <Link
      to="/profile/live-chat"
      aria-label="Live chat"
      className="fixed z-40 right-4 bottom-20 md:bottom-6 w-12 h-12 rounded-full bg-[#F26A1B] text-white flex items-center justify-center shadow-lg shadow-orange-300/50 active:scale-95 transition-transform"
    >
      <MessageCircle size={22} />
      <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white" />
    </Link>
  );
}

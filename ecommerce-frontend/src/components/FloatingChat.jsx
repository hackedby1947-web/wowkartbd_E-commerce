import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, X } from "lucide-react";

// WhatsApp নম্বর: দেশ কোড সহ, + বা স্পেস ছাড়া (যেমন বাংলাদেশ: 8801304895262)
const WHATSAPP_NUMBER = "8801304895262";
const WHATSAPP_MESSAGE = "আসসালামু আলাইকুম, আমি একটি পণ্য সম্পর্কে জানতে চাই।";

function WhatsAppIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z" />
    </svg>
  );
}

export default function FloatingChat() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // page বদলালে মেনু বন্ধ
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setOpen(false), [pathname]);

  // Escape চাপলে বন্ধ
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (pathname === "/profile/live-chat") return null;

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;

  return (
    <>
      {/* বাইরে ক্লিক করলে বন্ধ হবে */}
      {open && <div className="fixed inset-0 z-30" onClick={() => setOpen(false)} />}

      <div className="fixed z-40 right-4 bottom-20 md:bottom-6 font-nova">
        {/* ---------- Options ---------- */}
        {open && (
          <div className="absolute bottom-full right-0 mb-3 flex flex-col items-end gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 bg-white border border-[#F3E6DA] shadow-lg rounded-full pl-4 pr-1.5 py-1.5 active:scale-95 transition-transform"
            >
              <span className="text-[13px] font-semibold text-[#1B1B1B] whitespace-nowrap">WhatsApp</span>
              <span className="w-9 h-9 rounded-full bg-[#25D366] text-white flex items-center justify-center">
                <WhatsAppIcon size={20} />
              </span>
            </a>

            <Link
              to="/profile/live-chat"
              className="flex items-center gap-2.5 bg-white border border-[#F3E6DA] shadow-lg rounded-full pl-4 pr-1.5 py-1.5 active:scale-95 transition-transform"
            >
              <span className="text-[13px] font-semibold text-[#1B1B1B] whitespace-nowrap">Live Chat</span>
              <span className="w-9 h-9 rounded-full bg-[#F26A1B] text-white flex items-center justify-center">
                <MessageCircle size={18} />
              </span>
            </Link>
          </div>
        )}

        {/* ---------- Main button ---------- */}
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close chat options" : "Chat options"}
          aria-expanded={open}
          className="relative w-12 h-12 rounded-full bg-[#F26A1B] text-white flex items-center justify-center shadow-lg shadow-orange-300/50 active:scale-95 transition-transform"
        >
          {open ? <X size={22} /> : <MessageCircle size={22} />}
          {!open && (
            <span className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-white" />
          )}
        </button>
      </div>
    </>
  );
}
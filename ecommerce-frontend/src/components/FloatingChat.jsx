import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MessageCircle, Phone, ChevronRight, X } from "lucide-react";
import { trackContact } from "../utils/metaPixel";

const BRAND = "WowkartBD";

// ---- নিজের তথ্য এখানে বসান ----
const PHONE_DISPLAY = "+8801304895262";
const PHONE_LINK = "+8801304895262"; // tel: লিংকের জন্য
const WHATSAPP_NUMBER = "8801304895262"; // দেশ কোড সহ, + বা স্পেস ছাড়া
const WHATSAPP_MESSAGE = "আসসালামু আলাইকুম, আমি একটি পণ্য সম্পর্কে জানতে চাই।";
const MESSENGER_URL = "https://m.me/61592334600989?text=Hello"; // Facebook page ID

function WhatsAppIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm0 18.15h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.42h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.23-.17-.48-.29Z" />
    </svg>
  );
}

function MessengerIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.36 2 2 6.13 2 11.7c0 2.91 1.2 5.42 3.15 7.16.16.14.26.35.27.57l.05 1.78c.02.57.6.94 1.12.71l1.98-.87c.17-.07.35-.09.53-.04.91.25 1.87.38 2.9.38 5.64 0 10-4.13 10-9.7S17.64 2 12 2Zm6 7.46-2.94 4.66c-.47.74-1.47.93-2.17.4l-2.34-1.75a.6.6 0 0 0-.72 0l-3.16 2.4c-.42.32-.97-.19-.69-.64l2.94-4.66c.47-.74 1.47-.93 2.17-.4l2.34 1.75c.21.16.5.16.72 0l3.16-2.4c.42-.32.97.19.69.64Z" />
    </svg>
  );
}

// প্যানেলের এক একটা সারি
function Row({ icon, tint, title, subtitle, ...props }) {
  const Tag = props.to ? Link : "a";
  return (
    <Tag
      {...props}
      className="flex items-center gap-3 px-4 py-3 hover:bg-[#FBF4EC] active:bg-[#F3E6DA] transition-colors"
    >
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tint}`}>{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] font-bold text-[#1B1B1B] leading-tight">{title}</span>
        {subtitle && <span className="block text-[12px] text-[#8A8178] mt-0.5 truncate">{subtitle}</span>}
      </span>
      <ChevronRight size={16} className="text-[#8A8178] shrink-0" />
    </Tag>
  );
}

export default function FloatingChat() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  // page বদলালে বন্ধ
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
  const close = () => setOpen(false);

  return (
    <>
      {/* বাইরে ক্লিক করলে বন্ধ (এটা স্বচ্ছ, কোনো সাদা/কালো ঢাকনা নেই) */}
      {open && <div className="fixed inset-0 z-30" onClick={close} />}

      <div className="fixed z-40 right-4 bottom-20 md:bottom-6 font-nova">
        {/* ---------- Support panel ---------- */}
        <div
          className={`absolute bottom-full right-0 mb-3 w-[290px] max-w-[calc(100vw-2rem)] origin-bottom-right transition-all duration-200 ${
            open ? "opacity-100 scale-100" : "opacity-0 scale-95 pointer-events-none"
          }`}
          aria-hidden={!open}
        >
          <div className="rounded-2xl overflow-hidden bg-[#FBF4EC] shadow-2xl shadow-black/20 border border-[#F3E6DA]">
            {/* Header */}
            <div className="bg-[#022043] px-4 pt-4 pb-7 flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0">
                <img src="/logo.png" alt="" className="w-8 h-8 object-contain" />
              </span>
              <div className="leading-tight">
                <p className="text-white font-bold text-[17px]">{BRAND} Support</p>
                <p className="text-slate-300 text-[13px]">Customer Care</p>
              </div>
            </div>

            {/* Options */}
            <div className="bg-white rounded-xl shadow-sm mx-3 -mt-4 mb-3 divide-y divide-[#F3E6DA] overflow-hidden">
              <Row
                href={`tel:${PHONE_LINK}`}
                onClick={() => { trackContact("Call"); close(); }}
                tint="bg-orange-50 text-[#F26A1B]"
                icon={<Phone size={19} />}
                title="Call Us"
                subtitle={PHONE_DISPLAY}
              />
              <Row
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { trackContact("WhatsApp"); close(); }}
                tint="bg-green-50 text-[#25D366]"
                icon={<WhatsAppIcon size={21} />}
                title="WhatsApp"
                subtitle="মেসেজ করুন"
              />
              <Row
                href={MESSENGER_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => { trackContact("Messenger"); close(); }}
                tint="bg-blue-50 text-[#0A7CFF]"
                icon={<MessengerIcon size={21} />}
                title="Messenger"
                subtitle="মেসেজ করুন"
              />
              <Row
                to="/profile/live-chat"
                onClick={() => trackContact("Live Chat")}
                tint="bg-slate-100 text-[#022043]"
                icon={<MessageCircle size={19} />}
                title="Live Chat"
                subtitle="সরাসরি চ্যাট করুন"
              />
            </div>
          </div>
        </div>

        {/* ---------- Main button ---------- */}
        <button
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close support" : "Open support"}
          aria-expanded={open}
          className={`relative w-12 h-12 rounded-full text-white flex items-center justify-center shadow-lg active:scale-95 transition-all duration-200 ${
            open ? "bg-[#022043] shadow-black/30" : "bg-[#F26A1B] shadow-orange-300/50"
          }`}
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
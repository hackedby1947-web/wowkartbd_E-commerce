import { useEffect, useRef, useState } from "react";
import { Share2, Link2, Check, X } from "lucide-react";
import toast from "react-hot-toast";

// Brand icon গুলো (lucide এ নেই) — ছোট inline SVG
const WhatsAppIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4zM12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.5 1.3 4.9L2 22l5.3-1.4c1.4.8 3 1.2 4.7 1.2 5.5 0 10-4.5 10-10S17.5 2 12 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3.1.8.8-3-.2-.3C4.1 15 3.7 13.5 3.7 12c0-4.6 3.7-8.3 8.3-8.3s8.3 3.7 8.3 8.3-3.7 8.2-8.3 8.2z" />
  </svg>
);
const MessengerIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 2C6.4 2 2 6.1 2 11.7c0 2.9 1.2 5.5 3.2 7.2v3.1l3-1.6c.9.2 1.8.4 2.8.4 5.6 0 10-4.1 10-9.7S17.6 2 12 2zm1 13l-2.6-2.7L5.5 15l5.4-5.7 2.6 2.7 4.9-2.7L13 15z" />
  </svg>
);
const FacebookIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z" />
  </svg>
);
const TelegramIcon = (p) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.4-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 2.9c.9-.3 1.6.2 1.4 1.4z" />
  </svg>
);

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

/**
 * Product share বোতাম
 * - Mobile এ: phone এর নিজের share menu (WhatsApp, Messenger, IMO, Telegram সব দেখায়)
 * - Desktop / পুরনো browser এ: নিজস্ব menu (WhatsApp, Messenger, Facebook, Telegram, Copy link)
 */
// Facebook/WhatsApp এ product এর ছবি সহ preview এর জন্য backend এর share link
// (VITE_SHARE_URL না দিলে VITE_API_URL ব্যবহার হয়)
const SHARE_BASE = (import.meta.env.VITE_SHARE_URL || import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export default function ShareButton({ title, price, path, productId, className = "" }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const boxRef = useRef(null);

  // productId থাকলে preview link (ছবি সহ), না হলে সাধারণ page link
  const url =
    productId && SHARE_BASE
      ? `${SHARE_BASE}/s/${productId}`
      : `${window.location.origin}${path || window.location.pathname}`;
  const text = price ? `${title} — মাত্র ৳${price}` : title;

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleClick = async () => {
    // ✅ Mobile: phone এর share menu
    if (navigator.share && isMobile()) {
      try {
        await navigator.share({ title, text, url });
      } catch (err) {
        // user বন্ধ করে দিলে কিছু করার নেই; অন্য error হলে নিজস্ব menu
        if (err?.name !== "AbortError") setOpen(true);
      }
      return;
    }
    setOpen((o) => !o);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // পুরনো browser
      const t = document.createElement("textarea");
      t.value = url;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    toast.success("Link copy হয়েছে");
    setTimeout(() => setCopied(false), 2000);
  };

  const enc = encodeURIComponent;
  const options = [
    {
      name: "WhatsApp",
      icon: WhatsAppIcon,
      color: "bg-[#25D366]",
      href: `https://wa.me/?text=${enc(`${text}\n${url}`)}`,
    },
    {
      name: "Messenger",
      icon: MessengerIcon,
      color: "bg-[#0084FF]",
      // phone এ Messenger app খোলে; desktop এ Facebook এর share dialog
      href: isMobile()
        ? `fb-messenger://share/?link=${enc(url)}`
        : `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
    },
    {
      name: "Facebook",
      icon: FacebookIcon,
      color: "bg-[#1877F2]",
      href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}`,
    },
    {
      name: "Telegram",
      icon: TelegramIcon,
      color: "bg-[#229ED9]",
      href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`,
    },
  ];

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={handleClick}
        aria-label="শেয়ার করুন"
        aria-expanded={open}
        className={`p-2 rounded-full bg-[#FBF4EC] text-gray-500 hover:text-[#FC6701] transition-colors ${className}`}
      >
        <Share2 size={18} />
      </button>

      {open && (
        <>
          {/* Mobile এ নিচ থেকে sheet, desktop এ বোতামের নিচে ছোট menu */}
          <div className="fixed inset-0 bg-black/30 z-[60] md:hidden" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-label="Share"
            className="fixed md:absolute z-[61] left-0 right-0 bottom-0 md:bottom-auto md:left-auto md:right-0 md:top-full md:mt-2
                       bg-white md:w-72 rounded-t-3xl md:rounded-2xl shadow-2xl border border-[#F3E6DA] p-4 pb-6 md:pb-4"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-[#022043]">Share করুন</p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="বন্ধ করুন"
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {options.map(({ name, icon: Icon, color, href }) => (
                <a
                  key={name}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex flex-col items-center gap-1.5 py-2 rounded-xl hover:bg-gray-50"
                >
                  <span className={`w-11 h-11 rounded-full ${color} text-white flex items-center justify-center`}>
                    <Icon width={22} height={22} />
                  </span>
                  <span className="text-[11px] font-semibold text-gray-600">{name}</span>
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={copyLink}
              className="mt-3 w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#FBF4EC] text-left"
            >
              {copied ? <Check size={16} className="text-green-600 shrink-0" /> : <Link2 size={16} className="text-gray-500 shrink-0" />}
              <span className="text-xs text-gray-600 truncate flex-1">{url}</span>
              <span className="text-xs font-bold text-[#FC6701] shrink-0">{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}

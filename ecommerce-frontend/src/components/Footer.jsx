import { Facebook, Instagram, Youtube, Twitter, Mail, Phone, MapPin, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const BRAND = "WowkartBD";

// নিজের সোশ্যাল লিংক বসান
const SOCIAL = [
  { icon: Facebook, label: "Facebook", href: "https://www.facebook.com/profile.php?id=61592334600989" },
  { icon: Instagram, label: "Instagram", href: "https://www.instagram.com/wowkartbd/" },
  { icon: Youtube, label: "YouTube", href: "https://www.youtube.com/@WowKartbd" },
  { icon: Twitter, label: "Twitter", href: "#" },
];

const QUICK_LINKS = [
  { to: "/", label: "হোম পেজ" },
  { to: "/categories", label: "শপ" },
  { to: "/profile/my-order", label: "আমার অর্ডার" },
  { to: "/contact", label: "যোগাযোগ" },
];

const POLICY_LINKS = [
  { to: "/refund-policy", label: "রিফান্ড পলিসি" },
  { to: "/privacy-policy", label: "গোপনীয়তা নীতি" },
  { to: "/terms", label: "শর্তাবলী" },
  { to: "/faqs", label: "FAQs" },
];

function ColumnTitle({ children }) {
  return (
    <div className="mb-5">
      <h3 className="text-[17px] font-bold text-white leading-none">{children}</h3>
      <span className="block h-[3px] w-10 bg-[#F26A1B] mt-2 rounded-full" />
    </div>
  );
}

function FooterLinks({ items }) {
  return (
    <ul className="space-y-3 text-sm text-gray-300">
      {items.map((l) => (
        <li key={l.to}>
          <Link to={l.to} className="flex items-center gap-1.5 hover:text-[#F26A1B] transition-colors">
            <ChevronRight size={14} className="text-[#F26A1B]" />
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function Footer() {
  return (
    <footer className="font-nova">
      {/* ---------- Brand + Subscribe (cream) ---------- */}
      <div className="bg-[#FBF4EC] border-t border-[#F3E6DA]">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-2">
              <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
              <h2 className="text-[28px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</h2>
            </div>
            <p className="text-[#6B635B] mt-3 max-w-sm text-sm">
              আমাদের প্রিমিয়াম কালেকশন থেকে আপনার পছন্দের পণ্যটি বেছে নিন।
            </p>
          </div>

          <div className="flex w-full md:w-auto h-12 border border-[#F3E6DA] rounded-md overflow-hidden bg-white focus-within:border-[#F26A1B] transition-colors">
            <input
              type="email"
              placeholder="আপনার ইমেইল..."
              className="flex-1 md:w-72 px-4 text-sm text-gray-800 placeholder:text-gray-500 outline-none bg-transparent"
            />
            <button
              aria-label="সাবস্ক্রাইব করুন"
              className="bg-[#F26A1B] hover:bg-[#e05f14] active:scale-95 text-white px-6 text-sm font-semibold transition-all"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Main links (dark) ---------- */}
      <div className="bg-[#2B2B2B] text-white">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <ColumnTitle>আমাদের সম্পর্কে</ColumnTitle>
            <p className="text-gray-300 leading-relaxed text-sm">
              {BRAND} একটি আধুনিক ই-কমার্স প্ল্যাটফর্ম যেখানে আপনি পাচ্ছেন প্রিমিয়াম কোয়ালিটি পণ্য এবং দ্রুত ডেলিভারির নিশ্চয়তা।
            </p>
            <div className="flex gap-3 pt-5">
              {SOCIAL.map(({ icon: Icon, label, href }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#F26A1B] flex items-center justify-center transition-colors"
                >
                  <Icon size={18} className="text-white" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <ColumnTitle>প্রয়োজনীয় লিঙ্ক</ColumnTitle>
            <FooterLinks items={QUICK_LINKS} />
          </div>

          <div>
            <ColumnTitle>পলিসি ও সাপোর্ট</ColumnTitle>
            <FooterLinks items={POLICY_LINKS} />
          </div>

          <div>
            <ColumnTitle>যোগাযোগ</ColumnTitle>
            <ul className="space-y-4 text-sm text-gray-300">
              <li className="flex items-start gap-3">
                <MapPin size={20} className="text-[#F26A1B] shrink-0" />
                <span>151/2, South Madartek, Sabujbagh, Dhaka</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={20} className="text-[#F26A1B] shrink-0" />
                <span>+8801304895262</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={20} className="text-[#F26A1B] shrink-0" />
                <span>info@wowkartbd.com</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ---------- Payment methods ---------- */}
      <div className="bg-[#242424] border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <p className="text-center text-xs text-gray-400 uppercase tracking-widest mb-4">নিরাপদ পেমেন্ট পদ্ধতি</p>
          <div className="flex flex-wrap justify-center items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl bg-[#e2136e] px-4 py-2 transition-transform hover:scale-105">
              <span className="text-base">📱</span>
              <span className="text-sm font-bold text-white tracking-wide">bKash</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#f15a22] px-4 py-2 transition-transform hover:scale-105">
              <span className="text-base">💛</span>
              <span className="text-sm font-bold text-white tracking-wide">Nagad</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#8b1fa8] px-4 py-2 transition-transform hover:scale-105">
              <span className="text-base">🚀</span>
              <span className="text-sm font-bold text-white tracking-wide">Rocket</span>
            </div>

            <div className="h-8 w-px bg-white/15 mx-1" />

            <div className="flex items-center justify-center rounded-xl bg-[#1a1f71] px-5 py-2 transition-transform hover:scale-105">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/2560px-Visa_Inc._logo.svg.png"
                alt="Visa"
                className="h-4 w-auto brightness-0 invert"
              />
            </div>

            <div className="flex items-center justify-center gap-1 rounded-xl bg-white/10 px-4 py-2 transition-transform hover:scale-105">
              <div className="relative flex items-center">
                <div className="h-6 w-6 rounded-full bg-[#eb001b] opacity-90" />
                <div className="h-6 w-6 rounded-full bg-[#f79e1b] opacity-90 -ml-2.5" />
              </div>
              <span className="text-xs font-bold text-gray-200 ml-1">Mastercard</span>
            </div>

            <div className="flex items-center gap-1.5 rounded-xl bg-[#F26A1B]/15 border border-[#F26A1B]/40 px-4 py-2 transition-transform hover:scale-105">
              <span className="text-base">💵</span>
              <span className="text-xs font-semibold text-[#F7A36B] tracking-wide">Cash on Delivery</span>
            </div>
          </div>
        </div>
      </div>

      {/* ---------- Bottom bar ---------- */}
      <div className="bg-[#1B1B1B] py-5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-3 text-gray-400 text-sm">
          <p>
            © 2026 <span className="text-[#F26A1B] font-semibold">{BRAND}</span>. All rights reserved.
          </p>
          <p className="text-xs text-gray-500">🔒 Secured · আপনার তথ্য সম্পূর্ণ নিরাপদ</p>
        </div>
      </div>
    </footer>
  );
}
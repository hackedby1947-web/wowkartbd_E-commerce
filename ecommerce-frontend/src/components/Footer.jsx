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
  { to: "/track-order", label: "অর্ডার ট্র্যাক করুন" },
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
      <span className="block h-0.75 w-10 bg-[#FC6701] mt-2 rounded-full" />
    </div>
  );
}

function FooterLinks({ items }) {
  return (
    <ul className="space-y-3 text-sm text-gray-300">
      {items.map((l) => (
        <li key={l.to}>
          <Link
            to={l.to}
            className="flex items-center gap-1.5 hover:text-[#FC6701] transition-colors"
          >
            <ChevronRight size={14} className="text-[#FC6701]" />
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
              <h2 className="text-[28px] font-extrabold tracking-tight text-[#022043] leading-none">
                {BRAND}
              </h2>
            </div>
            <p className="text-[#6B635B] mt-3 max-w-sm text-sm">
              আমাদের প্রিমিয়াম কালেকশন থেকে আপনার পছন্দের পণ্যটি বেছে নিন।
            </p>
          </div>

          <div className="flex w-full md:w-auto h-12 border border-[#F3E6DA] rounded-md overflow-hidden bg-white focus-within:border-[#FC6701] transition-colors">
            <input
              type="email"
              placeholder="আপনার ইমেইল..."
              className="flex-1 md:w-72 px-4 text-sm text-gray-800 placeholder:text-gray-500 outline-none bg-transparent"
            />
            <button
              aria-label="সাবস্ক্রাইব করুন"
              className="bg-[#FC6701] hover:bg-[#e05a00] active:scale-95 text-white px-6 text-sm font-semibold transition-all"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>

      {/* ---------- Main links (logo navy) ---------- */}
      <div className="bg-[#022043] text-white">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* About + Social */}
          <div>
            <ColumnTitle>আমাদের সম্পর্কে</ColumnTitle>
            <p className="text-gray-300 leading-relaxed text-sm">
              {BRAND} একটি আধুনিক ই-কমার্স প্ল্যাটফর্ম যেখানে আপনি পাচ্ছেন
              প্রিমিয়াম কোয়ালিটি পণ্য এবং দ্রুত ডেলিভারির নিশ্চয়তা।
            </p>

          <div className="flex gap-3 pt-5">
  {SOCIAL.map(({ icon, label, href }) => {
    const Icon = icon;
    return (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={label}
        className="w-10 h-10 rounded-full bg-white/10 hover:bg-[#FC6701] flex items-center justify-center transition-colors"
      >
        <Icon size={18} className="text-white" />
      </a>
    );
  })}
</div>
          </div>

          {/* Quick Links */}
          <div>
            <ColumnTitle>প্রয়োজনীয় লিঙ্ক</ColumnTitle>
            <FooterLinks items={QUICK_LINKS} />
          </div>

          {/* Policy */}
          <div>
            <ColumnTitle>পলিসি ও সাপোর্ট</ColumnTitle>
            <FooterLinks items={POLICY_LINKS} />
          </div>

          {/* Contact */}
          <div>
            <ColumnTitle>যোগাযোগ</ColumnTitle>
            <ul className="space-y-4 text-sm text-gray-300">
              <li className="flex items-start gap-3">
                <MapPin size={20} className="text-[#FC6701] shrink-0" />
                <span>151/2, South Madartek, Sabujbagh, Dhaka</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone size={20} className="text-[#FC6701] shrink-0" />
                <span>+8801304895262</span>
              </li>
              <li className="flex items-center gap-3">
                <Mail size={20} className="text-[#FC6701] shrink-0" />
                <span>info@wowkartbd.com</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* ---------- Bottom bar ---------- */}
      <div className="bg-[#01122B] py-5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-3 text-gray-400 text-sm">
          <p>
            © 2026 <span className="text-[#FC6701] font-semibold">{BRAND}</span>. All
            rights reserved.
          </p>
          <p className="text-xs text-gray-500">
            🔒 Secured · আপনার তথ্য সম্পূর্ণ নিরাপদ
          </p>
        </div>
      </div>
    </footer>
  );
}
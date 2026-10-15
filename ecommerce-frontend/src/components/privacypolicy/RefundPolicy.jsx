import { useState } from "react";

const policies = [
  {
    icon: "🔄",
    label: "Replacement",
    title: "যেকোনো সমস্যায় Replace",
    desc: "পণ্যে ত্রুটি, কাজ না করলে বা ডেলিভারিতে ক্ষতিগ্রস্ত হলে — কোনো প্রশ্ন ছাড়াই নতুন পণ্য পাঠিয়ে দেওয়া হবে।",
  },
  {
    icon: "⏱️",
    label: "দ্রুত সেবা",
    title: "৭২ ঘণ্টার মধ্যে",
    desc: "পণ্য পাওয়ার ৭২ ঘণ্টার মধ্যে জানালেই Replacement প্রক্রিয়া শুরু হয়ে যাবে।",
  },
  {
    icon: "🚚",
    label: "বিনামূল্যে",
    title: "Shipping ফ্রি",
    desc: "ত্রুটিপূর্ণ পণ্য ফেরত পাঠানোর খরচ আমরাই বহন করব — আপনার কোনো অতিরিক্ত খরচ নেই।",
  },
  {
    icon: "❤️",
    label: "সবার জন্য",
    title: "সকল পণ্যে প্রযোজ্য",
    desc: "Sale বা discount পণ্যেও একই নীতি। কোনো ব্যতিক্রম নেই।",
  },
];

const steps = [
  {
    num: "১",
    step: "প্রথম ধাপ",
    text: "WhatsApp বা Facebook Inbox-এ পণ্যের সমস্যার ছবি বা ভিডিও পাঠান।",
  },
  {
    num: "২",
    step: "দ্বিতীয় ধাপ",
    text: "আমাদের টিম ২৪ ঘণ্টার মধ্যে যাচাই করে Replacement confirm করবে।",
  },
  {
    num: "৩",
    step: "তৃতীয় ধাপ",
    text: "পুরনো পণ্য Pickup করে নতুন পণ্য ডেলিভারি দেওয়া হবে।",
  },
];

const conditions = [
  { icon: "📸", text: "সমস্যার ছবি বা ভিডিও পাঠাতে হবে" },
  { icon: "⏰", text: "৭২ ঘণ্টার মধ্যে জানাতে হবে" },
  { icon: "🏷️", text: "ট্যাগ, বক্স ও সব অ্যাকসেসরিজ অক্ষত রাখতে হবে" },
  { icon: "🚫", text: "ব্যবহারকৃত বা ক্ষতিগ্রস্ত পণ্য প্রযোজ্য নয়" },
  { icon: "📦", text: "অরিজিনাল প্যাকেজিংয়ে ফেরত দিন" },
  { icon: "✅", text: "সকল ইলেকট্রনিক পণ্যে একই নীতি" },
];

const faqs = [
  {
    q: "কতদিনের মধ্যে জানাতে হবে?",
    a: "পণ্য পাওয়ার ৭২ ঘণ্টার মধ্যে সমস্যা জানান। এরপর রিপোর্ট করলে replacement সম্ভব নাও হতে পারে।",
  },
  {
    q: "ব্যবহার করা পণ্য কি replace হবে?",
    a: "না। পণ্য অবশ্যই অব্যবহৃত, অক্ষত এবং সব অ্যাকসেসরিজসহ ফেরত দিতে হবে।",
  },
  {
    q: "রিফান্ড কি পাওয়া যাবে?",
    a: "আমরা মূলত replacement দিই। বিশেষ পরিস্থিতিতে store credit দেওয়া হয়। সরাসরি টাকা ফেরত সাধারণত প্রযোজ্য নয়।",
  },
  {
    q: "Sale বা discount পণ্যে কি প্রযোজ্য?",
    a: "হ্যাঁ! সকল ইলেকট্রনিক পণ্যে একই নীতি প্রযোজ্য — sale, discount বা full-price যাই হোক।",
  },
];

export default function RefundPolicy() {
  const [openFaq, setOpenFaq] = useState(null);

  return (
    <div className="min-h-screen bg-[#FBF4EC] text-[#022043]">

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-[#022043] px-6 py-16 md:py-20 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg,#FC6701 0,#FC6701 1px,transparent 1px,transparent 14px)",
          }}
        />
        <p className="relative mb-4 text-xs tracking-[0.35em] text-[#FC6701] uppercase font-semibold">
          ✦ Refund &amp; Replacement Policy ✦
        </p>
        <h1 className="relative mb-4 text-4xl md:text-5xl font-extrabold leading-tight text-white">
          সমস্যা হলে?
          <br />
          <span className="text-[#FC6701]">Replace করে দিচ্ছি!</span>
        </h1>
        <p className="relative mx-auto mb-8 max-w-lg text-base leading-relaxed text-gray-300">
          WowkartBD-এর প্রতিটি ইলেকট্রনিক পণ্যে আমরা গর্বিত।
          <br />
          তবু কোনো ত্রুটি বা সমস্যা হলে — আমরা দায়িত্ব নিই।
        </p>
        <span className="relative inline-flex items-center gap-2 rounded-full border border-[#FC6701]/50 bg-[#FC6701]/10 px-5 py-2 text-sm text-[#FC6701] font-medium">
          🏅 ১০০% Replacement গ্যারান্টি
        </span>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-12 space-y-14">

        {/* ── Policy Cards ── */}
        <section>
          <p className="mb-1 text-[11px] tracking-[0.3em] text-gray-500 uppercase font-medium">
            আমাদের প্রতিশ্রুতি
          </p>
          <h2 className="mb-7 text-2xl font-bold text-[#022043]">
            কী কী সুবিধা পাবেন?
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {policies.map((p, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[#F3E6DA] bg-white p-6 shadow-sm transition-all duration-200 hover:border-[#FC6701]/40 hover:shadow-md"
              >
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#FC6701]/10 text-2xl">
                  {p.icon}
                </div>
                <p className="mb-1 text-[10px] tracking-[0.25em] text-gray-500 uppercase">
                  {p.label}
                </p>
                <h3 className="mb-2.5 text-base font-semibold leading-snug text-[#022043]">
                  {p.title}
                </h3>
                <p className="text-sm leading-relaxed text-gray-600">{p.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Steps ── */}
        <section>
          <p className="mb-1 text-[11px] tracking-[0.3em] text-gray-500 uppercase font-medium">
            প্রক্রিয়া
          </p>
          <h2 className="mb-7 text-2xl font-bold text-[#022043]">
            কীভাবে করবেন?
          </h2>
          <div className="rounded-2xl border border-[#F3E6DA] bg-white p-6 sm:p-8 shadow-sm">
            {steps.map((s, i) => (
              <div key={i} className="flex gap-5">
                <div className="flex flex-col items-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FC6701] text-sm font-bold text-white">
                    {s.num}
                  </div>
                  {i < steps.length - 1 && (
                    <div className="my-1 w-0.5 flex-1 bg-[#FC6701]/25 min-h-[40px]" />
                  )}
                </div>
                <div className={`${i < steps.length - 1 ? "pb-8" : ""}`}>
                  <p className="mb-1 text-xs text-gray-500">{s.step}</p>
                  <p className="text-base leading-relaxed text-gray-700">{s.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── Conditions ── */}
        <section>
          <p className="mb-1 text-[11px] tracking-[0.3em] text-gray-500 uppercase font-medium">
            শর্তাবলী
          </p>
          <h2 className="mb-7 text-2xl font-bold text-[#022043]">
            মনে রাখবেন
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {conditions.map((c, i) => (
              <div
                key={i}
                className="flex items-center gap-4 rounded-xl border border-[#F3E6DA] bg-white px-5 py-4 shadow-sm"
              >
                <span className="text-xl">{c.icon}</span>
                <span className="text-sm leading-snug text-gray-700">{c.text}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── FAQ ── */}
        <section>
          <p className="mb-1 text-[11px] tracking-[0.3em] text-gray-500 uppercase font-medium">
            সাধারণ প্রশ্ন
          </p>
          <h2 className="mb-7 text-2xl font-bold text-[#022043]">FAQ</h2>
          <div className="space-y-3">
            {faqs.map((f, i) => (
              <div
                key={i}
                className={`overflow-hidden rounded-xl border bg-white shadow-sm transition-colors duration-200 ${
                  openFaq === i ? "border-[#FC6701]/50" : "border-[#F3E6DA]"
                }`}
              >
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 text-left transition-colors duration-150 hover:bg-[#FBF4EC]/80"
                >
                  <span className="text-base font-medium text-[#022043]">{f.q}</span>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gray-200 text-lg font-light text-[#FC6701] transition-transform duration-200 ${
                      openFaq === i ? "rotate-45" : ""
                    }`}
                  >
                    +
                  </span>
                </button>
                {openFaq === i && (
                  <div className="border-t border-[#F3E6DA] px-5 sm:px-6 py-4">
                    <p className="text-sm leading-relaxed text-gray-600">{f.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ── CTA ── */}
        <section className="relative overflow-hidden rounded-2xl bg-[#022043] px-6 sm:px-8 py-12 sm:py-14 text-center mb-4">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(45deg,#FC6701 0,#FC6701 1px,transparent 1px,transparent 14px)",
            }}
          />
          <h2 className="relative mb-3 text-2xl sm:text-3xl font-bold text-white">
            সমস্যা হয়েছে?
          </h2>
          <p className="relative mb-8 text-gray-300">
            এখনই আমাদের সাথে যোগাযোগ করুন — আমরা সাথে আছি।
          </p>
          <div className="relative flex flex-wrap justify-center gap-3 sm:gap-4 mb-6">
            <a
              href="https://wa.me/8801304895262"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FC6701] hover:bg-[#e05a00] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150"
            >
              📱 WhatsApp করুন
            </a>
            <a
              href="mailto:info@wowkartbd.com"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 hover:border-[#FC6701] px-6 py-3 text-sm font-medium text-white hover:text-[#FC6701] transition-colors duration-150"
            >
              ✉️ ইমেইল করুন
            </a>
          </div>
          <p className="relative text-xs tracking-widest text-[#FC6701]/80">
            ✦ আমাদের প্রতিশ্রুতি — আপনার সন্তুষ্টি ✦
          </p>
        </section>

      </div>
    </div>
  );
}
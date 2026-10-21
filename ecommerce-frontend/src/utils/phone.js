// 📱 ফোন নম্বর পরিষ্কার করা
// বাংলা সংখ্যা (০১৭১২…), +88/88, space, dash — সব থেকে শুধু 01XXXXXXXXX
// Facebook/Chrome autofill প্রায়ই "+8801712345678" বসায়, আর অনেকে বাংলা keyboard এ লেখে
export const cleanPhone = (value) => {
  let d = String(value || "")
    .replace(/[০-৯]/g, (c) => "০১২৩৪৫৬৭৮৯".indexOf(c))
    .replace(/\D/g, "");
  if (d.startsWith("880")) d = d.slice(2); // 8801712… → 01712…
  else if (d.startsWith("88") && d.length > 11) d = d.slice(2);
  if (d.length === 10 && /^1[3-9]/.test(d)) d = "0" + d; // শুরুর 0 বাদ দিয়ে লিখলে
  return d.slice(0, 11);
};

export const isValidPhone = (value) => /^01[3-9]\d{8}$/.test(cleanPhone(value));

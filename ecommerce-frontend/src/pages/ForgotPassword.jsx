import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Phone, KeyRound, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import useSeo from "../hooks/useSeo";
import { cleanPhone } from "../utils/phone";

const MOBILE_REGEX = /^01[3-9]\d{8}$/;

export default function ForgotPassword() {
  useSeo({ title: "Password ভুলে গেছেন", noindex: true });
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1 = নম্বর, 2 = কোড + নতুন password
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const startCooldown = () => {
    setCooldown(60);
    const t = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) clearInterval(t);
        return c - 1;
      });
    }, 1000);
  };

  const sendCode = async (e) => {
    e?.preventDefault();
    if (loading || cooldown > 0) return;
    setError("");
    if (!MOBILE_REGEX.test(mobile.trim())) return setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন");

    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/forgot-password", { mobile: mobile.trim() });
      toast.success(data.message);
      setStep(2);
      startCooldown();
    } catch (err) {
      setError(err.response?.data?.message || "কোড পাঠানো যায়নি, আবার চেষ্টা করুন");
    } finally {
      setLoading(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!/^\d{6}$/.test(otp.trim())) return setError("SMS এ পাওয়া ৬ সংখ্যার কোড দিন");
    if (password.length < 6) return setError("নতুন password কমপক্ষে ৬ অক্ষরের হতে হবে");
    if (password !== confirm) return setError("দুটো password মিলছে না");

    setLoading(true);
    try {
      const { data } = await api.post("/api/auth/reset-password", {
        mobile: mobile.trim(),
        otp: otp.trim(),
        newPassword: password,
      });
      toast.success(data.message);
      navigate("/login", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Password বদলানো যায়নি");
    } finally {
      setLoading(false);
    }
  };

  const field = "flex items-center gap-3 h-12 px-4 rounded-xl border border-[#F3E6DA] bg-white focus-within:border-[#F26A1B]";

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#FBF4EC] px-4 py-10 md:py-16 font-nova">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#F3E6DA] shadow-xl shadow-orange-100/60 p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#1B1B1B]">Password ভুলে গেছেন?</h1>
        <p className="text-sm text-gray-500 mt-1 mb-6">
          {step === 1
            ? "আপনার account এর মোবাইল নম্বর দিন, SMS এ ৬ সংখ্যার কোড পাঠানো হবে।"
            : `${mobile} নম্বরে পাঠানো কোড আর নতুন password দিন।`}
        </p>

        {step === 1 ? (
          <form onSubmit={sendCode} className="space-y-4">
            <label className={field}>
              <Phone size={18} className="text-gray-400" />
              <input
                value={mobile}
                onChange={(e) => setMobile(cleanPhone(e.target.value))}
                inputMode="tel"
                autoComplete="tel"
                placeholder="01XXXXXXXXX"
                aria-label="মোবাইল নম্বর"
                className="flex-1 outline-none text-sm bg-transparent"
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#F26A1B] hover:bg-[#e05a0f] text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              কোড পাঠান
            </button>
          </form>
        ) : (
          <form onSubmit={reset} className="space-y-4">
            <label className={field}>
              <KeyRound size={18} className="text-gray-400" />
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="৬ সংখ্যার কোড"
                aria-label="কোড"
                className="flex-1 outline-none text-sm bg-transparent tracking-widest"
              />
            </label>
            <label className={field}>
              <Lock size={18} className="text-gray-400" />
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="নতুন password"
                aria-label="নতুন password"
                className="flex-1 outline-none text-sm bg-transparent"
              />
              <button type="button" onClick={() => setShow(!show)} aria-label="Password দেখুন" className="text-gray-400">
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </label>
            <label className={field}>
              <Lock size={18} className="text-gray-400" />
              <input
                type={show ? "text" : "password"}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="new-password"
                placeholder="আবার নতুন password"
                aria-label="আবার নতুন password"
                className="flex-1 outline-none text-sm bg-transparent"
              />
            </label>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-[#F26A1B] hover:bg-[#e05a0f] text-white font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 size={18} className="animate-spin" />}
              Password বদলান
            </button>
            <div className="flex justify-between text-sm">
              <button type="button" onClick={() => setStep(1)} className="text-gray-500 hover:underline">
                নম্বর বদলান
              </button>
              <button
                type="button"
                onClick={sendCode}
                disabled={cooldown > 0 || loading}
                className="font-semibold text-[#F26A1B] disabled:text-gray-400"
              >
                {cooldown > 0 ? `আবার পাঠান (${cooldown}s)` : "আবার কোড পাঠান"}
              </button>
            </div>
          </form>
        )}

        <p className="text-sm text-center text-gray-500 mt-6">
          মনে পড়েছে?{" "}
          <Link to="/login" className="font-semibold text-[#F26A1B] hover:underline">
            Login করুন
          </Link>
        </p>
        <p className="text-[11px] text-center text-gray-400 mt-2">
          Google দিয়ে account খুলে থাকলে আবার “Google দিয়ে login” করুন।
        </p>
      </div>
    </div>
  );
}

import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Phone, Lock, Eye, EyeOff } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from "firebase/auth";
import toast from "react-hot-toast";
import { useAuth } from "../context/useAuth";
import { auth, provider, googleEnabled } from "../firebase";
import api from "../api";

const BRAND = "WowkartBD";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  // ✅ Validation
  const validate = () => {
    const newErrors = {};
    const mobileRegex = /^01[3-9]\d{8}$/;

    if (!mobile) newErrors.mobile = "Mobile number is required";
    else if (!mobileRegex.test(mobile)) newErrors.mobile = "Enter valid BD mobile number";

    if (!password) newErrors.password = "Password is required";
    else if (password.length < 6) newErrors.password = "Password must be at least 6 characters";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ✅ Mobile + password login
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const loadingToast = toast.loading("লগইন হচ্ছে...");

    try {
      const res = await api.post("/api/auth/login", { mobile, password }, { withCredentials: true });

      login(res.data.user, res.data.accessToken);
      toast.success("লগইন সফল হয়েছে! স্বাগতম।", { id: loadingToast });
      navigate("/profile");
    } catch (error) {
      const errorMessage = error.response?.data?.message || "লগইন ব্যর্থ হয়েছে";
      toast.error(errorMessage, { id: loadingToast });
      setErrors((prev) => ({ ...prev, api: errorMessage }));
    }
  };

  // ✅ Google login
  const handleGoogleLogin = async () => {
    if (!googleEnabled) {
      toast.error("Google login এখন চালু নেই, মোবাইল নম্বর দিয়ে লগইন করুন");
      return;
    }

    const googleToast = toast.loading("গুগল দিয়ে লগইন হচ্ছে...");

    try {
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      const res = await api.post(
        "/api/auth/google",
        { name: user.displayName, email: user.email },
        { withCredentials: true }
      );

      login(res.data.user, res.data.accessToken);
      toast.success(`স্বাগতম, ${user.displayName}!`, { id: googleToast });
      navigate("/");
    } catch (error) {
      const errorMessage =
        error.code === "auth/popup-closed-by-user" ? "লগইন উইন্ডো বন্ধ করা হয়েছে" : "গুগল লগইন ব্যর্থ হয়েছে";

      toast.error(errorMessage, { id: googleToast });
      setErrors((prev) => ({ ...prev, api: errorMessage }));
    }
  };

  const inputWrap = (hasError) =>
    `flex items-center gap-3 h-12 px-4 rounded-xl border bg-white transition-colors focus-within:border-[#F26A1B] ${
      hasError ? "border-red-400" : "border-[#F3E6DA]"
    }`;

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#FBF4EC] px-4 py-10 md:py-16 font-nova">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#F3E6DA] shadow-xl shadow-orange-100/60 p-6 sm:p-8">
        {/* Brand + heading */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
            <span className="text-[26px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</span>
          </div>
          <h2 className="mt-6 text-[24px] font-bold text-[#1B1B1B] leading-none">Welcome Back</h2>
          <span className="block h-[3px] w-12 bg-[#F26A1B] mt-2.5 rounded-full" />
          <p className="mt-3 text-sm text-[#8A8178]">Login to your account</p>
        </div>

        <form className="mt-7 space-y-4" onSubmit={handleLogin} noValidate>
          {/* Mobile */}
          <div>
            <div className={inputWrap(errors.mobile)}>
              <Phone size={18} className="text-[#8A8178] shrink-0" />
              <input
                type="tel"
                inputMode="numeric"
                placeholder="Mobile Number"
                maxLength={11}
                autoComplete="tel"
                className="flex-1 bg-transparent text-[15px] text-gray-800 placeholder:text-gray-400 focus:outline-none"
                value={mobile}
                onChange={(e) => {
                  setMobile(e.target.value);
                  setErrors((prev) => ({ ...prev, mobile: "", api: "" }));
                }}
              />
            </div>
            {errors.mobile && <p className="text-red-500 text-xs mt-1.5 ml-1">{errors.mobile}</p>}
          </div>

          {/* Password */}
          <div>
            <div className={inputWrap(errors.password)}>
              <Lock size={18} className="text-[#8A8178] shrink-0" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                autoComplete="current-password"
                className="flex-1 bg-transparent text-[15px] text-gray-800 placeholder:text-gray-400 focus:outline-none"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((prev) => ({ ...prev, password: "", api: "" }));
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="text-[#8A8178] hover:text-[#F26A1B] transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <p className="text-red-500 text-xs mt-1.5 ml-1">{errors.password}</p>}
          </div>

          {/* Forgot password */}
          <div className="text-right -mt-1">
            <Link to="/forgot-password" className="text-sm font-semibold text-[#F26A1B] hover:underline">
              Forgot Password?
            </Link>
          </div>

          {/* API error */}
          {errors.api && (
            <p className="text-red-500 text-center text-sm bg-red-50 border border-red-100 rounded-lg py-2 px-3">
              {errors.api}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-12 bg-[#F26A1B] hover:bg-[#e05f14] active:scale-[0.99] text-white font-semibold rounded-xl transition-all"
          >
            Login
          </button>
        </form>

        {/* Google login — Firebase সেট করা থাকলেই দেখাবে */}
        {googleEnabled && (
          <>
            {/* Divider */}
            <div className="flex items-center gap-4 my-6">
              <hr className="flex-1 border-[#F3E6DA]" />
              <span className="text-xs font-semibold text-[#8A8178] tracking-widest">OR</span>
              <hr className="flex-1 border-[#F3E6DA]" />
            </div>

            {/* Google */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-12 flex items-center justify-center gap-3 rounded-xl border border-[#F3E6DA] bg-white hover:border-[#F26A1B] hover:shadow-md transition-all"
            >
              <FcGoogle size={22} />
              <span className="font-semibold text-[#1B1B1B] text-[15px]">Continue with Google</span>
            </button>
          </>
        )}

        <p className="text-center text-sm text-[#8A8178] mt-6">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-[#F26A1B] font-semibold hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
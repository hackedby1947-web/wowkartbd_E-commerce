import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Phone, Lock, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";
import { useAuth } from "../context/useAuth";

const BRAND = "WowkartBD";

export default function Register() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});

  // ✅ Validation
  const validate = () => {
    const newErrors = {};

    if (!name.trim()) newErrors.name = "Name is required";

    // Mobile validation (BD format)
    const mobileRegex = /^01[3-9]\d{8}$/;
    if (!mobile) newErrors.mobile = "Mobile number is required";
    else if (!mobileRegex.test(mobile)) newErrors.mobile = "Enter valid BD mobile number";

    if (!password) newErrors.password = "Password is required";
    else if (password.length < 6) newErrors.password = "Password must be at least 6 characters";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ✅ Register API
  const handleRegister = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const registerToast = toast.loading("অ্যাকাউন্ট তৈরি হচ্ছে...");

    try {
      const res = await api.post("/api/auth/register", { name, mobile, password });

      if (res.data.accessToken) {
        // অটো-লগইন: কনটেক্সটে ইউজার ও টোকেন সেভ
        login(res.data.user, res.data.accessToken);

        toast.success(`স্বাগতম ${res.data.user.name}! আপনার অ্যাকাউন্ট তৈরি হয়েছে।`, {
          id: registerToast,
          duration: 4000,
        });

        navigate("/");
      } else {
        // টোকেন না এলে লগইন পেজে
        toast.success("অ্যাকাউন্ট তৈরি হয়েছে, এখন লগইন করুন।", { id: registerToast });
        navigate("/login");
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || "রেজিস্ট্রেশন ব্যর্থ হয়েছে";
      toast.error(errorMessage, { id: registerToast });
      setErrors((prev) => ({ ...prev, api: errorMessage }));
    }
  };

  const inputWrap = (hasError) =>
    `flex items-center gap-3 h-12 px-4 rounded-xl border bg-white transition-colors focus-within:border-[#F26A1B] ${
      hasError ? "border-red-400" : "border-[#F3E6DA]"
    }`;

  const inputClass = "flex-1 bg-transparent text-[15px] text-gray-800 placeholder:text-gray-400 focus:outline-none";

  return (
    <div className="min-h-[75vh] flex items-center justify-center bg-[#FBF4EC] px-4 py-10 md:py-16 font-nova">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#F3E6DA] shadow-xl shadow-orange-100/60 p-6 sm:p-8">
        {/* Brand + heading */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="" className="h-10 w-10 object-contain" />
            <span className="text-[26px] font-extrabold tracking-tight text-[#1B1B1B] leading-none">{BRAND}</span>
          </div>
          <h2 className="mt-6 text-[24px] font-bold text-[#1B1B1B] leading-none">Create Account</h2>
          <span className="block h-[3px] w-12 bg-[#F26A1B] mt-2.5 rounded-full" />
          <p className="mt-3 text-sm text-[#8A8178]">Join us today!</p>
        </div>

        <form className="mt-7 space-y-4" onSubmit={handleRegister} noValidate>
          {/* Name */}
          <div>
            <div className={inputWrap(errors.name)}>
              <User size={18} className="text-[#8A8178] shrink-0" />
              <input
                type="text"
                placeholder="Full Name"
                autoComplete="name"
                className={inputClass}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setErrors((prev) => ({ ...prev, name: "", api: "" }));
                }}
              />
            </div>
            {errors.name && <p className="text-red-500 text-xs mt-1.5 ml-1">{errors.name}</p>}
          </div>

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
                className={inputClass}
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
                placeholder="Password (কমপক্ষে ৬ অক্ষর)"
                autoComplete="new-password"
                className={inputClass}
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
            Register
          </button>
        </form>

        <p className="text-center text-sm text-[#8A8178] mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-[#F26A1B] font-semibold hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}
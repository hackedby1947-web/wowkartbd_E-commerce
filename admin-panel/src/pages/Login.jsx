import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, Eye, EyeOff, ShieldCheck, ArrowRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

import api from '../api';

const AdminLogin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

 const handleLogin = async (e) => {
  e.preventDefault();
  setLoading(true);
  try {
    const res = await api.post('/api/admin/login', 
      { email, password }, 
//  {withCredentials: true}
      
      
    );

    if (res.data.success) {
      toast.success("Welcome back, Admin!");
      // JWT token localStorage এ save করতে পারো
      localStorage.setItem("token", res.data.token);
      navigate('/');
    }
  } catch (error) {
    toast.error(error.response?.data?.message || "Login failed! Please check credentials.");
  } finally {
    setLoading(false);
  }
};
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] relative overflow-hidden font-sans">
      
      {/* Background Decorative Elements */}
      <div className="absolute top-[-10%] left-[-5%] w-100 h-100 bg-indigo-100 rounded-full blur-[120px] opacity-60"></div>
      <div className="absolute bottom-[-10%] right-[-5%] w-100 h-100 bg-purple-100 rounded-full blur-[120px] opacity-60"></div>

      <div className="w-full max-w-112.5 p-4 relative z-10">
        <div className="bg-white/80 backdrop-blur-2xl rounded-[48px] shadow-2xl shadow-indigo-100 border border-white p-8 md:p-12">
          
          {/* Logo/Icon Section */}
          <div className="flex flex-col items-center mb-10">
            <div className="w-20 h-20 bg-linear-to-tr from-indigo-600 to-violet-600 rounded-[28px] flex items-center justify-center shadow-xl shadow-indigo-200 mb-6 rotate-3 hover:rotate-0 transition-transform duration-500">
              <ShieldCheck size={40} className="text-white" />
            </div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">WowkartBD</h1>
            <p className="text-sm font-bold text-gray-400 uppercase tracking-[3px] mt-1">Admin Portal</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase ml-2 tracking-widest">Official Email</label>
              <div className="relative group">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors">
                  <Mail size={20} />
                </div>
                <input 
                  type="email" 
                  required
                  placeholder="admin@royalsaree.com"
                  className="w-full pl-14 pr-6 py-4 bg-gray-50 border-2 border-transparent rounded-3xl focus:bg-white focus:border-indigo-500/20 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-medium text-gray-700"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="text-xs font-black text-gray-400 uppercase ml-2 tracking-widest">Access Key</label>
              <div className="relative group">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors">
                  <Lock size={20} />
                </div>
                <input 
                  type={showPassword ? "text" : "password"} 
                  required
                  placeholder="••••••••"
                  className="w-full pl-14 pr-14 py-4 bg-gray-50 border-2 border-transparent rounded-3xl focus:bg-white focus:border-indigo-500/20 focus:ring-4 focus:ring-indigo-500/5 outline-none transition-all font-medium text-gray-700"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-indigo-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {/* Forgot Password */}
            <div className="flex justify-end px-2">
              <button type="button" className="text-xs font-bold text-indigo-600 hover:text-indigo-700 underline-offset-4 hover:underline">
                Recovery Access?
              </button>
            </div>

            {/* Login Button */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gray-900 hover:bg-indigo-600 text-white font-black py-5 rounded-3xl shadow-xl shadow-gray-200 hover:shadow-indigo-200 transition-all active:scale-[0.98] flex items-center justify-center gap-3 group"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={24} />
              ) : (
                <>
                  Secure Access 
                  <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          {/* Footer Note */}
          <p className="mt-10 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-relaxed">
            Authorized Personnel Only <br />
            © 2026 RoyalCarti Digital Systems
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;
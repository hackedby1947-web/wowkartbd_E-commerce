import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wallet, Rocket, Clock, Sparkles } from 'lucide-react';

const Analytics = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6 bg-[#F8FAFC]">
      <div className="max-w-2xl w-full text-center relative">
        
        {/* Background Decorative Elements */}
        <div className="absolute -top-20 -left-20 w-64 h-64 bg-indigo-100 rounded-full blur-[100px] opacity-60 animate-pulse"></div>
        <div className="absolute -bottom-20 -right-20 w-64 h-64 bg-purple-100 rounded-full blur-[100px] opacity-60 animate-pulse delay-700"></div>

        {/* Floating Icons Animation */}
        <div className="relative mb-12 flex justify-center">
          <div className="relative w-32 h-32 bg-white rounded-[40px] shadow-2xl shadow-indigo-100 flex items-center justify-center rotate-6 hover:rotate-0 transition-transform duration-500 group">
             <div className="absolute -top-4 -right-4 bg-amber-400 p-3 rounded-2xl text-white shadow-lg animate-bounce">
                <Sparkles size={24} />
             </div>
             <Wallet size={56} className="text-indigo-600 group-hover:scale-110 transition-transform" />
          </div>
        </div>

        {/* Text Content */}
        <div className="relative z-10">
          <span className="px-4 py-1.5 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-[3px] rounded-full border border-indigo-100">
            Feature Under Construction
          </span>
          
          <h1 className="text-5xl md:text-6xl font-black text-gray-900 mt-6 mb-4 tracking-tighter">
            Analytics <span className="text-transparent bg-clip-text bg-linear-to-r from-indigo-600 to-purple-600">Coming Soon</span>
          </h1>
          
          <p className="text-gray-500 font-medium text-lg max-w-md mx-auto leading-relaxed mb-10">
            We're building a powerful financial dashboard to track your revenue, expenses, and payouts. Stay tuned for the ultimate experience!
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => navigate(-1)} // এক ধাপ পিছনে যাওয়ার জন্য
              className="group flex items-center gap-3 px-8 py-4 bg-white border border-gray-100 shadow-xl shadow-indigo-100/50 rounded-3xl text-gray-700 font-black text-sm hover:bg-gray-50 active:scale-95 transition-all"
            >
              <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
              Go Back
            </button>

            <button 
              className="flex items-center gap-3 px-8 py-4 bg-gray-900 text-white rounded-3xl shadow-xl shadow-gray-200 font-black text-sm hover:bg-indigo-600 active:scale-95 transition-all group"
            >
              <Rocket size={18} className="group-hover:-translate-y-1 transition-transform" />
              Notify Me
            </button>
          </div>
        </div>

        {/* Footer Progress Minimal */}
        <div className="mt-16 flex flex-col items-center gap-3">
            <div className="flex items-center gap-2 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                <Clock size={12} /> Estimated Launch: Q3 2026
            </div>
            <div className="w-48 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="w-[65%] h-full bg-linear-to-r from-indigo-500 to-purple-500 rounded-full"></div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
import React, { useState } from 'react';
import { 
  User, Lock, Bell, Globe, Camera, Save, 
  ShieldCheck, Mail, Phone, Moon, Sun, ArrowLeft 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const Settings = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const navigate = useNavigate();

  // 🔐 Password change
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState(null); // { type: 'ok' | 'error', text }

  const handlePasswordChange = async () => {
    if (pwSaving) return;
    setPwMsg(null);

    if (!pw.current || !pw.next || !pw.confirm) {
      return setPwMsg({ type: 'error', text: 'তিনটি ঘরই পূরণ করুন' });
    }
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/\d/.test(pw.next)) {
      return setPwMsg({ type: 'error', text: 'নতুন password কমপক্ষে ৮ অক্ষরের, অক্ষর ও সংখ্যা দুটোই থাকতে হবে' });
    }
    if (pw.next !== pw.confirm) {
      return setPwMsg({ type: 'error', text: 'নতুন password দুটো মিলছে না' });
    }

    setPwSaving(true);
    try {
      const res = await api.put('/api/admin/change-password', {
        currentPassword: pw.current,
        newPassword: pw.next,
      });
      // নতুন token — এই device এ login থাকবে, অন্য সব device থেকে logout
      if (res.data?.token) localStorage.setItem('token', res.data.token);
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg({ type: 'ok', text: 'Password বদলানো হয়েছে ✓ অন্য সব device থেকে logout হয়ে গেছে।' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.response?.data?.message || 'Password বদলানো যায়নি' });
    } finally {
      setPwSaving(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: <User size={18} /> },
    { id: 'security', label: 'Security', icon: <Lock size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
  ];

  return (
    <div className="p-4 md:p-8 bg-[#F8FAFC] min-h-screen font-sans">
      <div className="max-w-5xl mx-auto">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="p-3 bg-white rounded-2xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-all text-gray-500"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">System Settings</h1>
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest mt-1">Manage your workspace & security</p>
            </div>
          </div>
          <button className="flex items-center gap-2 px-6 py-3.5 bg-gray-900 text-white rounded-2xl font-black text-sm shadow-xl shadow-gray-200 hover:bg-indigo-600 transition-all active:scale-95 group">
            <Save size={18} className="group-hover:rotate-12 transition-transform" />
            Save Changes
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Sidebar Tabs */}
          <div className="lg:col-span-4 space-y-2">
            <div className="bg-white p-3 rounded-4xl shadow-sm border border-gray-100 space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl font-black text-sm transition-all ${
                    activeTab === tab.id 
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' 
                    : 'text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Status Card */}
            <div className="bg-linear-to-br from-indigo-600 to-violet-700 p-6 rounded-4xl shadow-xl text-white relative overflow-hidden group">
              <div className="relative z-10">
                <ShieldCheck size={32} className="mb-4 opacity-80" />
                <p className="text-xs font-bold uppercase tracking-widest opacity-70">Security Status</p>
                <h4 className="text-xl font-black mt-1">Maximum Protected</h4>
                <div className="mt-6 flex items-center gap-2 bg-white/20 w-fit px-3 py-1 rounded-full text-[10px] font-black uppercase">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
                  System Secure
                </div>
              </div>
              <Globe size={120} className="absolute -bottom-10 -right-10 text-white/10 group-hover:rotate-12 transition-transform duration-700" />
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-8">
            <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 md:p-10">
                
                {activeTab === 'profile' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                    {/* Avatar Section */}
                    <div className="flex flex-col md:flex-row items-center gap-6 pb-8 border-b border-gray-50">
                      <div className="relative group">
                        <img 
                          src="https://ui-avatars.com/api/?name=Kamrul+Islam+Asim&background=4F46E5&color=fff&bold=true&size=128" 
                          className="w-28 h-28 rounded-[36px] object-cover border-4 border-gray-50 shadow-lg"
                          alt="Admin"
                        />
                        <button className="absolute -bottom-2 -right-2 p-3 bg-white rounded-2xl shadow-xl border border-gray-100 text-indigo-600 hover:scale-110 transition-transform">
                          <Camera size={18} />
                        </button>
                      </div>
                      <div className="text-center md:text-left">
                        <h3 className="text-xl font-black text-gray-900">Personal Information</h3>
                        <p className="text-sm font-medium text-gray-400">Update your photo and personal details.</p>
                      </div>
                    </div>

                    {/* Form Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Full Name</label>
                        <input type="text" defaultValue="Kamrul Islam Asim" className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Official Email</label>
                        <div className="relative">
                          <Mail size={16} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="email" defaultValue="admin@wowkartbd.com" className="w-full pl-12 pr-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Phone Number</label>
                        <div className="relative">
                          <Phone size={16} className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" />
                          <input type="text" defaultValue="+8801304895262" className="w-full pl-12 pr-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Admin Role</label>
                        <input type="text" value="Super Admin" disabled className="w-full px-5 py-4 bg-indigo-50/50 border-none rounded-2xl font-black text-indigo-600 cursor-not-allowed" />
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'security' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                    <h3 className="text-xl font-black text-gray-900">Password & Security</h3>
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Current Password</label>
                        <input type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} placeholder="••••••••" className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">New Password</label>
                          <input type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="Minimum 8 characters" className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Confirm Password</label>
                          <input type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && handlePasswordChange()} placeholder="Re-type new password" className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 outline-none font-bold text-gray-700 transition-all" />
                        </div>
                      </div>

                      {pwMsg && (
                        <p className={`text-sm font-bold px-4 py-3 rounded-2xl ${pwMsg.type === 'ok' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'}`}>
                          {pwMsg.text}
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={handlePasswordChange}
                        disabled={pwSaving}
                        className="px-6 py-3.5 bg-indigo-600 text-white rounded-2xl text-sm font-black hover:bg-indigo-700 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {pwSaving ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                    
                    <div className="p-6 bg-rose-50 rounded-[28px] border border-rose-100 flex items-start gap-4 mt-10">
                      <div className="p-3 bg-white rounded-2xl text-rose-500 shadow-sm">
                        <ShieldCheck size={24} />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-rose-900 tracking-tight">Two-Factor Authentication</h4>
                        <p className="text-xs font-bold text-rose-600/70 mt-1">Add an extra layer of security to your admin account.</p>
                        <button className="mt-4 px-5 py-2.5 bg-rose-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-600 transition-all">Enable 2FA</button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                  <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
                    <h3 className="text-xl font-black text-gray-900">Email Notifications</h3>
                    <div className="space-y-4">
                      {[
                        { title: 'New Order Alerts', desc: 'Get notified when someone places a new order.' },
                        { title: 'Customer Messages', desc: 'Instant email when a customer sends an inquiry.' },
                        { title: 'System Updates', desc: 'Receive info about server maintenance and updates.' }
                      ].map((item, i) => (
                        <div key={i} className="flex items-center justify-between p-5 bg-gray-50 rounded-3xl border border-transparent hover:border-gray-100 transition-all">
                          <div>
                            <h4 className="text-sm font-black text-gray-800">{item.title}</h4>
                            <p className="text-[11px] font-medium text-gray-400">{item.desc}</p>
                          </div>
                          <div className="relative inline-block w-12 h-6 bg-indigo-600 rounded-full cursor-pointer p-1">
                            <div className="w-4 h-4 bg-white rounded-full ml-auto shadow-sm"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Settings;
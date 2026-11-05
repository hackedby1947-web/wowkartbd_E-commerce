import { Search, Bell, ChevronDown,  LogOut, User, ShieldCheck  } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Topbar = () => {
const [open, setOpen] = useState(false);

const navigate = useNavigate();

const handleLogout = () => {
  localStorage.removeItem("token");
  // toast.success("Logged out successfully");
  navigate("/login");
};

  return (

<div className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-4 md:px-8 sticky top-0 z-20">

  {/* Left Section */}
  <div className="flex items-center gap-3 flex-1">

    {/* Mobile Menu Button */}
 

    {/* Search Bar */}
   <div className="relative w-full md:max-w-md flex justify-center md:justify-start">
  <span className="absolute inset-y-0 md:left-3 left-11 flex items-center text-gray-400">
    <Search size={18} />
  </span>

  <input
    type="text"
    placeholder="Search"
    className="w-[80%] md:w-full bg-white border border-gray-200 rounded-xl py-2 pl-10 pr-4 focus:outline-none  transition-all text-sm placeholder:text-gray-400"
  />
</div>

  </div>

  {/* Right Section */}

<div className="flex items-center gap-3 md:gap-5">

  {/* Notification - Glass Effect */}
  <button className="relative p-2.5 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 rounded-2xl transition-all duration-300 group">
    <Bell size={22} className="group-active:scale-90 transition-transform" />
    <span className="absolute top-2.5 right-2.5 w-2.5 h-2.5 bg-rose-500 border-2 border-white rounded-full animate-pulse"></span>
  </button>

  {/* User Profile Wrapper */}
  <div className="relative">
    {/* Profile Trigger Card */}
    <div 
      className={`flex items-center gap-3 cursor-pointer p-1.5 pr-3 rounded-[20px] transition-all duration-300 group ${open ? 'bg-indigo-50/80 shadow-sm' : 'hover:bg-gray-50'}`}
      onClick={() => setOpen(!open)}
    >
      <div className="relative">
        <img
          src="https://ui-avatars.com/api/?name=Md+Robiul+Islam&background=4F46E5&color=fff&bold=true"
          alt="User"
          className="w-10 h-10 rounded-2xl object-cover border-2 border-white shadow-sm transition-transform group-hover:scale-105"
        />
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white rounded-full shadow-sm"></div>
      </div>

      <div className="hidden md:flex flex-col">
        <h4 className="text-sm font-black text-slate-800 leading-tight flex items-center gap-1.5">
          Kamrul Islam Asim
          <ChevronDown size={14} className={`text-gray-400 transition-transform duration-300 ${open ? 'rotate-180 text-indigo-500' : ''}`} />
        </h4>
        <p className="text-[10px] font-black text-indigo-500/70 uppercase tracking-widest">
          Store Owner
        </p>
      </div>
    </div>

    {/* Dropdown Menu - Ultra Premium */}
    {open && (
      <div className="absolute top-15 right-0 w-56 bg-white rounded-[28px] shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-gray-100 py-3 z-50 animate-in fade-in zoom-in-95 slide-in-from-top-4 duration-300 origin-top-right">
        
        {/* Header inside dropdown */}
        <div className="px-5 py-3 mb-2 border-b border-gray-50">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Status</p>
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-600">
            <ShieldCheck size={14} /> Official Admin
          </div>
        </div>

        {/* Menu Items */}
        <div className="px-2 space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-2xl transition-all group">
            <div className="p-2 bg-gray-50 group-hover:bg-white rounded-xl transition-colors">
              <User size={16} />
            </div>
            Profile Details
          </button>

          <div className="h-px bg-gray-50 my-2 mx-4"></div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-black text-rose-500 hover:bg-rose-50 rounded-2xl transition-all group"
          >
            <div className="p-2 bg-rose-50 group-hover:bg-white rounded-xl transition-colors">
              <LogOut size={16} />
            </div>
            Sign Out
          </button>
        </div>

        {/* Footer info */}
        <p className="mt-2 text-center text-[9px] font-bold text-gray-300 uppercase tracking-tighter">
          RoyalCarti v2.0.4
        </p>
      </div>
    )}
  </div>

</div>

</div>
  );
};

export default Topbar;
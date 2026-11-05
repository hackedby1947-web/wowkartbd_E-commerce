import { useState, useEffect, useRef } from "react";
import { createAdminSocket } from "../socket/socket";
import { useNavigate , useLocation } from "react-router-dom";


import { 
  Home, ShoppingCart, Package, Users, FileText, 
  Landmark, BarChart2, Megaphone, Tag, Store, 
  Smartphone, ShoppingBag, Settings, ChevronDown, PanelLeftClose, 
  User, Tickets, Truck,
  MessageCircleCheck, Star, TicketPercent, PackageX, ShoppingBasket, LineChart, ArrowUpDown, PlugZap
} from 'lucide-react';
import api from "../api";

const Sidebar = ({ sidebarOpen, setSidebarOpen, }) => {
      const navigate = useNavigate();
      const location = useLocation();
      const [pendingCount, setPendingCount] = useState(0);
      const socketRef = useRef(null);

const fetchPendingOrders = async () => {
  try {

    const res = await api.get(
      "/api/orders?status=pending"
    );

    setPendingCount(res.data.length); // pending order count

  } catch (error) {
    console.error("Pending orders load error:", error);
  }
};

useEffect(() => {

  const loadStats = async () => {
    await fetchPendingOrders();
  };

  loadStats();

}, []);

useEffect(() => {

  

  socketRef.current = createAdminSocket();

  socketRef.current.on("new-order", () => {
    fetchPendingOrders();
  });

  socketRef.current.on("order-updated", () => {
    fetchPendingOrders();
  });

  return () => {
    socketRef.current.disconnect();
  };

}, []);

  const mainMenus = [
    { name: 'Home', icon: Home, key: 'home' },
    { name: 'Orders', icon: ShoppingCart, key: 'orders', badge: pendingCount },
    { name: 'Products', icon: Package, key: 'products' },
    { name: 'Product সাজান', icon: ArrowUpDown, key: 'productorder' },
    { name: 'Customers', icon: Users, key: 'customers' },
    { name: 'Stock Request', icon: FileText, key: 'stockrequest' },
    { name: 'Low Stock', icon: PackageX, key: 'lowstock' },
    { name: 'Abandoned Cart', icon: ShoppingBasket, key: 'abandoned' },
    { name: 'Sales Report', icon: LineChart, key: 'reports' },
    { name: 'Reviews', icon: Star, key: 'reviews' },
    { name: 'Coupons', icon: TicketPercent, key: 'coupons' },
    { name: 'Finances', icon: Landmark, key: 'finances' },
    // { name: 'Analytics Visitor', icon: BarChart2, key: 'analytics' },
    { name: 'Marketing', icon: Megaphone, key: 'marketing', hasSubmenu: true },
    { name: 'Total Users', icon: User, key: 'totalusers' },
  ];

  const salesChannels = [
    { name: 'Customers Messages', icon: MessageCircleCheck, key: 'messages' },
    { name: 'Tickets', icon: Tickets, key: 'tickets' },
    { name: 'Banners', icon: Smartphone, key: 'banners' },
    { name: 'Delivery Fee', icon: Truck, key: 'deliveryfee' },
    // { name: 'Shop', icon: ShoppingBag, key: 'shop' },
    { name: 'API Settings', icon: PlugZap, key: 'integrations' },

  ];




  return (
    <>
    <div className={`
        fixed inset-y-0 left-0 z-50 w-64 bg-white border-r transform transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:relative md:translate-x-0
      `}>
<div className="w-64 h-screen bg-[#F3F4F6] border-r border-gray-200 flex flex-col p-4 font-sans overflow-y-auto scrollbar-hide">
{/* <div className="w-64 h-screen bg-[#F3F4F6] border-r border-gray-200 flex flex-col p-4 font-sans overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"> */}
        {/* <div className="w-64 h-screen bg-[#F3F4F6] border-r border-gray-200 flex flex-col p-4 font-sans "> */}
          {/* Logo Section */}
          <div className="flex items-center justify-between mb-6 px-2">
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white rotate-45"></div>
              </div>
              <span className="font-bold text-lg text-slate-800 flex items-center gap-1">
                WowkartBD <ChevronDown size={14} className="mt-1 text-gray-500" />
              </span>
            </div>
            <PanelLeftClose size={18} className="text-gray-400 cursor-pointer hover:text-gray-600" />
          </div>

          {/* Main Section */}
          <div className="mb-6">
            <p className="text-[11px] font-bold text-gray-400 mb-3 px-3 uppercase tracking-wider">Main</p>
            <nav className="space-y-1">
              {mainMenus.map((item) => (
                <div
                  key={item.key}
onClick={() => {

  const path = item.key === "home" ? "/" : `/${item.key}`;

  navigate(path);

  if (window.innerWidth < 768) setSidebarOpen(false);

}}             className={`flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 group cursor-pointer ${
      location.pathname === (item.key === "home" ? "/" : `/${item.key}`)                      ? 'bg-white shadow-sm text-slate-900 font-semibold'
                      : 'text-gray-500 hover:bg-gray-200/50 hover:text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon size={18} className="group-hover:scale-110 transition-transform" />
                    <span className="text-[14px]">{item.name}</span>
                  </div>
                  {item.badge && (
                    <span className="bg-[#FF4D4D] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                  {item.hasSubmenu && <ChevronDown size={14} className="text-gray-400" />}
                </div>
              ))}
            </nav>
          </div>

          {/* Sales Channels Section */}
          <div className="flex-1">
            <p className="text-[11px] font-bold text-gray-400 mb-3 px-3 uppercase tracking-wider">Sales Channels</p>
            <nav className="space-y-1">
              {salesChannels.map((item) => (
                <div
                  key={item.key}
 onClick={() => {

  const path = item.key === "home" ? "/" : `/${item.key}`;

  navigate(path);

  if (window.innerWidth < 768) setSidebarOpen(false);

}}                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-all cursor-pointer ${
                    location.pathname === (item.key === "home" ? "/" : `/${item.key}`) 
                      ? 'bg-white shadow-sm text-slate-900 font-semibold'
                      : 'text-gray-500 hover:bg-gray-200/50'
                  }`}
                >
                  <item.icon size={18} />
                  <span className="text-[14px]">{item.name}</span>
                </div>
              ))}
            </nav>
          </div>

          {/* Settings at Bottom */}
     {/* <div className="pt-4 mt-auto border-t border-gray-200">
            <div
            //   onClick={() => setActiveContent('settings')}
              onClick={() => {
             setActiveContent('settings');
            if (window.innerWidth < 768) setSidebarOpen(false);
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all ${
                activeContent === 'settings'
                  ? 'bg-white shadow-sm text-slate-900 font-semibold'
                  : 'text-gray-500 hover:bg-gray-200/50'
              }`}
            >
              <Settings size={18} />
              <span className="text-[14px]">Settings</span>
            </div>
          </div> */}
<div className="pt-4 mt-auto border-t border-gray-200">

  <div
    onClick={() => {

      navigate("/settings");

      if (window.innerWidth < 768) setSidebarOpen(false);

    }}
    className={`flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-all ${
      location.pathname === "/settings"
        ? 'bg-white shadow-sm text-slate-900 font-semibold'
        : 'text-gray-500 hover:bg-gray-200/50'
    }`}
  >

    <Settings size={18} />
    <span className="text-[14px]">Settings</span>

  </div>

</div>

        </div>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 md:hidden"
          onClick={() => setSidebarOpen(false)}
        ></div>
      )}
    </>
  );
};

export default Sidebar;





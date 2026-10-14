import { TrendingUp, Users, ShoppingBag, ArrowUpRight, ArrowDownRight, MoreVertical } from 'lucide-react';
import { TbCurrencyTaka } from "react-icons/tb"; // Tabler Icons থেকে টাকার আইকন
import RevenueChart from '../components/RevenueChart';
import { useState, useEffect } from "react";
import api from '../api';
const Dashboard = () => {

const [stats, setStats] = useState({
  totalRevenue: 0,
  totalSales: 0,
  totalProfit: 0,
  successRate: 0, 
});

const [successRate, setSuccessRate] = useState(0);


useEffect(() => {

  const fetchStats = async () => {
    try {

      const res = await api.get(
        "/api/dashboard/stats"
      );
      
      setStats(res.data);
      setSuccessRate(res.data.successRate);

    } catch (error) {
      console.error("Dashboard stats error:", error);
    }
  };

  fetchStats();

}, []);



const mainStats = [
  {
    label: "Total Revenue",
    value: `৳${stats.totalRevenue}`,
    trend: "+12.5%",
    isUp: true,
    icon: <TbCurrencyTaka size={20} />,
    color: "bg-indigo-500"
  },
  {
    label: "Total Sales",
    value: stats.totalSales,
    trend: "+8.2%",
    isUp: true,
    icon: <ShoppingBag size={20} />,
    color: "bg-emerald-500"
  },
{
  label: "Total Profit",
  value: `৳${stats.totalProfit}`,
  trend: "-2.4%",
  isUp: false,
  icon: <Users size={20} />,
  color: "bg-blue-500"
},
    {
    label: "Order Success Rate",       // ⭐ label
    value: `${successRate}%`,          // ⭐ value with %
    trend: "+4.1%",
    isUp: true,
    icon: <TrendingUp size={20} />,
    color: "bg-purple-500"
  }
];



  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard Overview</h1>
          <p className="text-gray-500 font-medium mt-1">Welcome back, Rayan! Here's what's happening today.</p>
        </div>
        <div className="hidden md:block">
          <span className="text-sm font-bold text-gray-400">Last updated: 12 March, 2026</span>
        </div>
      </div>

      {/* Ultra Premium Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mainStats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] transition-all duration-300 group">
            <div className="flex justify-between items-center mb-4">
              <div className={`${stat.color} p-3 rounded-2xl text-white shadow-lg shadow-current/20`}>
                {stat.icon}
              </div>
              <div className={`flex items-center gap-1 text-xs font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}>
                {stat.isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {stat.trend}
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
              <h2 className="text-3xl font-black text-slate-800 mt-1">{stat.value}</h2>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid: Chart & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Placeholder for Revenue Chart (Left side 2/3) */}
        <div className="lg:col-span-2 bg-white p-8 rounded-4xl border border-gray-100 shadow-sm min-h-100 relative overflow-hidden">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-bold text-slate-800">Revenue Analytics</h3>
              <p className="text-sm text-gray-400 font-medium">Monthly earnings performance</p>
            </div>
            <select className="bg-gray-50 border-none text-sm font-bold text-gray-600 rounded-xl px-4 py-2 focus:ring-0 cursor-pointer">
              <option>Last 6 Months</option>
              <option>Last Year</option>
            </select>
          </div>
          
          {/* Visual Placeholder for Chart */}
          <div className="w-full h-64 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center">
           
                <RevenueChart/>
          </div>
        </div>

        {/* Recent Transactions (Right side 1/3) */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-slate-800">Top Activities</h3>
            <button className="text-gray-400 hover:text-indigo-600 transition-colors"><MoreVertical size={20} /></button>
          </div>

          <div className="space-y-6">
            {[
              { user: 'Dianne Russell', action: 'Purchased AirPods Pro', time: '2m ago', amount: '+$240', img: 'https://i.pravatar.cc/150?u=1' },
              { user: 'Guy Hawkins', action: 'New membership', time: '15m ago', amount: '+$50', img: 'https://i.pravatar.cc/150?u=2' },
              { user: 'Kristin Watson', action: 'Refund processed', time: '1h ago', amount: '-$120', img: 'https://i.pravatar.cc/150?u=3' },
              { user: 'Jane Cooper', action: 'Purchased iPhone 15', time: '3h ago', amount: '+$999', img: 'https://i.pravatar.cc/150?u=4' },
            ].map((activity, i) => (
              <div key={i} className="flex items-center justify-between group cursor-pointer">
                <div className="flex items-center gap-4">
                  <img src={activity.img} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-transparent group-hover:ring-indigo-100 transition-all" alt="" />
                  <div>
                    <p className="text-sm font-bold text-slate-800">{activity.user}</p>
                    <p className="text-xs text-gray-400 font-medium">{activity.action}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${activity.amount.startsWith('+') ? 'text-emerald-500' : 'text-slate-700'}`}>{activity.amount}</p>
                  <p className="text-[10px] text-gray-300 font-bold uppercase">{activity.time}</p>
                </div>
              </div>
            ))}
          </div>

          <button className="w-full mt-8 py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-sm rounded-2xl transition-all">
            View All Activity
          </button>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
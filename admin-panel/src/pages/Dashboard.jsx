import { TrendingUp, Users, ShoppingBag, ArrowUpRight, ArrowDownRight, RefreshCw, Phone, Crown } from 'lucide-react';
import { TbCurrencyTaka } from "react-icons/tb"; // Tabler Icons থেকে টাকার আইকন
import RevenueChart from '../components/RevenueChart';
import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import api from '../api';
import { createAdminSocket } from '../socket/socket';

const tk = (n) => `৳${Math.round(Number(n || 0)).toLocaleString('en-IN')}`;

// কত আগে
const ago = (d) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(d).getTime()) / 60000));
  if (m < 1) return 'এইমাত্র';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
};

// নামের প্রথম অক্ষর দিয়ে avatar (ছবির বদলে)
const AVATAR_COLORS = ['bg-indigo-100 text-indigo-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700', 'bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700'];
const initials = (name = '') => name.replace(/^(md|mst)\.?\s+/i, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

const STATUS = {
  pending: { text: 'Pending', cls: 'text-amber-500' },
  processing: { text: 'Confirmed', cls: 'text-indigo-500' },
  shipped: { text: 'Shipped', cls: 'text-sky-500' },
  delivered: { text: 'Delivered', cls: 'text-emerald-500' },
  cancelled: { text: 'Cancelled', cls: 'text-red-400' },
  returned: { text: 'Returned', cls: 'text-red-400' },
};

// login token থেকে admin এর নাম (email এর আগের অংশ)
const adminName = () => {
  try {
    const payload = JSON.parse(atob(localStorage.getItem('token').split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return String(payload.email || '').split('@')[0] || 'Admin';
  } catch {
    return 'Admin';
  }
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [months, setMonths] = useState(6);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('customers'); // customers | recent

  const load = useCallback(async (m = months) => {
    try {
      const res = await api.get('/api/dashboard/overview', { params: { months: m } });
      setData(res.data);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    load(months);
  }, [months, load]);

  // 🔴 Live: নতুন order বা status বদলালে নিজে থেকে update (একসাথে অনেক এলে ২ সেকেন্ডে একবার)
  const timer = useRef(null);
  useEffect(() => {
    const socket = createAdminSocket();
    const refresh = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => load(), 2000);
    };
    socket.on('new-order', refresh);
    socket.on('order-updated', refresh);
    return () => {
      clearTimeout(timer.current);
      socket.off('new-order', refresh);
      socket.off('order-updated', refresh);
      socket.disconnect();
    };
  }, [load]);

  const t = data?.totals || { revenue: 0, sales: 0, profit: 0, successRate: 0 };
  const tr = data?.trends || {};

  // trend: শতাংশ (null = আগের ৩০ দিনে কিছু ছিল না)
  const trendOf = (v, unit = '%') =>
    v === null || v === undefined ? { text: 'নতুন', isUp: true } : { text: `${v > 0 ? '+' : ''}${v}${unit}`, isUp: v >= 0 };

  const mainStats = [
    {
      label: "Total Revenue",
      value: tk(t.revenue),
      ...trendOf(tr.revenue),
      sub: `গত ৩০ দিন: ${tk(data?.last30?.revenue)}`,
      icon: <TbCurrencyTaka size={20} />,
      color: "bg-indigo-500"
    },
    {
      label: "Total Sales",
      value: t.sales,
      ...trendOf(tr.sales),
      sub: `আজ ${data?.today?.orders || 0}টা নতুন order · ${data?.pending || 0}টা pending`,
      icon: <ShoppingBag size={20} />,
      color: "bg-emerald-500"
    },
    {
      label: "Total Profit",
      value: tk(t.profit),
      ...trendOf(tr.profit),
      sub: `গত ৩০ দিন: ${tk(data?.last30?.profit)}`,
      icon: <Users size={20} />,
      color: "bg-blue-500"
    },
    {
      label: "Order Success Rate",
      value: `${t.successRate}%`,
      ...trendOf(tr.successRate, ' pt'),
      sub: 'Delivered ÷ (Delivered + Cancel + Return)',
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
          <p className="text-gray-500 font-medium mt-1">Welcome back, {adminName()}! Here's what's happening today.</p>
        </div>
        <div className="hidden md:flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="text-sm font-bold text-gray-400">
            Live · Last updated: {data ? new Date(data.updatedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—'}
          </span>
          <button onClick={() => load()} title="Refresh" className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50">
            <RefreshCw size={15} />
          </button>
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
              <div
                title="গত ৩০ দিন বনাম তার আগের ৩০ দিন"
                className={`flex items-center gap-1 text-xs font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}
              >
                {stat.isUp ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {stat.text}
              </div>
            </div>
            <div>
              <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">{stat.label}</p>
              <h2 className={`text-3xl font-black text-slate-800 mt-1 ${loading ? 'animate-pulse text-slate-300' : ''}`}>{stat.value}</h2>
              <p className="text-[11px] font-semibold text-gray-400 mt-1.5">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Grid: Chart & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Revenue Chart (Left side 2/3) */}
        <div className="lg:col-span-2 bg-white p-8 rounded-4xl border border-gray-100 shadow-sm min-h-100 relative overflow-hidden">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h3 className="text-xl font-bold text-slate-800">Revenue Analytics</h3>
              <p className="text-sm text-gray-400 font-medium flex items-center gap-3">
                Monthly earnings performance
                <span className="flex items-center gap-1 text-xs"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />আয়</span>
                <span className="flex items-center gap-1 text-xs"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />লাভ</span>
              </p>
            </div>
            <select
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
              className="bg-gray-50 border-none text-sm font-bold text-gray-600 rounded-xl px-4 py-2 focus:ring-0 cursor-pointer"
            >
              <option value={6}>Last 6 Months</option>
              <option value={12}>Last Year</option>
            </select>
          </div>

          <div className="w-full rounded-2xl">
            <RevenueChart data={data?.series || []} />
          </div>
        </div>

        {/* Top Customers / Recent Orders (Right side 1/3) */}
        <div className="bg-white p-8 rounded-4xl border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-slate-800">Top Activities</h3>
            <div className="flex bg-gray-50 rounded-xl p-1 text-xs font-bold">
              <button
                onClick={() => setTab('customers')}
                className={`px-2.5 py-1 rounded-lg ${tab === 'customers' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400'}`}
              >
                Top Customers
              </button>
              <button
                onClick={() => setTab('recent')}
                className={`px-2.5 py-1 rounded-lg ${tab === 'recent' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-400'}`}
              >
                Recent
              </button>
            </div>
          </div>

          <div className="space-y-6">
            {tab === 'customers' &&
              (data?.topCustomers || []).map((c, i) => (
                <div key={c.phone} className="flex items-center justify-between group cursor-pointer" onClick={() => (window.location.href = `tel:${c.phone}`)} title={`Call ${c.phone}`}>
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`relative w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 ring-2 ring-transparent group-hover:ring-indigo-100 transition-all ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                      {initials(c.name)}
                      {i === 0 && <Crown size={14} className="absolute -top-2 -right-1.5 text-amber-400 fill-amber-300" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{c.name || 'Customer'}</p>
                      <p className="text-xs text-gray-400 font-medium truncate">
                        {c.orders}টা order · {c.delivered} delivered{c.returned ? ` · ${c.returned} return` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <p className="text-sm font-bold text-emerald-500">{tk(c.spent)}</p>
                    <p className="text-[10px] text-gray-300 font-bold uppercase flex items-center justify-end gap-1">
                      <Phone size={9} /> {ago(c.lastOrderAt)}
                    </p>
                  </div>
                </div>
              ))}

            {tab === 'recent' &&
              (data?.recent || []).map((o) => (
                <div key={o.id} className="flex items-center justify-between group cursor-pointer" onClick={() => navigate('/orders')}>
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 bg-slate-100 text-slate-600 ring-2 ring-transparent group-hover:ring-indigo-100 transition-all">
                      {initials(o.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{o.name}</p>
                      <p className="text-xs text-gray-400 font-medium truncate">{o.title}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-2">
                    <p className="text-sm font-bold text-slate-700">{tk(o.amount)}</p>
                    <p className={`text-[10px] font-bold uppercase ${STATUS[o.status]?.cls || 'text-gray-300'}`}>
                      {STATUS[o.status]?.text || o.status} · {ago(o.createdAt)}
                    </p>
                  </div>
                </div>
              ))}

            {!loading && tab === 'customers' && !data?.topCustomers?.length && (
              <p className="text-sm text-gray-400">এখনো কোনো customer নেই</p>
            )}
            {!loading && tab === 'recent' && !data?.recent?.length && (
              <p className="text-sm text-gray-400">এখনো কোনো order নেই</p>
            )}
          </div>

          <button
            onClick={() => navigate(tab === 'customers' ? '/customers' : '/orders')}
            className="w-full mt-8 py-3 bg-slate-50 hover:bg-slate-100 text-slate-500 font-bold text-sm rounded-2xl transition-all"
          >
            {tab === 'customers' ? 'View All Customers' : 'View All Orders'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;

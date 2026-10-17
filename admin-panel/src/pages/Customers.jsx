import { useState, useEffect, useRef  } from "react";
import { createAdminSocket } from "../socket/socket";
// import axios from "axios";
import { Download, Plus, TrendingUp, TrendingDown, MoreVerticalIcon, Search, ListFilter, LayoutGrid, List, } from 'lucide-react';
import GoodCustomers from "../components/customers/GoodCustomers";
import FakeCustomers from "../components/customers/FakeCustomers";
import api from "../api";



const Customers = () => {


const [activeTab, setActiveTab] = useState("Good Customers");
const [searchTerm, setSearchTerm] = useState('');
const [orderStats, setOrderStats] = useState([]);
const socketRef = useRef(null);

const fetchStats = async () => {
  try {

    const res = await api.get("/api/customers");

    const customers = res.data.customers;

    let total = customers.length;
    let normal = 0;
    let repeat = 0;
    let fake = 0;

    customers.forEach(c => {

      if (c.tag === "Fake") fake++;
      else if (c.tag === "Repeat" || c.tag === "VIP") repeat++;
      else normal++;

    });

    setOrderStats([
      { label: "TOTAL Customers", value: total },
      { label: "Normal Customers", value: normal },
      { label: "Repeat Customers", value: repeat },
      { label: "Fake Customers", value: fake },
    ]);

  } catch (error) {
    console.error("Stats load error:", error);
  }
};

useEffect(() => {

  const loadStats = async () => {
    await fetchStats();
  };

  loadStats();

}, []);


useEffect(() => {


  // socketRef.current = io("http://localhost:5000");
  socketRef.current = createAdminSocket();


  socketRef.current.on("new-order", () => {
    fetchStats();
  });

  socketRef.current.on("order-updated", () => {
    fetchStats();
  });

  return () => {
    socketRef.current.disconnect();
  };

}, []);



  const getStatusStyle = (status) => {
    switch (status) {
      case 'Good LCustomers': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Fake Cusromers': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      default: return 'bg-gray-50 text-gray-500';
    }
  };

 

  return (
    <div className="space-y-8">
      {/* Header Section */}



      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customers List
        
          </h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage your customer orders efficiently </p>
        </div>
       
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {orderStats.map((stat, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 tracking-widest mb-3">{stat.label}</p>
            <h2 className="text-2xl font-bold text-slate-800">{stat.value}</h2>
            <div className={`flex items-center gap-1 mt-2 text-[11px] font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}>
              {stat.isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {stat.trend} <span className="text-gray-400 font-medium ml-1">vs last month</span>
            </div>
          </div>
        ))}
      </div>

      {/* Orders Table Area */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {/* Table Controls: Search, Filter, Tabs */}
<div className="flex flex-col lg:flex-row justify-between items-center gap-4 mb-6">
  
  {/* Left Side: Search and Filter */}
  <div className="flex items-center gap-3 w-full lg:w-auto">
    {/* Search Input */}
    <div className="relative flex-1 md:w-80">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
      <input 
        type="text" 
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="Search by product name or ID" 
        className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all"
      />
    </div>

    {/* Filter Button */}
    <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-all shadow-sm">
      <ListFilter size={18} />
      <span>Filter</span>
    </button>

    {/* View Toggles (Grid/List) */}
    <div className="flex bg-gray-100/50  p-1 rounded-xl border border-gray-200">
      <button className="p-1.5 text-gray-400 hover:text-gray-600 transition-all">
        <LayoutGrid size={18} />
      </button>
      <button className="p-1.5 bg-white shadow-sm text-indigo-600 rounded-lg transition-all">
        <List size={18} />
      </button>
    </div>
  </div>

  {/* Right Side: Status Tabs */}

  <div className="flex items-center gap-1 bg-gray-100/50 p-1.5 rounded-[14px] border border-gray-100 w-full lg:w-auto overflow-x-auto no-scrollbar">

  {['Good Customers', 'Fake Customers'].map((tab) => (
    
    <button
      key={tab}
      onClick={() => setActiveTab(tab)}
      className={`px-5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap
        ${activeTab === tab
          ? 'bg-white shadow-sm text-slate-800'
          : 'text-gray-500 hover:text-slate-700'
        }`}
    >
      {tab}

    </button>
    

  ))}

</div>

{/* Tab Content */}

  
</div>
<div>

  {activeTab === "Good Customers" && (<GoodCustomers searchTerm={searchTerm} getStatusStyle={getStatusStyle}/>)}

  {activeTab === "Fake Customers" &&( <FakeCustomers searchTerm={searchTerm} getStatusStyle={getStatusStyle}/>)}
 
</div>

      </div>
    </div>
  );
};

export default Customers;
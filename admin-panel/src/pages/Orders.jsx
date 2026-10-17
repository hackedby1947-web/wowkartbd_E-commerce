import { useState, useEffect, useRef  } from "react";
import { createAdminSocket } from "../socket/socket";
import { Download, Plus, TrendingUp, TrendingDown, MoreVerticalIcon, Search, ListFilter, LayoutGrid, List, } from 'lucide-react';
import AllOrders from "../components/orders/AllOrders";
import NewOrders from "../components/orders/NewOrders";
import Processing from "../components/orders/Processing";
import ShippedOrders from "../components/orders/ShippedOrders";
import DeliveredOrders from "../components/orders/DeliveredOrders";
import CancelledOrders from "../components/orders/CancelledOrders";
import api from "../api";



const Orders = () => {


const [activeTab, setActiveTab] = useState("All Orders");
const [searchTerm, setSearchTerm] = useState('');
const [orderStats, setOrderStats] = useState([]);
const socketRef = useRef(null);
const [successRate, setSuccessRate] = useState(0);
// useEffect(() => {

//   const fetchStats = async () => {
//     try {

//       const res = await axios.get("http://localhost:5000/api/orders/stats");

//       setOrderStats([
//         {
//           label: "TOTAL ORDERS",
//           value: res.data.totalOrders
//         },
//         {
//           label: "PENDING",
//           value: res.data.pending
//         },
//         {
//           label: "DELIVERED",
//           value: res.data.delivered
//         },
//         {
//           label: "CANCELED",
//           value: res.data.cancelled
//         }
//       ]);

//     } catch (error) {
//       console.error("Stats load error:", error);
//     }
//   };

//   fetchStats();

// }, []);

const fetchStats = async () => {
  try {

    const res = await api.get("/api/orders/stats");
        console.log("Dashboard Stats API:", res.data); // 👈 এটা add করুন

        setSuccessRate(res.data.successRate);


    setOrderStats([
      { label: "TOTAL ORDERS", value: res.data.totalOrders },
      { label: "PENDING", value: res.data.pending },
      { label: "CONFIRMED", value: res.data.confirmed ?? 0, trend: `${res.data.confirmationRate ?? 0}% of orders`, isUp: true },
      { label: "DELIVERED", value: res.data.delivered, trend: `${res.data.deliveryRate ?? 0}% delivery rate`, isUp: true },
      { label: "CANCELED", value: res.data.cancelled },
      { label: "RETURNED", value: res.data.returned ?? 0 },
      // { label: "SUCCESS RATE", value: res.data.successRate + "%" } // new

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
      case 'AllOrders': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Delivered': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Pending': return 'bg-orange-50 text-orange-500 border-orange-100';
      case 'Processing': return 'bg-blue-50 text-blue-500 border-blue-100';
      case 'Shipped': return 'bg-purple-50 text-purple-500 border-purple-100';
      case 'Canceled': return 'bg-red-50 text-red-500 border-red-100';
      default: return 'bg-gray-50 text-gray-500';
    }
  };

 

  return (
    <div className="space-y-8">
      {/* Header Section */}



      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Orders
            <span className="px-3 py-1 text-sm font-semibold bg-emerald-50 text-emerald-600 rounded-lg">
    Success Rate: {successRate}%
  </span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">Track and manage your customer orders efficiently </p>
        </div>
        <div className="flex items-center gap-3 ml-auto">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 shadow-sm transition-all">
            <Download size={18} /> Export
          </button>
          <button className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 shadow-md shadow-indigo-200 transition-all">
            <Plus size={18} /> New Order
          </button>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {orderStats.map((stat, idx) => (
          <div key={idx} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
            <p className="text-[10px] font-bold text-gray-400 tracking-widest mb-3">{stat.label}</p>
            <h2 className="text-2xl font-bold text-slate-800">{stat.value}</h2>
            <div className={`flex items-center gap-1 mt-2 text-[11px] font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}>
              {stat.isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {stat.trend || "—"}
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

  {['All Orders', 'New Orders', 'Processing', 'Shipped', 'Delivered', 'Cancelled', 'Returned'].map((tab) => (
    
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

  {activeTab === "All Orders" && (<AllOrders searchTerm={searchTerm} getStatusStyle={getStatusStyle}/>)}

  {activeTab === "New Orders" &&( <NewOrders searchTerm={searchTerm} getStatusStyle={getStatusStyle}/>)}
  {activeTab === "Processing" && (<Processing searchTerm={searchTerm} getStatusStyle={getStatusStyle} />)}

    {activeTab === "Shipped" && (<ShippedOrders />)}
  {activeTab === "Delivered" && (<DeliveredOrders />)}
  {activeTab === "Cancelled" && (<CancelledOrders key="cancelled" searchTerm={searchTerm} status="cancelled" />)}
  {activeTab === "Returned" && (<CancelledOrders key="returned" searchTerm={searchTerm} status="returned" />)}
</div>

      </div>
    </div>
  );
};

export default Orders;
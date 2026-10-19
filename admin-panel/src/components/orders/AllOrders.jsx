

import React, { useState, useEffect, useRef } from "react"; // useEffect add korun
import { createAdminSocket } from "../../socket/socket";
import { MoreVerticalIcon, Truck, Calendar, MapPin, Hash, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api";
import CustomerRiskBadge from "./CustomerRiskBadge";
import MetaTrackingInfo from "./MetaTrackingInfo";
import { printInvoices } from "../../utils/printInvoice";

const AllOrders = ({ searchTerm,  }) => {
  const [openMenu, setOpenMenu] = useState(null);
  const [openRow, setOpenRow] = useState(null);
  const dropdownRef = useRef(null);
  
  // 1. Static array soriye empty state rakhun
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filteredOrders, setFilteredOrders] = useState([]);
  const socketRef = useRef(null);
  // 2. API theke data anar logic

useEffect(() => {
  const getOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get("/api/orders");
      setOrders(response.data);
    } catch (error) {
  if (import.meta.env.MODE === "development") {
    console.error("Data load error:", error);
  }

  toast.error(error.response?.data?.message || "Failed to load orders");
} finally {
      setLoading(false);
    }
  };

  getOrders();


}, []);

// useEffect(() => {
//   // সকেট কানেকশন তৈরি
//   socketRef.current = io(import.meta.env.VITE_API_URL, {
//     transports: ["websocket"],
//     reconnection: true
//   });

//   socketRef.current.on("connect", () => {
//     console.log("🟢 Socket Connected:", socketRef.current.id);
//   });

//   // নতুন অর্ডারের জন্য
//   socketRef.current.on("new-order", (order) => {
//     setOrders(prev => {
//       const updated = [order, ...prev];
//       // সরাসরি স্টেট থেকে আপডেট করা ভালো
//       return updated;
//     });
//     toast.success("New Order Received!");
//   });



//   // স্টেডফাস্ট বা স্ট্যাটাস আপডেটের জন্য
//   socketRef.current.on("order-updated", (updatedOrder) => {
//     console.log("🔄 Order Updated via Webhook:", updatedOrder._id);

//     setOrders(prev => {
//       // ম্যাপ করে নির্দিষ্ট অর্ডারটি খুঁজে আপডেট করা
//       const updatedList = prev.map(o =>
//         o._id === updatedOrder._id ? updatedOrder : o
//       );
      
//       // যেহেতু আপনার সার্চের জন্য আলাদা useEffect(searchTerm, orders) আছে, 
//       // তাই এখানে শুধু orders আপডেট করলেই filteredOrders অটো আপডেট হবে।
//       return updatedList;
//     });

//     // আপডেট নোটিফিকেশন (ঐচ্ছিক)
//     toast.success(`Order #${updatedOrder._id.slice(-6)} is now ${updatedOrder.status}`, {
//       icon: '✅'
//     });
//   });

//   return () => {
//     if (socketRef.current) socketRef.current.disconnect();
//   };
// }, []);

// useEffect(() => {

//   socketRef.current = io(import.meta.env.VITE_API_URL, {
//     transports: ["websocket"],
//     reconnection: true
//   });

//   socketRef.current.on("connect", () => {
//     console.log("🟢 Socket Connected:", socketRef.current.id);
//   });

//   socketRef.current.on("new-order", (order) => {

//     // console.log("📦 New order received");

//     setOrders(prev => {
//       const updated = [order, ...prev];
//       setFilteredOrders(updated);
//       return updated;
//     });

//   });

//   socketRef.current.on("order-updated", (updatedOrder) => {

//     console.log("🔄 Order updated");

//     setOrders(prev => {
//       const updated = prev.map(o =>
//         o._id === updatedOrder._id ? updatedOrder : o
//       );
//       setFilteredOrders(updated);
//       return updated;
//     });

//   });

//   return () => {
//     socketRef.current.disconnect();
//   };

// }, []);

useEffect(() => {
  // সকেট কানেকশন তৈরি
  socketRef.current = createAdminSocket({
    transports: ["websocket"],
    reconnection: true
  });

  socketRef.current.on("connect", () => {
    console.log("🟢 Socket Connected:", socketRef.current.id);
  });

  // নতুন অর্ডারের জন্য
  socketRef.current.on("new-order", (order) => {
    setOrders(prev => {
      // ডুপ্লিকেট অর্ডার রোধ করতে চেক (ঐচ্ছিক কিন্তু নিরাপদ)
      if (prev.find(o => o._id === order._id)) return prev;
      return [order, ...prev];
    });
    toast.success("New Order Received!");
  });

  // স্টেডফাস্ট বা স্ট্যাটাস আপডেটের জন্য
  socketRef.current.on("order-updated", (updatedOrder) => {
    console.log("🔄 Order Updated:", updatedOrder._id, "Status:", updatedOrder.status);

    setOrders(prev => {
      // ১. ডাটা টাইপ এরর এড়াতে String এ কনভার্ট করে চেক করা ভালো
      const updatedList = prev.map(o =>
        String(o._id) === String(updatedOrder._id) ? updatedOrder : o
      );
      return updatedList;
    });

    // ২. আগের টোস্টগুলো সরিয়ে নতুন স্ট্যাটাস দেখানো (যাতে স্ক্রিন ভরে না যায়)
    toast.dismiss(); 
    toast.success(`Order #${updatedOrder._id.slice(-6).toUpperCase()} is now ${updatedOrder.status}`, {
      icon: '✅',
      duration: 4000
    });
  });

  return () => {
    if (socketRef.current) socketRef.current.disconnect();
  };
  // ৩. Dependency array তে empty রাখা মানে শুধু একবার রান করবে। 
  // যদি আপনার VITE_API_URL পরিবর্তন হওয়ার সম্ভাবনা না থাকে তবে এটি ঠিক আছে।
}, []);

useEffect(() => {
  // যদি ডাটা লোড না হয়ে থাকে বা খালি হয়
  if (!orders || orders.length === 0) {
    setFilteredOrders([]);
    return;
  }
  
  // যদি searchTerm খালি হয়, সব অর্ডার দেখান
  if (!searchTerm || searchTerm.trim() === '') {
    setFilteredOrders(orders);
    return;
  }
  

  try {
    const term = searchTerm.toLowerCase().trim();
    
    const filtered = orders.filter(order => {
      // Safe checking - যদি order undefined হয়
      if (!order) return false;
      
      // order.id চেক করুন (যদি _id হয় তাহলে _id ব্যবহার করুন)
      const orderId = order._id ? order._id.toLowerCase() : '';
      const orderIdMatch = orderId.includes(term);
      
      // customer name চেক করুন (deliveryInfo.fullName থেকে)
      const customerName = order.deliveryInfo?.fullName ? 
        order.deliveryInfo.fullName.toLowerCase() : '';
      const customerMatch = customerName.includes(term);
      
      // phone number চেক করুন
      const phoneNumber = order.deliveryInfo?.phoneNumber ? 
        order.deliveryInfo.phoneNumber.toLowerCase() : '';
      const phoneMatch = phoneNumber.includes(term);


      // ৪. Consignment ID চেক (এটি যেহেতু নাম্বার হতে পারে, তাই String এ কনভার্ট করা হয়েছে)
      const consignmentId = order.consignment_id ? String(order.consignment_id).toLowerCase() : '';
      const consignmentMatch = consignmentId.includes(term);

      // ৫. Tracking Code চেক
      const trackingCode = order.tracking_code ? String(order.tracking_code).toLowerCase() : '';
      const trackingMatch = trackingCode.includes(term);
      
      // যে কোন একটা ম্যাচ করলে true return
      return orderIdMatch || customerMatch || phoneMatch || consignmentMatch || trackingMatch;
    });
    
    setFilteredOrders(filtered);
  } catch (error) {
    console.error("Search error:", error);
    setFilteredOrders(orders); // error হলে সব অর্ডার দেখান
  }
}, [searchTerm, orders]);


// const updateOrderStatus = async (orderId, status) => {
//   try {
//     await axios.put(`http://localhost:5000/api/orders/${orderId}/status`, {
//       status: status,
//     });

//     // pending page থেকে remove
//     setOrders((prevOrders) =>
//       prevOrders.filter((order) => order._id !== orderId)
//     );

//     setOpenMenu(null);

//   } catch (error) {
//     console.error("Status update failed:", error);
//   }
// };

const updateOrderStatus = async (orderId, status) => {

  try {

    await api.put(`/api/orders/${orderId}/status`, {
      status
    });

    setOpenMenu(null);

  } catch (error) {
  // Dev mode এ console দেখাও
  if (import.meta.env.MODE === "development") {
    console.error("Status update failed:", error);
  }

  // User-friendly message দেখাও
  toast.error(error.response?.data?.message || "Status update failed");
}

};

const handleCancelOrder = (orderId) => {
  updateOrderStatus(orderId, "cancelled");
};

useEffect(() => {
  const handleClickOutside = (event) => {
    if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
      setOpenMenu(null);
    }
  };

  document.addEventListener("mousedown", handleClickOutside);

  return () => {
    document.removeEventListener("mousedown", handleClickOutside);
  };
}, []);


  // 3. Loading thakle ekti spinner dekhabe
  if (loading) {
    return (
      <div className="flex flex-col items-center pt-32 h-screen bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600 mb-2" size={40} />
        <p className="text-slate-500 font-bold">Orders Loading...</p>
      </div>
    );
  }

  // Baki return logic ager motoi thakbe...
const getStatusStyle = (status) => {
  switch (status?.toLowerCase()) {
    case 'pending':
      return "border-gray-300 text-red-400";
    case 'processing':
      return "border-blue-300 text-blue-600 bg-blue-50";
    case 'shipped':
      return "border-purple-300 text-purple-600 bg-purple-50";
    case 'delivered':
      return "border-green-300 text-green-600 bg-green-50";
    case 'cancelled':
      return "border-red-300 text-red-600 bg-red-50";
    case 'returned':
      return "border-amber-300 text-amber-700 bg-amber-50";
    default: 
      return "border-gray-300 text-gray-600 bg-gray-50";
  }
};


const sendToSteadfast = async (orderId) => {
      setOpenMenu(null);

  // ১. ক্লিক করার সাথে সাথে টোস্ট লোডার শুরু হবে
  const loadingId = toast.loading("Sending to Steadfast...");
  
  try {
    // ২. স্টেডফাস্টে ডাটা পাঠানোর রিকোয়েস্ট
    const res = await api.post(`/api/orders/send-to-steadfast/${orderId}`);

    if (res.data.tracking_code) {
      // ৩. সফল হলে সাকসেস টোস্ট
      toast.success("Order sent to Steadfast!", { id: loadingId });

      // ৪. স্ট্যাটাস আপডেট করা (এটি কল করলে সকেটের মাধ্যমে বাটনটি অটো চলে যাবে)
      await updateOrderStatus(orderId, "processing");
      
      // ৫. মেনু ক্লোজ করা
    }
  } catch (error) {
    // এরর হলে এরর টোস্ট দেখানো
    const errorMsg = error.response?.data?.message || "Failed to connect!";
    toast.error(errorMsg, { id: loadingId });
    console.error("Steadfast Error:", error);
  }
};

// const sendToSteadfast = async (orderId) => {
  
//   try {
//     const res = await api.post(`/api/orders/send-to-steadfast/${orderId}`);
//     alert("Success: " + res.data.tracking_code);
//   } catch (error) {
//     alert("Error: " + error.response?.data?.message);
//   } finally {
//     setLoading(false); // লোডিং শেষ
//   }
// };

  return (
    // Full page scroll container
    <div className="h-screen w-full overflow-auto bg-gray-50 p-4">
      
      {/* Horizontal scrollable table wrapper */}
      <div className="overflow-x-auto min-w-full">

        <table className="w-full text-left border-collapse min-w-200">
          <thead className="sticky top-0 bg-gray-50 z-10">
            <tr className="border-b border-gray-200 text-[13px] text-gray-400 font-medium">
              <th className="py-4 px-6">#</th>
              <th className="py-4 px-6">Order ID</th>
              <th className="py-4 px-6">Customer</th>
              <th className="py-4 px-6">Date</th>
              <th className="py-4 px-6">Items</th>
              <th className="py-4 px-6">Total</th>
              <th className="py-4 px-6">Status</th>
              <th className="py-4 px-6 text-right">Action</th>
            </tr>
          </thead>

        <tbody className="divide-y divide-gray-50">
  {filteredOrders.map((order, idx) => (
    <React.Fragment key={order._id}>
      {/* --- Main Row --- */}
      <tr
        className={`group hover:bg-indigo-50/30 transition-all cursor-pointer ${openRow === idx ? 'bg-indigo-50/40' : ''}`}
        onClick={() => setOpenRow(openRow === idx ? null : idx)}
      >
        <td className="py-5 px-6 text-sm font-medium text-slate-400">{idx + 1}</td>
        
        {/* Order ID */}
        <td className="py-5 px-6 text-sm font-bold text-slate-800">
          #{order._id.slice(-8).toUpperCase()}
        </td>

        {/* Customer Info (deliveryInfo object theke asche) */}
        <td className="py-5 px-6">
          <div className="flex flex-col">
            <span className="text-sm font-bold text-slate-700">{order.deliveryInfo?.fullName}</span>
            <span className="text-xs text-slate-500">{order.deliveryInfo?.phoneNumber}</span>
            {/* 🚩 এই নম্বরের আগের order এর হিসাব (fake order চেনার জন্য) */}
            <CustomerRiskBadge phone={order.deliveryInfo?.phoneNumber} />
          </div>
        </td>

        {/* Created Date */}
        <td className="py-5 px-6 text-xs font-medium text-slate-600">
  <div className="flex flex-col">

    <span>
      {new Date(
        order.status === "pending" ? order.createdAt : order.updatedAt
      ).toLocaleDateString("en-GB")}
    </span>

    <span className="text-[11px] ml-1.5 text-gray-400">
      {new Date(
        order.status === "pending" ? order.createdAt : order.updatedAt
      ).toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit"
      })}
    </span>

  </div>
</td>

        {/* Items Count (Array length check) */}
        <td className="py-5 px-6 text-xs font-bold text-slate-600">
          {order.items?.length || 0} Items
        </td>

        {/* Total Amount */}
        <td className="py-5 px-6 text-sm font-black text-indigo-600">
          ৳{order.totalAmount}
        </td>

        {/* Status */}
        <td className="py-5 px-6">
          <span className={`inline-flex items-center  gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${getStatusStyle(order.status)}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
            {order.status}
          </span>
        </td>

        {/* Action Button */}
        <td 
        onClick={(e) => e.stopPropagation()} 
        className="py-5 px-6 text-right relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenu(openMenu === idx ? null : idx);
            }}
            className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white shadow-sm rounded-xl transition-all"
          >
            <MoreVerticalIcon size={18} />
          </button>
            {/* Action Menu */}

{openMenu === idx && (
  <div
  ref={dropdownRef}
  className="absolute right-6 mt-2 w-40 bg-white border border-gray-100 rounded-xl shadow-lg z-20">

    {/* NEW ORDER */}
    {order.status === "pending" && (
      <>
  <button
      onClick={() => sendToSteadfast(order._id)}
      className="w-full text-left px-4 py-2 text-sm font-semibold text-indigo-600 hover:bg-indigo-50"
    >
     Send to Steadfast
    </button>

        {/* Courier ছাড়া শুধু confirm (call করে নিশ্চিত হলে) → Meta তে Purchase যাবে */}
        <button
          onClick={() => updateOrderStatus(order._id, "processing")}
          className="w-full text-left px-4 py-2 text-sm font-semibold text-emerald-600 hover:bg-emerald-50"
        >
          Confirm Order
        </button>

        <button
          onClick={() => handleCancelOrder(order._id)}
          className="w-full text-left px-4 py-2 text-sm font-semibold text-red-500 hover:bg-red-50"
        >
          Cancel
        </button>
      </>
    )}

    {/* PROCESSING */}
    {order.status === "processing" && (
      <>
        <button
          onClick={() => updateOrderStatus(order._id, "shipped")}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Shipped
        </button>

        <button
          onClick={() => handleCancelOrder(order._id)}
          className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
        >
          Cancel
        </button>
      </>
    )}

    {/* SHIPPED */}
    {order.status === "shipped" && (
      <>
        <button
          onClick={() => updateOrderStatus(order._id, "delivered")}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Delivered
        </button>

        <button
          onClick={() => updateOrderStatus(order._id, "returned")}
          className="w-full text-left px-4 py-2 text-sm text-amber-600 hover:bg-amber-50"
        >
          Returned
        </button>

        <button
          onClick={() => handleCancelOrder(order._id)}
          className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
        >
          Cancel
        </button>
      </>
    )}

    {/* CANCELLED */}
    {order.status === "cancelled" && (
      <>
        <button
          onClick={() => updateOrderStatus(order._id, "pending")}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Restart
        </button>
      </>
    )}

    {/* RETURNED */}
    {order.status === "returned" && (
      <p className="px-4 py-2 text-xs text-gray-400 text-center">
        Returned — stock ফেরত দেওয়া হয়েছে
      </p>
    )}

    {/* DELIVERED — customer পরে ফেরত দিলে */}
    {order.status === "delivered" && (
      <button
        onClick={() => updateOrderStatus(order._id, "returned")}
        className="w-full text-left px-4 py-2 text-sm text-amber-600 hover:bg-amber-50"
      >
        Returned
      </button>
    )}

  </div>
)}

        </td>
      </tr>
          {/* Action Menu (Shipped/Cancel) ager motoi thakbe */}


      {/* --- Expandable Row: Detailed View --- */}

      {
  openRow === idx && (
    <tr className="bg-white">
      <td colSpan={8} className="p-2 sm:px-6 sm:py-4">
        <div className="w-full overflow-x-auto">
          <div className="min-w-[320px] w-full bg-slate-50/80 rounded-2xl sm:rounded-3xl p-3 sm:p-6 border border-slate-100 animate-in slide-in-from-top-2 duration-300">
            {/* GRID */}
            <div className="flex flex-col lg:grid lg:grid-cols-2 gap-4 lg:gap-8">
              {/* ================= Ordered Items ================= */}

              <div className="w-full">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3">
                  Ordered Items
                </h4>

                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white p-3 rounded-xl sm:rounded-2xl border border-slate-100 shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.images[0]}
                          alt={item.title}
                          className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl object-cover bg-slate-100"
                        />

                        <div>
                          <p className="text-[13px] sm:text-[16px] font-bold text-slate-800 leading-tight">
                            {item.title}
                          </p>

                          <p className="text-[12px] sm:text-[14px] text-slate-600 font-semibold">
                            Color: {item.selectedColor} | Qty: {item.quantity}
                          </p>
                        </div>
                      </div>

                      {/* price */}
                      <div className="text-[13px] sm:text-sm font-bold text-slate-700 sm:ml-auto">
                        ৳{item.price * item.quantity}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ================= Shipping Address ================= */}

              <div className="w-full bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-100">
                <div className="border-b border-slate-100 pb-2 mb-3">
                  <h4 className="text-[13px] sm:text-[15px] font-extrabold uppercase tracking-widest pb-1 border-b border-gray-300 bg-linear-to-r from-[#0d4cc1] via-[#2e5786] to-[#3b6b91] text-transparent bg-clip-text">
                    Shipping Address
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
                  {[
                    { label: "Name", value: order.deliveryInfo.fullName },
                    { label: "Number", value: order.deliveryInfo.phoneNumber },
                    { label: "Region", value: order.deliveryInfo.region },
                    { label: "City", value: order.deliveryInfo.city },
                    {
                      label: "Building / House No",
                      value: order.deliveryInfo.buildingNo,
                    },
                    { label: "Area", value: order.deliveryInfo.area },
                    {
                      label: "Full Address",
                      value: order.deliveryInfo.address,
                    },
                    { label: "Landmark", value: order.deliveryInfo.landmark },
                    {
                      label: "Delivery Fee",
                      value: `৳${order.deliveryFee}`,
                      highlight: true,
                      border: true,
                    },
                  ].map((field, i) => (
                    <div
                      key={i}
                      className={`space-y-1 ${field.border ? "pt-2 border-t border-slate-300 mt-2 col-span-1 sm:col-span-2" : ""}`}
                    >
                      <p className="text-[10px] font-bold text-slate-500 uppercase">
                        {field.label}
                      </p>

                      <p
                        className={`text-[13px] sm:text-sm ${
                          field.highlight
                            ? "font-black text-emerald-600"
                            : "font-bold text-slate-700"
                        }`}
                      >
                        {field.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => printInvoices(order)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900"
              >
                🧾 Invoice Print
              </button>
            </div>
            <MetaTrackingInfo order={order} />
          </div>
        </div>
      </td>
    </tr>
  )
}


    </React.Fragment>
  ))}
</tbody>
        </table>
      </div>
    </div>
  );
};

export default AllOrders;






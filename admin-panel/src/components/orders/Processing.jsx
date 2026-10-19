
import React, { useState, useEffect } from "react"; // useEffect add korun
import {
  MoreVerticalIcon,
  Truck,
  Calendar,
  MapPin,
  Hash,
  Loader2,
} from "lucide-react";
import api from "../../api";
import { printInvoices } from "../../utils/printInvoice";

const Processing = ({ searchTerm }) => {
  const [openMenu, setOpenMenu] = useState(null);
  const [openRow, setOpenRow] = useState(null);

  // 1. Static array soriye empty state rakhun
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filteredOrders, setFilteredOrders] = useState([]);

  // 2. API theke data anar logic
  useEffect(() => {
    const getOrders = async () => {
      try {
        setLoading(true);
        // Ekhane apnar real API link-ti bosiye din
        const response = await api.get(
          "/api/orders?status=processing",
        );
        setOrders(response.data); // API response array akare thakle setOrders-e bosiye din
      } catch (error) {
        console.error("Data load hote somossya hoyeche:", error);
      } finally {
        setLoading(false);
      }
    };

    getOrders();
  }, []);

  //   useEffect(() => {
  //     const term = searchTerm.toLowerCase();
  //     const filtered = orders.filter(order =>
  //       order.id.toLowerCase().includes(term) ||
  //       order.customer.toLowerCase().includes(term) ||
  //       order.deliveryInfo?.phoneNumber?.toLowerCase().includes(term)
  //     );
  //     setFilteredOrders(filtered);
  //   }, [searchTerm, orders]);
  // Search filter useEffect - আপডেটেড ভার্সন
  useEffect(() => {
    // যদি ডাটা লোড না হয়ে থাকে বা খালি হয়
    if (!orders || orders.length === 0) {
      setFilteredOrders([]);
      return;
    }

    // যদি searchTerm খালি হয়, সব অর্ডার দেখান
    if (!searchTerm || searchTerm.trim() === "") {
      setFilteredOrders(orders);
      return;
    }

    try {
      const term = searchTerm.toLowerCase().trim();

      const filtered = orders.filter((order) => {
        // Safe checking - যদি order undefined হয়
        if (!order) return false;

        // order.id চেক করুন (যদি _id হয় তাহলে _id ব্যবহার করুন)
        const orderId = order._id ? order._id.toLowerCase() : "";
        const orderIdMatch = orderId.includes(term);

        // customer name চেক করুন (deliveryInfo.fullName থেকে)
        const customerName = order.deliveryInfo?.fullName
          ? order.deliveryInfo.fullName.toLowerCase()
          : "";
        const customerMatch = customerName.includes(term);

        // phone number চেক করুন
        const phoneNumber = order.deliveryInfo?.phoneNumber
          ? order.deliveryInfo.phoneNumber.toLowerCase()
          : "";
        const phoneMatch = phoneNumber.includes(term);

        // যে কোন একটা ম্যাচ করলে true return
        return orderIdMatch || customerMatch || phoneMatch;
      });

      setFilteredOrders(filtered);
    } catch (error) {
      console.error("Search error:", error);
      setFilteredOrders(orders); // error হলে সব অর্ডার দেখান
    }
  }, [searchTerm, orders]);

  const updateOrderStatus = async (orderId, status) => {
    try {
      await api.put(`/api/orders/${orderId}/status`, {
        status: status,
      });

      // pending page থেকে remove
      setOrders((prevOrders) =>
        prevOrders.filter((order) => order._id !== orderId),
      );

      setOpenMenu(null);
    } catch (error) {
      console.error("Status update failed:", error);
    }
  };

  const handleCancelOrder = (orderId) => {
    updateOrderStatus(orderId, "cancelled");
  };

  const handleShipOrder = (orderId) => {
    updateOrderStatus(orderId, "shipped");
  };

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
      case "pending":
        return "border-gray-300 text-red-400";
      case "processing":
        return "border-blue-300 text-blue-600 bg-blue-50";
      case "shipped":
        return "border-purple-300 text-purple-600 bg-purple-50";
      case "delivered":
        return "border-green-300 text-green-600 bg-green-50";
      case "cancelled":
        return "border-red-300 text-red-600 bg-red-50";
      default:
        return "border-gray-300 text-gray-600 bg-gray-50";
    }
  };
  return (
    // Full page scroll container
    <div className="h-screen w-full overflow-auto bg-gray-50 p-4">
      {/* 🧾 সব processing order এর invoice একসাথে print (parcel বানানোর সময়) */}
      {filteredOrders.length > 0 && (
        <div className="flex justify-end px-4 pt-4">
          <button
            type="button"
            onClick={() => printInvoices(filteredOrders)}
            className="px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-semibold hover:bg-slate-900"
          >
            🧾 সব Invoice Print ({filteredOrders.length})
          </button>
        </div>
      )}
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
                  className={`group hover:bg-indigo-50/30 transition-all cursor-pointer ${openRow === idx ? "bg-indigo-50/40" : ""}`}
                  onClick={() => setOpenRow(openRow === idx ? null : idx)}
                >
                  <td className="py-5 px-6 text-sm font-medium text-slate-400">
                    {idx + 1}
                  </td>

                  {/* Order ID */}
                  <td className="py-5 px-6 text-sm font-bold text-slate-800">
                    #{order._id.slice(-6).toUpperCase()}
                  </td>

                  {/* Customer Info (deliveryInfo object theke asche) */}
                  <td className="py-5 px-6">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-700">
                        {order.deliveryInfo?.fullName}
                      </span>
                      <span className="text-xs text-slate-500">
                        {order.deliveryInfo?.phoneNumber}
                      </span>
                    </div>
                  </td>

                  {/* Created Date */}
                      <td className="py-5 px-6 text-xs font-medium text-slate-600">
  <div className="flex flex-col">
    <span>
      {new Date(order.updatedAt).toLocaleDateString("en-GB")}
    </span>
    <span className="text-[11px] ml-1.5 text-gray-400">
      {new Date(order.updatedAt).toLocaleTimeString("en-US", {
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
                    <span
                      className={`inline-flex items-center  gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${getStatusStyle(order.status)}`}
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                      {order.status}
                    </span>
                  </td>

                  {/* Action Button */}
                  <td
                    onClick={(e) => e.stopPropagation()}
                    className="py-5 px-6 text-right relative"
                  >
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenMenu(openMenu === idx ? null : idx);
                      }}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white shadow-sm rounded-xl transition-all"
                    >
                      <MoreVerticalIcon size={18} />
                    </button>
                    {openMenu === idx && (
                      <div className="absolute right-6 mt-2 w-32 bg-white border border-gray-100 rounded-xl shadow-lg z-20">
                        <button
                          onClick={() => handleShipOrder(order._id)}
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
                      </div>
                    )}
                  </td>
                </tr>
                {/* Action Menu (Shipped/Cancel) ager motoi thakbe */}

                {/* --- Expandable Row: Detailed View --- */}

                {openRow === idx && (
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
                                          Color: {item.selectedColor} | Qty:{" "}
                                          {item.quantity}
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
                                  {
                                    label: "Name",
                                    value: order.deliveryInfo.fullName,
                                  },
                                  {
                                    label: "Number",
                                    value: order.deliveryInfo.phoneNumber,
                                  },
                                  {
                                    label: "Region",
                                    value: order.deliveryInfo.region,
                                  },
                                  {
                                    label: "City",
                                    value: order.deliveryInfo.city,
                                  },
                                  {
                                    label: "Building / House No",
                                    value: order.deliveryInfo.buildingNo,
                                  },
                                  {
                                    label: "Area",
                                    value: order.deliveryInfo.area,
                                  },
                                  {
                                    label: "Full Address",
                                    value: order.deliveryInfo.address,
                                  },
                                  {
                                    label: "Landmark",
                                    value: order.deliveryInfo.landmark,
                                  },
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
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Processing;




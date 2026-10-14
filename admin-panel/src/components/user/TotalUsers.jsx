

import React, { useEffect, useState, useRef } from 'react';
import { 
  Search, Mail, MapPin, PackageCheck, PackageX, Calendar, 
  Trash2, Ban, X, Eye, MoreVertical, Users, UserCheck, ShieldCheck, Filter,
  Loader2
} from 'lucide-react';
import api from '../../api';

const TotalUsers = () => {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [userAddresses, setUserAddresses] = useState([]);
const [addressLoading, setAddressLoading] = useState(false);
  const [filterStatus, setFilterStatus] = useState("all"); // 'all', 'active', 'blocked'
 
  
  const dropdownRef = useRef(null);


  const fetchUserAddress = async (userId) => {
  try {
    setAddressLoading(true);

    const res = await api.get(
      `/api/admin/address/${userId}`
    );

    const sorted = (res.data.data || []).sort(
      (a, b) => b.isDefault - a.isDefault
    );

    setUserAddresses(sorted);

  } catch (error) {
    if (import.meta.env.MODE === "development") {
      console.error(error);
    }
  } finally {
    setAddressLoading(false);
  }
};

  useEffect(() => {
    fetchUsers();
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/api/auth/total-users');
      setUsers(res.data.users || []);
    } catch (error) { console.error(error); }
    finally { setLoading(false); }
  };

  

  // স্ট্যাটাস কার্ডের জন্য সংখ্যা বের করা
  const stats = {
    total: users.length,
    active: users.filter(u => u.status !== 'blocked').length,
    blocked: users.filter(u => u.status === 'blocked').length
  };

  // সার্চ এবং স্ট্যাটাস অনুযায়ী ফিল্টার লজিক
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === "all" || 
                         (filterStatus === "active" && user.status !== "blocked") ||
                         (filterStatus === "blocked" && user.status === "blocked");
    return matchesSearch && matchesStatus;
  });

  


 if (loading) {
    return (
      <div className="flex flex-col items-center pt-32 h-screen bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
        <p className="text-slate-500 font-bold">Products Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-[#F8FAFC] min-h-screen font-sans text-gray-800">
      <div className="max-w-7xl mx-auto space-y-6">
        
        {/* --- 1. Top Status Cards --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Total Users */}
          <div 
            onClick={() => setFilterStatus("all")}
            className={`cursor-pointer p-6 rounded-4xl border transition-all ${filterStatus === 'all' ? 'bg-white border-indigo-500 shadow-lg shadow-indigo-100 ring-2 ring-indigo-500/10' : 'bg-white border-gray-100 shadow-sm hover:border-indigo-200'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px] mb-1">Total Base</p>
                <h3 className="text-3xl font-black text-gray-900">{stats.total}</h3>
              </div>
              <div className="h-12 w-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
                <Users size={24} />
              </div>
            </div>
          </div>

          {/* Active Users */}
          <div 
            onClick={() => setFilterStatus("active")}
            className={`cursor-pointer p-6 rounded-4xl border transition-all ${filterStatus === 'active' ? 'bg-white border-emerald-500 shadow-lg shadow-emerald-100 ring-2 ring-emerald-500/10' : 'bg-white border-gray-100 shadow-sm hover:border-emerald-200'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px] mb-1">Active Now</p>
                <h3 className="text-3xl font-black text-gray-900">{stats.active}</h3>
              </div>
              <div className="h-12 w-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                <UserCheck size={24} />
              </div>
            </div>
          </div>

          {/* Blocked Users */}
          <div 
            onClick={() => setFilterStatus("blocked")}
            className={`cursor-pointer p-6 rounded-4xl border transition-all ${filterStatus === 'blocked' ? 'bg-white border-red-500 shadow-lg shadow-red-100 ring-2 ring-red-500/10' : 'bg-white border-gray-100 shadow-sm hover:border-red-200'}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-[2px] mb-1">Restricted</p>
                <h3 className="text-3xl font-black text-gray-900">{stats.blocked}</h3>
              </div>
              <div className="h-12 w-12 bg-red-50 rounded-2xl flex items-center justify-center text-red-600">
                <Ban size={24} />
              </div>
            </div>
          </div>
        </div>

        {/* --- 2. Search & List Section --- */}
        <div className="bg-white rounded-[40px] shadow-sm border border-gray-100 overflow-hidden">
          
          {/* Toolbar */}
          <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row justify-between items-center gap-4 bg-white/50 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gray-50 rounded-2xl text-gray-400">
                <Filter size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-gray-800">User List</h2>
                <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-tighter">Showing {filteredUsers.length} Results</p>
              </div>
            </div>
            
            <div className="relative w-full md:w-96 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Search by name or email..."
                className="w-full pl-12 pr-4 py-3.5 bg-gray-50 border-none rounded-[20px] focus:ring-2 focus:ring-indigo-500/20 transition-all text-sm font-medium"
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr  className="bg-gray-50/30">
                  <th className="p-5 pl-8 text-[10px] font-black text-gray-400 uppercase tracking-widest">Customer</th>
                  <th className="p-5 text-[10px] font-black text-gray-400 uppercase tracking-widest">Join Date</th>
                  <th className="p-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Stats</th>
                  <th className="p-5 pr-8 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredUsers.map((user, index) => (
                  <tr 
                    key={user._id} 
                    className="hover:bg-indigo-50/20 transition-all cursor-pointer group"
                    // onClick={() => setSelectedUser(user)}
                    onClick={() => {
  setSelectedUser(user);
  fetchUserAddress(user._id);
}}
                  >
                    <td className="p-5 pl-8">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                          {user.name?.[0] || 'U'}
                        </div>
                        <div>
                          <p className="font-bold text-sm text-gray-900 leading-tight">{user.name}</p>
                          <p className="text-[11px] text-gray-400 font-medium">{user.email || user.mobile}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-5 text-xs font-bold text-gray-500">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-5">
                      <div className="flex justify-center gap-2">
                        <span className="px-2 py-1 bg-green-50 text-green-600 text-[9px] font-black rounded-lg border border-green-100">
                          {user.deliveredOrders || 0} OK
                        </span>
                        <span className="px-2 py-1 bg-red-50 text-red-600 text-[9px] font-black rounded-lg border border-red-100">
                          {user.cancelledOrders || 0} NO
                        </span>
                      </div>
                    </td>
                    <td className="p-5 pr-8 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="relative inline-block" ref={activeDropdown === index ? dropdownRef : null}>
                        <button 
                          onClick={() => setActiveDropdown(activeDropdown === index ? null : index)}
                          className="p-2 hover:bg-white hover:shadow-md rounded-xl transition-all text-gray-400"
                        >
                          <MoreVertical size={18} />
                        </button>
                        {activeDropdown === index && (
                          <div className="absolute right-0 mt-2 w-48 bg-white border border-gray-100 rounded-2xl shadow-xl z-50 py-2">
                            <button className="w-full flex items-center gap-3 px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-50"><ShieldCheck size={14}/> Role</button>
                            <button className="w-full flex items-center gap-3 px-4 py-2 text-xs font-bold text-orange-600 hover:bg-orange-50"><Ban size={14}/> {user.status === 'blocked' ? 'Unblock' : 'Block'}</button>
                            <button className="w-full flex items-center gap-3 px-4 py-2 text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 size={14}/> Delete</button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* --- 3. User Details Modal --- */}
   {selectedUser && (
  <div
    className="fixed inset-0 bg-black/60 backdrop-blur-md z-100 flex items-center justify-center p-4"
    onClick={() => setSelectedUser(null)}
  >
    <div
      className="bg-white w-full max-w-md rounded-[40px] shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => setSelectedUser(null)}
        className="absolute top-6 right-6 p-2 bg-gray-100 rounded-full hover:bg-red-50 hover:text-red-500 transition-all z-20"
      >
        <X size={18} />
      </button>

      <div className="h-24 bg-indigo-600"></div>

      <div className="px-8 pb-10">
        <div className="relative -mt-10 mb-4 inline-block">
          <div className="w-20 h-20 bg-white p-1 rounded-3xl shadow-xl">
            <div className="w-full h-full bg-indigo-100 rounded-2xl flex items-center justify-center text-2xl font-black text-indigo-600">
              {selectedUser.name?.[0]}
            </div>
          </div>
        </div>

        <h3 className="text-xl font-black text-gray-900">
          {selectedUser.name}
        </h3>
        <p className="text-xs font-medium text-gray-400 mb-6">
          {selectedUser.email || selectedUser.mobile}
        </p>

        <div className="space-y-4">
          {/* ✅ ONLY THIS PART UPDATED */}
          <div className="p-4 bg-gray-50 rounded-3xl border border-gray-100">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-2">
              <MapPin size={12} className="text-indigo-500" /> Shipping Address
            </p>

            <p className="text-sm font-bold text-gray-700">
              {addressLoading ? (
                "Loading address..."
              ) : userAddresses.length > 0 ? (
                (() => {
                  const addr =
                    userAddresses.find((a) => a.isDefault) ||
                    userAddresses[0];

                  return `${addr?.house || ""}, ${
                    addr?.upazila?.name || ""
                  }, ${addr?.district?.name || ""}, ${
                    addr?.division?.name || ""
                  }`;
                })()
              ) : (
                "No address provided."
              )}
            </p>
          </div>

          {/* rest unchanged */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-green-50 rounded-3xl border border-green-100 text-center">
              <p className="text-lg font-black text-green-600">
                {selectedUser.deliveredOrders || 0}
              </p>
              <p className="text-[9px] font-black text-green-400 uppercase tracking-tighter">
                Delivered
              </p>
            </div>
            <div className="p-4 bg-red-50 rounded-3xl border border-red-100 text-center">
              <p className="text-lg font-black text-red-600">
                {selectedUser.cancelledOrders || 0}
              </p>
              <p className="text-[9px] font-black text-red-400 uppercase tracking-tighter">
                Cancelled
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
)}
    </div>
  );
};

export default TotalUsers;

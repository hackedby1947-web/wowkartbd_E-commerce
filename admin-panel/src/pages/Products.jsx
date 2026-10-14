
import { useState } from "react";
import AddProductForm from "../components/products/AddProductForm";
import { Download, X, Plus, MoreVertical, TrendingUp, TrendingDown } from 'lucide-react';
import ProductTable from '../components/ProductTable';

const Products = () => {

const [openForm, setOpenForm] = useState(false);

  const stats = [
    { label: 'TOTAL PRODUCTS', value: '1,248', trend: '+4.2%', isUp: true, icon: '📦' },
    { label: 'TOTAL REVENUE', value: '$84,320', trend: '+12.5%', isUp: true, icon: '💰' },
    { label: 'TOTAL ORDERS', value: '142', trend: '-1.4%', isUp: false, icon: '🛒' },
    { label: 'CUSTOMERS', value: '3,240', trend: '+2.1%', isUp: true, icon: '👥' },
  ];

  return (
    <div className="space-y-8 ">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Products</h1>
          <p className="text-sm text-gray-500 mt-1">Manage inventory, pricing and availability across your store</p>
        </div>
        {/* <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all shadow-sm">
            <Download size={18} /> Export
          </button>
          <button className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200">
            <Plus size={18} /> Add product
          </button>
        </div> */}

        <div className="flex items-center gap-3 ml-auto">
  <button className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all shadow-sm">
    <Download size={18} /> Export
  </button>
  <button onClick={() => setOpenForm(true)} className="flex items-center gap-2 px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-200">
    <Plus size={18} /> Add product
  </button>


 

</div>
      </div>

        {openForm && (
  <div className="fixed min-h-full inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
    
    <div className="relative w-full max-w-3xl mx-4">

      {/* Close Button */}
      <button
        onClick={() => setOpenForm(false)}
        className="absolute top-5 right-6 lg:-right-0.5  p-1 rounded-full bg-gray-200 hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
      >
        <X size={20} className="text-red-500 hover:text-red-700 transition-colors" /> 
      </button>

      <AddProductForm setOpen={setOpenForm} />

    </div>

  </div>
)}

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center bg-gray-100 gap-2">
                <span className="text-xs font-bold text-gray-400 tracking-wider uppercase">{stat.label}</span>
              </div>
              <button className="text-gray-400 hover:text-gray-500"><MoreVertical size={16} /></button>
            </div>
            
            <div className="flex flex-col gap-1">
              <h2 className="text-2xl font-bold text-slate-800">{stat.value}</h2>
              <div className="flex items-center justify-between mt-2">
                <div className={`flex items-center gap-1 text-[11px] font-bold ${stat.isUp ? 'text-emerald-500' : 'text-red-500'}`}>
                  {stat.isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                  {stat.trend}
                </div>
                <span className="text-[11px] text-gray-400 font-medium">Last 7 days</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Table Section (Using the ProductTable we built earlier) */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
        <div className="p-1">

           <ProductTable />
        </div>
      </div>
    </div>
  );
};

export default Products;
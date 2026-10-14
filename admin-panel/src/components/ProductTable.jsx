
import { useState } from "react";
import { MoreHorizontal, ListFilter, LayoutGrid, List } from 'lucide-react';
import AllProductsList from './products/AllProductsList';
import PublishedProductsList from './products/PublishedProductsList';
import ArchivedProducts from './products/ArchivedProducts';
import UnpublishProductsList from './products/UnpublishProductsList';



const ProductTable = () => {
const [activeTab, setActiveTab] = useState("All");
// const [searchTerm, setSearchTerm] = useState('');

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Published': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
      case 'Inactive': return 'bg-red-50 text-red-500 border-red-100';
      case 'Out Stock': return 'bg-orange-50 text-orange-500 border-orange-100';
      case 'Draft': return 'bg-gray-50 text-gray-500 border-gray-200';
      default: return 'bg-gray-50 text-gray-500';
    }
  };

  return (
    <div className="w-full">
      {/* Table Header Controls */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <input 
              type="text" 
              placeholder="Search by product name or ID" 
              className="w-full pl-4 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50">
            <ListFilter size={16} /> Filter
          </button>
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button className="p-2 bg-gray-50 text-gray-400 border-r border-gray-200"><LayoutGrid size={16} /></button>
            <button className="p-2 text-indigo-600"><List size={16} /></button>
          </div>
        </div>
        
        <div className="flex items-center gap-1 bg-gray-100/50 p-1 rounded-lg">
          {['All', 'Published', 'Unpublish', 'Archived'].map((tab) => (
            <button key={tab}
      onClick={() => setActiveTab(tab)}
            
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${activeTab === tab ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Actual Table */}
  {activeTab === "All" && (<AllProductsList getStatusStyle={getStatusStyle} />)}
  {activeTab === "Published" && (<PublishedProductsList getStatusStyle={getStatusStyle} />)}
  {activeTab === "Archived" && (<ArchivedProducts getStatusStyle={getStatusStyle} />)}
  {activeTab === "Unpublish" && (<UnpublishProductsList getStatusStyle={getStatusStyle} />)}




    </div>
  );
};

export default ProductTable;
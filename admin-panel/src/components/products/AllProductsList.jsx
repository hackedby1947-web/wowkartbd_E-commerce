
import { useState, useEffect } from "react";
import { MoreHorizontal, Loader2 } from "lucide-react";
import useDropdown from "../../hooks/useDropdown"
import { useNavigate } from "react-router-dom";
import api from "../../api";
import FeatureStar from "./FeatureStar";

const AllProductsList = () => {

const [products, setProducts] = useState([]);
const [selected, setSelected] = useState([]);
const { openId, toggle, dropdownRef } = useDropdown()
const [loading, setLoading] = useState(true);
const LOW_STOCK_LIMIT = 5;

const navigate = useNavigate();


useEffect(() => {

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/products");
      setProducts(res.data);
    } catch (error) {
      console.error("Product load error:", error);
    } finally {

      setLoading(false);

    }
  };

  fetchProducts();

}, []);

const updateProductStatus = async (productId, status) => {
  try {

    const res = await api.patch(
      `/api/products/status/${productId}`,
      { status: status }
    );

    if (res.data.success) {

     setProducts((prev) =>
  prev.filter((p) => p._id !== productId)
);

    }

  } catch (error) {
    console.error("Status update error:", error);
  }
};

const handleSelect = (id) => {
  if (selected.includes(id)) {
    setSelected(selected.filter(item => item !== id));
  } else {
    setSelected([...selected, id]);
  }
};

const handleSelectAll = () => {
  if (selected.length === products.length) {
    setSelected([]);
  } else {
    setSelected(products.map(p => p._id));
  }
};



 if (loading) {
    return (
      <div className="flex flex-col items-center pt-32 h-screen bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600" size={40} />
        <p className="text-slate-500 font-bold">Products Loading...</p>
      </div>
    );
  }



return (

<div className="h-screen w-full overflow-auto bg-gray-50 p-4">

{/* Selected Bar */}

{selected.length > 0 && (

<div className="bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 mb-4 flex items-center justify-between">

<span className="text-sm font-semibold text-indigo-700">
{selected.length} selected
</span>

<button
onClick={() => setSelected([])}
className="text-sm text-gray-500 hover:text-gray-700"
>
Clear
</button>

</div>

)}

<div className="overflow-x-auto min-w-full">

<table className="w-full text-left border-collapse min-w-200">

<thead>

<tr className="border-b border-gray-100 text-[13px] text-gray-400 font-medium">

<th className="py-4 px-4 w-10">
<input
type="checkbox"
checked={selected.length === products.length && products.length > 0}
onChange={handleSelectAll}
className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
/>
</th>

<th className="py-4 px-4">Product Name</th>

<th className="py-4 px-4">ID & Create Date</th>

<th className="py-4 px-4">Price</th>

<th className="py-4 px-4">Stock</th>

<th className="py-4 px-4">Status</th>

<th className="py-4 px-4 text-center">Action</th>

</tr>

</thead>

<tbody className="divide-y divide-gray-50">

{products.map((item) => (


<tr key={item._id} className="hover:bg-gray-50/50 transition-colors group">

<td className="py-4 px-4">

<input
type="checkbox"
checked={selected.includes(item._id)}
onChange={() => handleSelect(item._id)}
className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
/>

</td>

<td className="py-4 px-4">

<div className="flex items-center gap-3">

{/* ⭐ Home এর উপরে দেখানো */}
<FeatureStar
  product={item}
  onChange={(featuredAt) =>
    setProducts((prev) => prev.map((p) => (p._id === item._id ? { ...p, featuredAt } : p)))
  }
/>

<img
src={item.images?.[0]}
alt=""
className="w-10 h-10 rounded-lg object-cover bg-gray-100"
/>

<div>

<p className="text-sm font-bold text-gray-800 leading-none mb-1">
{item.title}
</p>

<p className="text-xs text-gray-400">
{item.category}
</p>

</div>

</div>

</td>

<td className="py-4 px-4 text-xs">

<p className="font-bold text-gray-700">
#{item._id.slice(-5).toUpperCase()}
</p>

<p className="text-gray-400 mt-1">
{new Date(item.createdAt).toLocaleDateString()}
</p>

<span className="text-[11px] text-gray-400">
{new Date(item.createdAt).toLocaleTimeString("en-US", {
hour: "2-digit",
minute: "2-digit"
})}
</span>

</td>

<td className="py-4 px-4 text-xs">

<p className="font-bold text-gray-800">
{item.price}
</p>

<p className="text-gray-400 mt-1">
Cost Price:
<span className="text-gray-600 font-medium ml-1">
{item.costPrice}
</span>
</p>

</td>



<td className="py-4 px-4 text-xs font-bold">
  {item.stock === 0 && (
    <span className="text-red-500">Out of Stock</span>
  )}

  {item.stock > 0 && item.stock <= LOW_STOCK_LIMIT && (
    <span className="text-yellow-500">Low Stock ({item.stock})</span>
  )}

  {item.stock > LOW_STOCK_LIMIT && (
    <span className="text-gray-600">{item.stock}</span>
  )}
</td>

<td className="py-4 px-4">

<span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${(item.status)}`}>

<span className="w-1.5 h-1.5 rounded-full bg-current"></span>

{item.status}

</span>

</td>

{/* dropdwon */}
<td className="py-4 px-4 text-center align-middle relative">

<button
onClick={() => toggle(item._id)}
className="text-gray-400 hover:text-gray-600 group-hover:opacity-100 transition-opacity"
>
<MoreHorizontal size={18} />
</button>

{openId === item._id && (
  <div
    ref={dropdownRef}
    className="absolute right-6 mt-2 w-32 bg-white border border-gray-100 rounded-xl shadow-lg z-20"
  >

    {/* PUBLISHED */}
    {item.status === "published" && (
      <>
        <button
          onClick={() => navigate(`/products/edit/${item._id}`)}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Edit
        </button>

        <button
        onClick={() => updateProductStatus(item._id, "unpublished")}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Unpublish
        </button>

        <button
        onClick={() => updateProductStatus(item._id, "deleted")}
          className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
        >
          Delete
        </button>
      </>
    )}

    {/* UNPUBLISHED */}
    {item.status === "unpublished" && (
      <>
        <button
          onClick={() => navigate(`/products/edit/${item._id}`)}
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Edit
        </button>

        <button
        onClick={() => updateProductStatus(item._id, "published")}

          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Publish
        </button>

        <button
        onClick={() => updateProductStatus(item._id, "deleted")}
          className="w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-red-50"
        >
          Delete
        </button>
      </>
    )}

    {/* DELETED */}
    {item.status === "deleted" && (
      <>
        <button
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Edit
        </button>

        <button
          className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
        >
          Restart
        </button>
        
      </>
    )}

  </div>
)}

</td>

</tr>


))}

</tbody>

</table>

</div>

</div>

);
}


export default AllProductsList;
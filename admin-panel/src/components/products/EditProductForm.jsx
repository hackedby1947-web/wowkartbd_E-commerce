import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../api";
import CategorySelect from "./CategorySelect";
import FreeDeliveryToggle from "./FreeDeliveryToggle";
import VariantEditor, { cleanVariants } from "./VariantEditor";
const EditProductForm = () => {

const { id } = useParams();

const navigate = useNavigate();

const [product,setProduct] = useState({
title:"",
price:"",
costPrice:"",
oldprice:"",
brand:"",
stock:"",
category:"",
description:"",
specifications:[],
colors:[],
images:[],
});



// ✅ নতুন ছবি সাথে সাথে Cloudinary তে upload হয়
// (আগে browser এর অস্থায়ী blob: link save হতো — website এ ছবি ভেঙে যেত)
const [uploading, setUploading] = useState(false);
const handleImageUpload = async (e) => {
  const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
  e.target.value = "";
  const existingImages = product.images || [];
  const remainingSlots = 5 - existingImages.length;

  if (remainingSlots <= 0) {
    alert("Maximum 5 images allowed");
    return;
  }

  setUploading(true);
  try {
    const fd = new FormData();
    files.slice(0, remainingSlots).forEach((f) => fd.append("images", f));
    const res = await api.post("/api/products/upload-images", fd);
    setProduct((prev) => ({ ...prev, images: [...(prev.images || []), ...(res.data.urls || [])] }));
  } catch (err) {
    alert(err.response?.data?.message || "ছবি upload হয়নি");
  } finally {
    setUploading(false);
  }
};

const removeImage = (index) => {

const newImages = [...product.images];

newImages.splice(index,1);

setProduct({
...product,
images:newImages
});

};



const handleColorInput = (value) => {

const colorArray = value
.split(" ")
.filter(c => c.trim() !== "");

setProduct({
...product,
colors: colorArray
});

};

const removeColor = (index) => {

const newColors = [...product.colors];

newColors.splice(index,1);

setProduct({
...product,
colors:newColors
});

};



useEffect(() => {

  const fetchProduct = async () => {
    try {
const res = await api.get(`/api/products/update/${id}`);
      setProduct(prev => ({
        ...prev,
        ...res.data
      }));

    } catch (err) {
      console.log(err);
    }
  };

  if (id) {
    fetchProduct();
  }

}, [id]);

const handleChange = (e) =>{
setProduct({
...product,
[e.target.name]:e.target.value
});
};

const handleSubmit = async (e) => {
  e.preventDefault();

  try {

    // শুধু form এর field পাঠানো (reviews ইত্যাদি না)
    const cleanV = cleanVariants(product.variants || []);
    if ((product.variants || []).length !== cleanV.length) {
      alert("প্রতিটা variant এর নাম আর দাম দিন, না হলে লাইনটা মুছে দিন");
      return;
    }
    const payload = {
      title: product.title,
      price: product.price,
      costPrice: product.costPrice,
      oldprice: product.oldprice === "" ? null : product.oldprice,
      brand: product.brand,
      stock: product.stock,
      category: product.category,
      description: product.description,
      specifications: product.specifications,
      colors: product.colors,
      images: product.images,
      deliveryEnabled: product.deliveryEnabled,
      variants: cleanV,
      variantLabel: product.variantLabel || "Size",
      lowStockThreshold: product.lowStockThreshold === "" || product.lowStockThreshold == null ? null : Number(product.lowStockThreshold),
    };

    const res = await api.put(
      `/api/products/productsupdate/${id}`,
      payload
    );

    console.log(res.data);
    alert("Product updated successfully");
    navigate("/products");

  } catch (error) {

    console.log("FULL ERROR:", error);
    console.log("ERROR DATA:", error.response?.data);
    console.log("STATUS:", error.response?.status);

    alert("Update failed");

  }
};

return(

<div className="max-w-6xl mx-auto my-1 p-10 bg-white shadow-[0_20px_50px_rgba(0,0,0,0.05)] rounded-2xl border border-gray-200">
  
  {/* Top Header */}
  <div className="flex justify-between items-end mb-1 border-b border-gray-100 pb-6">
    <div>
      <h1 className="text-4xl font-black text-gray-900 tracking-tight">Edit Product</h1>
      <p className="text-gray-400 font-medium mt-1">Manage product information & stock status</p>
    </div>
    <div className="bg-indigo-50 px-4 py-2 rounded-full text-indigo-600 text-xs font-bold uppercase tracking-wider">
      Admin Control
    </div>
  </div>

  <form onSubmit={handleSubmit} className="space-y-4">

    {/* MAIN GRID: Inputs & Colors */}
    <section>
      <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-indigo-500 mb-8 flex items-center gap-3">
        <span className="w-8 h-px bg-indigo-200"></span> Basic Information
      </h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-4">
        
        {/* Input Fields Loop */}
        {[
          { label: "Product Title", name: "title", type: "text", placeholder: "iPhone 15 Pro Max" },
          { label: "Brand Name", name: "brand", type: "text", placeholder: "Apple" },
          { label: "Category", name: "category", type: "text", placeholder: "Electronics" },
          { label: "Regular Price", name: "price", type: "number", placeholder: "0.00" },
          { label: "Sale Price", name: "oldprice", type: "number", placeholder: "0.00" },
          { label: "Cost Price", name: "costPrice", type: "number", placeholder: "0.00" },
        ].map((field) => field.name === "category" ? (
          <div key={field.name} className="group relative">
            <label className="text-sm font-bold text-gray-700 mb-2 block ml-1">
              {field.label}
            </label>
            <CategorySelect
              value={product.category || ""}
              onChange={(name) => setProduct((prev) => ({ ...prev, category: name }))}
              selectClass="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none text-gray-800 appearance-none cursor-pointer"
              inputClass="w-full mt-2 px-5 py-4 bg-white border border-indigo-300 rounded-2xl focus:border-indigo-500 outline-none text-gray-800"
            />
          </div>
        ) : (
          <div key={field.name} className="group relative">
            <label className="text-sm font-bold text-gray-700 mb-2 block ml-1 transition-colors group-focus-within:text-indigo-600">
              {field.label}
            </label>
            <input
              name={field.name}
              value={product[field.name] || ""}
              onChange={handleChange}
              placeholder={field.placeholder}
              className="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none text-gray-800"
            />
          </div>
        ))}

        {/* Stock Quantity */}
        <div className="group relative">
          <label className="text-sm font-bold text-gray-700 mb-2 block ml-1 transition-colors group-focus-within:text-indigo-600">
            Stock Quantity
          </label>
          <input
            name="stock"
            value={product.stock || ""}
            onChange={handleChange}
            placeholder="Available units"
            className="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none text-gray-800"
          />
        </div>

        {/* --- NEW: Colors Section Moved to the empty space --- */}
        <div className="lg:col-span-2 group relative">
          <label className="text-sm font-bold text-gray-700 mb-2 block ml-1 transition-colors group-focus-within:text-indigo-600">
            Product Colors
          </label>
          <div className="flex flex-col md:flex-row gap-4 items-start">
            <input
              type="text"
              placeholder="Add colors (e.g. Red, Blue) and press enter"
              className="w-full lg:w-1/2 px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none"
              onBlur={(e) => handleColorInput(e.target.value)}
            />
            <div className="flex flex-wrap gap-2 py-2">
              {product.colors?.map((color, index) => (
                <div key={index} className="flex items-center gap-2 bg-indigo-50 text-indigo-700 px-4 py-2 rounded-xl text-sm font-bold border border-indigo-100 animate-in fade-in zoom-in duration-200">
                  <span className="w-2 h-2 rounded-full bg-indigo-500"></span>
                  <span className="capitalize">{color}</span>
                  <button type="button" onClick={() => removeColor(index)} className="hover:text-red-500 text-lg leading-none ml-1">×</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* 🎛️ Variants + ⚠️ Low stock */}
    <section className="mb-8 space-y-4">
      <VariantEditor
        variants={product.variants || []}
        onChange={(variants) => setProduct((prev) => ({ ...prev, variants }))}
        variantLabel={product.variantLabel || "Size"}
        onLabelChange={(variantLabel) => setProduct((prev) => ({ ...prev, variantLabel }))}
      />
      {(product.variants || []).length > 0 && (
        <p className="text-xs text-amber-600">Variant থাকলে উপরের Price ও Stock variant থেকে নিজে হিসাব হবে।</p>
      )}
      <div className="max-w-xs">
        <label className="text-sm font-bold text-gray-700 ml-1 mb-2 block">Stock কত হলে alert দেবে</label>
        <input
          type="number"
          min="0"
          value={product.lowStockThreshold ?? ""}
          onChange={(e) => setProduct((prev) => ({ ...prev, lowStockThreshold: e.target.value }))}
          placeholder="খালি = ৫"
          className="w-full px-4 py-3 bg-gray-50/50 border border-gray-200 rounded-2xl outline-none focus:border-indigo-500"
        />
      </div>
    </section>

    {/* Delivery */}
    <section className="mb-8 max-w-md">
      <label className="text-sm font-bold text-gray-700 ml-1 mb-2 block">Delivery Charge</label>
      <FreeDeliveryToggle
        free={product.deliveryEnabled === false}
        onChange={(free) => setProduct((prev) => ({ ...prev, deliveryEnabled: !free }))}
      />
    </section>

    {/* Content Area */}
    <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold text-gray-700 ml-1">Detailed Specifications</label>
        <textarea
          name="specifications"
          value={product.specifications || ""}
          onChange={handleChange}
          placeholder="Enter product specs..."
          className="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none h-30 resize-none"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-bold text-gray-700 ml-1">Product Description</label>
        <textarea
          name="description"
          value={product.description || ""}
          onChange={handleChange}
          placeholder="Describe your product experience..."
          className="w-full px-5 py-4 bg-gray-50/50 border border-gray-200 rounded-2xl focus:ring-[5px] focus:ring-indigo-500/5 focus:border-indigo-500 focus:bg-white transition-all outline-none h-30 resize-none"
        />
      </div>
    </section>

    {/* Media Gallery */}
   <section className="bg-gray-50/80 p-5 md:p-8 rounded-3xl border border-gray-100">
<h3 className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 mb-6">
  {/* মেইন বড় টেক্সট */}
  <span className="text-lg font-black text-gray-900 tracking-tight">
    Media Assets
  </span>
  
  {/* ছোট টেক্সট - যা মোবাইলে নিচে চলে আসবে */}
  <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
    <span className="text-[10px] sm:text-xs font-bold text-indigo-500 uppercase tracking-wider">
      Upload Max 5 ({product.images?.length || 0}/5)
    </span>
    
    <span className="hidden sm:block w-1 h-1 bg-gray-300 rounded-full"></span> 
    
    <span className="text-[10px] font-medium text-gray-400">
      Recommended: 1000x1000px
    </span>
  </div>
</h3>

  {/* মোবাইলে ২ কলাম এবং বড় স্ক্রিনে ফ্লেক্স বক্স */}
  <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-3 md:gap-4">
    
    {/* Upload Button - এটি সবসময় প্রথমে থাকবে */}
    <label className="aspect-square sm:w-28 sm:h-28 flex flex-col items-center justify-center bg-white border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:border-indigo-500 hover:bg-indigo-50/30 transition-all group">
      <div className="text-xl md:text-2xl text-gray-400 group-hover:scale-125 transition-transform">+</div>
      <span className="text-[9px] md:text-[10px] font-bold text-gray-400 uppercase mt-1">{uploading ? "Uploading..." : "Upload"}</span>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp"
      disabled={uploading}
      onChange={handleImageUpload} className="hidden" />
    </label>

    {/* Image Previews */}
    {product.images?.map((img, index) => (
      <div key={index} className="group relative aspect-square sm:w-28 sm:h-28 rounded-2xl overflow-hidden shadow-sm ring-2 ring-white">
        <img src={img} alt="" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
        
        {/* Delete Button - মোবাইলে সবসময় হালকা দেখা যাবে, ডেস্কটপে হোভারে */}
        <div className="absolute inset-0 bg-black/20 sm:bg-black/40 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity flex items-start justify-end p-1">
          <button
            type="button"
            onClick={() => removeImage(index)}
            className="bg-white/90 text-red-500 rounded-full w-4 h-4 md:w-7 md:h-7 flex items-center justify-center font-bold shadow-lg hover:bg-red-500 hover:text-white transition-colors text-sm"
          >
            <X/>
          </button>
        </div>
      </div>
    ))}
    
  </div>
</section>

    {/* Footer Action */}

<div className="flex justify-end items-center gap-3 sm:gap-4 pt-8 mt-6 border-t border-gray-100">

  {/* Cancel Button */}
  <button
    type="button"
    onClick={() => navigate(-1)}
    className="flex-1 sm:flex-none text-[11px] sm:text-sm font-semibold
    text-gray-50 bg-red-400
    hover:bg-red-500 hover:text-gray-50
    py-3 sm:py-3.5 px-6 sm:px-8
    rounded-xl sm:rounded-2xl
    border border-gray-200
    shadow-sm hover:shadow
    transition-all duration-200
    active:scale-95"
  >
    Cancel
  </button>

  {/* Update Button */}
  <button
    type="submit"
    className="group flex-[1.5] sm:flex-none
    bg-linear-to-r from-indigo-600 to-violet-600
    hover:from-indigo-700 hover:to-violet-700
    text-white text-[11px] sm:text-sm font-bold
    py-3 sm:py-3.5 px-7 sm:px-12
    rounded-xl sm:rounded-2xl
    shadow-lg shadow-indigo-500/30
    hover:shadow-xl hover:shadow-violet-500/40
    transition-all duration-200
    hover:-translate-y-0.5
    active:scale-95
    flex items-center justify-center gap-2"
  >
    <span className="tracking-wide">Update</span>
    <Check className="w-4 h-4 transition-transform group-hover:scale-110" />
  </button>

</div>

  </form>
</div>

);
};

export default EditProductForm;
// import { useState } from "react";
// import { PackagePlus, Image, Tag, X } from "lucide-react";
// import api from "../../api";

// const AddProductForm = () => {
// const [images, setImages] = useState([]);


//   const [formData, setFormData] = useState({
//     title: "",
//     price: "",
//     costPrice: "",
//     oldprice: "",
//     brand: "",
//     stock: "",
//     category: "",
//     specifications: "",
//     description: "",
//     images: ""
//   });

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value
//     });
//   };

//  const handleSubmit = async (e) => {
//   e.preventDefault();

//   try {

//     const formDataUpload = new FormData();

//     const payload = {
//       ...formData,
//       price: Number(formData.price),
//       costPrice: Number(formData.costPrice),
//       stock: Number(formData.stock),
//       specifications: formData.specifications.split(","),
      
//     };

//     Object.keys(payload).forEach((key) => {
//       formDataUpload.append(key, payload[key]);
//     });

//     // images
//     for (let i = 0; i < images.length; i++) {
//       formDataUpload.append("images", images[i]);
//     }

//     await api.post("/api/products", formDataUpload);

//     alert("Product Added Successfully");

//   } catch (error) {
//     console.error("Product upload error:", error);
//   }
// };



// return (
//   <div className="w-[92%] sm:w-full max-w-3xl mx-auto ml-0.5 bg-white p-5 sm:p-6 rounded-2xl shadow-xl border border-gray-100 mt-5
//    no-scrollbar overflow-y-auto max-h-[90vh] lg:max-h-[95vh]"> 
  
//   {/* Header */}
//   <div className="flex items-center gap-2  mb-1 ">
//     <div className="p-1.5 bg-indigo-50 rounded-lg">
//       <PackagePlus size={18} className="text-indigo-600" />
//     </div>
//     <h2 
//     className="text-sm font-semibold text-gray-800">
//       Add New Product
//     </h2>
//   </div>

//   <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-1 lg:gap-2">

//     {/* Title */}
//     <div className="col-span-2">
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Product Title
//       </label>
//       <input
//         name="title"
//         onChange={handleChange}
//         placeholder="AirPods Pro Max"
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Brand */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Brand
//       </label>
//       <input
//         name="brand"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Category */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Category
//       </label>
//       <input
//         name="category"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Price */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Price
//       </label>
//       <input
//         type="number"
//         name="price"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Cost Price */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Cost Price
//       </label>
//       <input
//         type="number"
//         name="costPrice"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Old Price */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Old Price
//       </label>
//       <input
//         type="number"
//         name="oldprice"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Stock */}
//     <div>
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Stock
//       </label>
//       <input
//         type="number"
//         name="stock"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>




//     {/* Images */}
//    <div className="col-span-2">
//   <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//     Product Images
//   </label>

//   <input
//     type="file"
//     name="images"
//     multiple
//     accept="image/*"

//      onChange={(e) => {

//     const selected = Array.from(e.target.files);

//     if (images.length + selected.length > 5) {
//       alert("You can upload maximum 5 images");
//       return;
//     }

//     setImages((prev) => [...prev, ...selected]);

//   }}
//     className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none file:mr-3 file:py-1 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
//   />

// </div>

// {images.length > 0 && (
//   <div className="col-span-2 grid grid-cols-4 sm:grid-cols-5 gap-2">

//     {images.map((img, index) => (
//       <div key={index} className="relative">

//         <img
//           src={URL.createObjectURL(img)}
//           alt=""
//           className="w-full h-20 object-cover rounded-lg border"
//         />

//         <button
//           type="button"
//           onClick={() =>
//             setImages(images.filter((_, i) => i !== index))
//           }
//           className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center"
//         >
//           ✕
//         </button>

//       </div>
//     ))}

//   </div>
// )}

//     {/* Specifications */}
// <div className="col-span-2">
//   <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//     Specifications
//   </label>
//   <textarea
//     name="specifications"
//      rows="2"
//     onChange={handleChange}
//     placeholder="Waterproof, Bluetooth 5.3, 20h Battery"
//     className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//   />
// </div>

//     {/* Description */}
//     <div className="col-span-2">
//       <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
//         Description
//       </label>
//       <textarea
//         name="description"
//         rows="3"
//         onChange={handleChange}
//         className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
//       />
//     </div>

//     {/* Submit */}
//     <button
//       type="submit"
//       className="col-span-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2 rounded-lg transition shadow-md shadow-indigo-200"
//     >
//       Upload Product
//     </button>

//   </form>
// </div>
//   );
// };

// export default AddProductForm;

import { useState } from "react";
import { PackagePlus, Image, Tag, X, ChevronDown } from "lucide-react";
import api from "../../api";
import CategorySelect from "./CategorySelect";

const AddProductForm = () => {
const [images, setImages] = useState([]);
const [colors, setColors] = useState([]);

  const [formData, setFormData] = useState({
    title: "",
    price: "",
    costPrice: "",
    oldprice: "",
    brand: "RoyalCartX",
    stock: "",
    category: "Speakers",
    specifications: "",
    description: "",
    images: "",
    
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

//  const handleSubmit = async (e) => {
//   e.preventDefault();

//   try {

//     const formDataUpload = new FormData();

//     const payload = {
//       ...formData,
//       price: Number(formData.price),
//       costPrice: Number(formData.costPrice),
//       stock: Number(formData.stock),
//       specifications: formData.specifications.split(","),
//       colors: formData.colors
//   .split(/[\s,]+/)
//   .map(c => c.trim())
//   .filter(c => c)
      
//     };


//     Object.keys(payload).forEach((key) => {
//       formDataUpload.append(key, payload[key]);
//     });

//     // images
//     for (let i = 0; i < images.length; i++) {
//       formDataUpload.append("images", images[i]);
//     }

//     await api.post("/api/products", formDataUpload);

//     alert("Product Added Successfully");

//   } catch (error) {
//     console.error("Product upload error:", error);
//   }
// };


const handleSubmit = async (e) => {
  e.preventDefault();

  // "Other" সিলেক্ট করে নাম না লিখলে আটকে দেবে
  if (!formData.category.trim()) {
    alert("Category select করুন, অথবা Other দিলে নতুন ক্যাটাগরির নাম লিখুন");
    return;
  }

  try {
    const formDataUpload = new FormData();

    // আপনার আগের মতই পেলোড তৈরি করা
    const payload = {
      ...formData,
      price: Number(formData.price),
      costPrice: Number(formData.costPrice),
      stock: Number(formData.stock),
      specifications: formData.specifications.split(","),
      // colors এখানে আর দরকার নেই কারণ আমরা আলাদাভাবে append করব
    };

    // সাধারণ ডাটাগুলো append করা
    Object.keys(payload).forEach((key) => {
      // specifications এবং অন্যান্য সব ফিল্ড আগের মতোই যাবে
      formDataUpload.append(key, payload[key]);
    });

    // ✅ কালার পাঠানোর সঠিক লজিক:
    // আলাদা 'colors' স্টেট থেকে লুপ চালিয়ে append করতে হবে
    if (colors.length > 0) {
      colors.forEach((color) => {
        formDataUpload.append("colors", color); 
      });
    }

    // images আগের মতোই থাকবে
    for (let i = 0; i < images.length; i++) {
      formDataUpload.append("images", images[i]);
    }

    await api.post("/api/products", formDataUpload);

    alert("Product Added Successfully");
    // সফল হলে স্টেট রিসেট করতে পারেন
   setFormData({
  title: "",
  price: "",
  costPrice: "",
  oldprice: "",
  brand: "RoyalCartX", // ডিফল্ট ব্র্যান্ড
  stock: "",
  category: "Speakers", // ডিফল্ট ক্যাটাগরি
  specifications: "",
  description: "",
});
setColors([]);
setImages([]);
e.target.reset();
   

  } catch (error) {
    console.error("Product upload error:", error);
    alert("Error uploading product!");
  }
};

const handleColorInput = (value) => {
  const newColor = value.trim();
  if (newColor && !colors.includes(newColor)) {
    setColors([...colors, newColor]);
  }
};

const removeColor = (index) => {
  setColors(colors.filter((_, i) => i !== index));
};

return (
  <div className="w-[92%] sm:w-full max-w-3xl mx-auto ml-0.5 bg-white p-5 sm:p-6 rounded-2xl shadow-xl border border-gray-100 mt-5
   no-scrollbar overflow-y-auto max-h-[90vh] lg:max-h-[95vh]"> 
  
  {/* Header */}
  <div className="flex items-center gap-2  mb-1 ">
    <div className="p-1.5 bg-indigo-50 rounded-lg">
      <PackagePlus size={18} className="text-indigo-600" />
    </div>
    <h2 
    className="text-sm font-semibold text-gray-800">
      Add New Product
    </h2>
  </div>

  <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-1 lg:gap-2">

    {/* Title */}
    <div className="col-span-2">
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Product Title
      </label>
      <input
        name="title"
        onChange={handleChange}
        placeholder="AirPods Pro Max"
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>

    {/* Brand */}
    {/* <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Brand
      </label>
      <input
        name="brand"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div> */}

    <div className="space-y-1">
  <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">
    Brand
  </label>
  <input
    name="brand"
    value={formData.brand} // স্টেট থেকে ভ্যালু আসবে
    onChange={handleChange}
    className="w-full bg-gray-50/80 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-3 py-2 text-sm outline-none transition-all font-semibold text-indigo-600"
  />
</div>

    {/* Category */}
    {/* <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Category
      </label>
      <input
        name="category"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div> */}

    <div className="space-y-1">
  <label className="text-[10px] font-bold text-gray-400 ml-1 uppercase tracking-tight">
    Category
  </label>
  <CategorySelect
    value={formData.category}
    onChange={(name) => setFormData((f) => ({ ...f, category: name }))}
  />
</div>

    {/* Price */}
    <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Price
      </label>
      <input
        type="number"
        name="price"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>

    {/* Cost Price */}
    <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Cost Price
      </label>
      <input
        type="number"
        name="costPrice"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>

    {/* Old Price */}
    <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Old Price
      </label>
      <input
        type="number"
        name="oldprice"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>

    {/* Stock */}
    <div>
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Stock
      </label>
      <input
        type="number"
        name="stock"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>


{/* Colors
<div className="col-span-2">
  <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
    Colors
  </label>
  <input
    name="colors"
    onChange={handleChange}
    placeholder="Red, Blue, Black"
    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none"
  />
</div> */}

{/* Colors Section */}
<div className="col-span-2">
  <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
    Product Colors
  </label>
  
  <div className="flex flex-wrap items-center gap-3 p-2 border border-gray-200 rounded-xl bg-gray-50/30 focus-within:border-indigo-500 focus-within:bg-white transition-all">
    
    {/* Input Box - এটি এখন ছোট থাকবে */}
    <input
      type="text"
      placeholder="Type & Enter"
      className="w-28 sm:w-32 bg-transparent text-sm outline-none px-1 py-1"
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (e.target.value.trim() !== "") {
            handleColorInput(e.target.value);
            e.target.value = "";
          }
        }
      }}
    />

    {/* Vertical Divider */}
    <div className="h-6 w-px bg-gray-200 hidden sm:block"></div>

    {/* Added Colors Display - ডান পাশে জমা হবে */}
    <div className="flex flex-wrap gap-2">
      {colors.map((color, index) => (
        <div
          key={index}
          className="flex items-center gap-1.5 bg-white text-gray-700 px-2.5 py-1 rounded-lg text-xs font-bold border border-gray-200 shadow-sm hover:border-red-200 group transition-all"
        >
          <span 
            className="w-2 h-2 rounded-full shadow-inner" 
            style={{ backgroundColor: color.toLowerCase() }}
          ></span>
          <span className="capitalize">{color}</span>
          <button
            type="button"
            onClick={() => removeColor(index)}
            className="text-gray-400 hover:text-red-500 transition-colors ml-1"
          >
            <X size={14} strokeWidth={3} />
          </button>
        </div>
      ))}
      
      {colors.length === 0 && (
        <span className="text-[10px] text-gray-400 italic">No colors added yet</span>
      )}
    </div>
  </div>
</div>

    {/* Images */}
   <div className="col-span-2">
  <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
    Product Images
  </label>

  <input
    type="file"
    name="images"
    multiple
    accept="image/*"

     onChange={(e) => {

    const selected = Array.from(e.target.files);

    if (images.length + selected.length > 5) {
      alert("You can upload maximum 5 images");
      return;
    }

    setImages((prev) => [...prev, ...selected]);

  }}
    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm outline-none file:mr-3 file:py-1 file:px-3 file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100"
  />

</div>

{images.length > 0 && (
  <div className="col-span-2 grid grid-cols-4 sm:grid-cols-5 gap-2">

    {images.map((img, index) => (
      <div key={index} className="relative">

        <img
          src={URL.createObjectURL(img)}
          alt=""
          className="w-full h-20 object-cover rounded-lg border"
        />

        <button
          type="button"
          onClick={() =>
            setImages(images.filter((_, i) => i !== index))
          }
          className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center"
        >
          ✕
        </button>

      </div>
    ))}

  </div>
)}

    {/* Specifications */}
<div className="col-span-2">
  <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
    Specifications
  </label>
  <textarea
    name="specifications"
     rows="2"
    onChange={handleChange}
    placeholder="Waterproof, Bluetooth 5.3, 20h Battery"
    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
  />
</div>

    {/* Description */}
    <div className="col-span-2">
      <label className="text-[11px] font-semibold text-gray-500 mb-1 block">
        Description
      </label>
      <textarea
        name="description"
        rows="3"
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-sm   outline-none"
      />
    </div>

    {/* Submit */}
    <button
      type="submit"
      className="col-span-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2 rounded-lg transition shadow-md shadow-indigo-200"
    >
      Upload Product
    </button>

  </form>
</div>
  );
};

export default AddProductForm;

// import { useState } from "react";
// import { PackagePlus, Image, Tag, X, Plus } from "lucide-react";
// import api from "../../api";

// const AddProductForm = () => {
// const [images, setImages] = useState([]);
// const [colors, setColors] = useState([]);

//   const [formData, setFormData] = useState({
//     title: "",
//     price: "",
//     costPrice: "",
//     oldprice: "",
//     brand: "",
//     stock: "",
//     category: "",
//     specifications: "",
//     description: "",
//     images: "",
    
//   });

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value
//     });
//   };

// //  const handleSubmit = async (e) => {
// //   e.preventDefault();

// //   try {

// //     const formDataUpload = new FormData();

// //     const payload = {
// //       ...formData,
// //       price: Number(formData.price),
// //       costPrice: Number(formData.costPrice),
// //       stock: Number(formData.stock),
// //       specifications: formData.specifications.split(","),
// //       colors: formData.colors
// //   .split(/[\s,]+/)
// //   .map(c => c.trim())
// //   .filter(c => c)
      
// //     };


// //     Object.keys(payload).forEach((key) => {
// //       formDataUpload.append(key, payload[key]);
// //     });

// //     // images
// //     for (let i = 0; i < images.length; i++) {
// //       formDataUpload.append("images", images[i]);
// //     }

// //     await api.post("/api/products", formDataUpload);

// //     alert("Product Added Successfully");

// //   } catch (error) {
// //     console.error("Product upload error:", error);
// //   }
// // };


// const handleSubmit = async (e) => {
//   e.preventDefault();

//   try {
//     const formDataUpload = new FormData();

//     // আপনার আগের মতই পেলোড তৈরি করা
//     const payload = {
//       ...formData,
//       price: Number(formData.price),
//       costPrice: Number(formData.costPrice),
//       stock: Number(formData.stock),
//       specifications: formData.specifications.split(","),
//       // colors এখানে আর দরকার নেই কারণ আমরা আলাদাভাবে append করব
//     };

//     // সাধারণ ডাটাগুলো append করা
//     Object.keys(payload).forEach((key) => {
//       // specifications এবং অন্যান্য সব ফিল্ড আগের মতোই যাবে
//       formDataUpload.append(key, payload[key]);
//     });

//     // ✅ কালার পাঠানোর সঠিক লজিক:
//     // আলাদা 'colors' স্টেট থেকে লুপ চালিয়ে append করতে হবে
//     if (colors.length > 0) {
//       colors.forEach((color) => {
//         formDataUpload.append("colors", color); 
//       });
//     }

//     // images আগের মতোই থাকবে
//     for (let i = 0; i < images.length; i++) {
//       formDataUpload.append("images", images[i]);
//     }

//     await api.post("/api/products", formDataUpload);

//     alert("Product Added Successfully");
//     // সফল হলে স্টেট রিসেট করতে পারেন
//     setFormData({});
//     setColors([]);
//     setImages([]);
//    e.target.reset();
//   } catch (error) {
//     console.error("Product upload error:", error);
//     alert("Error uploading product!");
//   }
// };

// const handleColorInput = (value) => {
//   const newColor = value.trim();
//   if (newColor && !colors.includes(newColor)) {
//     setColors([...colors, newColor]);
//   }
// };

// const removeColor = (index) => {
//   setColors(colors.filter((_, i) => i !== index));
// };

// return (


// <div className="w-[95%] sm:w-full max-w-3xl mx-auto bg-white p-6 sm:p-8 rounded-[2rem] shadow-2xl shadow-indigo-100/50 border border-gray-100 mt-5 no-scrollbar overflow-y-auto max-h-[90vh] lg:max-h-[95vh]"> 
  
//   {/* Header Section */}
//   <div className="flex items-center gap-3 mb-4">
//     <div className="p-2.5 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-200">
//       <PackagePlus size={22} className="text-white" />
//     </div>
//     <div>
//       <h2 className="text-lg font-bold text-gray-800">Add New Product</h2>
//       <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Inventory Management</p>
//     </div>
//   </div>

//   <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 ">

//     {/* Product Title - Full Width */}
//     <div className="md:col-span-2 space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Product Title</label>
//       <input
//         name="title"
//         onChange={handleChange}
//         placeholder="Premium Banarasi Saree"
//         className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition-all duration-200 placeholder:text-gray-300 shadow-sm focus:shadow-indigo-50"
//       />
//     </div>

//     {/* Brand & Category */}
//     <div className="space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Brand Name</label>
//       <input
//         name="brand"
//         onChange={handleChange}
//         className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition-all duration-200"
//       />
//     </div>

//     <div className="space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Category</label>
//       <input
//         name="category"
//         onChange={handleChange}
//         className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition-all duration-200"
//       />
//     </div>

//     {/* Pricing Row - Desktop 3 columns, Mobile 2 columns */}
//     <div className="md:col-span-2 grid grid-cols-2 lg:grid-cols-4 gap-4">
//       <div className="space-y-1.5">
//         <label className="text-[11px] font-bold text-gray-500 ml-1 uppercase">Price</label>
//         <input type="number" name="price" onChange={handleChange} className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm outline-none transition-all" />
//       </div>
//       <div className="space-y-1.5">
//         <label className="text-[11px] font-bold text-gray-500 ml-1 uppercase">Cost</label>
//         <input type="number" name="costPrice" onChange={handleChange} className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm outline-none transition-all" />
//       </div>
//       <div className="space-y-1.5">
//         <label className="text-[11px] font-bold text-gray-500 ml-1 uppercase">Old Price</label>
//         <input type="number" name="oldprice" onChange={handleChange} className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm outline-none transition-all" />
//       </div>
//       <div className="space-y-1.5">
//         <label className="text-[11px] font-bold text-gray-500 ml-1 uppercase">Stock</label>
//         <input type="number" name="stock" onChange={handleChange} className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-xl px-4 py-2.5 text-sm outline-none transition-all" />
//       </div>
//     </div>

//     {/* Colors Section */}
//     <div className="md:col-span-2 space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Product Colors</label>
//       <div className="flex flex-wrap items-center gap-3 p-3 border border-gray-200 rounded-2xl bg-gray-50/30 focus-within:border-indigo-500 focus-within:bg-white transition-all shadow-inner">
//         <input
//           type="text"
//           placeholder="Add color & press Enter"
//           className="flex-1 min-w-[120px] bg-transparent text-sm outline-none px-2"
//           onKeyDown={(e) => {
//             if (e.key === "Enter") {
//               e.preventDefault();
//               if (e.target.value.trim() !== "") {
//                 handleColorInput(e.target.value);
//                 e.target.value = "";
//               }
//             }
//           }}
//         />
//         <div className="flex flex-wrap gap-2">
//           {colors.map((color, index) => (
//             <div key={index} className="flex items-center gap-2 bg-white text-gray-700 px-3 py-1.5 rounded-xl text-xs font-bold border border-gray-100 shadow-sm animate-in fade-in zoom-in duration-200">
//               <span className="w-3 h-3 rounded-full border border-gray-100 shadow-inner" style={{ backgroundColor: color.toLowerCase() }}></span>
//               <span className="capitalize">{color}</span>
//               <button type="button" onClick={() => removeColor(index)} className="text-gray-400 hover:text-red-500 transition-colors"><X size={14} /></button>
//             </div>
//           ))}
//         </div>
//       </div>
//     </div>

//     {/* Image Upload Area */}
//     <div className="md:col-span-2 space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Upload Images</label>
//       <div className="group relative border-2 border-dashed border-gray-200 rounded-3xl p-6 transition-all hover:border-indigo-400 hover:bg-indigo-50/30 text-center">
//         <input
//           type="file" multiple accept="image/*"
//           onChange={(e) => {
//             const selected = Array.from(e.target.files);
//             if (images.length + selected.length > 5) return alert("Maximum 5 images allowed");
//             setImages((prev) => [...prev, ...selected]);
//           }}
//           className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
//         />
//         <div className="space-y-2">
//           <div className="mx-auto w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
//             <Plus size={20} className="text-indigo-600" />
//           </div>
//           <p className="text-xs text-gray-500 font-medium">Click to upload or drag images here</p>
//           <p className="text-[10px] text-gray-400">PNG, JPG up to 5MB (Max 5)</p>
//         </div>
//       </div>

//       {/* Image Preview Grid */}
//       {images.length > 0 && (
//         <div className="grid grid-cols-4 sm:grid-cols-5 gap-3 mt-4">
//           {images.map((img, index) => (
//             <div key={index} className="relative group/img aspect-square">
//               <img src={URL.createObjectURL(img)} className="w-full h-full object-cover rounded-2xl border-2 border-white shadow-md" alt="" />
//               <button
//                 type="button"
//                 onClick={() => setImages(images.filter((_, i) => i !== index))}
//                 className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-lg opacity-0 group-hover/img:opacity-100 transition-opacity"
//               >
//                 <X size={12} strokeWidth={3} />
//               </button>
//             </div>
//           ))}
//         </div>
//       )}
//     </div>

//     {/* Specifications & Description */}
//     <div className="md:col-span-2 space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Specifications</label>
//       <textarea
//         name="specifications" rows="2" onChange={handleChange}
//         placeholder="Material: Silk • Length: 6.5m"
//         className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition-all"
//       />
//     </div>

//     <div className="md:col-span-2 space-y-1.5">
//       <label className="text-[12px] font-bold text-gray-600 ml-1 uppercase tracking-tight">Full Description</label>
//       <textarea
//         name="description" rows="4" onChange={handleChange}
//         className="w-full bg-gray-50/50 border border-gray-200 focus:border-indigo-500 focus:bg-white rounded-2xl px-4 py-3 text-sm outline-none transition-all"
//       />
//     </div>

//     {/* Submit Button */}
//     <div className="md:col-span-2 pt-4">
//       <button
//         type="submit"
//         className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl transition-all shadow-xl shadow-indigo-200 active:scale-[0.98] flex items-center justify-center gap-2"
//       >
//         <span>Upload Product</span>
//         <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
//           <PackagePlus size={14} className="text-white" />
//         </div>
//       </button>
//     </div>

//   </form>
// </div>
//   );
// };

// export default AddProductForm;






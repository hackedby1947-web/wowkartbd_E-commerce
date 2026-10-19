import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PackageX, Pencil } from "lucide-react";
import api from "../api";

export default function LowStock() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/api/products/low-stock")
      .then((r) => setRows(Array.isArray(r.data) ? r.data : []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <PackageX size={22} className="text-rose-600" /> Low Stock
      </h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        যেসব product/size এর stock কম বা শেষ। নতুন অর্ডারে stock কমলে admin কে notification যায় (দিনে একবার)।
      </p>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-x-auto">
        {loading ? (
          <p className="p-6 text-sm text-gray-400">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-sm text-emerald-700">✓ সব product এ যথেষ্ট stock আছে</p>
        ) : (
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-xs text-gray-500 border-b border-gray-100">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Size/Variant</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Alert সীমা</th>
                <th className="py-3 px-4" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-b border-gray-50 last:border-0">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img src={r.image} alt="" className="w-10 h-10 rounded-lg object-contain bg-gray-50" />
                      <div>
                        <p className="font-semibold text-gray-800">{r.title}</p>
                        <p className="text-xs text-gray-400">{r.category}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-gray-600">{r.variant || "—"}</td>
                  <td className="py-3 px-4">
                    <span className={`font-bold px-2 py-0.5 rounded ${r.stock === 0 ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-700"}`}>
                      {r.stock === 0 ? "শেষ" : r.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-gray-500">≤ {r.threshold}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => navigate(`/products/edit/${r.productId}`)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      <Pencil size={13} /> Stock বাড়ান
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

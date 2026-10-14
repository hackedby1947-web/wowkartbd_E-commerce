import React, { useState, useEffect } from "react";
import { MoreVerticalIcon, Loader2 } from "lucide-react";
import api from "../../api";

const GoodCustomers = ({ searchTerm }) => {

  const [customers, setCustomers] = useState([]);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load customers from API
//   useEffect(() => {

//     const getCustomers = async () => {
//       try {

//         setLoading(true);

//         const res = await axios.get("http://localhost:5000/api/customers");

//         setCustomers(res.data.customers);
//         setFilteredCustomers(res.data.customers);

//       } catch (error) {
//         console.error("Customer load error:", error);
//       } finally {
//         setLoading(false);
//       }
//     };

//     getCustomers();

//   }, []);

useEffect(() => {

  const getCustomers = async () => {
    try {

      setLoading(true);

      const res = await api.get("/api/customers");

      // Fake customer remove
      const goodCustomers = res.data.customers.filter(
        (customer) => customer.tag !== "Fake"
      );

      setCustomers(goodCustomers);
      setFilteredCustomers(goodCustomers);

    } catch (error) {
      console.error("Customer load error:", error);
    } finally {
      setLoading(false);
    }
  };

  getCustomers();

}, []);

  // Search filter
  useEffect(() => {

    if (!searchTerm || searchTerm.trim() === "") {
      setFilteredCustomers(customers);
      return;
    }

    const term = searchTerm.toLowerCase();

    const filtered = customers.filter(customer =>
      customer.fullName?.toLowerCase().includes(term) ||
      customer.phoneNumber?.includes(term)
    );

    setFilteredCustomers(filtered);

  }, [searchTerm, customers]);

  // Loading UI
  if (loading) {
    return (
      <div className="flex flex-col items-center pt-32 h-screen bg-slate-50">
        <Loader2 className="animate-spin text-indigo-600 mb-2" size={40} />
        <p className="text-slate-500 font-bold">Customers Loading...</p>
      </div>
    );
  }

  return (

    <div className="h-screen w-full overflow-auto bg-gray-50 p-4">

      <div className="overflow-x-auto min-w-full">

        <table className="w-full text-left border-collapse min-w-200">

          <thead className="sticky top-0 bg-gray-50 z-10">

            <tr className="border-b border-gray-200 text-[13px] text-gray-400 font-medium">
              <th className="py-4 px-6">#</th>
              <th className="py-4 px-6">Customer</th>
              <th className="py-4 px-6">Phone</th>
              <th className="py-4 px-6">Region</th>
              <th className="py-4 px-6">City</th>
              <th className="py-4 px-6">Total Orders</th>
              <th className="py-4 px-6">Customer Type</th>
              <th className="py-4 px-6">Total Spent</th>
              <th className="py-4 px-6 text-right">Action</th>
            </tr>

          </thead>

          <tbody className="divide-y divide-gray-50">

            {filteredCustomers.map((customer, idx) => (

              <tr
                key={customer.phoneNumber}
                className="group hover:bg-indigo-50/30 transition-all"
              >

                <td className="py-5 px-6 text-sm font-medium text-slate-400">
                  {idx + 1}
                </td>

                <td className="py-5 px-6">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-700">
                      {customer.fullName}
                    </span>
                  </div>
                </td>

                <td className="py-5 px-6 text-sm font-medium text-slate-600">
                  {customer.phoneNumber}
                </td>

                <td className="py-5 px-6 text-sm text-slate-600">
                  {customer.region}
                </td>

                <td className="py-5 px-6 text-sm text-slate-600">
                  {customer.city}
                </td>

                <td className="py-5 px-6 text-sm font-bold text-slate-700">
                  {customer.totalOrders}
                </td>

                {/* Customer Type Badge */}
                <td className="py-5 px-6">

                  <span
                    className={`px-3 py-1 text-xs font-bold rounded-full
                    ${customer.tag === "VIP" && "bg-green-100 text-green-600"}
                    ${customer.tag === "Repeat" && "bg-blue-100 text-blue-600"}
                    ${customer.tag === "High Cancel" && "bg-yellow-100 text-yellow-700"}
                    ${customer.tag === "Fake" && "bg-red-100 text-red-600"}
                    ${!customer.tag && "bg-gray-100 text-gray-600"}
                    `}
                  >

                    {customer.tag || "Normal"}

                  </span>

                </td>

                <td className="py-5 px-6 text-sm font-black text-indigo-600">
                  ৳{customer.totalSpent}
                </td>

                <td className="py-5 px-6 text-right">
                  <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white shadow-sm rounded-xl transition-all">
                    <MoreVerticalIcon size={18} />
                  </button>
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

    </div>

  );

};

export default GoodCustomers;
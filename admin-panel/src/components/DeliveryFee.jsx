import { useEffect, useMemo, useState } from "react";
import { Truck, Save, Loader2, Search } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api";

// জেলার নাম থেকে fee key — backend ও store এর সাথে একই নিয়ম
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
const districtKey = (name) => `district:${norm(name)}`;

export default function DeliveryFee() {
  const [defaultFee, setDefaultFee] = useState("");
  const [northFee, setNorthFee] = useState("");
  const [southFee, setSouthFee] = useState("");
  const [overrides, setOverrides] = useState({}); // { "district:rajshahi": "120" }
  const [districts, setDistricts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/api/deliveryfee"), api.get("/api/districts")])
      .then(([feeRes, distRes]) => {
        const map = Object.fromEntries(feeRes.data.map((f) => [f.region, f.fee]));
        setDefaultFee(map.default ?? "");
        setNorthFee(map.dhaka_north ?? "");
        setSouthFee(map.dhaka_south ?? "");

        const o = {};
        Object.entries(map).forEach(([k, v]) => {
          if (k.startsWith("district:")) o[k] = String(v);
        });
        setOverrides(o);
        setDistricts([...distRes.data].sort((a, b) => a.name.localeCompare(b.name)));
      })
      .catch(() => toast.error("Delivery fee load করা যায়নি"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return districts;
    return districts.filter((d) => d.name.toLowerCase().includes(q) || (d.bn_name || "").includes(q));
  }, [districts, search]);

  const setOverride = (name, value) => setOverrides((prev) => ({ ...prev, [districtKey(name)]: value }));

  const handleSave = async () => {
    if ([defaultFee, northFee, southFee].some((v) => v === "" || Number(v) < 0)) {
      toast.error("Default, Dhaka North ও Dhaka South — তিনটা fee-ই দিতে হবে");
      return;
    }

    const fees = {
      default: Number(defaultFee),
      dhaka_north: Number(northFee),
      dhaka_south: Number(southFee),
    };
    // প্রতিটি জেলার জন্য: ঘর ফাঁকা থাকলে আলাদা fee মুছে যাবে (default fee লাগবে)
    districts.forEach((d) => {
      const v = overrides[districtKey(d.name)];
      fees[districtKey(d.name)] = v === undefined || v === "" ? null : Number(v);
    });

    setSaving(true);
    try {
      await api.put("/api/deliveryfee", { fees });
      toast.success("Delivery fee সেভ হয়েছে");
    } catch (err) {
      toast.error(err.response?.data?.message || "সেভ করা যায়নি");
    } finally {
      setSaving(false);
    }
  };

  const feeInput = (value, setValue, placeholder = "0") => (
    <div className="flex items-center rounded-xl border border-gray-200 focus-within:border-indigo-500 overflow-hidden bg-white">
      <span className="px-3 py-2.5 bg-gray-50 text-gray-500 font-bold border-r border-gray-200 text-sm">৳</span>
      <input
        type="number"
        min="0"
        value={value}
        placeholder={String(placeholder)}
        onChange={(e) => setValue(e.target.value)}
        className="w-full min-w-0 px-3 py-2.5 outline-none font-bold text-gray-800 text-sm"
      />
    </div>
  );

  return (
    <div className="p-4 md:p-8 bg-[#F8FAFC] min-h-screen">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-indigo-600 text-white rounded-2xl">
            <Truck size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-900">Delivery Fee</h1>
            <p className="text-sm text-gray-400">কাস্টমার জেলা সিলেক্ট করলে সেই জেলার fee নিজে থেকে যোগ হবে</p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-indigo-600" size={32} />
          </div>
        ) : (
          <div className="space-y-6">
            {/* Dhaka North / South / Default */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <p className="font-bold text-gray-800 mb-4">প্রধান fee</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <p className="text-xs font-bold text-gray-500 mb-1.5">Dhaka North</p>
                  {feeInput(northFee, setNorthFee)}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-500 mb-1.5">Dhaka South</p>
                  {feeInput(southFee, setSouthFee)}
                </div>
                <div>
                  <p className="text-xs font-bold text-gray-500 mb-1.5">বাকি সব জেলা (Default)</p>
                  {feeInput(defaultFee, setDefaultFee)}
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                Dhaka North ও Dhaka South কাস্টমারের জেলা-তালিকার একদম উপরে থাকে। নিচে কোনো জেলার ঘর ফাঁকা থাকলে সেই জেলায়
                Default fee লাগবে।
              </p>
            </div>

            {/* Per district */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <p className="font-bold text-gray-800">জেলা অনুযায়ী আলাদা fee</p>
                  <p className="text-xs text-gray-400">যে জেলার আলাদা fee দরকার শুধু সেটার ঘরে লিখুন</p>
                </div>
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="জেলা খুঁজুন..."
                    className="pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 focus:border-indigo-500 outline-none text-sm w-full sm:w-56"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 max-h-[28rem] overflow-y-auto pr-1">
                {filtered.map((d) => {
                  const key = districtKey(d.name);
                  const custom = overrides[key] !== undefined && overrides[key] !== "";
                  return (
                    <div key={d._id} className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${custom ? "font-bold text-indigo-700" : "text-gray-700"}`}>
                          {d.name}
                          {d.bn_name ? <span className="text-gray-400 font-normal"> ({d.bn_name})</span> : null}
                        </p>
                      </div>
                      <div className="w-32 shrink-0">
                        {feeInput(overrides[key] ?? "", (v) => setOverride(d.name, v), defaultFee || "default")}
                      </div>
                    </div>
                  );
                })}
                {filtered.length === 0 && <p className="text-sm text-gray-400 col-span-2">কোনো জেলা পাওয়া যায়নি</p>}
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-gray-900 hover:bg-indigo-600 disabled:opacity-60 text-white rounded-2xl font-black transition-all"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {saving ? "সেভ হচ্ছে..." : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

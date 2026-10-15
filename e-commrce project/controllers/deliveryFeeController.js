// controllers/deliveryFeeController.js
import DeliveryFee from "../models/DeliveryFee.js";

// ---- Fee key নিয়ম ----
//   "default"           → বাকি সব জেলার fee
//   "dhaka_north"       → Dhaka North
//   "dhaka_south"       → Dhaka South
//   "district:<নাম>"     → নির্দিষ্ট জেলার আলাদা fee (admin panel থেকে সেট করলে)
// (Checkout.jsx এ একই locationKey ফাংশন ও একই BUILTIN মান আছে — দুটো মিলিয়ে রাখতে হবে)

export const BUILTIN_FEES = {
  default: 150,
  dhaka_north: 100,
  dhaka_south: 100,
  "district:dhaka": 100, // Dhaka জেলার বাকি এলাকা (সাভার, কেরানীগঞ্জ ইত্যাদি)
};

const normalize = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

export const locationKey = (cityName) => {
  const n = normalize(cityName);
  if (n === "dhaka north") return "dhaka_north";
  if (n === "dhaka south") return "dhaka_south";
  return `district:${n}`;
};

const isAllowedKey = (key) =>
  ["default", "dhaka_north", "dhaka_south"].includes(key) ||
  (typeof key === "string" && key.startsWith("district:") && key.length > 9 && key.length < 80);

// builtin + database এ সেভ করা fee মিলিয়ে { key: fee } object
export const getFeeMap = async () => {
  const docs = await DeliveryFee.find().lean();
  const map = { ...BUILTIN_FEES };
  docs.forEach((d) => {
    if (isAllowedKey(d.region)) map[d.region] = Number(d.fee);
  });
  return map;
};

// order এর জেলা (city) অনুযায়ী fee — orderController ব্যবহার করে
export const getDeliveryFeeForCity = async (cityName) => {
  const map = await getFeeMap();
  const key = locationKey(cityName);
  return map[key] ?? map.default;
};

// GET /api/deliveryfee → [{ region: "default", fee: 150 }, { region: "dhaka_north", fee: 100 }, ...]
export const getDeliveryFee = async (req, res) => {
  try {
    const map = await getFeeMap();
    res.json(Object.entries(map).map(([region, fee]) => ({ region, fee })));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/deliveryfee  (admin only)
// body: { fees: { default: 150, dhaka_north: 100, dhaka_south: 100, "district:rajshahi": 120, "district:khulna": null } }
// value null বা "" হলে ওই জেলার আলাদা fee মুছে যাবে (তখন default fee লাগবে)
export const saveDeliveryFees = async (req, res) => {
  try {
    const fees = req.body?.fees;
    if (!fees || typeof fees !== "object") {
      return res.status(400).json({ message: "fees object দিন" });
    }

    const required = ["default", "dhaka_north", "dhaka_south"];
    const ops = [];

    for (const [key, raw] of Object.entries(fees)) {
      if (!isAllowedKey(key)) continue;

      const isEmpty = raw === null || raw === "" || raw === undefined;

      if (isEmpty) {
        if (required.includes(key)) {
          return res.status(400).json({ message: `${key} এর fee খালি রাখা যাবে না` });
        }
        ops.push({ deleteOne: { filter: { region: key } } });
        continue;
      }

      const fee = Number(raw);
      if (!Number.isFinite(fee) || fee < 0) {
        return res.status(400).json({ message: `${key}: fee অবশ্যই ০ বা তার বেশি সংখ্যা হতে হবে` });
      }
      ops.push({
        updateOne: { filter: { region: key }, update: { $set: { fee } }, upsert: true },
      });
    }

    if (ops.length) await DeliveryFee.bulkWrite(ops);

    res.json({ message: "Delivery fee updated" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

import Admin from "../models/Admin.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { adminSecret } from "../config/secrets.js";

// Create Admin - Password hash controller এ
export const createAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;


    // check if admin exists
    const existingAdmin = await Admin.findOne({ email });
    if (existingAdmin) {
      return res.status(400).json({ message: "Admin already exists" });
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const admin = new Admin({ email, password: hashedPassword });
    await admin.save();

    res.status(201).json({
      message: "Admin created successfully",
      admin: { id: admin._id, email: admin.email },
    });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

// Login Admin
export const loginAdmin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) return res.status(400).json({ success: false, message: "Admin not found" });

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) return res.status(400).json({ success: false, message: "Invalid password" });

    const token = jwt.sign(
      { id: admin._id, email: admin.email },
      adminSecret(),
      { expiresIn: "1d" }
    );
    // ✅ Response পাঠানো
    res.status(200).json({ success: true, token, admin: { id: admin._id, email: admin.email } });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// 🔐 PUT /api/admin/change-password  (logged-in admin)
export const changeAdminPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "বর্তমান ও নতুন password দুটোই দিন" });
    }
    if (typeof newPassword !== "string" || newPassword.length < 8 || newPassword.length > 128) {
      return res.status(400).json({ message: "নতুন password কমপক্ষে ৮ অক্ষরের হতে হবে" });
    }
    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      return res.status(400).json({ message: "নতুন password এ অক্ষর ও সংখ্যা দুটোই থাকতে হবে" });
    }

    const admin = await Admin.findById(req.admin._id);
    if (!admin) return res.status(404).json({ message: "Admin not found" });

    const ok = await bcrypt.compare(String(currentPassword), admin.password);
    if (!ok) return res.status(400).json({ message: "বর্তমান password ভুল" });

    if (await bcrypt.compare(newPassword, admin.password)) {
      return res.status(400).json({ message: "নতুন password আগেরটার মতো হতে পারবে না" });
    }

    admin.password = await bcrypt.hash(newPassword, 12);
    // ১ সেকেন্ড আগে সেট — নিচের নতুন token যেন বাতিল না হয়
    admin.passwordChangedAt = new Date(Date.now() - 1000);
    await admin.save();

    // এই device এ login থাকবে, অন্য সব device থেকে logout হয়ে যাবে
    const token = jwt.sign({ id: admin._id, email: admin.email }, adminSecret(), { expiresIn: "1d" });

    res.json({ success: true, message: "Password বদলানো হয়েছে", token });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


// =====================================================================
// ⚙️ Integration settings (Steadfast, Meta, Notification, Fraud check)
// =====================================================================
import axios from "axios";
import { listSettings, updateSettings } from "../services/settings.js";
import { sendTestNotification } from "../services/notify.js";

export const getIntegrationSettings = async (req, res) => {
  try {
    res.json(await listSettings());
  } catch (err) {
    res.status(500).json({ message: "Settings আনা যায়নি" });
  }
};

export const saveIntegrationSettings = async (req, res) => {
  try {
    const changed = await updateSettings(req.body?.values || {});
    console.log(`⚙️  Settings changed by ${req.admin?.email}: ${changed.join(", ") || "কিছু না"}`);
    res.json({ success: true, changed, settings: await listSettings() });
  } catch (err) {
    res.status(err.statusCode || 500).json({ message: err.statusCode ? err.message : "Save হয়নি" });
  }
};

// 🧪 POST /api/admin/settings/test { channel: telegram | email | whatsapp | steadfast }
export const testIntegration = async (req, res) => {
  const channel = String(req.body?.channel || "");
  try {
    if (channel === "steadfast") {
      const root = (process.env.STEADFAST_API_ROOT || String(process.env.STEADFAST_BASE_URL || "").replace(/\/create_order\/?$/, "")).replace(/\/$/, "");
      if (!root || !process.env.STEADFAST_API_KEY || !process.env.STEADFAST_SECRET_KEY) throw new Error("Steadfast key আর URL দিন");
      const { data } = await axios.get(`${root}/get_balance`, {
        headers: { "Api-Key": process.env.STEADFAST_API_KEY, "Secret-Key": process.env.STEADFAST_SECRET_KEY },
        timeout: 15000,
      });
      return res.json({ ok: true, message: `Steadfast connected ✓${data?.current_balance !== undefined ? ` · Balance: ৳${data.current_balance}` : ""}` });
    }
    await sendTestNotification(channel);
    res.json({ ok: true, message: "Test বার্তা পাঠানো হয়েছে ✓ — দেখে নিন এসেছে কিনা" });
  } catch (err) {
    const msg = err.response?.data?.message || err.response?.data?.description || err.message;
    res.status(400).json({ ok: false, message: String(msg).slice(0, 200) });
  }
};

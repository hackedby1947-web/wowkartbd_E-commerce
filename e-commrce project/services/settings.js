// services/settings.js — admin panel থেকে বদলানো যায় এমন setting
//
// কীভাবে কাজ করে:
//  - admin এ কিছু দিলে সেটা database এ (secret হলে encrypt করে) রাখা হয়
//  - server চালু হলে আর প্রতিবার save এর পর সেগুলো process.env এ বসানো হয়
//    → বাকি সব code আগের মতোই process.env থেকে পড়ে, কিছু বদলাতে হয়নি
//  - admin এ খালি করে দিলে আবার .env এর মান ফিরে আসে
//
// ⚠️ শুধু নিচের তালিকার key গুলোই বদলানো যায় — database, login secret ইত্যাদি সবসময় .env এ

import crypto from "crypto";
import Setting from "../models/Setting.js";

export const SETTING_FIELDS = [
  // 🚚 Steadfast
  { key: "STEADFAST_API_KEY", group: "steadfast", label: "API Key", secret: true },
  { key: "STEADFAST_SECRET_KEY", group: "steadfast", label: "Secret Key", secret: true },
  { key: "STEADFAST_BASE_URL", group: "steadfast", label: "Create order URL", placeholder: "https://portal.packzy.com/api/v1/create_order" },
  { key: "STEADFAST_API_ROOT", group: "steadfast", label: "API root", placeholder: "https://portal.packzy.com/api/v1" },
  { key: "WEBHOOK_SECRET_TOKEN", group: "steadfast", label: "Webhook secret token", secret: true, help: "Steadfast dashboard এর webhook এ একই token দিতে হবে" },

  // 📊 Meta
  { key: "META_PIXEL_ID", group: "meta", label: "Pixel / Dataset ID" },
  { key: "META_CAPI_ACCESS_TOKEN", group: "meta", label: "Conversions API Access Token", secret: true },
  { key: "META_TEST_EVENT_CODE", group: "meta", label: "Test event code", help: "শুধু test এর সময় — live এ খালি রাখুন" },

  // 🔔 Notification
  { key: "TELEGRAM_BOT_TOKEN", group: "notify", label: "Telegram bot token", secret: true },
  { key: "TELEGRAM_CHAT_ID", group: "notify", label: "Telegram chat ID" },
  { key: "ADMIN_EMAIL", group: "notify", label: "Admin email (কমা দিয়ে একাধিক)" },
  { key: "SMTP_HOST", group: "notify", label: "SMTP host", placeholder: "smtp.gmail.com" },
  { key: "SMTP_PORT", group: "notify", label: "SMTP port", placeholder: "465" },
  { key: "SMTP_USER", group: "notify", label: "SMTP user (email)" },
  { key: "SMTP_PASS", group: "notify", label: "SMTP password / App password", secret: true },
  { key: "CALLMEBOT_PHONE", group: "notify", label: "WhatsApp নম্বর (CallMeBot)", placeholder: "8801XXXXXXXXX" },
  { key: "CALLMEBOT_APIKEY", group: "notify", label: "CallMeBot API key", secret: true },

  // 🛡️ Fraud check
  { key: "COURIER_CHECK_PROVIDER", group: "fraud", label: "কোথা থেকে check", type: "select", options: ["steadfast", "fraudbd", "both"] },
  { key: "COURIER_CHECK_AUTO", group: "fraud", label: "নতুন order এ নিজে থেকে check", type: "bool" },
  { key: "FRAUDBD_API_KEY", group: "fraud", label: "FraudBD API key", secret: true },
  { key: "FRAUDBD_SANDBOX", group: "fraud", label: "FraudBD sandbox (test)", type: "bool" },
];

const BY_KEY = Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, f]));

// .env এর আসল মান (admin খালি করলে এটা ফিরে আসে)
const ENV_ORIGINAL = {};

// 🔐 Encryption — SETTINGS_SECRET (না থাকলে JWT_SECRET থেকে)
// ⚠️ পরে এই secret বদলালে আগের save করা secret গুলো আর পড়া যাবে না, admin থেকে আবার দিতে হবে
const encKey = () => crypto.createHash("sha256").update(String(process.env.SETTINGS_SECRET || process.env.JWT_SECRET || "")).digest();

const encrypt = (text) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", encKey(), iv);
  const data = Buffer.concat([c.update(String(text), "utf8"), c.final()]);
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
};

const decrypt = (blob) => {
  const [iv, tag, data] = String(blob).split(".").map((s) => Buffer.from(s, "base64"));
  const d = crypto.createDecipheriv("aes-256-gcm", encKey(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString("utf8");
};

// পুরনো নামে দেওয়া থাকলে (META_CAPI_TOKEN) সেটাও চলবে
const ALIASES = { META_CAPI_ACCESS_TOKEN: ["META_CAPI_TOKEN"] };

function rememberEnv() {
  for (const f of SETTING_FIELDS) {
    if (f.key in ENV_ORIGINAL) continue;
    let v = process.env[f.key];
    if (!v) for (const a of ALIASES[f.key] || []) if (process.env[a]) v = process.env[a];
    ENV_ORIGINAL[f.key] = v || "";
    if (v && !process.env[f.key]) process.env[f.key] = v; // alias → আসল নাম
  }
}

const listeners = new Set();
export const onSettingsChange = (fn) => listeners.add(fn);

function applyValue(key, value) {
  process.env[key] = value || ENV_ORIGINAL[key] || "";
  if (!process.env[key]) delete process.env[key];
}

// server চালু হলে (database connect এর পরে)
export async function loadSettings() {
  rememberEnv();
  const rows = await Setting.find({ key: { $in: Object.keys(BY_KEY) } }).lean();
  let n = 0;
  for (const r of rows) {
    try {
      const v = r.encrypted ? decrypt(r.value) : r.value;
      if (v) {
        applyValue(r.key, v);
        n++;
      }
    } catch {
      console.error(`⚠️ Setting ${r.key} পড়া যায়নি (SETTINGS_SECRET/JWT_SECRET বদলেছে?) — admin থেকে আবার দিন`);
    }
  }
  if (n) console.log(`⚙️  Admin settings loaded (${n})`);
  listeners.forEach((fn) => fn());
}

const mask = (v) => (v.length <= 6 ? "••••" : `••••${v.slice(-4)}`);

// admin panel এ দেখানোর জন্য — secret এর পুরো মান কখনো পাঠানো হয় না
export async function listSettings() {
  rememberEnv();
  const rows = await Setting.find({ key: { $in: Object.keys(BY_KEY) } }).select("key value encrypted updatedAt").lean();
  const saved = Object.fromEntries(rows.map((r) => [r.key, r]));
  return SETTING_FIELDS.map((f) => {
    const current = process.env[f.key] || "";
    const fromAdmin = Boolean(saved[f.key]?.value);
    return {
      ...f,
      set: Boolean(current),
      source: fromAdmin ? "admin" : current ? "env" : "none",
      value: f.secret ? (current ? mask(current) : "") : current,
      updatedAt: saved[f.key]?.updatedAt,
    };
  });
}

/**
 * @param values { KEY: "নতুন মান" | null }  null = admin এর মান মুছে .env এ ফেরা; "" বা না দিলে = যেমন আছে
 */
export async function updateSettings(values = {}) {
  rememberEnv();
  const changed = [];
  for (const [key, raw] of Object.entries(values)) {
    const f = BY_KEY[key];
    if (!f) continue; // তালিকার বাইরের কিছু বদলানো যাবে না

    if (raw === null) {
      await Setting.deleteOne({ key });
      applyValue(key, "");
      changed.push(key);
      continue;
    }

    let v = String(raw).trim();
    if (!v) continue;
    if (v.length > 2000) throw Object.assign(new Error(`${f.label} অনেক বড়`), { statusCode: 400 });
    if (f.type === "bool") v = ["true", "1", "yes", "on"].includes(v.toLowerCase()) ? "true" : "false";
    if (f.type === "select" && !f.options.includes(v)) throw Object.assign(new Error(`${f.label} সঠিক নয়`), { statusCode: 400 });
    if (/URL|ROOT/.test(key) && !/^https:\/\/[^\s]+$/.test(v)) throw Object.assign(new Error(`${f.label} https:// দিয়ে শুরু হতে হবে`), { statusCode: 400 });

    await Setting.updateOne(
      { key },
      { $set: { value: f.secret ? encrypt(v) : v, encrypted: Boolean(f.secret) } },
      { upsert: true }
    );
    applyValue(key, v);
    changed.push(key);
  }
  if (changed.length) listeners.forEach((fn) => fn(changed));
  return changed;
}

// server চালু হওয়ার সাথে সাথে .env এর মান মনে রাখা (META_CAPI_TOKEN নামেও কাজ করবে)
rememberEnv();

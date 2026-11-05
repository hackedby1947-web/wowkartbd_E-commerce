import { useEffect, useMemo, useState } from "react";
import {
  Truck, ShieldAlert, Megaphone, Mail, MessageCircle, Send,
  Eye, EyeOff, Save, RotateCcw, CheckCircle2, AlertTriangle, Loader2,
} from "lucide-react";
import api from "../../api";

// ⚙️ Admin থেকে বদলানো যায় এমন সব key — backend এর utils/appConfig.js এর তালিকার সাথে মিল থাকতে হবে
// type: text | secret | bool | number | email
const GROUPS = [
  {
    title: "Steadfast Courier",
    icon: Truck,
    fields: [
      { key: "STEADFAST_API_KEY", label: "API Key", type: "secret" },
      { key: "STEADFAST_SECRET_KEY", label: "Secret Key", type: "secret" },
      { key: "STEADFAST_BASE_URL", label: "Base URL", type: "text", placeholder: "https://portal.packzy.com/api/v1" },
      { key: "STEADFAST_API_ROOT", label: "API Root (courier check)", type: "text", placeholder: "https://portal.packzy.com/api/v1" },
      { key: "WEBHOOK_SECRET_TOKEN", label: "Webhook Secret Token", type: "secret", hint: "Steadfast panel এ যে webhook token দিয়েছেন, হুবহু সেটাই" },
    ],
  },
  {
    title: "Fraud / Courier Check",
    icon: ShieldAlert,
    fields: [
      { key: "COURIER_CHECK_PROVIDER", label: "Courier Check Provider", type: "text", placeholder: "steadfast" },
      { key: "COURIER_CHECK_AUTO", label: "নতুন অর্ডারে অটো courier check", type: "bool" },
      { key: "FRAUDBD_API_KEY", label: "FraudBD API Key", type: "secret" },
      { key: "FRAUDBD_SANDBOX", label: "FraudBD Sandbox (test mode)", type: "bool" },
      { key: "FRAUDBD_AUTO_CHECK", label: "নতুন অর্ডারে অটো FraudBD check", type: "bool" },
    ],
  },
  {
    title: "Meta (Facebook) Pixel & Conversion API",
    icon: Megaphone,
    fields: [
      { key: "META_PIXEL_ID", label: "Pixel ID", type: "text", placeholder: "1112144428054733" },
      { key: "META_CAPI_TOKEN", label: "Conversion API Access Token", type: "secret" },
      { key: "META_TEST_EVENT_CODE", label: "Test Event Code", type: "text", hint: "শুধু test করার সময় দিন, পরে খালি করে দিন" },
    ],
  },
  {
    title: "Email (SMTP)",
    icon: Mail,
    fields: [
      { key: "ADMIN_EMAIL", label: "অর্ডারের খবর যে email এ যাবে", type: "email", placeholder: "admin@nagarpolli.com" },
      { key: "SMTP_HOST", label: "SMTP Host", type: "text", placeholder: "smtp.gmail.com" },
      { key: "SMTP_PORT", label: "SMTP Port", type: "number", placeholder: "465" },
      { key: "SMTP_USER", label: "SMTP User", type: "text" },
      { key: "SMTP_PASS", label: "SMTP Password / App Password", type: "secret" },
    ],
  },
  {
    title: "WhatsApp (CallMeBot)",
    icon: MessageCircle,
    fields: [
      { key: "CALLMEBOT_PHONE", label: "WhatsApp নম্বর", type: "text", placeholder: "+8801730938111" },
      { key: "CALLMEBOT_APIKEY", label: "CallMeBot API Key", type: "secret" },
    ],
  },
  {
    title: "Telegram",
    icon: Send,
    fields: [
      { key: "TELEGRAM_BOT_TOKEN", label: "Bot Token", type: "secret" },
      { key: "TELEGRAM_CHAT_ID", label: "Chat ID", type: "text" },
    ],
  },
];

const SOURCE_BADGE = {
  db: { text: "Admin থেকে", cls: "bg-indigo-50 text-indigo-600" },
  env: { text: ".env থেকে", cls: "bg-amber-50 text-amber-600" },
  none: { text: "খালি", cls: "bg-gray-100 text-gray-400" },
};

export default function IntegrationSettings() {
  const [info, setInfo] = useState({}); // server থেকে: { KEY: { value, isSet, source, masked, secret } }
  const [draft, setDraft] = useState({}); // শুধু যেগুলো বদলানো হয়েছে
  const [reveal, setReveal] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/api/admin/settings/integrations");
      setInfo(data.settings || {});
      setDraft({});
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Settings load হয়নি" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const changed = useMemo(() => Object.keys(draft).length, [draft]);

  const setField = (key, value) => setDraft((d) => ({ ...d, [key]: value }));

  // value null = admin এর মান মুছে .env এর মানে ফিরে যাওয়া
  const resetField = (key) => setDraft((d) => ({ ...d, [key]: null }));

  const save = async () => {
    if (!changed) return;
    setSaving(true);
    setMsg(null);
    try {
      const { data } = await api.put("/api/admin/settings/integrations", { values: draft });
      setInfo(data.settings || {});
      setDraft({});
      setMsg({ type: "ok", text: "Save হয়েছে — সাথে সাথেই কাজ করবে, server restart লাগবে না" });
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Save হয়নি" });
    } finally {
      setSaving(false);
    }
  };

  const inputValue = (f) => {
    if (f.key in draft) return draft[f.key] ?? "";
    // secret এর আসল মান browser এ আসে না — খালি রাখি, placeholder এ masked দেখায়
    return f.type === "secret" ? "" : info[f.key]?.value ?? "";
  };

  const boolValue = (f) => {
    const v = f.key in draft ? draft[f.key] : info[f.key]?.value;
    return String(v).toLowerCase() === "true";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">
        <Loader2 className="animate-spin" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-gray-900">Integrations</h3>
          <p className="text-[11px] font-medium text-gray-400 mt-1">
            এখানে দেওয়া মান .env এর চেয়ে আগে চলবে। খালি রাখলে .env এর মান ব্যবহার হবে।
          </p>
        </div>
        <button
          onClick={save}
          disabled={!changed || saving}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 text-white rounded-2xl font-black text-sm hover:bg-indigo-600 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {changed ? `Save (${changed})` : "Save"}
        </button>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 p-4 rounded-2xl text-sm font-bold ${
            msg.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {msg.type === "ok" ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          {msg.text}
        </div>
      )}

      {GROUPS.map(({ title, icon: Icon, fields }) => (
        <section key={title} className="p-6 bg-gray-50 rounded-3xl space-y-5">
          <h4 className="flex items-center gap-2 text-sm font-black text-gray-800">
            <Icon size={18} className="text-indigo-600" /> {title}
          </h4>

          {fields.map((f) => {
            const meta = info[f.key] || { source: "none" };
            const pending = f.key in draft;
            const badge = pending
              ? { text: draft[f.key] === null ? "→ .env এ ফিরবে" : "বদলানো হয়েছে", cls: "bg-emerald-50 text-emerald-600" }
              : SOURCE_BADGE[meta.source] || SOURCE_BADGE.none;

            return (
              <div key={f.key} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-black text-gray-500 uppercase tracking-wider">{f.label}</label>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${badge.cls}`}>{badge.text}</span>
                    {meta.source === "db" && !pending && (
                      <button
                        type="button"
                        onClick={() => resetField(f.key)}
                        title="Admin এর মান মুছে .env এর মান ব্যবহার করুন"
                        className="text-gray-400 hover:text-rose-500"
                      >
                        <RotateCcw size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {f.type === "bool" ? (
                  <button
                    type="button"
                    onClick={() => setField(f.key, boolValue(f) ? "false" : "true")}
                    className={`relative w-12 h-6 rounded-full transition-colors ${boolValue(f) ? "bg-indigo-600" : "bg-gray-300"}`}
                    aria-pressed={boolValue(f)}
                  >
                    <span
                      className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all ${
                        boolValue(f) ? "left-7" : "left-1"
                      }`}
                    />
                  </button>
                ) : (
                  <div className="relative">
                    <input
                      type={f.type === "secret" && !reveal[f.key] ? "password" : f.type === "number" ? "number" : f.type === "email" ? "email" : "text"}
                      value={inputValue(f)}
                      onChange={(e) => setField(f.key, e.target.value)}
                      placeholder={
                        f.type === "secret"
                          ? meta.isSet ? `${meta.masked}  (বদলাতে চাইলে নতুন লিখুন)` : "এখনো দেওয়া হয়নি"
                          : f.placeholder || ""
                      }
                      autoComplete="off"
                      spellCheck={false}
                      className="w-full px-4 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-medium text-gray-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 pr-11"
                    />
                    {f.type === "secret" && (
                      <button
                        type="button"
                        onClick={() => setReveal((r) => ({ ...r, [f.key]: !r[f.key] }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        aria-label="দেখান / লুকান"
                      >
                        {reveal[f.key] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    )}
                  </div>
                )}
                {f.hint && <p className="text-[11px] text-gray-400">{f.hint}</p>}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}

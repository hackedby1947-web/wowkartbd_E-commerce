import { useEffect, useMemo, useState } from "react";
import { PlugZap, Loader2, Eye, EyeOff, Send, RotateCcw } from "lucide-react";
import api from "../api";

const GROUPS = [
  { key: "steadfast", title: "🚚 Steadfast Courier", tests: [{ channel: "steadfast", label: "Connection test" }] },
  { key: "meta", title: "📊 Meta (Facebook) Pixel & Conversions API", tests: [] },
  {
    key: "notify",
    title: "🔔 নতুন order / stock কম এর notification",
    tests: [
      { channel: "telegram", label: "Telegram test" },
      { channel: "email", label: "Email test" },
      { channel: "whatsapp", label: "WhatsApp test" },
    ],
  },
  { key: "fraud", title: "🛡️ Fraud check", tests: [] },
];

const SOURCE = {
  admin: { text: "Admin থেকে", cls: "bg-indigo-50 text-indigo-700" },
  env: { text: ".env থেকে", cls: "bg-gray-100 text-gray-600" },
  none: { text: "দেওয়া নেই", cls: "bg-amber-50 text-amber-700" },
};

export default function IntegrationSettings() {
  const [fields, setFields] = useState([]);
  const [draft, setDraft] = useState({}); // key -> নতুন মান (null = admin এর মান মুছুন)
  const [show, setShow] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const [testing, setTesting] = useState(null);
  const [testMsg, setTestMsg] = useState({});

  useEffect(() => {
    api
      .get("/api/admin/settings")
      .then((r) => setFields(Array.isArray(r.data) ? r.data : []))
      .catch(() => setMsg({ type: "error", text: "Settings আনা যায়নি" }))
      .finally(() => setLoading(false));
  }, []);

  const byGroup = useMemo(() => {
    const m = {};
    fields.forEach((f) => (m[f.group] = [...(m[f.group] || []), f]));
    return m;
  }, [fields]);

  // খালি লেখা ("") মানে কিছু বদলায়নি; null মানে admin এর মান মুছে .env
  const changedCount = Object.values(draft).filter((v) => v === null || v !== "").length;

  const save = async () => {
    if (saving || !changedCount) return;
    setSaving(true);
    setMsg(null);
    try {
      const { data } = await api.put("/api/admin/settings", { values: draft });
      setFields(data.settings || []);
      setDraft({});
      setShow({});
      setMsg({ type: "ok", text: `Save হয়েছে ✓ (${data.changed?.length || 0}টি) — সাথে সাথে চালু, server restart লাগবে না` });
    } catch (err) {
      setMsg({ type: "error", text: err.response?.data?.message || "Save হয়নি" });
    } finally {
      setSaving(false);
    }
  };

  const test = async (channel) => {
    if (changedCount) {
      setTestMsg((m) => ({ ...m, [channel]: { type: "error", text: "আগে Save করুন, তারপর test" } }));
      return;
    }
    setTesting(channel);
    try {
      const { data } = await api.post("/api/admin/settings/test", { channel });
      setTestMsg((m) => ({ ...m, [channel]: { type: "ok", text: data.message } }));
    } catch (err) {
      setTestMsg((m) => ({ ...m, [channel]: { type: "error", text: err.response?.data?.message || "Test হয়নি" } }));
    } finally {
      setTesting(null);
    }
  };

  const setVal = (key, value) =>
    setDraft((d) => {
      const next = { ...d };
      if (value === "" ) delete next[key];
      else next[key] = value;
      return next;
    });

  const input = "w-full border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-indigo-500 bg-white";

  const renderField = (f) => {
    const val = draft[f.key];
    const cleared = val === null;
    const src = SOURCE[cleared ? (f.source === "admin" ? "env" : f.source) : f.source] || SOURCE.none;

    let control;
    if (f.type === "bool") {
      const current = val ?? f.value;
      control = (
        <select value={current === "true" ? "true" : current === "false" ? "false" : ""} onChange={(e) => setVal(f.key, e.target.value)} className={input}>
          <option value="">— বাছাই করুন —</option>
          <option value="true">চালু</option>
          <option value="false">বন্ধ</option>
        </select>
      );
    } else if (f.type === "select") {
      control = (
        <select value={val ?? f.value ?? ""} onChange={(e) => setVal(f.key, e.target.value)} className={input}>
          <option value="">— বাছাই করুন —</option>
          {f.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    } else if (f.secret) {
      control = (
        <div className="relative">
          <input
            type={show[f.key] ? "text" : "password"}
            value={typeof val === "string" ? val : ""}
            onChange={(e) => setVal(f.key, e.target.value)}
            placeholder={f.set && !cleared ? `${f.value}  (বদলাতে নতুনটা লিখুন)` : "নতুন মান লিখুন"}
            autoComplete="new-password"
            className={`${input} pr-9`}
          />
          <button
            type="button"
            onClick={() => setShow((s) => ({ ...s, [f.key]: !s[f.key] }))}
            aria-label="দেখুন"
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400"
          >
            {show[f.key] ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      );
    } else {
      control = (
        <input
          value={typeof val === "string" ? val : cleared ? "" : f.value || ""}
          onChange={(e) =>
            setDraft((d) => {
              const next = { ...d };
              if (e.target.value === (f.value || "")) delete next[f.key];
              else next[f.key] = e.target.value; // খালি করলেও লেখা ঘরে খালি দেখায়
              return next;
            })
          }
          placeholder={f.placeholder || ""}
          className={input}
        />
      );
    }

    return (
      <div key={f.key}>
        <div className="flex items-center justify-between gap-2 mb-1">
          <label className="text-xs font-semibold text-gray-700">{f.label}</label>
          <div className="flex items-center gap-1.5">
            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${src.cls}`}>{cleared ? "Save এর পর .env" : src.text}</span>
            {f.source === "admin" && !cleared && (
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, [f.key]: null }))}
                title="Admin এর মান মুছে .env এর মান ব্যবহার"
                className="text-gray-300 hover:text-red-500"
              >
                <RotateCcw size={12} />
              </button>
            )}
          </div>
        </div>
        {control}
        <p className="text-[10px] text-gray-400 mt-0.5 font-mono">{f.key}</p>
        {f.help && <p className="text-[11px] text-gray-500">{f.help}</p>}
      </div>
    );
  };

  return (
    <div className="p-4 md:p-6 bg-[#F8FAFC] min-h-screen pb-28">
      <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
        <PlugZap size={22} className="text-indigo-600" /> API Settings
      </h1>
      <p className="text-sm text-gray-500 mt-1 mb-5">
        Steadfast, Meta, notification আর fraud check এর key এখান থেকে বদলান। Save করলে সাথে সাথে চালু হয়। এখানে খালি থাকলে .env এর মান চলে।
        Secret key গুলো encrypt করে রাখা হয়, পুরোটা আর কখনো দেখানো হয় না।
      </p>

      {loading && <p className="text-sm text-gray-400">Loading...</p>}

      <div className="space-y-5 max-w-4xl">
        {GROUPS.map((g) =>
          byGroup[g.key]?.length ? (
            <section key={g.key} className="bg-white rounded-2xl border border-gray-100 p-5">
              <h2 className="font-bold text-gray-900 mb-4">{g.title}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{byGroup[g.key].map(renderField)}</div>

              {g.tests.length > 0 && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {g.tests.map((t) => (
                      <button
                        key={t.channel}
                        type="button"
                        onClick={() => test(t.channel)}
                        disabled={Boolean(testing)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 hover:border-indigo-300 disabled:opacity-50"
                      >
                        {testing === t.channel ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {g.tests.map((t) =>
                    testMsg[t.channel] ? (
                      <p
                        key={t.channel}
                        className={`text-xs ${testMsg[t.channel].type === "ok" ? "text-emerald-700" : "text-red-600"}`}
                      >
                        {t.label}: {testMsg[t.channel].text}
                      </p>
                    ) : null
                  )}
                </div>
              )}
            </section>
          ) : null
        )}
      </div>

      {/* নিচে আটকে থাকা Save বার */}
      <div className="fixed bottom-0 inset-x-0 md:left-64 bg-white/95 backdrop-blur border-t border-gray-100 px-4 md:px-6 py-3 flex flex-wrap items-center gap-3 z-30">
        <button
          type="button"
          onClick={save}
          disabled={!changedCount || saving}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40"
        >
          {saving && <Loader2 size={16} className="animate-spin" />}
          {saving ? "Saving..." : `Save${changedCount ? ` (${changedCount})` : ""}`}
        </button>
        {changedCount > 0 && (
          <button type="button" onClick={() => setDraft({})} className="text-sm font-semibold text-gray-500">
            বাতিল
          </button>
        )}
        {msg && <p className={`text-sm font-semibold ${msg.type === "ok" ? "text-emerald-700" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </div>
  );
}

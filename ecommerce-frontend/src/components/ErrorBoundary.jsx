import { Component } from "react";
import api from "../api";

// 🛟 কোনো page এ error হলে পুরো site faka না হয়ে এই বার্তা দেখায়
// আর error টা server log এ পাঠায় (কোথায় সমস্যা বোঝার জন্য)
const isChunkError = (err) =>
  /Loading chunk|dynamically imported module|Importing a module script failed|Failed to fetch/i.test(String(err?.message || err));

export function reportClientError(error, extra = {}) {
  try {
    api
      .post("/api/client-errors", {
        message: String(error?.message || error).slice(0, 300),
        stack: String(error?.stack || "").slice(0, 800),
        url: window.location.pathname + window.location.search,
        ...extra,
      })
      .catch(() => {});
  } catch {
    /* ignore */
  }
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  // অন্য page এ গেলে আগের error মুছে যায়
  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error, info) {
    // নতুন version এর কারণে file না পেলে একবার reload
    if (isChunkError(error) && !sessionStorage.getItem("wk_chunk_reload")) {
      sessionStorage.setItem("wk_chunk_reload", "1");
      window.location.reload();
      return;
    }
    reportClientError(error, { component: String(info?.componentStack || "").slice(0, 400) });
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-16 font-nova">
        <div className="max-w-md w-full bg-white rounded-3xl border border-[#F3E6DA] p-8 text-center shadow-sm">
          <p className="text-4xl mb-3">😕</p>
          <h1 className="text-lg font-bold text-[#1B1B1B]">কিছু একটা সমস্যা হয়েছে</h1>
          <p className="text-sm text-[#8A8178] mt-2">
            আবার চেষ্টা করুন। আপনার cart আর লেখা তথ্য রাখা আছে।
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem("wk_chunk_reload");
                window.location.reload();
              }}
              className="px-5 py-3 rounded-xl bg-[#F26A1B] text-white font-bold"
            >
              আবার চেষ্টা করুন
            </button>
            <a href="/" className="px-5 py-3 rounded-xl border border-[#F3E6DA] text-[#2A2622] font-semibold">
              Home এ যান
            </a>
          </div>
        </div>
      </div>
    );
  }
}

import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Clock, CheckCircle, XCircle, Trash2,
  Send, ChevronDown, ChevronUp, RefreshCw, Inbox,
  AlertCircle, User, Tag, MessageSquare
} from 'lucide-react';
import api from '../../api';
import toast from 'react-hot-toast';

const statusConfig = {
  open:    { label: 'অপেক্ষারত',   color: 'bg-amber-100 text-amber-700 border-amber-200',  icon: <AlertCircle size={12} /> },
  replied: { label: 'উত্তর দেওয়া', color: 'bg-blue-100 text-blue-700 border-blue-200',    icon: <CheckCircle size={12} /> },
  closed:  { label: 'বন্ধ',         color: 'bg-gray-100 text-gray-500 border-gray-200',     icon: <XCircle size={12} /> },
};

const timeAgo = (date) => {
  if (!date) return '—';
  const diff = Math.floor((Date.now() - new Date(date)) / 1000);
  if (diff < 60)    return `${diff} সেকেন্ড আগে`;
  if (diff < 3600)  return `${Math.floor(diff / 60)} মিনিট আগে`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} ঘণ্টা আগে`;
  return `${Math.floor(diff / 86400)} দিন আগে`;
};

export default function Tickets() {
  const [groups, setGroups]               = useState([]);
  const [loading, setLoading]             = useState(true);
  const [expandedGroup, setExpandedGroup] = useState(null);
  const [expandedTicket, setExpandedTicket] = useState(null);
  const [replyText, setReplyText]         = useState({});
  const [sending, setSending]             = useState(null);
  const [filterStatus, setFilterStatus]   = useState('all');

  // ─── Fetch ────────────────────────────────────────────────────────────────
  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/tickets/grouped');
      setGroups(res.data);
    } catch {
      toast.error('টিকেট লোড করা যায়নি!');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  // ─── Reply ────────────────────────────────────────────────────────────────
  const handleReply = async (ticketId) => {
    const msg = replyText[ticketId]?.trim();
    if (!msg) return toast.error('রিপ্লাই লিখুন!');
    setSending(ticketId);
    try {
      await api.post(`/api/tickets/${ticketId}/reply`, { message: msg });
      toast.success('রিপ্লাই পাঠানো হয়েছে! ইমেইল গেছে ✅');
      setReplyText(prev => ({ ...prev, [ticketId]: '' }));
      fetchTickets();
    } catch {
      toast.error('রিপ্লাই পাঠানো যায়নি!');
    } finally {
      setSending(null);
    }
  };

  // ─── Status ───────────────────────────────────────────────────────────────
  const handleStatus = async (ticketId, status) => {
    try {
      await api.patch(`/api/tickets/${ticketId}/status`, { status });
      toast.success('স্ট্যাটাস আপডেট হয়েছে!');
      fetchTickets();
    } catch {
      toast.error('স্ট্যাটাস আপডেট হয়নি!');
    }
  };

  // ─── Delete ───────────────────────────────────────────────────────────────
  const handleDelete = async (ticketId) => {
    if (!window.confirm('এই টিকেটটি ডিলিট করবেন?')) return;
    try {
      await api.delete(`/api/tickets/${ticketId}`);
      toast.success('টিকেট ডিলিট হয়েছে!');
      fetchTickets();
    } catch {
      toast.error('ডিলিট হয়নি!');
    }
  };

  // ─── Filter ───────────────────────────────────────────────────────────────
  const filteredGroups = groups
    .map(group => ({
      ...group,
      tickets: filterStatus === 'all'
        ? group.tickets
        : group.tickets.filter(t => t.status === filterStatus)
    }))
    .filter(group => group.tickets.length > 0);

  const allTickets = groups.flatMap(g => g.tickets);
  const counts = {
    all:     allTickets.length,
    open:    allTickets.filter(t => t.status === 'open').length,
    replied: allTickets.filter(t => t.status === 'replied').length,
    closed:  allTickets.filter(t => t.status === 'closed').length,
  };

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">

      {/* Header */}
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">সাপোর্ট টিকেট</h1>
          <p className="text-slate-400 mt-1 text-sm">সকল টিকেট ম্যানেজ করুন এবং রিপ্লাই দিন</p>
        </div>
        <button
          onClick={fetchTickets}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm transition-colors self-start"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          রিফ্রেশ
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {[
          { key: 'all',     label: 'সব' },
          { key: 'open',    label: 'অপেক্ষারত' },
          { key: 'replied', label: 'উত্তর দেওয়া' },
          { key: 'closed',  label: 'বন্ধ' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilterStatus(f.key)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${
              filterStatus === f.key
                ? 'bg-indigo-600 border-indigo-500 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
            }`}
          >
            {f.label}
            <span className="ml-2 text-xs opacity-70">{counts[f.key]}</span>
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <RefreshCw size={24} className="animate-spin mr-3" />
          লোড হচ্ছে...
        </div>
      )}

      {/* Empty */}
      {!loading && filteredGroups.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-slate-500">
          <Inbox size={48} className="mb-4 opacity-30" />
          <p className="text-lg">কোনো টিকেট নেই</p>
        </div>
      )}

      {/* Grouped List */}
      {!loading && (
        <div className="space-y-4">
          {filteredGroups.map(group => {
            const isGroupOpen   = expandedGroup === group._id;
            const groupOpenCount = group.tickets.filter(t => t.status === 'open').length;

            return (
              <div
                key={group._id}
                className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                  isGroupOpen
                    ? 'border-indigo-500/40 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                }`}
              >
                {/* ── Group header ── */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer"
                  onClick={() => setExpandedGroup(isGroupOpen ? null : group._id)}
                >
                  <div className="w-9 h-9 rounded-full bg-indigo-600/30 flex items-center justify-center shrink-0">
                    <User size={16} className="text-indigo-400" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-white text-sm">{group.name}</span>
                      {groupOpenCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border font-medium bg-amber-100 text-amber-700 border-amber-200">
                          <AlertCircle size={11} /> {groupOpenCount}টি অপেক্ষারত
                        </span>
                      )}
                    </div>
                    <p className="text-slate-400 text-xs mt-0.5 truncate">
                      <Mail size={10} className="inline mr-1" />{group.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-slate-500 text-xs flex items-center gap-1">
                      <MessageSquare size={12} /> {group.tickets.length}টি
                    </span>
                    {isGroupOpen
                      ? <ChevronUp size={16} className="text-slate-400" />
                      : <ChevronDown size={16} className="text-slate-400" />
                    }
                  </div>
                </div>

                {/* ── Individual tickets ── */}
                {isGroupOpen && (
                  <div className="border-t border-slate-800 divide-y divide-slate-800/60">
                    {group.tickets.map(ticket => {
                      const isTicketOpen = expandedTicket === ticket._id;
                      const st = statusConfig[ticket.status] || statusConfig.open;

                      return (
                        <div key={ticket._id} className="bg-slate-900/40">

                          {/* Ticket row */}
                          <div
                            className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-slate-800/30 transition-colors"
                            onClick={() => setExpandedTicket(isTicketOpen ? null : ticket._id)}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border font-medium ${st.color}`}>
                                  {st.icon} {st.label}
                                </span>
                                <span className="text-slate-200 text-sm font-medium truncate">
                                  <Tag size={11} className="inline mr-1 text-slate-500" />
                                  {ticket.subject}
                                </span>
                              </div>
                              {/* ✅ message preview — এখন ঠিকমতো দেখাবে */}
                              <p className="text-slate-500 text-xs mt-0.5 truncate">
                                {ticket.message
                                  ? ticket.message.substring(0, 80) + (ticket.message.length > 80 ? '...' : '')
                                  : '—'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-slate-600 text-xs hidden sm:block">
                                <Clock size={10} className="inline mr-1" />
                                {timeAgo(ticket.createdAt)}
                              </span>
                              {isTicketOpen
                                ? <ChevronUp size={14} className="text-slate-500" />
                                : <ChevronDown size={14} className="text-slate-500" />
                              }
                            </div>
                          </div>

                          {/* ── Ticket detail (expanded) ── */}
                          {isTicketOpen && (
                            <div className="px-4 pb-4 pt-2 space-y-4 bg-slate-900/60">

                              {/* Full message */}
                              <div className="bg-slate-800/60 rounded-lg p-4">
                                <p className="text-xs text-slate-500 mb-2 uppercase tracking-wider font-medium">বার্তা</p>
                                <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                                  {ticket.message || '—'}
                                </p>
                              </div>

                              {/* Previous replies */}
                              {ticket.replies?.length > 0 && (
                                <div className="space-y-2">
                                  <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">পূর্ববর্তী রিপ্লাই</p>
                                  {ticket.replies.map((r, i) => (
                                    <div key={i} className="bg-indigo-900/30 border border-indigo-800/40 rounded-lg p-3">
                                      <p className="text-slate-200 text-sm whitespace-pre-wrap">{r.message}</p>
                                      <p className="text-xs text-indigo-400 mt-1">
                                        <Clock size={10} className="inline mr-1" />{timeAgo(r.repliedAt)}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Reply textarea */}
                              <div>
                                <p className="text-xs text-slate-500 uppercase tracking-wider font-medium mb-2">রিপ্লাই দিন</p>
                                <textarea
                                  rows={3}
                                  value={replyText[ticket._id] || ''}
                                  onChange={e => setReplyText(prev => ({ ...prev, [ticket._id]: e.target.value }))}
                                  placeholder="আপনার রিপ্লাই লিখুন... (ইমেইলেও যাবে)"
                                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-500 resize-none transition-colors"
                                />
                              </div>

                              {/* Actions */}
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  onClick={() => handleReply(ticket._id)}
                                  disabled={sending === ticket._id}
                                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm rounded-lg font-medium transition-colors"
                                >
                                  {sending === ticket._id
                                    ? <RefreshCw size={14} className="animate-spin" />
                                    : <Send size={14} />}
                                  রিপ্লাই পাঠান
                                </button>

                                <select
                                  value={ticket.status}
                                  onChange={e => handleStatus(ticket._id, e.target.value)}
                                  className="px-3 py-2 bg-slate-800 border border-slate-700 text-slate-300 text-sm rounded-lg outline-none focus:border-indigo-500 cursor-pointer"
                                >
                                  <option value="open">অপেক্ষারত</option>
                                  <option value="replied">উত্তর দেওয়া</option>
                                  <option value="closed">বন্ধ করুন</option>
                                </select>

                                <button
                                  onClick={() => handleDelete(ticket._id)}
                                  className="flex items-center gap-2 px-3 py-2 bg-red-900/40 hover:bg-red-800/60 border border-red-800/50 text-red-400 text-sm rounded-lg transition-colors ml-auto"
                                >
                                  <Trash2 size={14} />
                                  ডিলিট
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

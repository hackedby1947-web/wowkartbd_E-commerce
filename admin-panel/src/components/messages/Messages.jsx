import React, { useState, useRef, useEffect } from "react";
import { Search, MoreVertical, Send, Paperclip, Smile, Zap, User, ArrowLeft } from "lucide-react";
import { createAdminSocket } from "../../socket/socket";
import api from "../../api";

// autoConnect false — login এর পরে page খুললে তখন token সহ connect হবে
const socket = createAdminSocket({ autoConnect: false });

const Messages = () => {
  const [selectedChat, setSelectedChat]   = useState(null);
  const [messageText, setMessageText]     = useState("");
  const [contacts, setContacts]           = useState([]);
  const [messages, setMessages]           = useState([]);
  const [searchText, setSearchText]       = useState("");
  const chatEndRef                        = useRef(null);
  const selectedChatRef                   = useRef(null);

  // ─── Sync ref ────────────────────────────────────────────────────────────
  useEffect(() => {
    const userId = selectedChat?.user?._id || selectedChat?._id;
    selectedChatRef.current = userId ? String(userId) : null;
  }, [selectedChat]);

  // ─── Fetch + Socket ───────────────────────────────────────────────────────
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await api.get("/api/messages/conversations");
        setContacts(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Fetch Error:", err);
      }
    };

    fetchConversations();

    const handleNewMessage = (msg) => {
      const msgUserId        = String(msg.user?._id || msg.user);
      const currentSelected  = selectedChatRef.current;

      setContacts(prev => {
        const updated = [...prev];
        const index   = updated.findIndex(
          c => String(c.user?._id || c._id) === msgUserId
        );

        if (index !== -1) {
          const isChatOpen = currentSelected === msgUserId;
          updated[index] = {
            ...updated[index],
            lastMessage: msg.text,
            lastTime:    msg.createdAt,
            unread: isChatOpen ? 0 : (updated[index].unread || 0) + 1,
          };
          const [movedItem] = updated.splice(index, 1);
          updated.unshift(movedItem);
          return updated;
        } else {
          fetchConversations();
          return prev;
        }
      });

      if (currentSelected === msgUserId) {
        setMessages(prev => {
          if (prev.some(m => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
    };

    if (!socket.connected) socket.connect();
    socket.on("newMessageAdmin", handleNewMessage);
    return () => {
      socket.off("newMessageAdmin", handleNewMessage);
      socket.disconnect();
    };
  }, []);

  // ─── Fetch messages ───────────────────────────────────────────────────────
  const fetchMessages = async (userId) => {
    try {
      const res = await api.get(`/api/messages/admin/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error(err);
      setMessages([]);
    }
  };

  // ─── Send ─────────────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!messageText.trim() || !selectedChat) return;
    try {
      await api.post("/api/messages/send", {
        userId: selectedChat.user?._id || selectedChat._id,
        text:   messageText,
        sender: "admin",
      });
      setMessageText("");
    } catch (err) {
      console.error("Send error:", err);
    }
  };

  // ─── Scroll ───────────────────────────────────────────────────────────────
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Select chat ──────────────────────────────────────────────────────────
  const handleSelectChat = async (c) => {
    const userId = String(c.user?._id || c._id);
    setSelectedChat(c);
    socket.emit("joinChat", userId);
    fetchMessages(userId);

    try {
      await api.put(`/api/messages/seen/${userId}`);
    } catch (err) {
      console.error(err);
    }

    setContacts(prev =>
      prev.map(item =>
        String(item.user?._id || item._id) === userId ? { ...item, unread: 0 } : item
      )
    );
  };

  // ─── Back (mobile) ────────────────────────────────────────────────────────
  const handleBack = () => setSelectedChat(null);

  // ─── Search filter ────────────────────────────────────────────────────────
  const filteredContacts = contacts.filter(c =>
    (c.user?.name || "").toLowerCase().includes(searchText.toLowerCase())
  );

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="flex h-[calc(100vh-64px)] md:h-[85vh] w-full bg-[#050505] text-gray-200 overflow-hidden font-sans p-2 md:p-4 gap-3">

      {/* ── LEFT: Contact list ── */}
      <div className={`
        flex flex-col bg-[#0f111a] rounded-3xl border border-white/5 overflow-hidden
        transition-all duration-300
        ${selectedChat ? 'hidden md:flex' : 'flex'}
        w-full md:w-80 shrink-0
      `}>

        {/* Header */}
        <div className="p-5 flex justify-between items-center bg-white/5 border-b border-white/5">
          <h2 className="text-xl font-black bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent italic">
            CHATS
          </h2>
          <div className="bg-white/10 p-2 rounded-xl border border-white/10 cursor-pointer hover:bg-white/20 transition-all">
            <Zap size={16} className="text-yellow-400" />
          </div>
        </div>

        {/* Search */}
        <div className="p-3">
          <div className="relative group">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-indigo-400 transition-all"
              size={16}
            />
            <input
              type="text"
              placeholder="খুঁজুন..."
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              className="w-full bg-[#161925] border border-white/5 py-2.5 pl-11 pr-4 rounded-2xl focus:outline-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 transition-all text-sm"
            />
          </div>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1 py-1 custom-scrollbar-unique">
          {filteredContacts.length === 0 && (
            <p className="text-center text-gray-600 text-sm py-8">কোনো conversation নেই</p>
          )}
          {filteredContacts.map(c => (
            <div
              key={c._id}
              onClick={() => handleSelectChat(c)}
              className={`group flex items-center gap-3 p-3 cursor-pointer rounded-2xl transition-all duration-200 relative ${
                selectedChat?._id === c._id
                  ? "bg-indigo-600 shadow-lg shadow-indigo-600/20"
                  : "hover:bg-white/5 border border-transparent hover:border-white/5"
              }`}
            >
              {/* Avatar */}
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-bold text-lg shadow-md shrink-0 ${
                selectedChat?._id === c._id
                  ? "bg-white/20 text-white"
                  : "bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
              }`}>
                {c.user?.name?.[0]?.toUpperCase() || 'C'}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-0.5">
                  <h4 className={`font-bold truncate text-sm ${
                    selectedChat?._id === c._id ? "text-white" : "text-gray-100"
                  }`}>
                    {c.user?.name || "Customer"}
                  </h4>
                  <div className="flex items-center gap-1.5 shrink-0 ml-1">
                    {c.unread > 0 && (
                      <span className="bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                        {c.unread}
                      </span>
                    )}
                    <span className="text-[10px] opacity-50">
                      {c.lastTime
                        ? new Date(c.lastTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : ""}
                    </span>
                  </div>
                </div>
                <p className={`text-xs truncate ${
                  selectedChat?._id === c._id ? "text-indigo-100" : "text-gray-500"
                }`}>
                  {c.lastMessage || "Waiting for response..."}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── RIGHT: Chat window ── */}
      <div className={`
        flex-1 flex flex-col bg-[#0f111a] rounded-3xl border border-white/5 overflow-hidden
        ${selectedChat ? 'flex' : 'hidden md:flex'}
      `}>

        {selectedChat ? (
          <>
            {/* Chat header */}
            <div className="p-4 px-5 flex items-center justify-between bg-white/5 border-b border-white/5 z-20">
              <div className="flex items-center gap-3">
                {/* ✅ Mobile back button */}
                <button
                  onClick={handleBack}
                  className="md:hidden p-2 rounded-xl hover:bg-white/10 transition-all text-gray-400 hover:text-white mr-1"
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="relative">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg">
                    {selectedChat?.user?.name?.[0]?.toUpperCase() || 'C'}
                  </div>
                  <span className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-[#0f111a] rounded-full"></span>
                </div>

                <div>
                  <h3 className="font-black text-white text-base tracking-wide uppercase italic leading-tight">
                    {selectedChat?.user?.name || "Customer"}
                  </h3>
                  <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">Online</span>
                </div>
              </div>

              <button className="p-2 hover:bg-white/10 rounded-xl transition-all text-gray-400 hover:text-white">
                <MoreVertical size={18} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4 custom-scrollbar-unique bg-[#0f111a]">
              {messages.map(msg => {
                const isAdmin = msg.sender === "admin";
                return (
                  <div
                    key={msg._id}
                    className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}
                  >
                    <div className={`max-w-[80%] md:max-w-[60%] ${isAdmin ? "text-right" : "text-left"}`}>
                      <div className={`px-4 py-3 rounded-2xl shadow-lg text-sm leading-relaxed ${
                        isAdmin
                          ? "bg-gradient-to-tr from-indigo-600 to-purple-600 text-white rounded-tr-none"
                          : "bg-[#1c1f2e] border border-white/5 text-gray-200 rounded-tl-none"
                      }`}>
                        {msg.text}
                      </div>
                      <span className="text-[10px] mt-1 block opacity-40 text-gray-400">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={chatEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 md:p-5 shrink-0">
              <div className="flex items-center gap-2 bg-[#1c1f2e] p-2 pl-4 rounded-2xl border border-white/10 focus-within:border-indigo-500/50 transition-all">
                <Smile className="text-gray-500 hover:text-indigo-400 cursor-pointer transition-colors shrink-0" size={18} />
                <Paperclip className="text-gray-500 hover:text-indigo-400 cursor-pointer transition-colors shrink-0 hidden sm:block" size={18} />
                <input
                  type="text"
                  placeholder="মেসেজ লিখুন..."
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSend()}
                  className="flex-1 py-2 bg-transparent focus:outline-none text-white text-sm min-w-0"
                />
                <button
                  onClick={handleSend}
                  className="w-10 h-10 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl flex items-center justify-center transition-all shadow-lg active:scale-90 shrink-0"
                >
                  <Send size={17} />
                </button>
              </div>
            </div>
          </>
        ) : (
          /* Empty state (desktop only) */
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 opacity-20">
            <div className="w-20 h-20 bg-white/5 rounded-[32px] flex items-center justify-center rotate-12 border border-white/10">
              <User size={40} />
            </div>
            <h3 className="text-lg font-black italic tracking-widest text-white">
              SELECT A CONVERSATION
            </h3>
          </div>
        )}
      </div>

      <style>{`
        .custom-scrollbar-unique::-webkit-scrollbar { width: 3px; }
        .custom-scrollbar-unique::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar-unique::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); border-radius: 10px; }
        .custom-scrollbar-unique:hover::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.2); }
      `}</style>
    </div>
  );
};

export default Messages;

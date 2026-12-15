"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Suspense } from "react";
import { SITE_NAME_SHORT } from "@/lib/site";

type Msg = { _id: string; body: string; senderId: string; sender: { name?: string }; createdAt: string };
type Thread = { conversationId: string; lastMessage: Msg; vendor: { storeName: string; slug: string; id?: string }; peer: { name: string; id?: string } };

function MessagesInner() {
  const params = useSearchParams();
  const vendorPref = params.get("vendor");
  const customerPref = params.get("customer");
  
  const { user, token, vendor } = useAuth();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [body, setBody] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // If URL has ?vendor=xxx, that is our targeted chat
  const defaultTargetVendorId = vendorPref || "";

  const loadThreads = useCallback(() => {
    if (!token) return;
    apiFetch<Thread[]>("/messages/conversations", { token }).then(setThreads);
  }, [token]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (!activeId && threads.length > 0) {
      // Auto-select the first thread if none selected
      setActiveId(threads[0].conversationId);
    }
  }, [threads, activeId]);

  const fetchMessages = useCallback(() => {
    if (!activeId || !token) return;
    apiFetch<Msg[]>(`/messages/thread/${encodeURIComponent(activeId)}`, { token }).then(setMessages);
  }, [activeId, token]);

  useEffect(() => {
    fetchMessages();
    // Simple polling for real-time feel (every 5 seconds)
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  useEffect(() => {
    // Scroll to bottom when messages load or change
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || !token) return;
    
    // Determine who we are sending to based on the active thread or URL params
    const activeThread = threads.find(t => t.conversationId === activeId);
    let targetVendorId = activeThread?.vendor?.id || defaultTargetVendorId;
    let targetCustomerId = customerPref;

    // Fallbacks if we are the vendor replying
    if (user?.role === "vendor") {
      targetVendorId = vendor?._id || targetVendorId;
      targetCustomerId = activeThread?.peer?.id || customerPref;
      if (!targetCustomerId) {
         toast.error("Cannot determine customer to reply to.");
         return;
      }
    }

    if (!targetVendorId) {
      toast.error("Cannot determine vendor to message.");
      return;
    }

    try {
      await apiFetch("/messages", {
        method: "POST",
        body: JSON.stringify(
          user?.role === "vendor"
            ? { vendorId: targetVendorId, customerId: targetCustomerId, body: body.trim() }
            : { vendorId: targetVendorId, body: body.trim() }
        ),
        token,
      });
      setBody("");
      fetchMessages();
      loadThreads();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send");
    }
  };

  if (!user) return <p className="px-4 py-12 text-center text-zinc-500">Sign in to access your messages.</p>;

  const activeThread = threads.find(t => t.conversationId === activeId);
  const chatTitle = user.role === "vendor" 
    ? activeThread?.peer?.name || "Customer Chat" 
    : activeThread?.vendor?.storeName || "Store Chat";

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 h-[calc(100vh-80px)] min-h-[600px] flex flex-col">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 dark:text-white">Messenger</h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Secure real-time chat on {SITE_NAME_SHORT}</p>
      </div>
      
      <div className="flex flex-col lg:flex-row flex-1 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 shadow-sm">
        
        {/* Left Pane: Conversations */}
        <aside className="w-full lg:w-80 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 flex flex-col bg-zinc-50/50 dark:bg-zinc-900/20">
          <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">Inbox</h2>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            {threads.length === 0 ? (
              <div className="p-8 text-center text-sm text-zinc-500">No active conversations.</div>
            ) : (
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                {threads.map((t) => {
                  const isActive = activeId === t.conversationId;
                  const displayName = user.role === "vendor" ? t.peer?.name || "Customer" : t.vendor?.storeName || "Store";
                  
                  return (
                    <li key={t.conversationId}>
                      <button
                        type="button"
                        onClick={() => setActiveId(t.conversationId)}
                        className={`w-full text-left p-4 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800/50 ${
                          isActive ? "bg-amber-50 dark:bg-amber-900/20" : ""
                        }`}
                      >
                        <div className="flex justify-between items-baseline mb-1">
                          <span className={`font-semibold text-sm ${isActive ? "text-amber-900 dark:text-amber-400" : "text-zinc-900 dark:text-zinc-100"}`}>
                            {displayName}
                          </span>
                          <span className="text-[10px] text-zinc-400">
                            {new Date(t.lastMessage?.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 truncate dark:text-zinc-400">
                          {t.lastMessage?.senderId === user._id ? "You: " : ""}
                          {t.lastMessage?.body}
                        </p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Right Pane: Chat Window */}
        <div className="flex-1 flex flex-col bg-white dark:bg-zinc-950">
          {activeId || vendorPref ? (
            <>
              {/* Chat Header */}
              <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex items-center justify-between shadow-sm z-10">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold shadow-inner">
                    {chatTitle.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{chatTitle}</h3>
                    <p className="text-xs text-green-600 dark:text-green-500 flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-green-500"></span> Online
                    </p>
                  </div>
                </div>
              </div>

              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-zinc-50/30 dark:bg-[#0a0a0a]">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-zinc-400 text-sm">
                    Say hello to start the conversation!
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.senderId === user._id;
                    return (
                      <div key={m._id} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                        <div 
                          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                            isMe 
                              ? "bg-amber-600 text-white rounded-br-sm" 
                              : "bg-white border border-zinc-200 text-zinc-800 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-200 rounded-bl-sm"
                          }`}
                        >
                          {m.body}
                        </div>
                        <span className="text-[10px] text-zinc-400 mt-1 mx-1">
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950">
                <form onSubmit={send} className="flex gap-3">
                  <input
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="flex-1 rounded-full border border-zinc-300 bg-zinc-50 px-5 py-3 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    placeholder="Type your message..."
                  />
                  <button
                    type="submit"
                    disabled={!body.trim()}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 shadow-md"
                  >
                    <svg className="h-5 w-5 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                    </svg>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-zinc-400 bg-zinc-50/30 dark:bg-[#0a0a0a]">
              <svg className="w-16 h-16 mb-4 text-zinc-300 dark:text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              <p>Select a conversation to start chatting</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<p className="p-8 text-center text-zinc-500">Loading Messenger...</p>}>
      <MessagesInner />
    </Suspense>
  );
}

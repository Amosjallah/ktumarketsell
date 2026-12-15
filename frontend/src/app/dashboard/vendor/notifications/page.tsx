"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import Link from "next/link";

type NotificationItem = {
  _id: string;
  title: string;
  body: string;
  type?: "order" | "message" | "low_stock" | "out_of_stock" | "order_status" | "system" | string;
  read: boolean;
  createdAt: string;
  meta?: {
    orderId?: string;
    orderNumber?: string;
    conversationId?: string;
    productId?: string;
    productTitle?: string;
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    customerAddress?: string;
    vendorSubtotal?: string;
    vendorPayout?: string;
    paymentMethod?: string;
    status?: string;
    currentStock?: number;
  };
};

type TabCategory = "all" | "order" | "message" | "stock" | "order_status";

export default function VendorNotificationsPage() {
  const { token } = useAuth();
  const [list, setList] = useState<NotificationItem[]>([]);
  const [activeTab, setActiveTab] = useState<TabCategory>("all");
  const [loading, setLoading] = useState<boolean>(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadNotifications = useCallback(() => {
    if (!token) return;
    setLoading(true);
    apiFetch<NotificationItem[]>("/notifications", { token })
      .then((res) => setList(res || []))
      .catch(() => setList([]))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    loadNotifications();
    // Auto refresh every 30s
    const timer = setInterval(() => {
      loadNotifications();
    }, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const markRead = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!token) return;
    try {
      await apiFetch(`/notifications/${id}/read`, { method: "PATCH", token });
      setList((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch {}
  };

  const markAllRead = async () => {
    if (!token) return;
    try {
      await apiFetch("/notifications/read-all", { method: "POST", token });
      setList((prev) => prev.map((n) => ({ ...n, read: true })));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch {}
  };

  const deleteNotification = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!token) return;
    try {
      await apiFetch(`/notifications/${id}`, { method: "DELETE", token });
      setList((prev) => prev.filter((n) => n._id !== id));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch {}
  };

  const clearReadNotifications = async () => {
    if (!token) return;
    try {
      await apiFetch("/notifications/clear-read", { method: "POST", token });
      setList((prev) => prev.filter((n) => !n.read));
      window.dispatchEvent(new Event("notifications-updated"));
    } catch {}
  };

  // Category Filter
  const filteredList = list.filter((n) => {
    if (activeTab === "all") return true;
    if (activeTab === "order") return n.type === "order";
    if (activeTab === "message") return n.type === "message";
    if (activeTab === "stock") return n.type === "low_stock" || n.type === "out_of_stock";
    if (activeTab === "order_status") return n.type === "order_status";
    return true;
  });

  const unreadCount = list.filter((n) => !n.read).length;

  const tabCounts = {
    all: list.length,
    order: list.filter((n) => n.type === "order").length,
    message: list.filter((n) => n.type === "message").length,
    stock: list.filter((n) => n.type === "low_stock" || n.type === "out_of_stock").length,
    order_status: list.filter((n) => n.type === "order_status").length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl font-bold text-zinc-900 dark:text-white">Notifications Center</h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-xs font-black text-white dark:bg-amber-600">
                {unreadCount} UNREAD
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-zinc-500">
            Real-time alerts for customer orders, chats, low stock warnings, and status updates.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300 dark:hover:bg-amber-900/50 transition"
            >
              ✓ Mark All Read
            </button>
          )}
          {list.some((n) => n.read) && (
            <button
              onClick={clearReadNotifications}
              className="rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 transition"
            >
              🗑 Clear Read
            </button>
          )}
          <button
            onClick={loadNotifications}
            className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 transition"
            title="Refresh notifications"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Tabs Filter */}
      <div className="flex border-b border-zinc-200 dark:border-zinc-800 overflow-x-auto">
        {[
          { id: "all", label: "All Alerts", icon: "🔔" },
          { id: "order", label: "Orders & Buyers", icon: "🛒" },
          { id: "message", label: "Messages", icon: "💬" },
          { id: "stock", label: "Stock Alerts", icon: "⚠️" },
          { id: "order_status", label: "Order Status", icon: "📦" },
        ].map((tab) => {
          const count = tabCounts[tab.id as TabCategory];
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabCategory)}
              className={`flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "border-amber-600 text-amber-700 dark:border-amber-500 dark:text-amber-400"
                  : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  activeTab === tab.id
                    ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                    : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Loading state */}
      {loading ? (
        <div className="flex h-48 items-center justify-center text-sm text-zinc-500">
          Loading notifications...
        </div>
      ) : filteredList.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-4xl mb-2">📭</p>
          <p className="text-base font-bold text-zinc-800 dark:text-zinc-200">No notifications here</p>
          <p className="mt-1 text-xs text-zinc-500">
            {activeTab === "all"
              ? "You're all caught up! New orders, messages, and stock alerts will appear here."
              : `No notifications found under "${activeTab.replace("_", " ")}".`}
          </p>
        </div>
      ) : (
        /* Notification List */
        <ul className="space-y-3">
          {filteredList.map((n) => {
            const isExpanded = expandedId === n._id;
            const badgeStyle = getNotificationBadgeStyle(n.type);

            return (
              <li
                key={n._id}
                onClick={() => {
                  if (!n.read) markRead(n._id);
                  setExpandedId(isExpanded ? null : n._id);
                }}
                className={`group relative overflow-hidden rounded-2xl border p-4 transition-all duration-200 cursor-pointer ${
                  n.read
                    ? "border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/60 hover:border-zinc-300 dark:hover:border-zinc-700"
                    : "border-amber-200/80 bg-gradient-to-r from-amber-50/60 to-white dark:border-amber-900/50 dark:from-amber-950/30 dark:to-zinc-900 shadow-sm"
                }`}
              >
                {/* Top Bar */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {/* Category Icon Pill */}
                    <div className={`shrink-0 rounded-xl p-2.5 text-base ${badgeStyle.iconBg}`}>
                      {badgeStyle.icon}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${badgeStyle.tagBg}`}>
                          {badgeStyle.label}
                        </span>
                        {!n.read && (
                          <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                        )}
                        <span className="text-[11px] text-zinc-400">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-sm font-bold text-zinc-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                        {n.title}
                      </h3>

                      {/* Notification Body Preview */}
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-line line-clamp-3">
                        {n.body}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 shrink-0">
                    {!n.read && (
                      <button
                        type="button"
                        onClick={(e) => markRead(n._id, e)}
                        className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-900 transition"
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => deleteNotification(n._id, e)}
                      className="rounded-lg p-1 text-zinc-400 hover:text-red-600 dark:hover:text-red-400 transition opacity-0 group-hover:opacity-100"
                      title="Delete notification"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Expanded Customer Details & Context Cards */}
                {isExpanded && n.meta && (
                  <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800/60 space-y-3" onClick={(e) => e.stopPropagation()}>
                    {/* Customer Info Box for Orders */}
                    {n.meta.customerName && (
                      <div className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40 text-xs space-y-1.5">
                        <p className="font-bold text-zinc-900 dark:text-white uppercase tracking-wider text-[10px]">
                          👤 Customer Contact & Address Info
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-zinc-700 dark:text-zinc-300">
                          <div>
                            <span className="font-semibold text-zinc-500">Name: </span>
                            <span className="font-bold">{n.meta.customerName}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-500">Phone: </span>
                            <a href={`tel:${n.meta.customerPhone}`} className="font-bold text-amber-600 hover:underline">
                              {n.meta.customerPhone}
                            </a>
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-500">Email: </span>
                            <a href={`mailto:${n.meta.customerEmail}`} className="font-bold text-amber-600 hover:underline">
                              {n.meta.customerEmail}
                            </a>
                          </div>
                          <div>
                            <span className="font-semibold text-zinc-500">Payment: </span>
                            <span className="font-bold uppercase">{n.meta.paymentMethod || "COD"}</span>
                          </div>
                          <div className="sm:col-span-2">
                            <span className="font-semibold text-zinc-500">Delivery Address: </span>
                            <span className="font-medium">{n.meta.customerAddress || "Hostel Campus"}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Direct Action Link Buttons */}
                    <div className="flex items-center gap-3 pt-1">
                      {n.meta.orderId && (
                        <Link
                          href={`/dashboard/vendor/orders/${n.meta.orderId}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-amber-500 transition"
                        >
                          📦 Open Full Order Details
                        </Link>
                      )}
                      {n.meta.conversationId && (
                        <Link
                          href={`/dashboard/messages?conversationId=${n.meta.conversationId}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-blue-500 transition"
                        >
                          💬 Open Buyer Chat
                        </Link>
                      )}
                      {(n.type === "low_stock" || n.type === "out_of_stock") && (
                        <Link
                          href="/dashboard/vendor/products"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-red-500 transition"
                        >
                          ✏️ Update Inventory / Restock
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function getNotificationBadgeStyle(type?: string) {
  switch (type) {
    case "order":
      return {
        label: "New Order",
        icon: "🛒",
        iconBg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
        tagBg: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
      };
    case "message":
      return {
        label: "Message",
        icon: "💬",
        iconBg: "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300",
        tagBg: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
      };
    case "low_stock":
      return {
        label: "Low Stock Alert",
        icon: "⚠️",
        iconBg: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
        tagBg: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      };
    case "out_of_stock":
      return {
        label: "Out of Stock",
        icon: "🔴",
        iconBg: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300",
        tagBg: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
      };
    case "order_status":
      return {
        label: "Order Status",
        icon: "📦",
        iconBg: "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300",
        tagBg: "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300",
      };
    default:
      return {
        label: "Notification",
        icon: "🔔",
        iconBg: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300",
        tagBg: "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-300",
      };
  }
}

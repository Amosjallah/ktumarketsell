"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { apiFetch, getPublicOrigin } from "@/lib/api";
import { SITE_NAME_SHORT } from "@/lib/site";
import { toast } from "sonner";

type VendorInfo = {
  _id?: string;
  id?: string;
  storeName?: string;
  whatsappNumber?: string;
  slug?: string;
  logo?: string;
};

type OrderDetail = {
  id: string;
  orderNumber: string;
  totalAmount: number;
  total?: number;
  paymentProvider?: string;
  status?: string;
  createdAt?: string;
  shippingName?: string;
  shippingPhone?: string;
  shippingLine1?: string;
  shippingLine2?: string;
  guestEmail?: string;
  shippingAddress?: {
    name?: string;
    email?: string;
    phone?: string;
    line1?: string;
    line2?: string;
  };
  subOrders?: Array<{
    id: string;
    vendor?: VendorInfo | string;
    vendorId?: string;
    subtotal?: number;
    items?: Array<{
      id?: string;
      productName?: string;
      title?: string;
      quantity: number;
      price?: number;
      unitPrice?: number;
      lineTotal?: number;
    }>;
  }>;
};

function getVendorName(vendor?: VendorInfo | string): string {
  if (!vendor) return "Store Vendor";
  if (typeof vendor === "string") return vendor;
  return vendor.storeName || "Store Vendor";
}

export default function CheckoutSuccessInner() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const reference = params.get("reference") || params.get("trxref");
  const gateway = params.get("gateway");
  const orderNum = params.get("order");
  const demo = params.get("demo");
  const { user, token } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [message, setMessage] = useState("Confirming your order…");
  const [orderDetails, setOrderDetails] = useState<OrderDetail | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (orderNum) {
      apiFetch<{ order: OrderDetail }>(`/orders/public/${orderNum}`)
        .then((res) => {
          if (res.order) setOrderDetails(res.order);
        })
        .catch(() => {});
    }
  }, [orderNum]);

  useEffect(() => {
    if (gateway === "cod" || gateway === "manual") {
      setMessage("Your order has been placed successfully!");
      return;
    }

    if (!user || !token) {
      if (demo || orderNum) setMessage("Thank you! Your order was placed successfully.");
      else setMessage(`Thank you for shopping with ${SITE_NAME_SHORT}.`);
      return;
    }

    if (sessionId) {
      apiFetch("/checkout/verify-session", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
        token,
      })
        .then(() => setMessage("Payment confirmed. Thank you!"))
        .catch(() => setMessage("Order received. Check your email for confirmation."));
      return;
    }

    if (reference) {
      apiFetch("/checkout/verify-paystack", {
        method: "POST",
        body: JSON.stringify({ reference }),
        token,
      })
        .then(() => setMessage("Paystack payment confirmed. Thank you!"))
        .catch(() => setMessage("We could not confirm Paystack yet. If you were charged, check your orders or contact support."));
      return;
    }

    if (gateway === "moolre" && orderNum) {
      apiFetch("/checkout/verify-moolre", {
        method: "POST",
        body: JSON.stringify({ orderNumber: orderNum }),
        token,
      })
        .then(() => setMessage("Moolre payment confirmed. Thank you!"))
        .catch(() =>
          setMessage(
            "We could not confirm Moolre yet. If you already paid, wait a moment and refresh, or open your orders from the dashboard."
          )
        );
      return;
    }

    if (demo || orderNum) setMessage("Thank you! Your order was placed.");
    else setMessage(`Thank you for shopping with ${SITE_NAME_SHORT}.`);
  }, [sessionId, reference, gateway, orderNum, user, token, demo]);

  const trackingId = orderNum || orderDetails?.orderNumber || "EM-ORDER-PENDING";

  const copyTrackingId = () => {
    if (trackingId) {
      navigator.clipboard.writeText(trackingId);
      toast.success("Tracking ID copied to clipboard!");
    }
  };

  const getScannableOrigin = () => {
    if (typeof window === "undefined" || !mounted) return "http://localhost:3000";
    const customOrigin = process.env.NEXT_PUBLIC_PUBLIC_URL || process.env.NEXT_PUBLIC_SITE_ORIGIN;
    if (customOrigin && !customOrigin.includes("localhost")) return customOrigin;

    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : "";
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `http://192.168.43.91${port}`;
    }
    return `${window.location.protocol}//${window.location.host}`;
  };

  const scannableOrigin = getScannableOrigin();
  const trackUrl = `${scannableOrigin}/orders/track?order=${encodeURIComponent(trackingId)}`;
  const qrCodeApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(trackUrl)}&color=0f304d&bgcolor=ffffff`;

  const customerName =
    orderDetails?.shippingAddress?.name ||
    orderDetails?.shippingName ||
    user?.name ||
    "Customer";

  const customerPhone =
    orderDetails?.shippingAddress?.phone ||
    orderDetails?.shippingPhone ||
    user?.phone ||
    "—";

  const deliveryLine1 = orderDetails?.shippingAddress?.line1 || orderDetails?.shippingLine1;
  const deliveryLine2 = orderDetails?.shippingAddress?.line2 || orderDetails?.shippingLine2;
  const deliveryAddress = [deliveryLine1, deliveryLine2].filter(Boolean).join(", ") || "Campus / Hostel Delivery";

  const formattedDate = orderDetails?.createdAt
    ? new Date(orderDetails.createdAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });

  const totalAmount = orderDetails?.totalAmount ?? orderDetails?.total ?? 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 text-center print:p-0 print:max-w-full print:py-0">
      {/* Top Success Badge (Screen Only) */}
      <div className="rounded-full bg-emerald-100 p-3 w-12 h-12 mx-auto flex items-center justify-center dark:bg-emerald-900/30 print:hidden">
        <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-white print:hidden">
        Order Placed Successfully!
      </h1>
      <p className="mt-1 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 print:hidden">{message}</p>

      {/* ── Official Clean & Professional Order Receipt ── */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl dark:border-zinc-800 dark:bg-zinc-900 text-left print:border-zinc-300 print:shadow-none print:bg-white print:text-black print:rounded-none">
        
        {/* Receipt Header Banner */}
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950 px-6 py-5 text-white dark:from-zinc-950 dark:to-neutral-900 print:bg-none print:text-black print:p-0 print:border-b-2 print:border-black">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-serif text-2xl font-bold tracking-tight text-amber-400 print:text-black">{SITE_NAME_SHORT}</span>
                <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300 print:hidden">
                  Official Receipt
                </span>
              </div>
              <p className="mt-0.5 text-xs text-zinc-300 print:text-zinc-600">Campus E-Marketplace • Order Statement</p>
            </div>

            <div className="text-left sm:text-right">
              <span className="inline-block rounded-md bg-white/10 px-2.5 py-1 text-xs font-bold text-amber-300 border border-white/15 print:border-black print:text-black print:bg-zinc-100">
                {gateway === "cod" ? "PAY ON DELIVERY" : "ONLINE PAYMENT"}
              </span>
              <p className="mt-1 text-[11px] text-zinc-300 print:text-zinc-600" suppressHydrationWarning>
                Date: {formattedDate}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          
          {/* Tracking ID & Customer Info Grid with Scannable QR Code */}
          <div className="grid gap-6 sm:grid-cols-3 items-start border-b border-zinc-200/80 pb-6 dark:border-zinc-800 print:border-zinc-300">
            
            {/* Column 1 & 2: Order & Customer Details */}
            <div className="sm:col-span-2 space-y-4">
              {/* Order Tracking Bar */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 dark:border-amber-900/40 dark:bg-amber-950/20 print:border-zinc-300 print:bg-zinc-50">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 print:text-black">
                      Order Tracking ID
                    </p>
                    <p className="font-mono text-lg font-extrabold text-zinc-900 dark:text-white print:text-black tracking-wider">
                      {trackingId}
                    </p>
                  </div>
                  <button
                    onClick={copyTrackingId}
                    type="button"
                    className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-bold text-amber-900 shadow-sm hover:bg-amber-100 dark:bg-zinc-800 dark:text-amber-200 dark:border-amber-800 print:hidden"
                  >
                    Copy ID
                  </button>
                </div>
              </div>

              {/* Customer Details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600">
                    Customer Name
                  </p>
                  <p className="mt-0.5 font-bold text-zinc-900 dark:text-white print:text-black text-sm">
                    {customerName}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600">
                    Telephone Number
                  </p>
                  <p className="mt-0.5 font-semibold text-zinc-800 dark:text-zinc-200 print:text-black">
                    {customerPhone}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600">
                    Delivery Location / Address
                  </p>
                  <p className="mt-0.5 font-medium text-zinc-800 dark:text-zinc-200 print:text-black leading-snug">
                    {deliveryAddress}
                  </p>
                </div>
              </div>
            </div>

            {/* Column 3: Scannable QR Code Scanner Box */}
            <div className="flex flex-col items-center justify-center rounded-xl border border-zinc-200 bg-zinc-50/80 p-3 text-center dark:border-zinc-800 dark:bg-zinc-900/60 print:border-zinc-300 print:bg-white">
              <a
                href={trackUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Click or tap to open live order tracking"
                className="group flex flex-col items-center"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrCodeApiUrl}
                  alt="Order Tracking QR Code"
                  className="h-28 w-28 rounded bg-white p-1 border border-zinc-200 shadow-sm dark:border-zinc-700 transition group-hover:scale-105 group-hover:border-amber-500"
                />
                <p className="mt-2 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 group-hover:underline print:text-black">
                  Scan / Tap to Track
                </p>
              </a>
              <p className="text-[9px] text-zinc-400 dark:text-zinc-500 print:hidden mt-0.5">
                Scan with phone camera or tap code
              </p>
            </div>
          </div>

          {/* Structured Order Items Breakdown Table */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600 mb-2.5">
              Ordered Items Summary
            </p>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 print:border-zinc-300">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 font-semibold text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                  <tr>
                    <th className="px-3.5 py-2.5">Item Description</th>
                    <th className="px-3 py-2.5 text-center">Qty</th>
                    <th className="px-3.5 py-2.5 text-right">Unit Price</th>
                    <th className="px-3.5 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 print:divide-zinc-300">
                  {orderDetails?.subOrders && orderDetails.subOrders.length > 0 ? (
                    orderDetails.subOrders.flatMap((sub) => {
                      const vendorName = getVendorName(sub.vendor);
                      return (sub.items || []).map((item, idx) => {
                        const title = item.productName || item.title || "Product";
                        const unitP = item.price ?? item.unitPrice ?? 0;
                        const lineTot = item.lineTotal ?? (unitP * item.quantity);
                        return (
                          <tr key={item.id || `${sub.id}-${idx}`} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                            <td className="px-3.5 py-2.5">
                              <p className="font-semibold text-zinc-900 dark:text-white print:text-black">{title}</p>
                              <p className="text-[10px] text-amber-700 dark:text-amber-400 print:text-zinc-600 font-medium">
                                Seller: {vendorName}
                              </p>
                            </td>
                            <td className="px-3 py-2.5 text-center font-bold text-zinc-800 dark:text-zinc-200 print:text-black">
                              x{item.quantity}
                            </td>
                            <td className="px-3.5 py-2.5 text-right text-zinc-600 dark:text-zinc-400 print:text-black">
                              GH₵{unitP.toFixed(2)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-bold text-zinc-900 dark:text-white print:text-black">
                              GH₵{lineTot.toFixed(2)}
                            </td>
                          </tr>
                        );
                      });
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="px-4 py-3.5 text-center text-zinc-500">
                        Order items processed. View live tracking for complete breakdown.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Structured Financial Totals Summary */}
          <div className="flex flex-col items-end border-t border-zinc-200/80 pt-3 dark:border-zinc-800 print:border-zinc-300">
            <div className="w-full sm:w-60 space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400 print:text-black">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-zinc-900 dark:text-white print:text-black">
                  GH₵{totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400 print:text-black">
                <span>Campus Delivery Fee:</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400 print:text-black">FREE / Included</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-bold text-zinc-900 dark:text-white print:border-black print:text-black">
                <span>Total Amount:</span>
                <span className="text-base font-extrabold text-amber-600 dark:text-amber-400 print:text-black">
                  GH₵{totalAmount.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Verified Receipt Watermark */}
          <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-3 text-center dark:border-zinc-800 dark:bg-zinc-950/40 print:border-zinc-400 print:bg-zinc-50">
            <p className="font-mono text-[11px] font-bold tracking-widest text-zinc-700 dark:text-zinc-300 print:text-black uppercase">
              ✦ VERIFIED {SITE_NAME_SHORT} OFFICIAL STATEMENT ✦
            </p>
            <p className="mt-0.5 text-[10px] text-zinc-500 dark:text-zinc-400 print:text-zinc-700">
              Present this receipt or Tracking ID ({trackingId}) upon package pickup or delivery.
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons (Outside Print View) */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3 print:hidden">
        <button
          onClick={() => window.print()}
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-xs font-bold text-zinc-800 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
        >
          <span>🖨️</span> Print / Save PDF Receipt
        </button>
        <Link
          href={`/orders/track?id=${encodeURIComponent(trackingId)}`}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 shadow-sm transition hover:bg-amber-400"
        >
          <span>📦</span> Track Live Order
        </Link>
        <Link
          href="/marketplace"
          className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-5 py-2.5 text-xs font-semibold text-zinc-700 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
        >
          Browse Marketplace
        </Link>
      </div>
    </div>
  );
}


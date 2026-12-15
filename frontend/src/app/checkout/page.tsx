"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export type DeliveryForm = {
  name: string;
  email: string;
  line1: string;
  line2: string;
  phone: string;
  altPhone: string;
};

const emptyDelivery: DeliveryForm = {
  name: "",
  email: "",
  line1: "",
  line2: "",
  phone: "",
  altPhone: "",
};

type PaymentOptions = {
  stripe: boolean;
  paystack: boolean;
  moolre: boolean;
  cod?: boolean;
  defaultGateway: string | null;
  currencies: { stripe: string; paystack: string; moolre: string; cod?: string };
};

export default function CheckoutPage() {
  const { user, token } = useAuth();
  const [coupon, setCoupon] = useState("");
  const [shipping, setShipping] = useState<DeliveryForm>(emptyDelivery);
  const [loading, setLoading] = useState(false);
  const [paymentOptions, setPaymentOptions] = useState<PaymentOptions | null>(null);
  const [gateway, setGateway] = useState<"" | "stripe" | "paystack" | "moolre" | "cod">("cod");

  const [isAddressSaved, setIsAddressSaved] = useState(false);

  useEffect(() => {
    if (!user) {
      setIsAddressSaved(false);
      return;
    }
    const cleanEmail = (user.email || "").replace(/\.local$/, ".com");

    // Pre-fill registered user profile address details
    const name = user.shippingName || user.name || "";
    const phone = user.shippingPhone || user.phone || "";
    const altPhone = user.shippingAltPhone || "";
    const line1 = user.shippingLine1 || "";
    const line2 = user.shippingLine2 || "";

    const hasSavedAddress = Boolean(line1 || phone);
    setIsAddressSaved(hasSavedAddress);

    setShipping({
      name,
      email: cleanEmail,
      phone,
      altPhone,
      line1,
      line2,
    });
  }, [user]);

  useEffect(() => {
    apiFetch<PaymentOptions>("/checkout/payment-options", { token })
      .then((o) => setPaymentOptions(o))
      .catch(() => setPaymentOptions({ stripe: false, paystack: false, moolre: false, cod: true, defaultGateway: "cod", currencies: { stripe: "usd", paystack: "GHS", moolre: "GHS", cod: "GHS" } }));
  }, [token]);

  useEffect(() => {
    if (!paymentOptions) return;
    setGateway((g) => {
      if (g) return g;
      const d = (paymentOptions.defaultGateway || "").toLowerCase();
      if (d === "cod" && paymentOptions.cod) return "cod";
      if (d === "paystack" && paymentOptions.paystack) return "paystack";
      if (d === "moolre" && paymentOptions.moolre) return "moolre";
      if (d === "stripe" && paymentOptions.stripe) return "stripe";
      if (paymentOptions.cod !== false) return "cod";
      if (paymentOptions.paystack) return "paystack";
      if (paymentOptions.moolre) return "moolre";
      if (paymentOptions.stripe) return "stripe";
      return "cod";
    });
  }, [paymentOptions]);

  const setField = (key: keyof DeliveryForm, value: string) => {
    setShipping((s) => ({ ...s, [key]: value }));
  };

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiFetch<{ url?: string; demo?: boolean; gateway?: string }>("/checkout/create-session", {
        method: "POST",
        body: JSON.stringify({
          shippingAddress: shipping,
          couponCode: coupon.trim() || undefined,
          gateway: gateway || undefined,
        }),
        token,
      });
      if (res.url) {
        window.location.href = res.url;
      } else {
        toast.error("Could not start checkout");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoading(false);
    }
  };



  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="font-serif text-3xl font-semibold text-zinc-900 dark:text-white">Checkout</h1>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Pay with <strong>Paystack</strong> (cards, bank, mobile money in supported countries) or <strong>Moolre</strong> (hosted
        checkout). Stripe remains available when configured. With no payment keys, checkout runs in demo mode (no charge).
      </p>

      <form onSubmit={pay} className="mt-10 space-y-10">
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-semibold text-zinc-900 dark:text-white">Delivery information</h2>
              <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                We share this address with sellers for fulfillment. Use a number you can answer during delivery hours.
              </p>
            </div>
          </div>

          {user && isAddressSaved && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
              <svg className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <span>
                <strong>Saved Address Loaded:</strong> Your default shipping details have been auto-filled. Any updates you make will save automatically for your next order.
              </span>
            </div>
          )}

          {!user && (
            <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/30 dark:text-amber-300">
              <span>
                <strong>Guest Checkout:</strong> Provide your delivery address below. You can track your order using the <strong>Tracking ID</strong> generated on your receipt.
              </span>
            </div>
          )}

          <div className="mt-6 space-y-4">
            <div>
              <label htmlFor="ship-name" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Full name (recipient) <span className="text-red-600">*</span>
              </label>
              <input
                id="ship-name"
                required
                autoComplete="name"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                value={shipping.name}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="As it should appear on the package"
              />
            </div>
            <div>
              <label htmlFor="ship-email" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Email address <span className="text-red-600">*</span>
              </label>
              <input
                id="ship-email"
                required
                type="email"
                autoComplete="email"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                value={shipping.email}
                onChange={(e) => setField("email", e.target.value)}
                placeholder="For order confirmation and receipt"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ship-phone" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Mobile phone <span className="text-red-600">*</span>
                </label>
                <input
                  id="ship-phone"
                  required
                  type="tel"
                  autoComplete="tel"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  value={shipping.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  placeholder="+233 … or local number"
                />
              </div>
              <div>
                <label htmlFor="ship-altPhone" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  Alternative phone (optional)
                </label>
                <input
                  id="ship-altPhone"
                  type="tel"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                  value={shipping.altPhone}
                  onChange={(e) => setField("altPhone", e.target.value)}
                  placeholder="Additional number"
                />
              </div>
            </div>
            <div>
              <label htmlFor="ship-line1" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Hostel name <span className="text-red-600">*</span>
              </label>
              <input
                id="ship-line1"
                required
                className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                value={shipping.line1}
                onChange={(e) => setField("line1", e.target.value)}
                placeholder="e.g. Pentagon Hostel, Evandy..."
              />
            </div>
            <div>
              <label htmlFor="ship-line2" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Room number (optional)
              </label>
              <input
                id="ship-line2"
                className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                value={shipping.line2}
                onChange={(e) => setField("line2", e.target.value)}
                placeholder="e.g. Block A, Room 101"
              />
            </div>
          </div>
        </section>

        {paymentOptions && (
          <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <h2 className="font-serif text-lg font-semibold text-zinc-900 dark:text-white">Payment method</h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Select how you would like to pay for your order.
            </p>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-amber-500 bg-amber-50/50 p-3 dark:border-amber-600/50 dark:bg-amber-950/20">
                <input
                  type="radio"
                  name="gw"
                  checked={gateway === "cod"}
                  onChange={() => setGateway("cod")}
                  className="mt-1"
                />
                <span>
                  <span className="font-semibold text-zinc-900 dark:text-white">Pay on Delivery (COD)</span>
                  <span className="block text-xs text-zinc-600 dark:text-zinc-400">
                    Pay with cash or mobile money upon package delivery. Instant receipt & tracking ID generated.
                  </span>
                </span>
              </label>

              {paymentOptions.paystack && (
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
                  <input
                    type="radio"
                    name="gw"
                    checked={gateway === "paystack"}
                    onChange={() => setGateway("paystack")}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium text-zinc-900 dark:text-white">Paystack</span>
                    <span className="block text-xs text-zinc-500">Cards, bank transfer, mobile money (online)</span>
                  </span>
                </label>
              )}
              {paymentOptions.moolre && (
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
                  <input
                    type="radio"
                    name="gw"
                    checked={gateway === "moolre"}
                    onChange={() => setGateway("moolre")}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium text-zinc-900 dark:text-white">Moolre</span>
                    <span className="block text-xs text-zinc-500">Hosted checkout (Ghana / Nigeria corridor)</span>
                  </span>
                </label>
              )}
              {paymentOptions.stripe && (
                <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-200 p-3 dark:border-zinc-700">
                  <input
                    type="radio"
                    name="gw"
                    checked={gateway === "stripe"}
                    onChange={() => setGateway("stripe")}
                    className="mt-1"
                  />
                  <span>
                    <span className="font-medium text-zinc-900 dark:text-white">Stripe</span>
                    <span className="block text-xs text-zinc-500">International cards (USD)</span>
                  </span>
                </label>
              )}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="font-serif text-lg font-semibold text-zinc-900 dark:text-white">Coupon</h2>
          <div className="mt-4">
            <label htmlFor="coupon" className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Code (optional)
            </label>
            <input
              id="coupon"
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm uppercase dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              value={coupon}
              onChange={(e) => setCoupon(e.target.value)}
              placeholder="SAVE10"
            />
          </div>
        </section>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-zinc-900 py-3.5 text-sm font-semibold text-amber-100 shadow-sm transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-amber-600 dark:text-neutral-950 dark:hover:bg-amber-500"
        >
          {loading ? "Processing…" : "Continue to payment"}
        </button>
      </form>
    </div>
  );
}

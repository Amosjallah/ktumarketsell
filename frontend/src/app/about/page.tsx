import type { Metadata } from "next";
import Link from "next/link";

import { SITE_NAME, SITE_NAME_SHORT } from "@/lib/site";


export const metadata: Metadata = {
  title: "About us",
  description: `Learn about ${SITE_NAME_SHORT} — our mission, values, and how we support campus commerce.`,
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">About</p>
      <h1 className="font-serif mt-2 text-4xl font-semibold text-zinc-900 dark:text-white">About {SITE_NAME}</h1>
      <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
        {SITE_NAME_SHORT} is a campus-focused multi-vendor marketplace built to connect students, staff, and local sellers in one
        trusted platform.
      </p>



      <section className="mt-14 border-t border-zinc-200 pt-12 dark:border-zinc-800">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">Our mission</h2>
        <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          We make it easy to discover shops, compare products, and checkout securely—while giving vendors simple tools to list
          inventory, fulfill orders, and grow their audience without losing their brand identity.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">What we offer</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            ["Unified marketplace", "Browse many vendors with one cart and structured sub-orders per shop."],
            ["Secure payments", "Stripe-ready checkout with demo mode when keys are not configured."],
            ["Vendor tools", "Dashboards for sellers and admins with approvals, messaging, and analytics."],
            ["Community trust", "Reviews, wishlists, and notifications so shoppers stay informed."],
          ].map(([title, body], idx) => (
            <li key={idx} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-semibold text-zinc-900 dark:text-white">{title}</p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 rounded-2xl border border-zinc-200 bg-gradient-to-br from-amber-50/80 to-sky-50/40 p-8 dark:border-zinc-800 dark:from-amber-950/30 dark:to-sky-950/20">
        <h2 className="font-serif text-xl font-semibold text-zinc-900 dark:text-white">Governance & approvals</h2>
        <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
          New vendor shops go through an admin review before they appear publicly. This helps keep listings legitimate and protects
          buyers on campus.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">Where to next</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/marketplace"
            className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-amber-100 dark:bg-amber-600 dark:text-neutral-950"
          >
            Browse marketplace
          </Link>
          <Link href="/shops" className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-semibold dark:border-zinc-600">
            View all shops
          </Link>
          <Link href="/contact" className="rounded-lg px-5 py-2.5 text-sm font-semibold text-amber-800 hover:underline dark:text-amber-400">
            Contact us
          </Link>
        </div>
      </section>

      <section id="faq" className="mt-16 scroll-mt-24 border-t border-zinc-200 pt-12 dark:border-zinc-800">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">Frequently asked questions</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Quick answers for students, staff, and vendors using {SITE_NAME_SHORT}.
        </p>
        <dl className="mt-8 space-y-4">
          {[
            {
              q: "Who can register?",
              a: "Anyone invited by the deployment can create an account. Institutions may restrict registration to approved email domains—check with your campus IT or marketplace admin.",
            },
            {
              q: "How are vendors vetted?",
              a: "New shops are reviewed by platform administrators before they appear publicly. You can always see a vendor’s profile and approval status from their shop page.",
            },
            {
              q: "What if an order is wrong or missing?",
              a: "Start from your Orders page and contact the vendor through Messages. For unresolved issues, email support with your order number so the team can trace the transaction.",
            },
            {
              q: "Is my payment data stored on this site?",
              a: "Checkout is designed to use your payment provider’s hosted flows where possible. Never share card details over chat—use the official checkout buttons only.",
            },
          ].map((item) => (
            <div key={item.q} className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-800 dark:bg-zinc-900/50">
              <dt className="font-semibold text-zinc-900 dark:text-white">{item.q}</dt>
              <dd className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="campus-resources" className="mt-14 scroll-mt-24 border-t border-zinc-200 pt-12 dark:border-zinc-800">
        <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">Campus resources</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Official channels and in-app tools that work together—bookmark this section during orientation.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            ["Student handbooks", "Follow your faculty’s commerce and safety rules for peer sales and services."],
            ["IT & accounts", "Use your university email where required; reset passwords only through the sign-in screen."],
            ["Accessibility", "Prefer keyboard navigation? Every marketplace view is structured with headings and landmarks."],
            ["Sustainability", "Choose local pickup when offered to cut packaging and last-mile emissions on campus."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="font-semibold text-zinc-900 dark:text-white">{title}</p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/orders" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-600">
            View orders
          </Link>
          <Link href="/dashboard/messages" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-600">
            Open messages
          </Link>
          <Link href="/contact" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-amber-100 dark:bg-amber-600 dark:text-neutral-950">
            Escalate to support
          </Link>
        </div>
      </section>
    </div>
  );
}

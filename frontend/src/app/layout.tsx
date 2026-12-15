import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MainChrome } from "@/components/main-chrome";
import { Suspense } from "react";
import { AuthModalHost } from "@/components/auth-modal";
import { AIChatWidget } from "@/components/ai-chat-widget";
import { ScrollToTop } from "@/components/scroll-to-top";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen bg-zinc-50 font-sans text-neutral-900 antialiased dark:bg-zinc-950 dark:text-zinc-100">
        <Providers>
          <Navbar />
          <main className="min-h-[60vh]">
            <MainChrome>{children}</MainChrome>
          </main>
          <Footer />
          <Suspense fallback={null}>
            <AuthModalHost />
          </Suspense>
          <AIChatWidget />
          <ScrollToTop />
        </Providers>
      </body>
    </html>
  );
}

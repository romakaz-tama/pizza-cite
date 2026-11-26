import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import { site } from "@/config/site";
import { isDemoMode } from "@/config/flags";
import { CartButton, CartDrawer, CartHydrator } from "@/components/CartDrawer";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: `${site.name} — доставка пиццы ${site.cityIn}`, template: `%s — ${site.name}` },
  description: `Горячая пицца, закуски и напитки с доставкой ${site.cityIn} за ${site.delivery.etaMinutes} минут.`,
  openGraph: { type: "website", locale: "ru_KZ", siteName: site.name },
};

export const viewport: Viewport = { themeColor: "#f2600c" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={inter.className}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-white focus:px-4 focus:py-2">
          К содержимому
        </a>
        {isDemoMode() && (
          <div role="note" className="bg-ink px-4 py-2 text-center text-sm text-white">
            <span className="mr-2 rounded bg-brand-500 px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide">Демо</span>
            Демонстрационная версия сайта: заказы не принимаются и не доставляются
          </div>
        )}
        <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:h-[72px]">
            <Link href="/" className="flex items-center gap-3">
              <Logo />
              <span className="leading-tight">
                <span className="block text-lg font-extrabold tracking-tight">{site.name}</span>
                <span className="hidden text-xs text-muted sm:block">
                  Доставка {site.delivery.etaMinutes} мин · {site.city}
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-6">
              <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hidden text-right leading-tight md:block">
                <span className="block font-semibold">{site.phone}</span>
                <span className="text-xs text-muted">
                  ежедневно {site.hours.open}–{site.hours.close}
                </span>
              </a>
              <CartButton />
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto max-w-7xl px-4 pb-24">
          {children}
        </main>

        <footer className="border-t border-line bg-ink text-stone-300">
          <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm sm:grid-cols-3">
            <div>
              <p className="text-base font-bold text-white">{site.name}</p>
              <p className="mt-2">Пицца {site.cityIn}</p>
            </div>
            <div>
              <p className="font-semibold text-white">Доставка</p>
              <p className="mt-2">Минимальный заказ — {site.delivery.minOrder} ₸</p>
              <p>Бесплатно от {site.delivery.freeFrom} ₸</p>
            </div>
            <div>
              <p className="font-semibold text-white">Контакты</p>
              <p className="mt-2">{site.phone}</p>
              <p>Самовывоз: {site.pickupAddress}</p>
            </div>
          </div>
          <p className="pb-6 text-center text-xs text-stone-500">© {new Date().getFullYear()} {site.name}</p>
        </footer>

        <CartDrawer />
        <CartHydrator />
      </body>
    </html>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="size-10" aria-hidden>
      <circle cx="20" cy="20" r="19" fill="#f2600c" />
      <path d="M20 6 L33 30 Q20 36 7 30 Z" fill="#fde9b4" />
      <circle cx="18" cy="20" r="2.5" fill="#dc2626" />
      <circle cx="24" cy="26" r="2.5" fill="#dc2626" />
      <circle cx="15" cy="28" r="2" fill="#dc2626" />
    </svg>
  );
}

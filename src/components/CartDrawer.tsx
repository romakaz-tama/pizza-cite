"use client";

import Link from "next/link";
import { useEffect } from "react";
import { cartCount, cartSubtotal, useCart } from "@/store/cart";
import { formatPrice } from "@/lib/money";
import { site } from "@/config/site";
import { QuantityStepper } from "./QuantityStepper";
import { plural } from "@/lib/plural";

export function CartHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return null;
}

export function CartButton() {
  const lines = useCart((s) => s.lines);
  const open = useCart((s) => s.open);
  const count = cartCount(lines);
  return (
    <button
      type="button"
      onClick={open}
      className="flex items-center gap-3 rounded-full bg-brand-500 px-5 py-2.5 font-semibold text-white transition-colors hover:bg-brand-600"
    >
      <span>Корзина</span>
      {count > 0 && (
        <>
          <span className="h-5 w-px bg-white/40" aria-hidden />
          <span aria-label={`${count} товаров`}>{count}</span>
        </>
      )}
    </button>
  );
}

export function CartDrawer() {
  const { lines, isOpen, close, setQuantity } = useCart();
  const subtotal = cartSubtotal(lines);
  const toFree = site.delivery.freeFrom - subtotal;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Корзина">
      <div className="animate-fade-in absolute inset-0 bg-black/50" onClick={close} />
      <aside className="animate-slide-in absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-surface shadow-2xl">
        <header className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="text-xl font-bold">
            {lines.length
              ? `${cartCount(lines)} ${plural(cartCount(lines), ["товар", "товара", "товаров"])} на ${formatPrice(subtotal)}`
              : "Корзина"}
          </h2>
          <button type="button" onClick={close} aria-label="Закрыть корзину" className="text-2xl leading-none">
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-lg font-semibold">Пока здесь пусто</p>
            <p className="text-sm text-muted">Добавьте пиццу или закуску из меню</p>
            <button type="button" onClick={close} className="mt-4 rounded-full bg-brand-500 px-6 py-2.5 font-semibold text-white">
              Вернуться в меню
            </button>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-3 overflow-y-auto p-4">
              {lines.map((l) => (
                <li key={l.key} className="rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex gap-3">
                    <span className="mt-1 size-10 shrink-0 rounded-full" style={{ background: l.accent }} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{l.name}</p>
                      <p className="text-xs text-muted">{l.details}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <span className="font-semibold">{formatPrice(l.unitPrice * l.quantity)}</span>
                    <QuantityStepper value={l.quantity} onChange={(q) => setQuantity(l.key, q)} />
                  </div>
                </li>
              ))}
            </ul>
            <footer className="space-y-3 border-t border-line bg-white p-6">
              {toFree > 0 && (
                <p className="rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
                  Ещё {formatPrice(toFree)} — и доставка бесплатно
                </p>
              )}
              <div className="flex justify-between text-lg font-bold">
                <span>Сумма заказа</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <Link
                href="/checkout"
                onClick={close}
                className="block rounded-full bg-brand-500 py-3.5 text-center font-semibold text-white hover:bg-brand-600"
              >
                К оформлению заказа
              </Link>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

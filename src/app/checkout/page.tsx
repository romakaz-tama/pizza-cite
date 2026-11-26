import type { Metadata } from "next";
import { CheckoutForm } from "./CheckoutForm";
import { isDemoMode } from "@/config/flags";

export const metadata: Metadata = { title: "Оформление заказа", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-5xl pt-8">
      <h1 className="text-3xl font-bold">Оформление заказа</h1>
      <CheckoutForm demo={isDemoMode()} />
    </div>
  );
}

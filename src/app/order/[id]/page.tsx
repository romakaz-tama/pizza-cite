import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder } from "@/server/orders";
import { ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-input";
import { formatPrice } from "@/lib/money";
import { formatKzPhone } from "@/lib/phone";
import { cn } from "@/lib/cn";
import { site } from "@/config/site";
import { AutoRefresh } from "./AutoRefresh";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Статус заказа", robots: { index: false } };

const STEPS: OrderStatus[] = ["new", "accepted", "cooking", "delivering", "completed"];

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await getOrder(id);
  if (!order) notFound();

  const steps = order.fulfillment === "pickup" ? STEPS.filter((s) => s !== "delivering") : STEPS;
  const currentIdx = steps.indexOf(order.status);
  const final = order.status === "completed" || order.status === "cancelled";

  return (
    <div className="mx-auto max-w-2xl pt-8">
      {!final && <AutoRefresh seconds={15} />}
      <p className="text-sm text-muted">Заказ №{order.number}</p>
      <h1 className="text-3xl font-bold">
        {order.status === "cancelled" ? "Заказ отменён" : order.status === "completed" ? "Приятного аппетита!" : "Спасибо, заказ принят!"}
      </h1>
      {!final && (
        <p className="mt-2 text-muted">
          {order.fulfillment === "delivery"
            ? `Привезём примерно за ${site.delivery.etaMinutes} минут. Оператор может перезвонить на ${formatKzPhone(order.phone)}.`
            : `Заберите заказ по адресу: ${site.pickupAddress}`}
        </p>
      )}

      {order.status !== "cancelled" && (
        <ol className="mt-8 grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => (
            <li key={s} className="text-center text-xs">
              <div className={cn("mb-2 h-2 rounded-full", i <= currentIdx ? "bg-brand-500" : "bg-stone-200")} />
              <span className={cn(i === currentIdx ? "font-semibold text-ink" : "text-muted")}>
                {s === "completed" && order.fulfillment === "pickup" ? "Выдан" : ORDER_STATUS_LABEL[s]}
              </span>
            </li>
          ))}
        </ol>
      )}

      <section className="mt-8 rounded-3xl bg-white p-6 shadow-sm">
        <ul className="space-y-3">
          {order.items.map((it) => (
            <li key={it.id} className="flex justify-between gap-4 text-sm">
              <div>
                <p className="font-medium">
                  {it.name} <span className="text-muted">× {it.quantity}</span>
                </p>
                <p className="text-xs text-muted">
                  {[it.details, ...it.toppings.map((t) => `+ ${t.name}`)].filter(Boolean).join(", ")}
                </p>
              </div>
              <span className="whitespace-nowrap font-semibold">{formatPrice(it.unitPrice * it.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-line pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Доставка</dt>
            <dd>{order.deliveryFee ? formatPrice(order.deliveryFee) : "Бесплатно"}</dd>
          </div>
          <div className="flex justify-between text-lg font-bold">
            <dt>Итого</dt>
            <dd>{formatPrice(order.total)}</dd>
          </div>
        </dl>
        {order.address && (
          <p className="mt-4 text-sm text-muted">
            Адрес: {order.address.street}, {order.address.house}
            {order.address.apartment && `, кв. ${order.address.apartment}`}
          </p>
        )}
      </section>

      <Link href="/" className="mt-6 inline-block font-semibold text-brand-600 hover:underline">
        ← Вернуться в меню
      </Link>
    </div>
  );
}

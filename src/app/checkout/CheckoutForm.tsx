"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { cartSubtotal, useCart, useCartHydrated } from "@/store/cart";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/cn";
import { deliveryFee, meetsMinimum } from "@/domain/pricing";
import { site } from "@/config/site";
import type { OrderInput } from "@/domain/order-input";
import { QuantityStepper } from "@/components/QuantityStepper";

type Fulfillment = "delivery" | "pickup";
type Payment = "cash" | "card_on_delivery";

export function CheckoutForm({ demo }: { demo: boolean }) {
  const router = useRouter();
  const { lines, setQuantity, clear } = useCart();
  const hydrated = useCartHydrated();
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const [fulfillment, setFulfillment] = useState<Fulfillment>("delivery");
  const [payment, setPayment] = useState<Payment>("card_on_delivery");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const subtotal = cartSubtotal(lines);
  const fee = deliveryFee(subtotal, fulfillment);
  const total = subtotal + fee;
  const belowMin = !meetsMinimum(subtotal, fulfillment);

  if (!hydrated) return <div className="mt-6 h-96 animate-pulse rounded-3xl bg-white/60" />;
  if (lines.length === 0 && !submitting) {
    return (
      <div className="mt-10 rounded-3xl bg-white p-10 text-center shadow-sm">
        <p className="text-lg font-semibold">Корзина пуста</p>
        <Link href="/" className="mt-4 inline-block rounded-full bg-brand-500 px-6 py-2.5 font-semibold text-white">
          Перейти в меню
        </Link>
      </div>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const f = new FormData(e.currentTarget);
    const str = (k: string) => (f.get(k) as string | null)?.trim() || undefined;
    const changeFrom = Number(str("changeFrom"));

    const payload: OrderInput = {
      idempotencyKey,
      customerName: str("name") ?? "",
      phone: str("phone") ?? "",
      fulfillment,
      address:
        fulfillment === "delivery"
          ? { street: str("street") ?? "", house: str("house") ?? "", apartment: str("apartment"), entrance: str("entrance"), floor: str("floor") }
          : null,
      comment: str("comment"),
      paymentMethod: payment,
      changeFrom: payment === "cash" && changeFrom > 0 ? changeFrom : undefined,
      items: lines.map((l) => ({ variantId: l.variantId, toppingIds: l.toppingIds, quantity: l.quantity })),
    };

    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не удалось оформить заказ");
        setFieldErrors(data.fields ?? {});
        setSubmitting(false);
        return;
      }
      router.push(`/order/${data.id}`);
      clear();
    } catch {
      setError("Нет соединения. Проверьте интернет и попробуйте снова.");
      setSubmitting(false);
    }
  }

  const err = (k: string) => fieldErrors[k]?.[0];

  return (
    <form onSubmit={onSubmit} noValidate className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Card title="Контакты">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Имя" name="name" autoComplete="given-name" required error={err("customerName")} />
            <Field label="Телефон" name="phone" type="tel" autoComplete="tel" placeholder="+7 7__ ___ __ __" required error={err("phone")} />
          </div>
        </Card>

        <Card title="Способ получения">
          <Toggle
            value={fulfillment}
            onChange={(v) => setFulfillment(v as Fulfillment)}
            options={[
              { value: "delivery", label: "Доставка" },
              { value: "pickup", label: "Самовывоз" },
            ]}
          />
          {fulfillment === "delivery" ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-6">
              <Field className="sm:col-span-4" label="Улица" name="street" autoComplete="address-line1" required error={err("address.street") ?? err("address")} />
              <Field className="sm:col-span-2" label="Дом" name="house" required error={err("address.house")} />
              <Field className="sm:col-span-2" label="Квартира / офис" name="apartment" />
              <Field className="sm:col-span-2" label="Подъезд" name="entrance" />
              <Field className="sm:col-span-2" label="Этаж" name="floor" />
            </div>
          ) : (
            <p className="mt-4 text-sm text-muted">Заберите заказ по адресу: {site.pickupAddress}</p>
          )}
          <label className="mt-4 block">
            <span className="mb-1 block text-sm text-muted">Комментарий</span>
            <textarea name="comment" rows={2} maxLength={500} className="w-full rounded-xl border border-line bg-white px-4 py-3 outline-none focus:border-brand-500" placeholder="Код домофона, пожелания курьеру" />
          </label>
        </Card>

        <Card title="Оплата">
          <Toggle
            value={payment}
            onChange={(v) => setPayment(v as Payment)}
            options={[
              { value: "card_on_delivery", label: "Картой при получении" },
              { value: "cash", label: "Наличными" },
            ]}
          />
          {payment === "cash" && (
            <Field className="mt-4 max-w-xs" label="Сдача с, ₸" name="changeFrom" type="number" inputMode="numeric" min={0} />
          )}
          <p className="mt-3 text-xs text-muted">Онлайн-оплата (Kaspi, карты) подключается отдельным модулем — см. docs/ROADMAP.md</p>
        </Card>
      </div>

      <aside className="h-fit space-y-4 rounded-3xl bg-white p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-bold">Ваш заказ</h2>
        <ul className="max-h-80 space-y-3 overflow-y-auto">
          {lines.map((l) => (
            <li key={l.key} className="flex items-start justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{l.name}</p>
                <p className="text-xs text-muted">{l.details}</p>
                <div className="mt-1">
                  <QuantityStepper value={l.quantity} onChange={(q) => setQuantity(l.key, q)} />
                </div>
              </div>
              <span className="whitespace-nowrap font-semibold">{formatPrice(l.unitPrice * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t border-line pt-4 text-sm">
          <Row k="Товары" v={formatPrice(subtotal)} />
          <Row k="Доставка" v={fulfillment === "pickup" ? "—" : fee === 0 ? "Бесплатно" : formatPrice(fee)} />
          <div className="flex justify-between pt-2 text-lg font-bold">
            <dt>Итого</dt>
            <dd>{formatPrice(total)}</dd>
          </div>
        </dl>
        {belowMin && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Минимальный заказ на доставку — {formatPrice(site.delivery.minOrder)}
          </p>
        )}
        {demo && (
          <p className="rounded-xl bg-stone-100 px-3 py-2 text-sm text-stone-700">
            Это демонстрационная версия: можно пройти весь путь заказа, но отправка отключена.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={demo || submitting || belowMin}
          className="w-full rounded-full bg-brand-500 py-3.5 font-semibold text-white transition-colors hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {demo ? "Демо-версия: заказ не отправляется" : submitting ? "Отправляем…" : `Оформить заказ на ${formatPrice(total)}`}
        </button>
        <p className="text-center text-xs text-muted">Итоговая сумма подтверждается при оформлении</p>
      </aside>
    </form>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  error,
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; name: string }) {
  const id = `f-${props.name}`;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm text-muted">
        {label}
        {props.required && <span className="text-brand-600"> *</span>}
      </label>
      <input
        id={id}
        {...props}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={cn(
          "w-full rounded-xl border bg-white px-4 py-3 outline-none transition-colors focus:border-brand-500",
          error ? "border-red-400" : "border-line",
        )}
      />
      {error && (
        <p id={`${id}-err`} className="mt-1 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

function Toggle({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div role="radiogroup" className="inline-flex rounded-full bg-stone-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("rounded-full px-5 py-2 text-sm font-medium transition-all", value === o.value ? "bg-white shadow" : "text-ink/70")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-muted">{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { listOrders } from "@/server/orders";
import { NEXT_STATUSES, ORDER_STATUS_LABEL, type OrderStatus } from "@/domain/order-input";
import { formatPrice } from "@/lib/money";
import { formatKzPhone } from "@/lib/phone";
import { cn } from "@/lib/cn";
import { AutoRefresh } from "../order/[id]/AutoRefresh";
import { logout, setStatus } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Заказы", robots: { index: false } };

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-red-100 text-red-800",
  accepted: "bg-amber-100 text-amber-800",
  cooking: "bg-orange-100 text-orange-800",
  delivering: "bg-sky-100 text-sky-800",
  completed: "bg-emerald-100 text-emerald-800",
  cancelled: "bg-stone-200 text-stone-600",
};

const timeFmt = new Intl.DateTimeFormat("ru-RU", { timeZone: "Asia/Almaty", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = status && status in ORDER_STATUS_LABEL ? (status as OrderStatus) : undefined;
  const orders = await listOrders({ status: filter });

  return (
    <div className="pt-8">
      <AutoRefresh seconds={10} />
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Заказы</h1>
        <form action={logout}>
          <button className="text-sm text-muted hover:text-ink">Выйти</button>
        </form>
      </div>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        <FilterLink href="/admin" active={!filter} label="Все" />
        {(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => (
          <FilterLink key={s} href={`/admin?status=${s}`} active={filter === s} label={ORDER_STATUS_LABEL[s]} />
        ))}
      </nav>

      {orders.length === 0 ? (
        <p className="mt-10 text-muted">Заказов нет</p>
      ) : (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((o) => (
            <li key={o.id} className="flex flex-col rounded-2xl bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-lg font-bold">№{o.number}</p>
                  <p className="text-xs text-muted">{timeFmt.format(o.createdAt)}</p>
                </div>
                <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", STATUS_STYLE[o.status])}>
                  {ORDER_STATUS_LABEL[o.status]}
                </span>
              </div>
              <p className="mt-3 text-sm">
                <b>{o.customerName}</b> · <a href={`tel:${o.phone}`} className="text-brand-600">{formatKzPhone(o.phone)}</a>
              </p>
              <p className="text-sm text-muted">
                {o.fulfillment === "pickup"
                  ? "Самовывоз"
                  : `${o.address?.street}, ${o.address?.house}${o.address?.apartment ? `, кв. ${o.address.apartment}` : ""}${o.address?.entrance ? `, под. ${o.address.entrance}` : ""}${o.address?.floor ? `, эт. ${o.address.floor}` : ""}`}
              </p>
              <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
                {o.items.map((it) => (
                  <li key={it.id}>
                    {it.quantity} × {it.name}{" "}
                    <span className="text-muted">
                      ({[it.details, ...it.toppings.map((t) => `+${t.name}`)].filter(Boolean).join(", ")})
                    </span>
                  </li>
                ))}
              </ul>
              {o.comment && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm">💬 {o.comment}</p>}
              <p className="mt-3 text-sm">
                <b>{formatPrice(o.total)}</b> ·{" "}
                {o.paymentMethod === "cash" ? `наличные${o.changeFrom ? `, сдача с ${o.changeFrom}` : ""}` : "картой при получении"}
              </p>
              {NEXT_STATUSES[o.status].length > 0 && (
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {NEXT_STATUSES[o.status].map((next) => (
                    <form key={next} action={setStatus}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="status" value={next} />
                      <button
                        className={cn(
                          "rounded-full px-4 py-1.5 text-sm font-semibold",
                          next === "cancelled" ? "bg-stone-100 text-stone-600 hover:bg-stone-200" : "bg-brand-500 text-white hover:bg-brand-600",
                        )}
                      >
                        {next === "cancelled" ? "Отменить" : `→ ${ORDER_STATUS_LABEL[next]}`}
                      </button>
                    </form>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link href={href} className={cn("rounded-full px-4 py-1.5", active ? "bg-ink text-white" : "bg-white hover:bg-stone-100")}>
      {label}
    </Link>
  );
}

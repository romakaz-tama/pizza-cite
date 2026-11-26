import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "./db/client";
import { orderEvents, orderItems, orders, productVariants, products, toppings } from "./db/schema";
import { NEXT_STATUSES, ORDER_STATUS_LABEL, type OrderStatus, orderInput } from "@/domain/order-input";
import { deliveryFee, lineUnitPrice, meetsMinimum } from "@/domain/pricing";
import { site } from "@/config/site";
import { formatPrice } from "@/lib/money";

export class OrderError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
    public readonly fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

const DOUGH_LABEL = { traditional: "традиционное тесто", thin: "тонкое тесто" } as const;

async function findByKey(key: string) {
  const rows = await db
    .select({ id: orders.id, number: orders.number })
    .from(orders)
    .where(eq(orders.idempotencyKey, key))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Validates input, re-prices the cart from the database and stores the order
 * atomically. Repeating a request with the same idempotency key returns the
 * original order instead of creating a duplicate.
 */
export async function createOrder(raw: unknown): Promise<{ id: string; number: number }> {
  const parsed = orderInput.safeParse(raw);
  if (!parsed.success) {
    const fields: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) (fields[issue.path.join(".")] ??= []).push(issue.message);
    throw new OrderError("Проверьте данные заказа", 422, fields);
  }
  const input = parsed.data;

  const dup = await findByKey(input.idempotencyKey);
  if (dup) return dup;

  const variantIds = [...new Set(input.items.map((i) => i.variantId))];
  const toppingIds = [...new Set(input.items.flatMap((i) => i.toppingIds))];

  const [variantRows, toppingRows] = await Promise.all([
    db
      .select({ v: productVariants, p: products })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(inArray(productVariants.id, variantIds), eq(productVariants.isActive, true), eq(products.isActive, true))),
    toppingIds.length
      ? db.select().from(toppings).where(and(inArray(toppings.id, toppingIds), eq(toppings.isActive, true)))
      : Promise.resolve([]),
  ]);
  const variantMap = new Map(variantRows.map((r) => [r.v.id, r]));
  const toppingMap = new Map(toppingRows.map((t) => [t.id, t]));

  const lines = input.items.map((item) => {
    const row = variantMap.get(item.variantId);
    if (!row) throw new OrderError("Некоторые позиции больше недоступны — обновите корзину", 409);
    if (item.toppingIds.length && row.p.kind !== "pizza") throw new OrderError("Добавки доступны только для пицц", 422);
    const tops = [...new Set(item.toppingIds)].map((id) => {
      const t = toppingMap.get(id);
      if (!t) throw new OrderError("Некоторые добавки больше недоступны — обновите корзину", 409);
      return { id: t.id, name: t.name, price: t.price };
    });
    const details = [row.v.label, row.v.dough ? DOUGH_LABEL[row.v.dough] : null].filter(Boolean).join(", ");
    return {
      productId: row.p.id,
      variantId: row.v.id,
      name: row.p.name,
      details,
      toppings: tops,
      unitPrice: lineUnitPrice(row.v.price, tops.map((t) => t.price)),
      quantity: item.quantity,
    };
  });

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  if (!meetsMinimum(subtotal, input.fulfillment)) {
    throw new OrderError(`Минимальная сумма заказа на доставку — ${formatPrice(site.delivery.minOrder)}`, 422);
  }
  const fee = deliveryFee(subtotal, input.fulfillment);

  try {
    return await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          customerName: input.customerName,
          phone: input.phone,
          fulfillment: input.fulfillment,
          address: input.fulfillment === "delivery" ? input.address : null,
          comment: input.comment || null,
          paymentMethod: input.paymentMethod,
          changeFrom: input.paymentMethod === "cash" ? (input.changeFrom ?? null) : null,
          subtotal,
          deliveryFee: fee,
          total: subtotal + fee,
          idempotencyKey: input.idempotencyKey,
        })
        .returning({ id: orders.id, number: orders.number });
      await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order!.id })));
      await tx.insert(orderEvents).values({ orderId: order!.id, status: "new" });
      return order!;
    });
  } catch (e) {
    // Lost a race against a concurrent request with the same key.
    const again = await findByKey(input.idempotencyKey);
    if (again) return again;
    throw e;
  }
}

export async function getOrder(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    with: { items: true, events: { orderBy: (e, { asc }) => [asc(e.at)] } },
  });
  return order ?? null;
}

export type OrderView = NonNullable<Awaited<ReturnType<typeof getOrder>>>;

export async function listOrders(opts: { status?: OrderStatus; limit?: number } = {}) {
  return db.query.orders.findMany({
    where: opts.status ? eq(orders.status, opts.status) : undefined,
    orderBy: [desc(orders.createdAt)],
    limit: opts.limit ?? 100,
    with: { items: true },
  });
}

export async function updateOrderStatus(id: string, next: OrderStatus) {
  await db.transaction(async (tx) => {
    const [current] = await tx.select({ status: orders.status }).from(orders).where(eq(orders.id, id)).for("update");
    if (!current) throw new OrderError("Заказ не найден", 404);
    if (!NEXT_STATUSES[current.status].includes(next)) {
      throw new OrderError(
        `Нельзя перевести заказ из «${ORDER_STATUS_LABEL[current.status]}» в «${ORDER_STATUS_LABEL[next]}»`,
        409,
      );
    }
    await tx.update(orders).set({ status: next, updatedAt: new Date() }).where(eq(orders.id, id));
    await tx.insert(orderEvents).values({ orderId: id, status: next });
  });
}

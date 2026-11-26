import { z } from "zod";
import { normalizeKzPhone } from "@/lib/phone";

/**
 * Contract between the browser and POST /api/orders.
 * Prices are deliberately absent: the server recomputes everything.
 */
export const cartLineInput = z.object({
  variantId: z.number().int().positive(),
  toppingIds: z.array(z.number().int().positive()).max(10).default([]),
  quantity: z.number().int().min(1).max(50),
});

export const orderInput = z
  .object({
    idempotencyKey: z.string().min(8).max(64),
    customerName: z.string().trim().min(2, "Укажите имя").max(60),
    phone: z
      .string()
      .transform((v, ctx) => {
        const p = normalizeKzPhone(v);
        if (!p) ctx.addIssue({ code: "custom", message: "Неверный номер телефона" });
        return p ?? "";
      }),
    fulfillment: z.enum(["delivery", "pickup"]),
    address: z
      .object({
        street: z.string().trim().min(2, "Укажите улицу").max(120),
        house: z.string().trim().min(1, "Укажите дом").max(20),
        apartment: z.string().trim().max(20).optional(),
        entrance: z.string().trim().max(10).optional(),
        floor: z.string().trim().max(10).optional(),
      })
      .nullable()
      .default(null),
    comment: z.string().trim().max(500).optional(),
    paymentMethod: z.enum(["cash", "card_on_delivery"]),
    changeFrom: z.number().int().positive().max(1_000_000).optional(),
    items: z.array(cartLineInput).min(1, "Корзина пуста").max(50),
  })
  .refine((o) => o.fulfillment === "pickup" || o.address !== null, {
    path: ["address"],
    message: "Укажите адрес доставки",
  });

export type OrderInput = z.input<typeof orderInput>;
export type CartLineInput = z.infer<typeof cartLineInput>;

export const ORDER_STATUS_LABEL = {
  new: "Принят",
  accepted: "Подтверждён",
  cooking: "Готовится",
  delivering: "В пути",
  completed: "Выполнен",
  cancelled: "Отменён",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS_LABEL;

/** Allowed status transitions — the admin UI and API both obey this graph. */
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  new: ["accepted", "cancelled"],
  accepted: ["cooking", "cancelled"],
  cooking: ["delivering", "completed", "cancelled"],
  delivering: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};

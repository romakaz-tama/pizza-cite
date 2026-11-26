import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Money is stored as integer tenge (KZT has no circulating subunits).
 * Every price the customer pays is computed on the server from these tables;
 * the client only ever sends ids and quantities.
 */

export const productKind = pgEnum("product_kind", ["pizza", "simple"]);
export const dough = pgEnum("dough", ["traditional", "thin"]);
export const orderStatus = pgEnum("order_status", [
  "new",
  "accepted",
  "cooking",
  "delivering",
  "completed",
  "cancelled",
]);
export const fulfillment = pgEnum("fulfillment", ["delivery", "pickup"]);
export const paymentMethod = pgEnum("payment_method", ["cash", "card_on_delivery", "online"]);

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  sort: integer("sort").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull().unique(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id),
    kind: productKind("kind").notNull().default("simple"),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    imageUrl: text("image_url"),
    /** Visual seed for generated artwork while there are no photos. */
    accent: text("accent").notNull().default("#f97316"),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    isActive: boolean("is_active").notNull().default(true),
    sort: integer("sort").notNull().default(0),
  },
  (t) => [index("products_category_idx").on(t.categoryId, t.sort)],
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: serial("id").primaryKey(),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    /** e.g. "30 см", "0,5 л", "8 шт" */
    label: text("label").notNull(),
    sizeCm: integer("size_cm"),
    dough: dough("dough"),
    price: integer("price").notNull(),
    weightGrams: integer("weight_grams"),
    sort: integer("sort").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
  },
  (t) => [index("variants_product_idx").on(t.productId)],
);

export const toppings = pgTable("toppings", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  accent: text("accent").notNull().default("#facc15"),
  isActive: boolean("is_active").notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Short human-facing number for the call centre and the kitchen. */
    number: serial("number").notNull(),
    status: orderStatus("status").notNull().default("new"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    fulfillment: fulfillment("fulfillment").notNull(),
    address: jsonb("address").$type<OrderAddress | null>(),
    comment: text("comment"),
    paymentMethod: paymentMethod("payment_method").notNull(),
    changeFrom: integer("change_from"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    /** Client-generated key so a double-click or retry never creates two orders. */
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("orders_idempotency_idx").on(t.idempotencyKey),
    uniqueIndex("orders_number_idx").on(t.number),
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_phone_idx").on(t.phone),
  ],
);

export type OrderAddress = {
  street: string;
  house: string;
  apartment?: string;
  entrance?: string;
  floor?: string;
};

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
    variantId: integer("variant_id").references(() => productVariants.id, { onDelete: "set null" }),
    /** Snapshots: the order must read the same even if the menu changes later. */
    name: text("name").notNull(),
    details: text("details").notNull().default(""),
    toppings: jsonb("toppings").$type<{ id: number; name: string; price: number }[]>().notNull().default([]),
    unitPrice: integer("unit_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId)],
);

export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatus("status").notNull(),
    at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId)],
);

export const categoriesRelations = relations(categories, ({ many }) => ({ products: many(products) }));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  variants: many(productVariants),
}));
export const variantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));

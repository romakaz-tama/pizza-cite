import "server-only";
import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "./db/client";
import { categories, productVariants, products, toppings } from "./db/schema";

export type MenuVariant = {
  id: number;
  label: string;
  sizeCm: number | null;
  dough: "traditional" | "thin" | null;
  price: number;
  weightGrams: number | null;
};
export type MenuProduct = {
  id: number;
  slug: string;
  kind: "pizza" | "simple";
  name: string;
  description: string;
  imageUrl: string | null;
  accent: string;
  tags: string[];
  variants: MenuVariant[];
};
export type MenuCategory = { slug: string; name: string; products: MenuProduct[] };
export type MenuTopping = { id: number; name: string; price: number; accent: string };
export type Menu = { categories: MenuCategory[]; toppings: MenuTopping[] };

/** Whole public menu in four parallel queries; small enough to ship to the client in one payload. */
async function loadMenu(): Promise<Menu> {
  const [cats, prods, vars, tops] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sort)),
    db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.sort)),
    db.select().from(productVariants).where(eq(productVariants.isActive, true)).orderBy(asc(productVariants.sort)),
    db.select().from(toppings).where(eq(toppings.isActive, true)).orderBy(asc(toppings.sort)),
  ]);

  const varsByProduct = new Map<number, MenuVariant[]>();
  for (const v of vars) {
    const list = varsByProduct.get(v.productId) ?? [];
    list.push({ id: v.id, label: v.label, sizeCm: v.sizeCm, dough: v.dough, price: v.price, weightGrams: v.weightGrams });
    varsByProduct.set(v.productId, list);
  }

  return {
    categories: cats
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        products: prods
          .filter((p) => p.categoryId === c.id && varsByProduct.has(p.id))
          .map((p) => ({
            id: p.id,
            slug: p.slug,
            kind: p.kind,
            name: p.name,
            description: p.description,
            imageUrl: p.imageUrl,
            accent: p.accent,
            tags: p.tags,
            variants: varsByProduct.get(p.id)!,
          })),
      }))
      .filter((c) => c.products.length > 0),
    toppings: tops.map((t) => ({ id: t.id, name: t.name, price: t.price, accent: t.accent })),
  };
}

/** Cached per server instance for 60 s; call revalidateTag("menu") after editing the menu. */
export const getMenu = unstable_cache(loadMenu, ["menu-v1"], { revalidate: 60, tags: ["menu"] });

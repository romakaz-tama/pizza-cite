import { createDb } from "./create";
import { categories, productVariants, products, toppings } from "./schema";

type PizzaSeed = { slug: string; name: string; description: string; base: number; accent: string; tags?: string[] };
type SimpleSeed = {
  slug: string;
  name: string;
  description: string;
  accent: string;
  variants: { label: string; price: number; weightGrams?: number }[];
  tags?: string[];
};

const PIZZAS: PizzaSeed[] = [
  { slug: "margherita", name: "Маргарита", description: "Томатный соус, моцарелла, томаты, базилик", base: 2490, accent: "#ef4444", tags: ["veg"] },
  { slug: "pepperoni", name: "Пепперони", description: "Томатный соус, моцарелла, пикантная пепперони из говядины", base: 2790, accent: "#dc2626", tags: ["hit"] },
  { slug: "four-cheese", name: "Четыре сыра", description: "Сливочный соус, моцарелла, чеддер, пармезан, сыр с голубой плесенью", base: 3190, accent: "#facc15", tags: ["veg"] },
  { slug: "chicken-ranch", name: "Цыплёнок ранч", description: "Соус ранч, моцарелла, цыплёнок, томаты, чеснок", base: 2990, accent: "#f59e0b" },
  { slug: "almaty-aport", name: "Апорт и горгонзола", description: "Сливочный соус, моцарелла, запечённое яблоко апорт, горгонзола, мёд, грецкий орех", base: 3290, accent: "#84cc16", tags: ["new"] },
  { slug: "beef-bbq", name: "Говядина барбекю", description: "Соус барбекю, моцарелла, рубленая говядина, красный лук, маринованные огурцы", base: 3190, accent: "#92400e" },
  { slug: "kazy-special", name: "Казы и картофель", description: "Сливочный соус, моцарелла, казы, запечённый картофель, укроп", base: 3490, accent: "#b45309", tags: ["hit"] },
  { slug: "mushroom", name: "Грибная", description: "Сливочный соус, моцарелла, шампиньоны, трюфельное масло, тимьян", base: 2890, accent: "#a8a29e", tags: ["veg"] },
  { slug: "spicy-chicken", name: "Острый цыплёнок", description: "Томатный соус, моцарелла, цыплёнок, халапеньо, перец, соус шрирача", base: 2990, accent: "#f97316", tags: ["spicy"] },
  { slug: "hawaiian", name: "Гавайская", description: "Томатный соус, моцарелла, цыплёнок, ананасы", base: 2790, accent: "#fde047" },
];

const SIZES = [
  { sizeCm: 25, factor: 1, weight: 420 },
  { sizeCm: 30, factor: 1.38, weight: 610 },
  { sizeCm: 35, factor: 1.72, weight: 830 },
] as const;

const round10 = (n: number) => Math.round(n / 10) * 10;

const SIMPLE: Record<string, SimpleSeed[]> = {
  snacks: [
    { slug: "chicken-wings", name: "Куриные крылья барбекю", description: "Запечённые крылья в соусе барбекю", accent: "#b45309", variants: [{ label: "6 шт", price: 2190, weightGrams: 300 }, { label: "12 шт", price: 3990, weightGrams: 600 }] },
    { slug: "potato-wedges", name: "Картофель по-деревенски", description: "Дольки картофеля с травами", accent: "#eab308", variants: [{ label: "Стандарт", price: 990, weightGrams: 150 }, { label: "Большой", price: 1390, weightGrams: 250 }] },
    { slug: "cheese-sticks", name: "Сырные палочки", description: "Тесто, моцарелла, чесночное масло", accent: "#fbbf24", variants: [{ label: "8 шт", price: 1490, weightGrams: 260 }] },
  ],
  desserts: [
    { slug: "cheesecake", name: "Чизкейк Нью-Йорк", description: "Классический сливочный чизкейк", accent: "#fef3c7", variants: [{ label: "1 шт", price: 1290, weightGrams: 120 }] },
    { slug: "choco-fondant", name: "Шоколадный фондан", description: "Тёплый кекс с жидким центром", accent: "#78350f", variants: [{ label: "1 шт", price: 1190, weightGrams: 100 }] },
  ],
  drinks: [
    { slug: "lemonade", name: "Лимонад облепиха-имбирь", description: "Домашний лимонад", accent: "#fb923c", variants: [{ label: "0,4 л", price: 890 }, { label: "1 л", price: 1690 }] },
    { slug: "cola", name: "Кола", description: "Газированный напиток", accent: "#7f1d1d", variants: [{ label: "0,5 л", price: 690 }, { label: "1 л", price: 990 }] },
    { slug: "water", name: "Вода без газа", description: "Питьевая вода", accent: "#7dd3fc", variants: [{ label: "0,5 л", price: 390 }] },
    { slug: "ayran", name: "Айран", description: "Освежающий кисломолочный напиток", accent: "#f1f5f9", variants: [{ label: "0,5 л", price: 590 }] },
  ],
  sauces: [
    { slug: "sauce-ranch", name: "Соус ранч", description: "", accent: "#f8fafc", variants: [{ label: "25 г", price: 290 }] },
    { slug: "sauce-garlic", name: "Чесночный соус", description: "", accent: "#fef9c3", variants: [{ label: "25 г", price: 290 }] },
    { slug: "sauce-bbq", name: "Соус барбекю", description: "", accent: "#7c2d12", variants: [{ label: "25 г", price: 290 }] },
  ],
};

const TOPPINGS = [
  { name: "Моцарелла", price: 490, accent: "#fef9c3" },
  { name: "Пепперони", price: 590, accent: "#dc2626" },
  { name: "Цыплёнок", price: 590, accent: "#fcd34d" },
  { name: "Шампиньоны", price: 390, accent: "#d6d3d1" },
  { name: "Халапеньо", price: 290, accent: "#16a34a" },
  { name: "Томаты", price: 290, accent: "#ef4444" },
  { name: "Красный лук", price: 190, accent: "#a855f7" },
  { name: "Чеддер", price: 490, accent: "#f59e0b" },
];

async function main() {
  const db = createDb();
  const existing = await db.select({ id: categories.id }).from(categories).limit(1);
  if (existing.length > 0 && process.argv[2] !== "--force") {
    console.log("catalog already seeded, skipping (use --force on an empty DB)");
    process.exit(0);
  }

  await db.transaction(async (tx) => {
    const cats = await tx
      .insert(categories)
      .values([
        { slug: "pizza", name: "Пиццы", sort: 10 },
        { slug: "snacks", name: "Закуски", sort: 20 },
        { slug: "desserts", name: "Десерты", sort: 30 },
        { slug: "drinks", name: "Напитки", sort: 40 },
        { slug: "sauces", name: "Соусы", sort: 50 },
      ])
      .returning();
    const catId = (slug: string) => cats.find((c) => c.slug === slug)!.id;

    for (const [i, p] of PIZZAS.entries()) {
      const [row] = await tx
        .insert(products)
        .values({ slug: p.slug, name: p.name, description: p.description, categoryId: catId("pizza"), kind: "pizza", accent: p.accent, tags: p.tags ?? [], sort: i })
        .returning();
      const variants = SIZES.flatMap((s, si) =>
        (["traditional", "thin"] as const)
          .filter((d) => !(d === "thin" && s.sizeCm === 25))
          .map((d) => ({
            productId: row!.id,
            label: `${s.sizeCm} см`,
            sizeCm: s.sizeCm,
            dough: d,
            price: round10(p.base * s.factor),
            weightGrams: d === "thin" ? Math.round(s.weight * 0.85) : s.weight,
            sort: si * 2 + (d === "thin" ? 1 : 0),
          })),
      );
      await tx.insert(productVariants).values(variants);
    }

    for (const [catSlug, items] of Object.entries(SIMPLE)) {
      for (const [i, p] of items.entries()) {
        const [row] = await tx
          .insert(products)
          .values({ slug: p.slug, name: p.name, description: p.description, categoryId: catId(catSlug), kind: "simple", accent: p.accent, tags: p.tags ?? [], sort: i })
          .returning();
        await tx.insert(productVariants).values(p.variants.map((v, vi) => ({ ...v, productId: row!.id, sort: vi })));
      }
    }

    await tx.insert(toppings).values(TOPPINGS.map((t, i) => ({ ...t, sort: i })));
  });

  console.log("catalog seeded");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

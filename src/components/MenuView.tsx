"use client";

import { useEffect, useState } from "react";
import type { Menu, MenuProduct } from "@/server/catalog";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/cn";
import { ProductArt } from "./ProductArt";
import { ProductModal } from "./ProductModal";

const TAG_LABEL: Record<string, { text: string; cls: string }> = {
  hit: { text: "Хит", cls: "bg-brand-500 text-white" },
  new: { text: "Новинка", cls: "bg-emerald-600 text-white" },
  spicy: { text: "Острая", cls: "bg-red-600 text-white" },
  veg: { text: "Без мяса", cls: "bg-lime-100 text-lime-800" },
};

export function MenuView({ menu }: { menu: Menu }) {
  const [selected, setSelected] = useState<{ product: MenuProduct; category: string } | null>(null);
  const active = useActiveSection(menu.categories.map((c) => c.slug).join(","));

  return (
    <>
      <nav
        aria-label="Категории меню"
        className="sticky top-16 z-20 -mx-4 border-b border-line bg-surface/90 px-4 backdrop-blur md:top-[72px]"
      >
        <ul className="flex gap-1 overflow-x-auto py-3 [scrollbar-width:none]">
          {menu.categories.map((c) => (
            <li key={c.slug}>
              <a
                href={`#${c.slug}`}
                className={cn(
                  "block whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  active === c.slug ? "bg-ink text-white" : "text-ink hover:bg-white",
                )}
              >
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {menu.categories.map((c) => (
        <section key={c.slug} id={c.slug} className="pt-10" aria-labelledby={`h-${c.slug}`}>
          <h2 id={`h-${c.slug}`} className="mb-6 text-3xl font-bold tracking-tight">
            {c.name}
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {c.products.map((p) => (
              <ProductCard key={p.id} product={p} category={c.slug} onOpen={() => setSelected({ product: p, category: c.slug })} />
            ))}
          </div>
        </section>
      ))}

      {selected && (
        <ProductModal
          product={selected.product}
          category={selected.category}
          toppings={menu.toppings}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function ProductCard({ product, category, onOpen }: { product: MenuProduct; category: string; onOpen: () => void }) {
  const minPrice = Math.min(...product.variants.map((v) => v.price));
  const many = product.variants.length > 1;
  return (
    <article className="group flex flex-row gap-4 sm:flex-col">
      <button
        type="button"
        onClick={onOpen}
        className="relative shrink-0 rounded-card focus-visible:outline-2 focus-visible:outline-brand-500"
        aria-label={`Выбрать ${product.name}`}
      >
        <ProductArt
          slug={product.slug}
          category={category}
          accent={product.accent}
          imageUrl={product.imageUrl}
          name={product.name}
          className="size-32 transition-transform duration-300 group-hover:translate-y-1 sm:mx-auto sm:size-56"
        />
        <div className="absolute left-0 top-0 flex flex-col gap-1">
          {product.tags.map((t) =>
            TAG_LABEL[t] ? (
              <span key={t} className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", TAG_LABEL[t].cls)}>
                {TAG_LABEL[t].text}
              </span>
            ) : null,
          )}
        </div>
      </button>
      <div className="flex flex-1 flex-col">
        <h3 className="text-lg font-semibold leading-tight">{product.name}</h3>
        {product.description && <p className="mt-2 line-clamp-3 text-sm text-muted">{product.description}</p>}
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="text-lg font-bold">
            {many && <span className="font-normal">от </span>}
            {formatPrice(minPrice)}
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="rounded-full bg-brand-50 px-5 py-2 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-100"
          >
            Выбрать
          </button>
        </div>
      </div>
    </article>
  );
}

/** Highlights the category currently in view. */
function useActiveSection(idList: string) {
  const [active, setActive] = useState(idList.split(",")[0]);
  useEffect(() => {
    const ids = idList.split(",");
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [idList]);
  return active;
}

"use client";

import { useMemo, useState } from "react";
import type { MenuProduct, MenuTopping } from "@/server/catalog";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/cn";
import { lineUnitPrice } from "@/domain/pricing";
import { useCart } from "@/store/cart";
import { ProductArt } from "./ProductArt";
import { Dialog } from "./Dialog";

const DOUGH = { traditional: "Традиционное", thin: "Тонкое" } as const;

export function ProductModal({
  product,
  category,
  toppings,
  onClose,
}: {
  product: MenuProduct;
  category: string;
  toppings: MenuTopping[];
  onClose: () => void;
}) {
  const isPizza = product.kind === "pizza";
  const add = useCart((s) => s.add);
  const openCart = useCart((s) => s.open);

  const sizes = useMemo(
    () => [...new Set(product.variants.map((v) => v.sizeCm).filter((s): s is number => s !== null))],
    [product.variants],
  );
  const defaultVariant = isPizza
    ? (product.variants.find((v) => v.sizeCm === sizes[Math.floor(sizes.length / 2)] && v.dough === "traditional") ?? product.variants[0]!)
    : product.variants[0]!;

  const [variantId, setVariantId] = useState(defaultVariant.id);
  const [selectedToppings, setSelectedToppings] = useState<number[]>([]);
  const variant = product.variants.find((v) => v.id === variantId) ?? defaultVariant;

  const pickPizza = (sizeCm: number, dough: "traditional" | "thin") => {
    const exact = product.variants.find((v) => v.sizeCm === sizeCm && v.dough === dough);
    const fallback = product.variants.find((v) => v.sizeCm === sizeCm);
    const next = exact ?? fallback;
    if (next) setVariantId(next.id);
  };
  const doughAvailable = (d: "traditional" | "thin") =>
    product.variants.some((v) => v.sizeCm === variant.sizeCm && v.dough === d);

  const chosen = toppings.filter((t) => selectedToppings.includes(t.id));
  const price = lineUnitPrice(variant.price, chosen.map((t) => t.price));
  const details = [variant.label, variant.dough ? DOUGH[variant.dough].toLowerCase() + " тесто" : null, ...chosen.map((t) => `+ ${t.name}`)]
    .filter(Boolean)
    .join(", ");

  const submit = () => {
    add({
      productId: product.id,
      variantId: variant.id,
      toppingIds: selectedToppings,
      name: product.name,
      details,
      accent: product.accent,
      unitPrice: price,
    });
    onClose();
    openCart();
  };

  return (
    <Dialog onClose={onClose} label={product.name} className="max-w-4xl">
      <div className="grid md:grid-cols-[1fr_1fr]">
        <div className="flex items-center justify-center bg-white p-8">
          <ProductArt
            slug={product.slug}
            category={category}
            accent={product.accent}
            imageUrl={product.imageUrl}
            name={product.name}
            size={360}
            className={cn(
              "h-auto w-full max-w-[360px] transition-transform duration-300",
              isPizza && variant.sizeCm === 25 && "scale-[0.78]",
              isPizza && variant.sizeCm === 30 && "scale-[0.9]",
            )}
          />
        </div>
        <div className="flex max-h-[85vh] flex-col bg-surface">
          <div className="flex-1 overflow-y-auto p-6">
            <h2 className="text-2xl font-bold">{product.name}</h2>
            <p className="mt-1 text-sm text-muted">
              {variant.label}
              {variant.dough && `, ${DOUGH[variant.dough].toLowerCase()} тесто`}
              {variant.weightGrams && `, ${variant.weightGrams} г`}
            </p>
            {product.description && <p className="mt-3 text-sm">{product.description}</p>}

            {isPizza ? (
              <div className="mt-5 space-y-2">
                <Segmented
                  options={sizes.map((s) => ({ value: String(s), label: `${s} см`, disabled: false }))}
                  value={String(variant.sizeCm)}
                  onChange={(v) => pickPizza(Number(v), variant.dough ?? "traditional")}
                  label="Размер"
                />
                <Segmented
                  options={(["traditional", "thin"] as const).map((d) => ({ value: d, label: DOUGH[d], disabled: !doughAvailable(d) }))}
                  value={variant.dough ?? "traditional"}
                  onChange={(v) => pickPizza(variant.sizeCm!, v as "traditional" | "thin")}
                  label="Тесто"
                />
              </div>
            ) : (
              product.variants.length > 1 && (
                <div className="mt-5">
                  <Segmented
                    options={product.variants.map((v) => ({ value: String(v.id), label: v.label, disabled: false }))}
                    value={String(variant.id)}
                    onChange={(v) => setVariantId(Number(v))}
                    label="Вариант"
                  />
                </div>
              )
            )}

            {isPizza && toppings.length > 0 && (
              <fieldset className="mt-6">
                <legend className="mb-3 text-lg font-semibold">Добавить по вкусу</legend>
                <div className="grid grid-cols-3 gap-2">
                  {toppings.map((t) => {
                    const on = selectedToppings.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={cn(
                          "flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 bg-white p-2 text-center text-xs transition-colors",
                          on ? "border-brand-500" : "border-transparent shadow-sm hover:border-line",
                        )}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={on}
                          onChange={() =>
                            setSelectedToppings((s) => (on ? s.filter((id) => id !== t.id) : [...s, t.id]))
                          }
                        />
                        <span className="size-8 rounded-full border border-black/10" style={{ background: t.accent }} aria-hidden />
                        <span className="leading-tight">{t.name}</span>
                        <span className="font-semibold">{formatPrice(t.price)}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </div>
          <div className="border-t border-line p-6">
            <button
              type="button"
              onClick={submit}
              className="w-full rounded-full bg-brand-500 py-3.5 text-base font-semibold text-white transition-colors hover:bg-brand-600"
            >
              В корзину за {formatPrice(price)}
            </button>
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function Segmented({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: string; label: string; disabled: boolean }[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-full bg-stone-200/70 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          disabled={o.disabled}
          onClick={() => onChange(o.value)}
          className={cn(
            "flex-1 rounded-full px-3 py-1.5 text-sm font-medium transition-all",
            o.value === value ? "bg-white shadow" : "text-ink/80 hover:text-ink",
            o.disabled && "cursor-not-allowed opacity-40",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

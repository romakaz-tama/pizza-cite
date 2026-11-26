const fmt = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

/** 2490 -> "2 490 ₸" */
export function formatPrice(tenge: number): string {
  return `${fmt.format(tenge)} ₸`;
}

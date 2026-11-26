import { site } from "@/config/site";

/** Pure pricing rules, shared by the cart UI (preview) and the server (authority). */
export function lineUnitPrice(variantPrice: number, toppingPrices: number[]): number {
  return variantPrice + toppingPrices.reduce((s, p) => s + p, 0);
}

export function deliveryFee(subtotal: number, fulfillment: "delivery" | "pickup"): number {
  if (fulfillment === "pickup") return 0;
  return subtotal >= site.delivery.freeFrom ? 0 : site.delivery.fee;
}

export function meetsMinimum(subtotal: number, fulfillment: "delivery" | "pickup"): boolean {
  return fulfillment === "pickup" || subtotal >= site.delivery.minOrder;
}

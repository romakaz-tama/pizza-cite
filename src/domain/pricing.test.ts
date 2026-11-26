import { describe, expect, it } from "vitest";
import { deliveryFee, lineUnitPrice, meetsMinimum } from "./pricing";
import { normalizeKzPhone } from "@/lib/phone";
import { site } from "@/config/site";

describe("pricing", () => {
  it("adds toppings to the variant price", () => {
    expect(lineUnitPrice(2490, [290, 490])).toBe(3270);
  });
  it("charges delivery below the free threshold only", () => {
    expect(deliveryFee(site.delivery.freeFrom - 1, "delivery")).toBe(site.delivery.fee);
    expect(deliveryFee(site.delivery.freeFrom, "delivery")).toBe(0);
    expect(deliveryFee(100, "pickup")).toBe(0);
  });
  it("enforces minimum order for delivery only", () => {
    expect(meetsMinimum(site.delivery.minOrder - 1, "delivery")).toBe(false);
    expect(meetsMinimum(1, "pickup")).toBe(true);
  });
});

describe("phone", () => {
  it.each([
    ["8 701 123 45 67", "+77011234567"],
    ["+7 (701) 123-45-67", "+77011234567"],
    ["7011234567", "+77011234567"],
  ])("normalises %s", (input, out) => expect(normalizeKzPhone(input)).toBe(out));
  it("rejects garbage", () => {
    expect(normalizeKzPhone("12345")).toBeNull();
    expect(normalizeKzPhone("+7 495 123 45 67")).toBeNull();
  });
});

import { plural } from "@/lib/plural";
describe("plural", () => {
  it.each([[1, "товар"], [3, "товара"], [5, "товаров"], [11, "товаров"], [21, "товар"], [22, "товара"]] as const)(
    "%i -> %s",
    (n, w) => expect(plural(n, ["товар", "товара", "товаров"])).toBe(w),
  );
});

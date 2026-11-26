/**
 * Single place for brand and business rules. Rename the pizzeria here.
 */
export const site = {
  name: "Pizza Almaty",
  shortName: "Pizza Almaty",
  city: "Алматы",
  /** Prepositional form for copy: "доставка пиццы в Алматы". */
  cityIn: "в Алматы",
  phone: "+7 700 000 00 00",
  timezone: "Asia/Almaty",
  currency: "KZT",
  locale: "ru-KZ",
  hours: { open: "10:00", close: "23:00" },
  delivery: {
    minOrder: 3000,
    fee: 690,
    freeFrom: 7000,
    etaMinutes: 45,
  },
  pickupAddress: "ул. Абая, 1 (пример)",
} as const;

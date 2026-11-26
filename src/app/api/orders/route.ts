import { NextResponse } from "next/server";
import { createOrder, OrderError } from "@/server/orders";
import { rateLimit } from "@/server/rate-limit";
import { isDemoMode } from "@/config/flags";

export async function POST(req: Request) {
  if (isDemoMode()) {
    return NextResponse.json({ error: "Демо-версия: заказы не принимаются" }, { status: 403 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`order:${ip}`, 10, 60_000)) {
    return NextResponse.json({ error: "Слишком много попыток, попробуйте через минуту" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  try {
    const order = await createOrder(body);
    return NextResponse.json(order, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) {
      return NextResponse.json({ error: e.message, fields: e.fields }, { status: e.status });
    }
    console.error("order.create.failed", e);
    return NextResponse.json({ error: "Не удалось оформить заказ, попробуйте ещё раз" }, { status: 500 });
  }
}

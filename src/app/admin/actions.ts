"use server";

import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { updateOrderStatus } from "@/server/orders";
import { ADMIN_COOKIE, checkCredentials, createSessionToken, verifySessionToken } from "@/server/admin-session";
import { rateLimit } from "@/server/rate-limit";

async function requireAdmin() {
  // Server actions are reachable by POST from any page, so never rely on the proxy alone.
  if (!(await verifySessionToken((await cookies()).get(ADMIN_COOKIE)?.value))) throw new Error("Unauthorized");
}

export async function login(_prev: { error?: string } | undefined, form: FormData): Promise<{ error?: string }> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!rateLimit(`login:${ip}`, 5, 60_000)) return { error: "Слишком много попыток, подождите минуту" };
  if (!process.env.ADMIN_PASSWORD) return { error: "Админка выключена: задайте ADMIN_PASSWORD" };

  const user = String(form.get("user") ?? "");
  const password = String(form.get("password") ?? "");
  if (!checkCredentials(user, password)) return { error: "Неверный логин или пароль" };

  const { token, maxAge } = await createSessionToken();
  (await cookies()).set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/admin/login");
}

const statusInput = z.object({
  id: z.uuid(),
  status: z.enum(["new", "accepted", "cooking", "delivering", "completed", "cancelled"]),
});

export async function setStatus(form: FormData) {
  await requireAdmin();
  const { id, status } = statusInput.parse({ id: form.get("id"), status: form.get("status") });
  await updateOrderStatus(id, status);
  revalidatePath("/admin");
  revalidatePath(`/order/${id}`);
}

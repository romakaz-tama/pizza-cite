/**
 * Stateless admin session: `<expiresAtMs>.<hmac>` in an HttpOnly cookie.
 * Uses Web Crypto only, so it runs both in the proxy and in server actions.
 * Rotating ADMIN_SESSION_SECRET (or the password) logs everyone out.
 */
export const ADMIN_COOKIE = "admin_session";
const TTL_MS = 12 * 60 * 60 * 1000;

function secret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET ?? (process.env.ADMIN_PASSWORD ? `pw:${process.env.ADMIN_PASSWORD}` : null);
  return s && s.length >= 8 ? s : null;
}

async function hmac(data: string, key: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(): Promise<{ token: string; maxAge: number }> {
  const key = secret();
  if (!key) throw new Error("Admin is disabled: set ADMIN_PASSWORD");
  const exp = String(Date.now() + TTL_MS);
  return { token: `${exp}.${await hmac(exp, key)}`, maxAge: TTL_MS / 1000 };
}

export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  const key = secret();
  if (!key || !token) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !(Number(exp) > Date.now())) return false;
  return safeEqual(sig, await hmac(exp, key));
}

export function checkCredentials(user: string, password: string): boolean {
  const expectedPass = process.env.ADMIN_PASSWORD;
  if (!expectedPass) return false;
  const userOk = safeEqual(user, process.env.ADMIN_USER ?? "admin");
  const passOk = safeEqual(password, expectedPass);
  return userOk && passOk;
}

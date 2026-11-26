/**
 * Normalises Kazakhstan mobile numbers to E.164 (+77XXXXXXXXX).
 * Accepts "8 701 ...", "+7(701)...", "701...". Returns null when invalid.
 */
export function normalizeKzPhone(input: string): string | null {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && (d.startsWith("8") || d.startsWith("7"))) d = d.slice(1);
  if (d.length !== 10 || !d.startsWith("7")) return null;
  return `+7${d}`;
}

export function formatKzPhone(e164: string): string {
  const d = e164.replace(/\D/g, "").slice(1);
  return `+7 ${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6, 8)} ${d.slice(8, 10)}`;
}

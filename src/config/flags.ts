/**
 * Demo mode: the site is fully browsable but does not accept orders, and a
 * banner says so. ON unless DEMO_MODE=0, so a fresh deploy never takes real
 * orders by accident. Turn off in the hosting env vars when the pizzeria is live.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE !== "0";
}

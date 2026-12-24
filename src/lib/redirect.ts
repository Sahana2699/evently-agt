/**
 * Reads a `next` query param as a same-origin path.
 *
 * Only paths starting with a single "/" pass — an attacker-supplied absolute
 * URL here would send a freshly signed-in user somewhere else entirely.
 */
export function safeNext(raw: string | string[] | null | undefined, fallback = "/venues"): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}

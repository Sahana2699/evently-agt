/**
 * Colour mixing for the tinted "selected" states on filter chips and bundle
 * options. Ported from the prototype (EVENTLY HTML MOCK UP.html:383-384).
 *
 * A selected option isn't a solid fill — it's the category's hue washed most of
 * the way to white, then pressed inward. Mixing at render time means a new
 * category only needs one accent hex in the database, not a hand-tuned set of
 * tint and shadow values.
 */

type RGB = [number, number, number];

function toRGB(hex: string): RGB {
  let h = hex.replace("#", "");
  if (h.length === 3) {
    h = h
      .split("")
      .map((c) => c + c)
      .join("");
  }
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
}

/** Linear blend from `a` to `b`; `t` of 0 returns `a`, 1 returns `b`. */
export function mix(a: string, b: string, t: number): string {
  const [ar, ag, ab] = toRGB(a);
  const [br, bg, bb] = toRGB(b);
  const channel = (from: number, to: number) =>
    Math.round(from + (to - from) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(ar, br)}${channel(ag, bg)}${channel(ab, bb)}`;
}

/** The pale wash behind a selected tile. */
export const tintSurface = (hex: string) => mix(hex, "#ffffff", 0.9);

/** The inner shadow on a selected tile — the hue, softened, not a grey. */
export const tintShadow = (hex: string) => mix(hex, "#ffffff", 0.62);

/** The halo ring around a category swatch. */
export const tintRing = (hex: string) => mix(hex, "#ffffff", 0.78);

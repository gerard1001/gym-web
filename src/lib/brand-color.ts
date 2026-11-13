/** GymPin's default accent (Teal & Tangerine): used when a gym has no colour, or one too light. */
export const DEFAULT_ACCENT = '#fd6b22';

function luminance(hex: string) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast of white text on `hex`. */
export function contrastWithWhite(hex: string) {
  return 1.05 / (luminance(hex) + 0.05);
}

/** Large text/buttons need 3:1 against white text. */
export function isUsableAccent(hex: string | null | undefined): hex is string {
  return !!hex && /^#[0-9a-f]{6}$/i.test(hex) && contrastWithWhite(hex) >= 3;
}

/** The gym's colour when white text reads on it, else GymPin's tangerine. */
export function accentFor(hex: string | null | undefined) {
  return isUsableAccent(hex) ? hex : DEFAULT_ACCENT;
}

/**
 * SG-411 G1: slug -> fill + label for the Wardrobe palette swatches.
 * The palette API returns names only (`GET /v1/wardrobe/palette`), so the
 * fill lives here as data. The fill IS the garment's colour data (judgement,
 * uncalibrated, easy to change — G-A9; W-e checks against the mockup), the
 * one place a colour outside `tokens.css` roles is allowed. Everything else
 * (borders, text, grounds) uses `tokens.css` roles.
 */

export const PALETTE_FILLS: Record<string, string> = {
  black: "#111111",
  white: "#FFFFFF",
  grey: "#8C8C8C",
  navy: "#1F2A44",
  blue: "#2F5DA8",
  "light-blue": "#9CC3E6",
  green: "#3A7D44",
  olive: "#6B6B2E",
  yellow: "#E8C547",
  orange: "#E07B39",
  red: "#C0392B",
  pink: "#E8A0B4",
  purple: "#6C4A8C",
  brown: "#6B4226",
  beige: "#D8C3A0",
  cream: "#F3EBD3",
};

export function paletteLabel(slug: string): string {
  const spaced = slug.replace(/-/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function paletteFill(slug: string): string {
  return PALETTE_FILLS[slug] ?? "hsl(var(--tile))";
}

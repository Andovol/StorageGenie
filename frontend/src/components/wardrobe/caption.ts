/**
 * SG-416 G1: the shared Wardrobe caption (moved out of
 * WardrobeGalleryPage.tsx; the gallery imports it — behaviour unchanged).
 * Named garment → its name; unnamed → `Part · Colour`; blank name falls back
 * to the same `Part · Colour` rule.
 */
import { PARTS } from "./parts";
import { paletteLabel } from "./palette";
import type { WardrobeGarment } from "../../api/client";

export function garmentCaption(g: WardrobeGarment): string {
  if (g.display_name && g.display_name.trim() !== "") return g.display_name;
  const part = PARTS.find((p) => p.slug === g.part)?.label ?? g.part;
  if (g.colour) return `${part} · ${paletteLabel(g.colour)}`;
  return part;
}

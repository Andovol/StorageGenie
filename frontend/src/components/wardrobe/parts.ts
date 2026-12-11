/**
 * SG-414 G3: the single source for the six Wardrobe parts (moved out of
 * WardrobeAddPage.tsx; the add page imports from here, behaviour unchanged).
 * The six parts are written in the frontend (no parts endpoint exists); the
 * single source is backend/app/services/asset_kind.py:19-24.
 */
export const PARTS: ReadonlyArray<{ slug: string; label: string }> = [
  { slug: "top", label: "Top" },
  { slug: "jacket", label: "Jacket" },
  { slug: "bottom", label: "Bottom" },
  { slug: "one-piece", label: "One-piece" },
  { slug: "shoes", label: "Shoes" },
  { slug: "accessory", label: "Accessory" },
];

export function partLabel(slug: string): string {
  return PARTS.find((p) => p.slug === slug)?.label ?? slug;
}

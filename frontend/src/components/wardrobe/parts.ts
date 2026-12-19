/**
 * SG-414 G3: the single source for the six Wardrobe parts (moved out of
 * WardrobeAddPage.tsx; the add page imports from here, behaviour unchanged).
 * The six parts are written in the frontend (no parts endpoint exists); the
 * single source is backend/app/services/asset_kind.py:19-24.
 */
export const PARTS: ReadonlyArray<{ slug: string; label: string; pluralLabel: string }> = [
  { slug: "top", label: "Top", pluralLabel: "Tops" },
  { slug: "jacket", label: "Jacket", pluralLabel: "Jackets" },
  { slug: "bottom", label: "Bottom", pluralLabel: "Bottoms" },
  { slug: "one-piece", label: "One-piece", pluralLabel: "One-pieces" },
  { slug: "shoes", label: "Shoes", pluralLabel: "Shoes" },
  { slug: "accessory", label: "Accessory", pluralLabel: "Accessories" },
];

export function partLabel(slug: string): string {
  return PARTS.find((p) => p.slug === slug)?.label ?? slug;
}

import type { WardrobeGarment } from "../../api/client";

export type GarmentFilterValues = {
  part: string | null;
  colour: string | null;
  wearer: string | null;
};

type Filterable = Pick<WardrobeGarment, "part" | "colour" | "wearer_id"> & {
  colour2?: string | null;
};

function norm(v: string | null | undefined): string | null {
  return v ? v : null;
}

export function coloursOf(g: Filterable): string[] {
  const out: string[] = [];
  for (const c of [g.colour, g.colour2 ?? null]) {
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}

export function matches(
  garment: Filterable,
  filters: Partial<GarmentFilterValues>
): boolean {
  const part = norm(filters.part);
  const colour = norm(filters.colour);
  const wearer = norm(filters.wearer);
  if (part !== null && garment.part !== part) return false;
  if (colour !== null && !coloursOf(garment).includes(colour)) return false;
  if (wearer !== null) {
    if (wearer === "unassigned") {
      if (garment.wearer_id) return false;
    } else if (garment.wearer_id !== wearer) {
      return false;
    }
  }
  return true;
}

export function matchingGarments<T extends Filterable>(
  garments: ReadonlyArray<T>,
  filters: Partial<GarmentFilterValues>
): T[] {
  return garments.filter((g) => matches(g, filters));
}

export function countMatching<T extends Filterable>(
  garments: ReadonlyArray<T>,
  filters: Partial<GarmentFilterValues>
): number {
  return matchingGarments(garments, filters).length;
}

export function partCount<T extends Filterable>(
  garments: ReadonlyArray<T>,
  part: string | null,
  filters: Pick<GarmentFilterValues, "colour" | "wearer">
): number {
  return countMatching(garments, { part, colour: filters.colour, wearer: filters.wearer });
}

export function colourCount<T extends Filterable>(
  garments: ReadonlyArray<T>,
  colour: string | null,
  filters: Pick<GarmentFilterValues, "part" | "wearer">
): number {
  return countMatching(garments, { part: filters.part, colour, wearer: filters.wearer });
}

/**
 * SG-416 G7 tests-first: cropView math + shared caption.
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 */
import { describe, expect, test } from "vitest";
import { cropView, cropViewRaw } from "./cropView";
import { garmentCaption } from "./caption";

describe("SG-416 T1 worked cases + degenerate guard", () => {
  test("three worked cases to 4 decimals; degenerate crops equal null crop", () => {
    const a = cropView({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 384, 512);
    expect(a.aspect).toBeCloseTo(0.75, 9);
    expect(a.width).toBe("200%");
    expect(a.height).toBe("200%");
    expect(a.left).toBe("-50%");
    expect(a.top).toBe("-50%");

    const b = cropView({ x: 0.95, y: 0, w: 0.05, h: 1 }, 512, 512);
    expect(b.aspect).toBeCloseTo(0.05, 9);
    expect(b.width).toBe("2000%");
    expect(b.height).toBe("100%");
    expect(b.left).toBe("-1900%");
    expect(b.top).toBe("0%");

    const c = cropView(null, 384, 512);
    expect(c.aspect).toBeCloseTo(0.75, 9);
    expect(c.width).toBe("100%");
    expect(c.height).toBe("100%");
    expect(c.left).toBe("0%");
    expect(c.top).toBe("0%");

    const d1 = cropView({ x: 0.2, y: 0.2, w: 0, h: 0.5 }, 384, 512);
    const d2 = cropView({ x: 0.6, y: 0, w: 0.5, h: 1 }, 384, 512);
    expect(d1).toEqual(c);
    expect(d2).toEqual(c);
    for (const v of [d1, d2, a, b, c]) {
      expect(Number.isFinite(v.aspect)).toBe(true);
      for (const k of ["width", "height", "left", "top"] as const) {
        expect(Number.isFinite(parseFloat(v[k]))).toBe(true);
      }
    }
  });
});

describe("SG-416 T2 crop fills the box exactly, no distortion", () => {
  test("properties over corners/edges grid", () => {
    const crops = [];
    for (const x of [0, 0.5, 0.9]) for (const y of [0, 0.5, 0.9]) crops.push({ x, y });
    const wh = [0.05, 0.1, 0.5, 1];
    for (const { x, y } of crops) {
      for (const w of wh) {
        for (const h of wh) {
          if (x + w > 1 + 1e-9 || y + h > 1 + 1e-9) continue;
          for (const W of [384, 512]) {
            for (const H of [384, 512]) {
              const raw = cropViewRaw({ x, y, w, h }, W, H);
              expect(raw.width * w).toBeCloseTo(100, 9);
              expect(raw.height * h).toBeCloseTo(100, 9);
              expect(raw.left).toBeLessThanOrEqual(0);
              expect(raw.top).toBeLessThanOrEqual(0);
              expect(raw.left + raw.width).toBeGreaterThanOrEqual(100 - 1e-9);
              expect(raw.top + raw.height).toBeGreaterThanOrEqual(100 - 1e-9);
              // picture keeps its shape: (width*aspect)/height = W/H, box height 1, box width aspect
              expect((raw.width * raw.aspect) / raw.height).toBeCloseTo(W / H, 9);
            }
          }
        }
      }
    }
  });
});

describe("SG-416 T3 garmentCaption from caption.ts", () => {
  test("named wins; unnamed falls back; blank name falls back", () => {
    expect(
      garmentCaption({ id: "x", display_name: "Rain coat", part: "jacket", colour: "navy", wearer_id: null, photo: null } as never)
    ).toBe("Rain coat");
    expect(
      garmentCaption({ id: "x", display_name: null, part: "jacket", colour: "light-blue", wearer_id: null, photo: null } as never)
    ).toBe("Jacket · Light blue");
    expect(
      garmentCaption({ id: "x", display_name: "  ", part: "jacket", colour: "light-blue", wearer_id: null, photo: null } as never)
    ).toBe("Jacket · Light blue");
  });
});

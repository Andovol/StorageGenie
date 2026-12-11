/**
 * SG-414 G7 tests-first (FAIL before, PASS after).
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 */
import { describe, expect, test } from "vitest";
import { cropFrame, cropFrameRaw } from "./cropFrame";

function pct(s: string): number {
  return parseFloat(s.replace("%", ""));
}

describe("SG-414 T1 worked cases equal to 4 decimals", () => {
  test("centre half crop on 384x512", () => {
    const out = cropFrame({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 384, 512);
    expect(pct(out.width)).toBeCloseTo(200, 4);
    expect(pct(out.height)).toBeCloseTo(266.6667, 4);
    expect(pct(out.left)).toBeCloseTo(-50, 4);
    expect(pct(out.top)).toBeCloseTo(-83.3333, 4);
    expect(out).toEqual({ width: "200%", height: "266.6667%", left: "-50%", top: "-83.3333%" });
  });
  test("thin right-edge crop on 512x512", () => {
    const out = cropFrame({ x: 0.95, y: 0, w: 0.05, h: 1 }, 512, 512);
    expect(out).toEqual({ width: "2000%", height: "2000%", left: "-1900%", top: "-950%" });
  });
  test("null crop on 384x512", () => {
    const out = cropFrame(null, 384, 512);
    expect(out).toEqual({ width: "100%", height: "133.3333%", left: "0%", top: "-16.6667%" });
  });
});

describe("SG-414 T2 raw properties over a grid (no distortion)", () => {
  test("crop always covers the square, never leaves a gap, keeps shape", () => {
    const widths = [384, 512];
    const heights = [384, 512];
    const sizes: Array<[number, number]> = [
      [0.05, 0.05],
      [0.05, 1],
      [1, 0.05],
      [0.25, 0.5],
      [0.5, 0.5],
      [1, 1],
    ];
    for (const W of widths) {
      for (const H of heights) {
        for (const [w, h] of sizes) {
          const placements: Array<[number, number]> = [
            [0, 0],
            [1 - w, 0],
            [0, 1 - h],
            [1 - w, 1 - h],
            [(1 - w) / 2, (1 - h) / 2],
            [(1 - w) / 2, 0],
            [(1 - w) / 2, 1 - h],
            [0, (1 - h) / 2],
            [1 - w, (1 - h) / 2],
          ];
          for (const [x, y] of placements) {
            const raw = cropFrameRaw({ x, y, w, h }, W, H);
            expect(w * W * raw.s).toBeGreaterThanOrEqual(1 - 1e-9);
            expect(h * H * raw.s).toBeGreaterThanOrEqual(1 - 1e-9);
            expect(raw.ox).toBeGreaterThanOrEqual(0 - 1e-9);
            expect(raw.ox).toBeLessThanOrEqual(raw.iw - 1 + 1e-9);
            expect(raw.oy).toBeGreaterThanOrEqual(0 - 1e-9);
            expect(raw.oy).toBeLessThanOrEqual(raw.ih - 1 + 1e-9);
            expect(raw.iw / raw.ih).toBeCloseTo(W / H, 9);
          }
        }
      }
    }
    const nullRaw = cropFrameRaw(null, 384, 512);
    expect(nullRaw.iw / nullRaw.ih).toBeCloseTo(384 / 512, 9);
  });
});

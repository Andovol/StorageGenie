/**
 * SG-416 G1: the whole-crop viewer geometry.
 * The tile's `cropFrame` covers a square, which cuts the sides off any
 * non-square crop. The viewer shows the whole crop, exactly, in a box shaped
 * like the crop. `cropView(crop, W, H)` — `W`, `H` the picture's natural size;
 * `crop` `null` means `{x:0, y:0, w:1, h:1}`:
 * - `aspect = (w·W) / (h·H)` — the box's `aspect-ratio`;
 * - the picture inside the box, `position: absolute`: `width = 100/w %`,
 *   `height = 100/h %`, `left = −100·x/w %`, `top = −100·y/h %`.
 * Because the box has the crop's pixel shape, the picture keeps its own shape
 * (`(width·boxW)/(height·boxH) = W/H`) and the crop fills the box edge to
 * edge — no distortion, no gap.
 * Degenerate input (SG416-A/B): a crop with `w ≤ 0` or `h ≤ 0`, `x < 0` or
 * `y < 0`, `x + w > 1 + 1e-9` or `y + h > 1 + 1e-9`, or `W ≤ 0` / `H ≤ 0`,
 * would divide by zero or leave a gap — treat the crop as `null` (the whole
 * picture); with `W` or `H ≤ 0` the image stays hidden and the box keeps its
 * square. The crop box never saves below 0.05 (SG-409/411), so this is a
 * guard, not a path the walk reaches.
 */
export type WardrobeCrop = { x: number; y: number; w: number; h: number };

export type CropViewRaw = {
  aspect: number;
  width: number;
  height: number;
  left: number;
  top: number;
};

const EPS = 1e-9;

export function cropViewRaw(crop: WardrobeCrop | null, W: number, H: number): CropViewRaw {
  if (!(W > 0) || !(H > 0)) {
    return { aspect: 1, width: 100, height: 100, left: 0, top: 0 };
  }
  let c: WardrobeCrop = crop ?? { x: 0, y: 0, w: 1, h: 1 };
  if (!(c.w > 0) || !(c.h > 0) || c.x < 0 || c.y < 0 || c.x + c.w > 1 + EPS || c.y + c.h > 1 + EPS) {
    c = { x: 0, y: 0, w: 1, h: 1 };
  }
  return {
    aspect: (c.w * W) / (c.h * H),
    width: 100 / c.w,
    height: 100 / c.h,
    left: (-100 * c.x) / c.w,
    top: (-100 * c.y) / c.h,
  };
}

function fmtPct(v: number): string {
  const r = Math.round(v * 10000) / 10000;
  return `${r}%`;
}

export function cropView(
  crop: WardrobeCrop | null,
  W: number,
  H: number
): { aspect: number; width: string; height: string; left: string; top: string } {
  const raw = cropViewRaw(crop, W, H);
  return {
    aspect: raw.aspect,
    width: fmtPct(raw.width),
    height: fmtPct(raw.height),
    left: fmtPct(raw.left),
    top: fmtPct(raw.top),
  };
}

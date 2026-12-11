/**
 * SG-414 G1: the crop frame for Wardrobe gallery tiles.
 * A crop is fractions of the server's upright 512 thumbnail (SG-409). Percentage
 * background-size would stretch any non-square crop, so the tile places an <img>
 * of the thumbnail inside a clipped square, sized and offset from the picture's
 * natural size once it loads — the crop region scaled to cover the square and
 * centred on the crop's centre, never distorted.
 */
export type WardrobeCrop = { x: number; y: number; w: number; h: number };

export type CropFrameRaw = { s: number; iw: number; ih: number; ox: number; oy: number };

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function cropFrameRaw(
  crop: WardrobeCrop | null,
  W: number,
  H: number
): CropFrameRaw {
  const c = crop ?? { x: 0, y: 0, w: 1, h: 1 };
  const cw = c.w * W;
  const ch = c.h * H;
  const s = 1 / Math.min(cw, ch);
  const iw = W * s;
  const ih = H * s;
  const cx = (c.x + c.w / 2) * W * s;
  const cy = (c.y + c.h / 2) * H * s;
  const ox = clamp(cx - 0.5, 0, iw - 1);
  const oy = clamp(cy - 0.5, 0, ih - 1);
  return { s, iw, ih, ox, oy };
}

function fmtPct(v: number): string {
  const r = Math.round(v * 10000) / 10000;
  return `${r}%`;
}

export function cropFrame(
  crop: WardrobeCrop | null,
  W: number,
  H: number
): { width: string; height: string; left: string; top: string } {
  const raw = cropFrameRaw(crop, W, H);
  return {
    width: fmtPct(raw.iw * 100),
    height: fmtPct(raw.ih * 100),
    left: fmtPct(-raw.ox * 100),
    top: fmtPct(-raw.oy * 100),
  };
}

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CONTROL_STYLE, THEMED_CONTROL_CLASS } from "../shell/CatalogToolbar";

/**
 * SG-409 W-c2: the hand-built crop box. No dependency: pointer events on the
 * live picture, fractions of the upright image (the server thumbnail the page
 * shows is already EXIF-transposed, so fractions of the displayed picture are
 * fractions of the upright image). Every coordinate converts with the
 * picture's live getBoundingClientRect() at each move (never cached, never
 * naturalWidth). Colours come from frontend/src/theme/tokens.css roles only;
 * square corners; Instrument Sans inherits; focus via .focus-ring.
 */
export type Crop = { x: number; y: number; w: number; h: number };

type CropBoxProps = {
  src: string;
  value: Crop | null;
  onChange: (next: Crop | null) => void;
  onError?: () => void;
  disabled?: boolean;
  framed?: boolean;
  extra?: ReactNode;
};

const MARK_STYLE: Record<Corner, CSSProperties> = {
  tl: {
    position: "absolute",
    left: "50%",
    top: "50%",
    width: 18,
    height: 18,
    boxSizing: "border-box",
    borderTop: "4px solid #FFFFFF",
    borderLeft: "4px solid #FFFFFF",
    pointerEvents: "none",
  },
  tr: {
    position: "absolute",
    right: "50%",
    top: "50%",
    width: 18,
    height: 18,
    boxSizing: "border-box",
    borderTop: "4px solid #FFFFFF",
    borderRight: "4px solid #FFFFFF",
    pointerEvents: "none",
  },
  bl: {
    position: "absolute",
    left: "50%",
    bottom: "50%",
    width: 18,
    height: 18,
    boxSizing: "border-box",
    borderBottom: "4px solid #FFFFFF",
    borderLeft: "4px solid #FFFFFF",
    pointerEvents: "none",
  },
  br: {
    position: "absolute",
    right: "50%",
    bottom: "50%",
    width: 18,
    height: 18,
    boxSizing: "border-box",
    borderBottom: "4px solid #FFFFFF",
    borderRight: "4px solid #FFFFFF",
    pointerEvents: "none",
  },
};

const MIN = 0.05;

function roundNear(v: number): number {
  return Math.round(v * 10000) / 10000;
}

function roundDown(v: number): number {
  return Math.floor(v * 10000 + 1e-9) / 10000;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

function normalizeRect(ox: number, oy: number, fx: number, fy: number): Crop {
  // G4 order: x/y rounded to nearest at 4 decimals first, then w/h from the
  // rounded origin (rounded down at 4 decimals, capped at 1 - x / 1 - y), so a
  // rectangle at the edge ends with x + w equal to 1 within 1e-9.
  // SG-411 G6 (I105): when the 0.05 minimum would push past the edge, move
  // the origin back (x = 1 - 0.05), never shrink below 0.05.
  let nx = Math.min(1, Math.max(0, roundNear(clamp01(ox))));
  let ny = Math.min(1, Math.max(0, roundNear(clamp01(oy))));
  const capW = roundNear(1 - nx);
  const capH = roundNear(1 - ny);
  let nw = Math.min(roundDown(Math.abs(clamp01(fx) - nx)), capW);
  let nh = Math.min(roundDown(Math.abs(clamp01(fy) - ny)), capH);
  if (nw < MIN) {
    if (capW < MIN) {
      nx = roundNear(1 - MIN);
      nw = MIN;
    } else {
      nw = MIN;
    }
  }
  if (nh < MIN) {
    if (capH < MIN) {
      ny = roundNear(1 - MIN);
      nh = MIN;
    } else {
      nh = MIN;
    }
  }
  return { x: nx, y: ny, w: Math.max(0, nw), h: Math.max(0, nh) };
}

type Corner = "tl" | "tr" | "bl" | "br";

type Drag =
  | { kind: "create"; ax: number; ay: number }
  | { kind: "move"; ox: number; oy: number }
  | { kind: "resize"; corner: Corner; right: number; bottom: number };

const CORNERS = [
  { key: "tl", label: "Top left corner" },
  { key: "tr", label: "Top right corner" },
  { key: "bl", label: "Bottom left corner" },
  { key: "br", label: "Bottom right corner" },
] as const;

const HANDLE_TRANSFORM: Record<Corner, string> = {
  tl: "translate(-50%, -50%)",
  tr: "translate(50%, -50%)",
  bl: "translate(-50%, 50%)",
  br: "translate(50%, 50%)",
};

export function CropBox({ src, value, onChange, onError, disabled = false, framed = false, extra }: CropBoxProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [loaded, setLoaded] = useState(false);

  const toFraction = (clientX: number, clientY: number) => {
    const r = imgRef.current!.getBoundingClientRect();
    return { fx: (clientX - r.left) / r.width, fy: (clientY - r.top) / r.height };
  };

  const capture = (e: React.PointerEvent) => {
    (e.currentTarget as Element & { setPointerCapture?: (id: number) => void }).setPointerCapture?.(
      e.pointerId
    );
  };

  const startCreate = (e: React.PointerEvent) => {
    if (!loaded || disabled) return;
    const p = toFraction(e.clientX, e.clientY);
    dragRef.current = { kind: "create", ax: clamp01(p.fx), ay: clamp01(p.fy) };
    capture(e);
  };

  const startMove = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (!loaded || !value || disabled) return;
    const p = toFraction(e.clientX, e.clientY);
    dragRef.current = { kind: "move", ox: p.fx - value.x, oy: p.fy - value.y };
    capture(e);
  };

  const startResize = (corner: Corner, right: number, bottom: number) => (e: React.PointerEvent) => {
      e.stopPropagation();
      if (!loaded || disabled) return;
      dragRef.current = { kind: "resize", corner, right, bottom };
      capture(e);
    };

  const onMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (disabled) {
      dragRef.current = null;
      return;
    }
    if (!d || !loaded) return;
    if (d.kind === "move" && !value) return;
    if (d.kind === "resize" && !value) return;
    const p = toFraction(e.clientX, e.clientY);
    if (d.kind === "create") {
      const ex = clamp01(p.fx);
      const ey = clamp01(p.fy);
      onChange(
        normalizeRect(Math.min(d.ax, ex), Math.min(d.ay, ey), Math.max(d.ax, ex), Math.max(d.ay, ey))
      );
    } else if (d.kind === "move" && value) {
      // The 1 - w/h caps are rounded too: 1 - 0.8 is 0.19999999999999996 in
      // binary, which would otherwise shave an exact 0.2 down.
      const nx = Math.min(Math.max(0, roundNear(p.fx - d.ox)), roundNear(1 - value.w));
      const ny = Math.min(Math.max(0, roundNear(p.fy - d.oy)), roundNear(1 - value.h));
      onChange({ ...value, x: nx, y: ny });
    } else if (d.kind === "resize" && value) {
      let left = value.x;
      let top = value.y;
      let right = d.right;
      let bottom = d.bottom;
      if (d.corner === "tl" || d.corner === "bl") left = p.fx;
      if (d.corner === "tr" || d.corner === "br") right = p.fx;
      if (d.corner === "tl" || d.corner === "tr") top = p.fy;
      if (d.corner === "bl" || d.corner === "br") bottom = p.fy;
      // The dragged edge may cross the fixed one: the fixed edges win.
      const lo_x = Math.min(left, right - MIN);
      const lo_y = Math.min(top, bottom - MIN);
      if (d.corner === "tl" || d.corner === "bl") left = Math.max(0, lo_x);
      else right = Math.min(1, Math.max(left + MIN, right));
      if (d.corner === "tl" || d.corner === "tr") top = Math.max(0, lo_y);
      else bottom = Math.min(1, Math.max(top + MIN, bottom));
      onChange(normalizeRect(left, top, right, bottom));
    }
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const step = (e: React.KeyboardEvent) => (e.shiftKey ? 0.1 : 0.01);

  const onAreaKey = (e: React.KeyboardEvent) => {
    if (!value || disabled) return;
    const s = step(e);
    let { x, y } = value;
    if (e.key === "ArrowLeft") x -= s;
    else if (e.key === "ArrowRight") x += s;
    else if (e.key === "ArrowUp") y -= s;
    else if (e.key === "ArrowDown") y += s;
    else return;
    e.preventDefault();
    onChange({
      ...value,
      x: Math.min(Math.max(0, roundNear(x)), roundNear(1 - value.w)),
      y: Math.min(Math.max(0, roundNear(y)), roundNear(1 - value.h)),
    });
  };

  const onCornerKey = (corner: Corner) => (e: React.KeyboardEvent) => {
      if (!value || disabled) return;
      // The handles live inside the crop area: stop the area's own arrow
      // handler from moving the whole rectangle on top of the corner move.
      e.stopPropagation();
      const s = step(e);
      let left = value.x;
      let top = value.y;
      let right = value.x + value.w;
      let bottom = value.y + value.h;
      if (corner === "tl" || corner === "bl") {
        if (e.key === "ArrowLeft") left -= s;
        else if (e.key === "ArrowRight") left += s;
        else if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      }
      if (corner === "tr" || corner === "br") {
        if (e.key === "ArrowLeft") right -= s;
        else if (e.key === "ArrowRight") right += s;
        else if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      }
      if (corner === "tl" || corner === "tr") {
        if (e.key === "ArrowUp") top -= s;
        else if (e.key === "ArrowDown") top += s;
        else if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      }
      if (corner === "bl" || corner === "br") {
        if (e.key === "ArrowUp") bottom -= s;
        else if (e.key === "ArrowDown") bottom += s;
        else if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      }
      e.preventDefault();
      left = Math.min(Math.max(0, left), right - MIN);
      top = Math.min(Math.max(0, top), bottom - MIN);
      right = Math.max(Math.min(1, right), left + MIN);
      bottom = Math.max(Math.min(1, bottom), top + MIN);
      onChange(normalizeRect(left, top, right, bottom));
    };

  const right = value ? value.x + value.w : 0;
  const bottom = value ? value.y + value.h : 0;

  const photoFrame = (
      <div
        data-testid="sg426-photo-frame"
        style={
          framed
            ? {
                position: "relative",
                display: "block",
                width: "fit-content",
                maxWidth: "100%",
                touchAction: "none",
              }
            : {
                position: "relative",
                display: "block",
                width: "fit-content",
                maxWidth: "100%",
              }
        }
      >
      <img
        ref={imgRef}
        data-testid="sg409-photo"
        src={src}
        alt="Uploaded clothing photo"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onError={onError}
        onPointerDown={startCreate}
        className={framed ? "sg436-framed-img" : undefined}
        style={
          framed
            ? { display: "block", maxWidth: "100%", height: "auto", width: "auto" }
            : { display: "block", maxWidth: "100%", height: "auto" }
        }
      />
      {framed && value && loaded ? (
        <div
          aria-hidden="true"
          style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
        >
          <div
            style={{
              position: "absolute",
              left: `${value.x * 100}%`,
              top: `${value.y * 100}%`,
              width: `${value.w * 100}%`,
              height: `${value.h * 100}%`,
              boxShadow: "0 0 0 9999px rgb(0 0 0 / 0.55)",
            }}
          />
        </div>
      ) : null}
      {value && loaded ? (
        <div
          tabIndex={0}
          aria-label="Crop area"
          onPointerDown={startMove}
          onKeyDown={onAreaKey}
          className="focus-ring"
          style={{
            position: "absolute",
            left: `${value.x * 100}%`,
            top: `${value.y * 100}%`,
            width: `${value.w * 100}%`,
            height: `${value.h * 100}%`,
            border: framed ? "1px solid #FFFFFF" : "2px solid hsl(var(--link))",
            borderRadius: 0,
            boxSizing: "border-box",
            touchAction: "none",
          }}
        >
          {CORNERS.map((c) => (
            <button
              key={c.key}
              type="button"
              disabled={disabled}
              aria-label={c.label}
              onPointerDown={startResize(c.key, right, bottom)}
              onKeyDown={onCornerKey(c.key)}
              className="sg409-crop-handle focus-ring"
              style={{
                position: "absolute",
                left: c.key === "tl" || c.key === "bl" ? 0 : undefined,
                right: c.key === "tr" || c.key === "br" ? 0 : undefined,
                top: c.key === "tl" || c.key === "tr" ? 0 : undefined,
                bottom: c.key === "bl" || c.key === "br" ? 0 : undefined,
                transform: HANDLE_TRANSFORM[c.key],
                marginLeft: c.key === "tl" || c.key === "bl" ? 0 : undefined,
                backgroundColor: framed ? "transparent" : "hsl(var(--paper))",
                border: framed ? "none" : "2px solid hsl(var(--ink))",
                borderRadius: 0,
                padding: 0,
                cursor: "pointer",
              }}
            >
              {framed ? <span aria-hidden="true" style={MARK_STYLE[c.key]} /> : null}
            </button>
          ))}
        </div>
      ) : null}
      </div>
  );

  return (
    <div
      data-testid="sg409-cropbox"
      onPointerMove={onMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDragStart={(e) => e.preventDefault()}
      style={
        framed
          ? {
              width: "100%",
            }
          : { display: "inline-block", maxWidth: "100%", touchAction: "none" }
      }
    >
      {framed ? (
        <div
          data-testid="sg436-photo-tile"
          style={{
            width: "100%",
            backgroundColor: "hsl(var(--tile))",
            display: "flex",
            justifyContent: "center",
            alignItems: "flex-start",
          }}
        >
          {photoFrame}
        </div>
      ) : (
        photoFrame
      )}
      {framed ? (
        <div style={{ marginTop: 12, fontSize: 13, color: "hsl(var(--ink-muted))" }}>
          Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.
        </div>
      ) : null}
      <div
        style={
          extra !== undefined
            ? { marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }
            : { marginTop: 12 }
        }
      >
        {value ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange(null)}
            className={THEMED_CONTROL_CLASS}
            style={{ ...CONTROL_STYLE, minHeight: 44 }}
          >
            Use whole photo
          </button>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => onChange({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 })}
            className={THEMED_CONTROL_CLASS}
            style={{ ...CONTROL_STYLE, minHeight: 44 }}
          >
            Add crop
          </button>
        )}
        {extra ?? null}
      </div>
    </div>
  );
}

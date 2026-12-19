import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { buildUrl, type WardrobeGarment } from "../../api/client";
import { PARTS } from "./parts";
import { garmentCaption } from "./caption";
import { cropView } from "./cropView";
import { paletteFill, paletteLabel } from "./palette";

export function GarmentTile({
  garment,
  householdId,
  wearerName,
  search,
  chosen,
  replace,
  onOpen,
}: {
  garment: WardrobeGarment;
  householdId: string;
  wearerName: string | null;
  search?: string;
  chosen?: boolean;
  replace?: boolean;
  onOpen?: (id: string) => void;
}) {
  const caption = garmentCaption(garment);
  const part = PARTS.find((p) => p.slug === garment.part)?.label ?? garment.part;
  const photo = garment.photo;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dims, setDims] = useState<{ W: number; H: number } | null>(null);

  const showImg = photo && !failed;
  const hasDims = !!(showImg && loaded && dims && dims.W > 0 && dims.H > 0);
  const view = hasDims && photo ? cropView(photo.crop, dims.W, dims.H) : null;

  let imgStyle: CSSProperties = { position: "absolute", visibility: "hidden" };
  let innerStyle: CSSProperties = {
    position: "absolute",
    left: "50%",
    top: "50%",
    transform: "translate(-50%, -50%)",
    overflow: "hidden",
    width: "100%",
    height: "100%",
  };
  if (view) {
    imgStyle = {
      position: "absolute",
      visibility: "visible",
      width: view.width,
      height: view.height,
      left: view.left,
      top: view.top,
    };
    innerStyle = view.aspect >= 1
      ? { ...innerStyle, width: "100%", height: `${100 / view.aspect}%` }
      : { ...innerStyle, width: `${100 * view.aspect}%`, height: "100%" };
  }

  const colourLabel = garment.colour ? paletteLabel(garment.colour) : null;
  const subId = `sg430-sub-${garment.id}`;
  const hasSub = !!(colourLabel || wearerName);

  return (
    <Link
      to={`/wardrobe/${garment.id}${search ?? ""}`}
      replace={replace}
      onClick={() => onOpen?.(garment.id)}
      data-garment-id={garment.id}
      aria-current={chosen ? "true" : undefined}
      aria-label={caption}
      aria-describedby={hasSub ? subId : undefined}
      className="focus-ring"
      style={{
        display: "block",
        minWidth: 44,
        minHeight: 44,
        borderRadius: 0,
        fontSize: 13,
        color: "hsl(var(--ink))",
        backgroundColor: "hsl(var(--card))",
        border: "1px solid hsl(var(--line))",
        textDecoration: "none",
        position: chosen ? "relative" : undefined,
      }}
    >
      <div
        role="img"
        aria-label={caption}
        style={{
          aspectRatio: "1",
          position: "relative",
          overflow: "hidden",
          backgroundColor: "hsl(var(--tile))",
          borderRadius: 0,
        }}
      >
        {showImg && photo ? (
          <div style={innerStyle}>
            <img
              alt=""
              draggable={false}
              src={buildUrl(`/v1/evidence/${photo.evidence_id}/thumb/512`, {
                household_id: householdId,
              })}
              style={imgStyle}
              onLoad={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                setDims({ W: el.naturalWidth, H: el.naturalHeight });
                setLoaded(true);
              }}
              onError={() => setFailed(true)}
            />
          </div>
        ) : (
          <span
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              color: "hsl(var(--ink))",
            }}
          >
            {part}
          </span>
        )}
      </div>
      <div
        style={{
          fontWeight: 600,
          fontSize: 15,
          padding: "10px 12px 2px",
          color: "hsl(var(--ink))",
          overflowWrap: "break-word",
        }}
      >
        {caption}
      </div>
      {hasSub ? (
        <div
          id={subId}
          style={{
            fontSize: 13,
            color: "hsl(var(--muted-foreground))",
            padding: "0 12px 12px",
            display: "flex",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 6,
          }}
        >
          {colourLabel ? (
            <>
              <span
                aria-hidden="true"
                style={{
                  width: 12,
                  height: 12,
                  flexShrink: 0,
                  display: "inline-block",
                  backgroundColor: paletteFill(garment.colour as string),
                  border: "1px solid hsl(var(--ink-muted))",
                }}
              />
              <span>{colourLabel}</span>
            </>
          ) : null}
          {colourLabel && wearerName ? <span aria-hidden="true">{" · "}</span> : null}
          {wearerName ? <span>{wearerName}</span> : null}
        </div>
      ) : null}
      {chosen ? (
        <span aria-hidden="true" data-chosen-outline="" style={{ position: "absolute", inset: 0, border: "2px solid hsl(var(--link))", pointerEvents: "none" }} />
      ) : null}
    </Link>
  );
}

/**
 * SG-416 W-d2: the hidden viewer behind each gallery tile (`/wardrobe/:id`).
 * Route /wardrobe/:id (hidden like /wardrobe and /wardrobe/add — no menu, nav
 * or link outside the Wardrobe pages points here). Probe GET
 * /v1/wardrobe/palette like the gallery; 404 while the switch is off answers
 * the same plain not-found page. Probe OK loads one garment via fetchGarment
 * with wearer names from fetchHouseholdUsers; people failing hides names but
 * never alerts. The crop box shows the whole crop exactly (cropView); Show
 * original photo shows the whole picture instead.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import {
  buildUrl,
  fetchGarment,
  fetchHouseholdUsers,
  fetchWardrobePalette,
  type HouseholdUser,
  type WardrobeGarment,
} from "../api/client";
import { partLabel } from "../components/wardrobe/parts";
import { paletteFill, paletteLabel } from "../components/wardrobe/palette";
import { cropView } from "../components/wardrobe/cropView";
import { garmentCaption } from "../components/wardrobe/caption";
import { canReplace } from "../components/wardrobe/sharpPhoto";

const LINK_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 44,
  padding: "6px 0",
  borderRadius: 0,
  fontSize: 13,
  color: "hsl(var(--link))",
};

const BUTTON_STYLE: CSSProperties = {
  marginTop: 12,
  padding: "6px 12px",
  minHeight: 44,
  minWidth: 44,
  cursor: "pointer",
  borderRadius: 0,
  fontSize: 13,
};

const EDIT_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 44,
  padding: "10px 16px",
  borderRadius: 0,
  fontSize: 13,
  fontWeight: 600,
  border: "none",
  textDecoration: "none",
};

const TOGGLE_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 44,
  padding: "10px 16px",
  borderRadius: 0,
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
  border: "1px solid hsl(var(--ink-muted))",
};

type HeadingRef = (el: HTMLElement | null) => void;

function Shell({ panel, children }: { panel: boolean; children: ReactNode }) {
  if (panel) return <div>{children}</div>;
  return (
    <PageContainer variant="form" className="text-foreground">
      {children}
    </PageContainer>
  );
}

function ViewerHeading({
  panel,
  headingRef,
  children,
  style,
}: {
  panel: boolean;
  headingRef?: HeadingRef;
  children: ReactNode;
  style?: CSSProperties;
}) {
  const tabIndex = headingRef ? -1 : undefined;
  if (panel) {
    return (
      <h2 ref={headingRef} tabIndex={tabIndex} className="page-header text-foreground" style={style}>
        {children}
      </h2>
    );
  }
  return (
    <h1 ref={headingRef} tabIndex={tabIndex} className="page-header text-foreground" style={style}>
      {children}
    </h1>
  );
}

function PlainNotFound({ panel, headingRef }: { panel: boolean; headingRef?: HeadingRef }) {
  return (
    <Shell panel={panel}>
      <ViewerHeading panel={panel} headingRef={headingRef}>Page not found</ViewerHeading>
      <Link to="/" className="text-link focus-ring" style={LINK_STYLE}>
        Back to catalog
      </Link>
    </Shell>
  );
}

function SourceLine({ value }: { value: string }) {
  const text = value === "user" ? "You entered" : `From: ${value}`;
  return (
    <div style={{ fontSize: 13, color: "hsl(var(--muted-foreground))" }}>{text}</div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 112px) minmax(0, 1fr)",
        columnGap: 16,
        padding: "10px 0",
        borderTop: "1px solid hsl(var(--line))",
      }}
    >
      <dt
        style={{
          fontSize: 13,
          color: "hsl(var(--muted-foreground))",
          margin: 0,
        }}
      >
        {label}
      </dt>
      <dd
        style={{
          fontSize: 15,
          color: "hsl(var(--ink))",
          margin: 0,
          overflowWrap: "anywhere",
        }}
      >
        {children}
      </dd>
    </div>
  );
}

function ColourValue({ slug }: { slug: string }) {
  return (
    <span>
      {paletteLabel(slug)}
      <span
        aria-hidden="true"
        style={{
          display: "inline-block",
          width: 16,
          height: 16,
          marginLeft: 8,
          verticalAlign: "middle",
          backgroundColor: paletteFill(slug),
          border: "1px solid hsl(var(--ink-muted))",
          borderRadius: 0,
        }}
      />
    </span>
  );
}

export function WardrobeViewerPage({
  garmentId: garmentIdProp,
  panel = false,
  search = "",
  headingRef,
}: {
  garmentId?: string;
  panel?: boolean;
  search?: string;
  headingRef?: HeadingRef;
} = {}) {
  // Household exactly as frontend/src/routes/CapturePage.tsx:10-44 does (via the add page).
  const {
    households,
    isError: householdsIsError,
    error: householdsError,
    householdId,
  } = useHouseholdContext();
  const effective = householdId || households?.[0]?.id || "";
  const { id: paramId } = useParams<{ id: string }>();
  const garmentId = garmentIdProp ?? paramId;
  const suffix = search.startsWith("?") || search === "" ? search : `?${search}`;
  const backLabel = panel ? "Close" : "Back to clothes";

  const [probe, setProbe] = useState<"loading" | "notFound" | "error" | "ok">("loading");
  const [probeTick, setProbeTick] = useState(0);
  const [itemState, setItemState] = useState<
    | { kind: "loading" }
    | { kind: "notFound"; detail: string | null }
    | { kind: "error" }
    | { kind: "ok"; garment: WardrobeGarment }
  >({ kind: "loading" });
  const [itemTick, setItemTick] = useState(0);
  const [users, setUsers] = useState<HouseholdUser[]>([]);

  // Photo presentation: natural size once loaded, fallback on error, and the
  // whole-picture toggle. Reset whenever a different garment loads.
  const [dims, setDims] = useState<{ W: number; H: number; key: string } | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  const [swappedKey, setSwappedKey] = useState<string | null>(null);
  const currentEvidenceId =
    itemState.kind === "ok" ? itemState.garment.photo?.evidence_id ?? "" : "";
  const photoKey = `${garmentId ?? ""}|${effective}|${currentEvidenceId}`;
  const dimsNow = dims && dims.key === photoKey ? dims : null;
  const loaded = loadedKey === photoKey;
  const failed = failedKey === photoKey;
  const swapped = swappedKey === photoKey;
  const sharpKeyRef = useRef("");
  const sharpImgRef = useRef<InstanceType<typeof Image> | null>(null);

  useEffect(() => {
    if (!effective) return;
    let live = true;
    fetchWardrobePalette().then(
      (result) => {
        if (!live) return;
        if (result.notFound) setProbe("notFound");
        else setProbe("ok");
      },
      () => {
        if (!live) return;
        setProbe("error");
      }
    );
    return () => {
      live = false;
    };
  }, [effective, probeTick]);

  useEffect(() => {
    if (!effective || probe !== "ok" || !garmentId) return;
    let live = true;
    setItemState({ kind: "loading" });
    fetchGarment(effective, garmentId).then(
      (result) => {
        if (!live) return;
        if (result.notFound) setItemState({ kind: "notFound", detail: result.detail });
        else setItemState({ kind: "ok", garment: result.garment });
      },
      () => {
        if (!live) return;
        setItemState({ kind: "error" });
      }
    );
    fetchHouseholdUsers(effective).then(
      (list) => {
        if (!live) return;
        setUsers(list);
      },
      () => {
        if (!live) return;
        setUsers([]);
      }
    );
    return () => {
      live = false;
    };
  }, [effective, probe, garmentId, itemTick]);

  useEffect(() => {
    setWhole(false);
  }, [garmentId]);

  useEffect(() => {
    if (!loaded || !dimsNow || failed || !effective || !currentEvidenceId) return;
    const key = photoKey;
    if (sharpKeyRef.current === key) return;
    sharpKeyRef.current = key;
    const copyW = dimsNow.W;
    const copyH = dimsNow.H;
    const img = new Image();
    sharpImgRef.current = img;
    img.onload = () => {
      if (sharpImgRef.current !== img) return;
      if (canReplace(img.naturalWidth, img.naturalHeight, copyW, copyH)) setSwappedKey(key);
    };
    img.onerror = () => {};
    img.src = buildUrl(`/v1/evidence/${currentEvidenceId}/file`, { household_id: effective });
    return () => {
      img.onload = null;
      img.onerror = null;
      img.src = "";
      if (sharpImgRef.current === img) sharpImgRef.current = null;
      if (sharpKeyRef.current === key) sharpKeyRef.current = "";
    };
  }, [loaded, dimsNow, failed, effective, currentEvidenceId, photoKey]);

  if (householdsIsError) {
    return (
      <Shell panel={panel}>
        <ViewerHeading panel={panel} headingRef={headingRef}>Your clothes</ViewerHeading>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </Shell>
    );
  }

  if (!effective) {
    return (
      <Shell panel={panel}>
        <ViewerHeading panel={panel} headingRef={headingRef}>Your clothes</ViewerHeading>
        <div className="text-muted-foreground">No household available — seed the database first.</div>
      </Shell>
    );
  }

  if (probe === "loading") {
    return (
      <Shell panel={panel}>
        <div>Loading…</div>
      </Shell>
    );
  }

  if (probe === "notFound") {
    return <PlainNotFound panel={panel} headingRef={headingRef} />;
  }

  if (probe === "error") {
    return (
      <Shell panel={panel}>
        <div role="alert">Could not load this page.</div>
        <button
          type="button"
          onClick={() => {
            setProbe("loading");
            setProbeTick((t) => t + 1);
          }}
          className="sg-paper-control focus-ring"
          style={BUTTON_STYLE}
        >
          Try again
        </button>
      </Shell>
    );
  }

  if (itemState.kind === "loading") {
    return (
      <Shell panel={panel}>
        <div>Loading…</div>
      </Shell>
    );
  }

  // The switch went off between the probe and this request: the section is
  // hidden again, so the plain page names nothing.
  if (itemState.kind === "notFound" && itemState.detail === "Not Found") {
    return <PlainNotFound panel={panel} headingRef={headingRef} />;
  }

  if (itemState.kind === "notFound") {
    return (
      <Shell panel={panel}>
        <ViewerHeading panel={panel} headingRef={headingRef}>Page not found</ViewerHeading>
        <div style={{ fontSize: 13, color: "hsl(var(--ink))" }}>
          This item is not in your clothes.
        </div>
        <div>
          <Link to={`/wardrobe${suffix}`} className="text-link focus-ring" style={LINK_STYLE}>
            {backLabel}
          </Link>
        </div>
      </Shell>
    );
  }

  if (itemState.kind === "error") {
    return (
      <Shell panel={panel}>
        <div role="alert">Could not load this item.</div>
        <button
          type="button"
          onClick={() => {
            setItemState({ kind: "loading" });
            setItemTick((t) => t + 1);
          }}
          className="sg-paper-control focus-ring"
          style={BUTTON_STYLE}
        >
          Try again
        </button>
      </Shell>
    );
  }

  const garment = itemState.garment;
  const caption = garmentCaption(garment);
  const part = partLabel(garment.part);
  const photo = garment.photo;
  const sources = garment.sources ?? {};
  const usersById = new Map(users.map((u) => [u.id, u.display_name]));
  const wearerName = garment.wearer_id
    ? (usersById.get(garment.wearer_id) ?? "Someone not in this household's list")
    : "Unassigned";

  const showToggle = photo != null && photo.crop != null;
  const effectiveCrop = whole ? null : photo?.crop ?? null;
  const view =
    loaded && dimsNow && dimsNow.W > 0 && dimsNow.H > 0
      ? cropView(effectiveCrop, dimsNow.W, dimsNow.H)
      : null;
  const aspectStr = (view?.aspect ?? 1).toFixed(4);
  const boxStyle: CSSProperties = {
    width: "100%",
    maxWidth: "min(480px, 70vh)",
    aspectRatio: "1",
    position: "relative",
    overflow: "hidden",
    backgroundColor: "hsl(var(--tile))",
    borderRadius: 0,
  };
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
    innerStyle =
      view.aspect >= 1
        ? { ...innerStyle, width: "100%", height: `${100 / view.aspect}%` }
        : { ...innerStyle, width: `${100 * view.aspect}%`, height: "100%" };
  }
  const showImg = photo != null && !failed;
  const imgStyle: CSSProperties = showImg
    ? view
      ? {
          position: "absolute",
          visibility: "visible",
          width: view.width,
          height: view.height,
          left: view.left,
          top: view.top,
        }
      : { position: "absolute", visibility: "hidden" }
    : { display: "none" };
  const thumbSrc =
    photo != null
      ? buildUrl(`/v1/evidence/${photo.evidence_id}/thumb/512`, {
          household_id: effective,
        })
      : "";
  const originalSrc =
    photo != null
      ? buildUrl(`/v1/evidence/${photo.evidence_id}/file`, {
          household_id: effective,
        })
      : "";
  const visibleSrc = swapped ? originalSrc : thumbSrc;
  const nameValue =
    garment.display_name && garment.display_name.trim() !== ""
      ? garment.display_name
      : "Not set";

  return (
    <Shell panel={panel}>
      <Link to={`/wardrobe${suffix}`} className="text-link focus-ring" style={LINK_STYLE}>
        {backLabel}
      </Link>
      {photo != null ? (
        <div
          role="img"
          aria-label={whole ? `Whole photo: ${caption}` : caption}
          style={boxStyle}
        >
          {showImg ? (
            <div data-aspect={aspectStr} style={innerStyle}>
              <img
                alt=""
                draggable={false}
                src={visibleSrc}
                style={imgStyle}
                onLoad={(e) => {
                  if (swapped || loaded) return;
                  const el = e.currentTarget as HTMLImageElement;
                  setDims({ W: el.naturalWidth, H: el.naturalHeight, key: photoKey });
                  setLoadedKey(photoKey);
                }}
                onError={() => {
                  if (swapped) setSwappedKey(null);
                  else setFailedKey(photoKey);
                }}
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
      ) : (
        <div role="img" aria-label={caption} style={boxStyle}>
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
        </div>
      )}
      <ViewerHeading
        panel={panel}
        headingRef={headingRef}
        style={{ fontSize: 32, fontWeight: 600, lineHeight: 1.15, margin: "16px 0 12px", overflowWrap: "anywhere" }}
      >
        {caption}
      </ViewerHeading>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link
          to={`/wardrobe/${garment.id}/edit${suffix}`}
          className="bg-primary text-primary-foreground focus-ring"
          style={EDIT_STYLE}
        >
          Edit
        </Link>
        {showToggle && photo != null ? (
          <button
            type="button"
            aria-pressed={whole ? "true" : "false"}
            onClick={() => setWhole((w) => !w)}
            className="sg-paper-control focus-ring"
            style={
              whole
                ? {
                    ...TOGGLE_STYLE,
                    backgroundColor: "hsl(var(--tile))",
                    border: "1px solid hsl(var(--link))",
                    boxShadow: "inset 0 0 0 1px hsl(var(--link))",
                  }
                : TOGGLE_STYLE
            }
          >
            Show original photo
          </button>
        ) : null}
      </div>
      <dl style={{ margin: "12px 0 0" }}>
        <Field label="Name">
          {nameValue}
        </Field>
        <Field label="Part">{part}</Field>
        <Field label="Main colour">
          {garment.colour ? <ColourValue slug={garment.colour} /> : "Not set"}
          {sources["colour"] !== undefined ? <SourceLine value={sources["colour"]} /> : null}
        </Field>
        <Field label="Second colour">
          {garment.colour2 ? <ColourValue slug={garment.colour2} /> : "Not set"}
          {sources["colour2"] !== undefined ? (
            <SourceLine value={sources["colour2"]} />
          ) : null}
        </Field>
        <Field label="Size">
          {garment.size ?? "Not set"}
          {sources["size"] !== undefined ? <SourceLine value={sources["size"]} /> : null}
        </Field>
        <Field label="Who wears it">
          {wearerName}
          {sources["wearer_id"] !== undefined ? (
            <SourceLine value={sources["wearer_id"]} />
          ) : null}
        </Field>
        <Field label="Photo">
          {photo != null ? "Yes" : "No photo"}
          {sources["photo"] !== undefined ? <SourceLine value={sources["photo"]} /> : null}
        </Field>
      </dl>
    </Shell>
  );
}

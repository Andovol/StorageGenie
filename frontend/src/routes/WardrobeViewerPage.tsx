/**
 * SG-416 W-d2: the hidden viewer behind each gallery tile (`/wardrobe/:id`).
 * Route /wardrobe/:id (hidden like /wardrobe and /wardrobe/add — no menu, nav
 * or link outside the Wardrobe pages points here). Probe GET
 * /v1/wardrobe/palette like the gallery; 404 while the switch is off answers
 * the same plain not-found page. Probe OK loads one garment via fetchGarment
 * with wearer names from fetchHouseholdUsers; people failing hides names but
 * never alerts. The crop box shows the whole crop exactly (cropView); Show
 * whole photo shows the whole picture instead.
 */
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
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

const LINK_STYLE: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 44,
  padding: "6px 12px",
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
}: {
  panel: boolean;
  headingRef?: HeadingRef;
  children: ReactNode;
}) {
  const tabIndex = headingRef ? -1 : undefined;
  if (panel) {
    return (
      <h2 ref={headingRef} tabIndex={tabIndex} className="page-header text-foreground">
        {children}
      </h2>
    );
  }
  return (
    <h1 ref={headingRef} tabIndex={tabIndex} className="page-header text-foreground">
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
    <>
      <dt
        style={{
          fontSize: 13,
          fontWeight: 600,
          color: "hsl(var(--ink))",
          marginTop: 12,
        }}
      >
        {label}
      </dt>
      <dd
        style={{
          fontSize: 13,
          color: "hsl(var(--ink))",
          margin: "4px 0 0",
        }}
      >
        {children}
      </dd>
    </>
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
          border: "1px solid hsl(var(--line))",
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
  const [dims, setDims] = useState<{ W: number; H: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [whole, setWhole] = useState(false);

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
    setDims(null);
    setLoaded(false);
    setFailed(false);
    setWhole(false);
  }, [garmentId]);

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
  const view =
    loaded && dims && dims.W > 0 && dims.H > 0
      ? cropView(photo?.crop ?? null, dims.W, dims.H)
      : null;
  const aspect = view?.aspect ?? 1;
  const aspectStr = aspect.toFixed(4);
  const boxStyle: CSSProperties = {
    width: "100%",
    maxWidth: view ? `min(480px, calc(70vh * ${aspect}))` : "min(480px, 70vh)",
    aspectRatio: String(aspect),
    position: "relative",
    overflow: "hidden",
    backgroundColor: "hsl(var(--tile))",
    borderRadius: 0,
  };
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
  const nameValue =
    garment.display_name && garment.display_name.trim() !== ""
      ? garment.display_name
      : "Not set";

  return (
    <Shell panel={panel}>
      <ViewerHeading panel={panel} headingRef={headingRef}>{caption}</ViewerHeading>
      {photo != null ? (
        <div
          role="img"
          aria-label={caption}
          data-aspect={aspectStr}
          style={boxStyle}
        >
          {showImg ? (
            <img
              alt=""
              draggable={false}
              src={thumbSrc}
              style={imgStyle}
              onLoad={(e) => {
                const el = e.currentTarget as HTMLImageElement;
                setDims({ W: el.naturalWidth, H: el.naturalHeight });
                setLoaded(true);
              }}
              onError={() => setFailed(true)}
            />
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
        <div
          role="img"
          aria-label={caption}
          data-aspect="1.0000"
          style={{
            width: "100%",
            maxWidth: "min(480px, 70vh)",
            aspectRatio: "1",
            position: "relative",
            overflow: "hidden",
            backgroundColor: "hsl(var(--tile))",
            borderRadius: 0,
          }}
        >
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
      {showToggle && photo != null ? (
        <div>
          <button
            type="button"
            aria-pressed={whole ? "true" : "false"}
            onClick={() => setWhole((w) => !w)}
            className="sg-paper-control focus-ring"
            style={BUTTON_STYLE}
          >
            Show whole photo
          </button>
          {whole ? (
            <img
              alt={`Whole photo: ${caption}`}
              draggable={false}
              src={thumbSrc}
              style={{
                width: "100%",
                height: "auto",
                maxWidth: 480,
                display: "block",
                marginTop: 12,
                borderRadius: 0,
              }}
            />
          ) : null}
        </div>
      ) : null}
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
      <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link
          to={`/wardrobe/${garment.id}/edit${suffix}`}
          className="text-link focus-ring"
          style={LINK_STYLE}
        >
          Edit
        </Link>
        <Link to={`/wardrobe${suffix}`} className="text-link focus-ring" style={LINK_STYLE}>
          {backLabel}
        </Link>
      </div>
    </Shell>
  );
}

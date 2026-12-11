/**
 * SG-414 W-d1: the hidden gallery listing the household's garments.
 * Route /wardrobe (hidden like /wardrobe/add — no menu, nav or link points here
 * outside the Wardrobe pages). Probe GET /v1/wardrobe/palette like the add page;
 * 404 while the switch is off answers the same plain not-found page. Probe OK
 * lists GET /v1/wardrobe/garments (newest first) with wearer names from
 * fetchHouseholdUsers; people failing hides names but never alerts.
 */
import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import {
  buildUrl,
  fetchGarments,
  fetchHouseholdUsers,
  fetchWardrobePalette,
  type HouseholdUser,
  type WardrobeGarment,
} from "../api/client";
import { PARTS } from "../components/wardrobe/parts";
import { paletteLabel } from "../components/wardrobe/palette";
import { cropFrame } from "../components/wardrobe/cropFrame";

function garmentCaption(g: WardrobeGarment): string {
  if (g.display_name && g.display_name.trim() !== "") return g.display_name;
  const part = PARTS.find((p) => p.slug === g.part)?.label ?? g.part;
  if (g.colour) return `${part} · ${paletteLabel(g.colour)}`;
  return part;
}

function GarmentTile({
  garment,
  householdId,
  wearerName,
}: {
  garment: WardrobeGarment;
  householdId: string;
  wearerName: string | null;
}) {
  const caption = garmentCaption(garment);
  const part = PARTS.find((p) => p.slug === garment.part)?.label ?? garment.part;
  const photo = garment.photo;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [dims, setDims] = useState<{ W: number; H: number } | null>(null);

  const showImg = photo && !failed;
  let imgStyle: CSSProperties = { position: "absolute", visibility: "hidden" };
  if (showImg && loaded && dims && dims.W > 0 && dims.H > 0) {
    const frame = cropFrame(photo.crop, dims.W, dims.H);
    imgStyle = {
      position: "absolute",
      visibility: "visible",
      width: frame.width,
      height: frame.height,
      left: frame.left,
      top: frame.top,
    };
  }

  return (
    <Link
      to={`/wardrobe/${garment.id}`}
      aria-label={caption}
      className="focus-ring"
      style={{
        display: "block",
        minWidth: 44,
        minHeight: 44,
        borderRadius: 0,
        fontSize: 13,
        color: "hsl(var(--ink))",
        backgroundColor: "hsl(var(--paper))",
        textDecoration: "none",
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
        {showImg ? (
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
      <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--ink))", borderRadius: 0 }}>
        {caption}
      </div>
      {wearerName ? (
        <div style={{ fontSize: 13, color: "hsl(var(--muted-foreground))" }}>{wearerName}</div>
      ) : null}
    </Link>
  );
}

export function WardrobeGalleryPage() {
  // Household exactly as frontend/src/routes/CapturePage.tsx:10-44 does (via the add page).
  const {
    households,
    isError: householdsIsError,
    error: householdsError,
    householdId,
  } = useHouseholdContext();
  const effective = householdId || households?.[0]?.id || "";

  const [probe, setProbe] = useState<"loading" | "notFound" | "error" | "ok">("loading");
  const [probeTick, setProbeTick] = useState(0);
  const [listState, setListState] = useState<"loading" | "error" | "ok">("loading");
  const [listTick, setListTick] = useState(0);
  const [garments, setGarments] = useState<WardrobeGarment[] | null>(null);
  const [users, setUsers] = useState<HouseholdUser[]>([]);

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
    if (!effective || probe !== "ok") return;
    let live = true;
    setListState("loading");
    fetchGarments(effective).then(
      (items) => {
        if (!live) return;
        setGarments(items);
        setListState("ok");
      },
      () => {
        if (!live) return;
        setListState("error");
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
  }, [effective, probe, listTick]);

  if (householdsIsError) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Add clothing</h1>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Add clothing</h1>
        <div className="text-muted-foreground">No household available — seed the database first.</div>
      </PageContainer>
    );
  }

  if (probe === "loading") {
    return (
      <PageContainer variant="form" className="text-foreground">
        <div>Loading…</div>
      </PageContainer>
    );
  }

  if (probe === "notFound") {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Page not found</h1>
        <Link to="/" className="text-link focus-ring">
          Back to catalog
        </Link>
      </PageContainer>
    );
  }

  if (probe === "error") {
    return (
      <PageContainer variant="form" className="text-foreground">
        <div role="alert">Could not load this page.</div>
        <button
          type="button"
          onClick={() => {
            setProbe("loading");
            setProbeTick((t) => t + 1);
          }}
          className="sg-paper-control focus-ring"
          style={{ marginTop: 12, padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
        >
          Try again
        </button>
      </PageContainer>
    );
  }

  const usersById = new Map(users.map((u) => [u.id, u.display_name]));

  return (
    <PageContainer variant="form" className="text-foreground">
      <h1 className="page-header text-foreground">Your clothes</h1>
      <Link to="/wardrobe/add" className="text-link focus-ring">
        Add clothing
      </Link>
      {listState === "loading" ? <div style={{ marginTop: 12 }}>Loading clothes…</div> : null}
      {listState === "error" ? (
        <div style={{ marginTop: 12 }}>
          <div role="alert">Could not load your clothes.</div>
          <button
            type="button"
            onClick={() => {
              setListState("loading");
              setListTick((t) => t + 1);
            }}
            className="sg-paper-control focus-ring"
            style={{ marginTop: 12, padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
          >
            Try again
          </button>
        </div>
      ) : null}
      {listState === "ok" && garments && garments.length === 0 ? (
        <div style={{ marginTop: 12 }}>Nothing here yet.</div>
      ) : null}
      {listState === "ok" && garments && garments.length > 0 ? (
        <ul className="sg414-gallery-grid" style={{ listStyle: "none", margin: "12px 0 0", padding: 0 }}>
          {garments.map((g) => (
            <li key={g.id}>
              <GarmentTile
                garment={g}
                householdId={effective}
                wearerName={g.wearer_id ? usersById.get(g.wearer_id) ?? null : null}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </PageContainer>
  );
}

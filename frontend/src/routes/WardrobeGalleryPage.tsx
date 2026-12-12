/**
 * SG-414 W-d1: the hidden gallery listing the household's garments.
 * Route /wardrobe (hidden like /wardrobe/add — no menu, nav or link points here
 * outside the Wardrobe pages). Probe GET /v1/wardrobe/palette like the add page;
 * 404 while the switch is off answers the same plain not-found page. Probe OK
 * lists GET /v1/wardrobe/garments (newest first) with wearer names from
 * fetchHouseholdUsers; people failing hides names but never alerts.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
import { cropFrame } from "../components/wardrobe/cropFrame";
import { garmentCaption } from "../components/wardrobe/caption";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";
import { paletteLabel } from "../components/wardrobe/palette";

const WEARER_KEY = "sg.wardrobe.wearer";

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
  const [paletteItems, setPaletteItems] = useState<string[]>([]);
  const [peopleStatus, setPeopleStatus] = useState<"pending" | "ok" | "failed">("pending");

  const [searchParams, setSearchParams] = useSearchParams();
  const initialRef = useRef<{ urlWearer: string | null; stored: string | null } | null>(null);
  if (initialRef.current === null) {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(WEARER_KEY);
    } catch {
      stored = null;
    }
    initialRef.current = { urlWearer: searchParams.get("wearer"), stored };
  }
  const userChoseWearerRef = useRef(false);
  const dismissedRef = useRef(false);

  const urlPart = searchParams.get("part") ?? "";
  const urlColour = searchParams.get("colour") ?? "";
  const urlWearerRaw = searchParams.get("wearer");
  const storedInitial = initialRef.current.stored ?? "";
  const fromStorageCandidate =
    initialRef.current.urlWearer === null &&
    !!storedInitial &&
    !userChoseWearerRef.current &&
    !dismissedRef.current;
  const rawWearer = urlWearerRaw || (fromStorageCandidate ? storedInitial : "");
  const staleStored =
    fromStorageCandidate &&
    rawWearer === storedInitial &&
    storedInitial !== "unassigned" &&
    peopleStatus === "ok" &&
    !users.some((u) => u.id === storedInitial);
  const droppedStored =
    dismissedRef.current &&
    initialRef.current.urlWearer === null &&
    !!storedInitial &&
    rawWearer === storedInitial;
  const fetchWearer = staleStored || droppedStored ? "" : rawWearer;
  const waitForPeople =
    fromStorageCandidate &&
    rawWearer === storedInitial &&
    rawWearer !== "" &&
    rawWearer !== "unassigned" &&
    peopleStatus === "pending";
  const hasFilter = !!(urlPart || urlColour || fetchWearer);

  const setParam = (key: string, value: string | null) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true }
    );
  };
  const onWearerChange = (value: string) => {
    userChoseWearerRef.current = true;
    dismissedRef.current = value === "";
    try {
      if (value === "") window.localStorage.removeItem(WEARER_KEY);
      else window.localStorage.setItem(WEARER_KEY, value);
    } catch {
      // storage unavailable: the URL still carries the choice
    }
    setParam("wearer", value === "" ? null : value);
  };
  const clearFilters = () => {
    userChoseWearerRef.current = true;
    dismissedRef.current = true;
    try {
      window.localStorage.removeItem(WEARER_KEY);
    } catch {
      // storage unavailable: the URL still clears
    }
    setSearchParams({}, { replace: true });
  };

  useEffect(() => {
    if (!effective) return;
    let live = true;
    fetchWardrobePalette().then(
      (result) => {
        if (!live) return;
        if (result.notFound) setProbe("notFound");
        else {
          setPaletteItems(result.items);
          setProbe("ok");
        }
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
    setPeopleStatus("pending");
    fetchHouseholdUsers(effective).then(
      (list) => {
        if (!live) return;
        setUsers(list);
        setPeopleStatus("ok");
      },
      () => {
        if (!live) return;
        setUsers([]);
        setPeopleStatus("failed");
      }
    );
    return () => {
      live = false;
    };
  }, [effective, probe]);

  useEffect(() => {
    if (!fromStorageCandidate) return;
    if (urlWearerRaw !== null) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (next.get("wearer") !== null) return next;
        next.set("wearer", storedInitial);
        return next;
      },
      { replace: true }
    );
  }, [fromStorageCandidate, urlWearerRaw, storedInitial, setSearchParams]);

  useEffect(() => {
    if (!staleStored) return;
    dismissedRef.current = true;
    try {
      window.localStorage.removeItem(WEARER_KEY);
    } catch {
      // storage unavailable: the URL still drops the stale wearer
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("wearer");
        return next;
      },
      { replace: true }
    );
  }, [staleStored, setSearchParams]);

  useEffect(() => {
    if (!effective || probe !== "ok") return;
    if (waitForPeople) return;
    let live = true;
    setListState("loading");
    fetchGarments(effective, {
      part: urlPart || undefined,
      colour: urlColour || undefined,
      wearer: fetchWearer || undefined,
    }).then(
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
    return () => {
      live = false;
    };
  }, [effective, probe, listTick, urlPart, urlColour, fetchWearer, waitForPeople]);

  if (householdsIsError) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Your clothes</h1>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Your clothes</h1>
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
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 12 }}>
        <ChoiceGroup
          label="Part"
          options={[
            { value: null, label: "All parts" },
            ...PARTS.map((p) => ({ value: p.slug as string | null, label: p.label })),
          ]}
          value={urlPart || null}
          onChange={(v) => setParam("part", v)}
        />
        <ChoiceGroup
          label="Colour"
          options={[
            { value: null, label: "All colours" },
            ...paletteItems.map((slug) => ({
              value: slug as string | null,
              label: paletteLabel(slug),
              swatch: slug,
            })),
          ]}
          value={urlColour || null}
          onChange={(v) => setParam("colour", v)}
        />
        <div>
          <label htmlFor="sg420-wearer-filter" style={{ display: "block", marginBottom: 8, fontSize: 13 }}>
            Who wears it
          </label>
          <select
            id="sg420-wearer-filter"
            className="sg-paper-control focus-ring"
            style={{ minHeight: 44, height: 44, width: "100%", fontSize: 13, borderRadius: 0 }}
            value={fetchWearer}
            onChange={(e) => onWearerChange(e.target.value)}
          >
            <option value="">Everyone</option>
            <option value="unassigned">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.display_name}
              </option>
            ))}
          </select>
        </div>
      </div>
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
      {listState === "ok" && garments && garments.length === 0 && !hasFilter ? (
        <div style={{ marginTop: 12 }}>Nothing here yet.</div>
      ) : null}
      {listState === "ok" && garments && garments.length === 0 && hasFilter ? (
        <div style={{ marginTop: 12 }}>
          <div>No clothes match these filters.</div>
          <button
            type="button"
            onClick={clearFilters}
            className="sg-paper-control focus-ring"
            style={{ marginTop: 12, padding: "6px 12px", minHeight: 44, cursor: "pointer", fontSize: 13, borderRadius: 0 }}
          >
            Clear filters
          </button>
        </div>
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

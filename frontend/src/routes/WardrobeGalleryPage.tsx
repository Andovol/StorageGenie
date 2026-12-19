import { useEffect, useState, type ReactNode, type Ref } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import {
  fetchGarments,
  fetchHouseholdUsers,
  fetchWardrobePalette,
  type HouseholdUser,
  type WardrobeGarment,
} from "../api/client";
import { PARTS } from "../components/wardrobe/parts";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";
import { GarmentTile } from "../components/wardrobe/GarmentTile";
import { paletteFill, paletteLabel } from "../components/wardrobe/palette";
import {
  colourCount,
  coloursOf,
  countMatching,
  matchingGarments,
  partCount,
  type GarmentFilterValues,
} from "../components/wardrobe/garmentFilters";

const WEARER_KEY = "sg.wardrobe.wearer";
const COLOUR_PANEL_ID = "sg430-colour-panel";
const REMEMBERED = "Remembered on this device. Everyone can see every garment.";

function GalleryTitle({ titleRef }: { titleRef?: Ref<HTMLHeadingElement> }) {
  return (
    <h1
      ref={titleRef}
      tabIndex={titleRef ? -1 : undefined}
      className="sg430-gallery-title text-foreground"
      style={{
        fontSize: 44,
        lineHeight: 1.05,
        fontWeight: 700,
        letterSpacing: "-0.02em",
        margin: 0,
      }}
    >
      Wardrobe
    </h1>
  );
}

function AddGarmentLink() {
  return (
    <Link
      to="/wardrobe/add"
      className="focus-ring"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        height: 44,
        minHeight: 44,
        padding: "0 20px",
        backgroundColor: "hsl(var(--primary))",
        color: "hsl(var(--primary-foreground))",
        fontWeight: 600,
        fontSize: 13,
        borderRadius: 0,
        textDecoration: "none",
        flexShrink: 0,
      }}
    >
      <Plus size={16} aria-hidden="true" />
      Add garment
    </Link>
  );
}

function GalleryHeader({ countText, titleRef }: { countText: string | null; titleRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "baseline",
        justifyContent: "space-between",
        gap: 12,
      }}
    >
      <div>
        <GalleryTitle titleRef={titleRef} />
        {countText !== null ? (
          <div
            role="status"
            style={{ marginTop: 6, fontSize: 14, color: "hsl(var(--muted-foreground))" }}
          >
            {countText}
          </div>
        ) : null}
      </div>
      <AddGarmentLink />
    </div>
  );
}

export function WardrobeGalleryPage({
  chosenId,
  panel,
  onCardOpen,
  titleRef,
}: {
  chosenId?: string | null;
  panel?: ReactNode;
  onCardOpen?: (id: string) => void;
  titleRef?: Ref<HTMLHeadingElement>;
} = {}) {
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
  const [colourOpen, setColourOpen] = useState(false);
  const [userActed, setUserActed] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [initial] = useState(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(WEARER_KEY);
    } catch {
      stored = null;
    }
    return { urlWearer: searchParams.get("wearer"), stored };
  });
  const initialStored = initial.stored ?? "";
  const initialUrlWearer = initial.urlWearer;

  const urlPart = searchParams.get("part") ?? "";
  const urlColour = searchParams.get("colour") ?? "";
  const urlWearerRaw = searchParams.get("wearer");

  const candidateStored =
    !userActed && initialUrlWearer === null && initialStored !== "" ? initialStored : null;
  const rawWearer = urlWearerRaw ?? candidateStored ?? "";
  const staleStored =
    peopleStatus === "ok" &&
    !userActed &&
    initialUrlWearer === null &&
    initialStored !== "" &&
    initialStored !== "unassigned" &&
    rawWearer === initialStored &&
    !users.some((u) => u.id === initialStored);
  const activeWearer = staleStored ? "" : rawWearer;
  const waitingForPeople =
    peopleStatus === "pending" &&
    !!candidateStored &&
    candidateStored !== "unassigned" &&
    rawWearer === candidateStored;

  const activePart: string | null = urlPart || null;
  const activeColour: string | null = urlColour || null;
  const filters: GarmentFilterValues = {
    part: activePart,
    colour: activeColour,
    wearer: activeWearer || null,
  };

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
    setUserActed(true);
    try {
      if (value === "") window.localStorage.removeItem(WEARER_KEY);
      else window.localStorage.setItem(WEARER_KEY, value);
    } catch {
      // storage unavailable: the URL still carries the choice
    }
    setParam("wearer", value === "" ? null : value);
  };
  const clearFilters = () => {
    setUserActed(true);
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
    if (userActed) return;
    if (initialUrlWearer !== null || initialStored === "") return;
    if (urlWearerRaw !== null) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (next.get("wearer") !== null) return next;
        next.set("wearer", initialStored);
        return next;
      },
      { replace: true }
    );
  }, [userActed, initialUrlWearer, initialStored, urlWearerRaw, setSearchParams]);

  useEffect(() => {
    if (!staleStored) return;
    setUserActed(true);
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
    return () => {
      live = false;
    };
  }, [effective, probe, listTick]);

  if (householdsIsError) {
    return (
      <PageContainer variant="wide" className="text-foreground">
        <GalleryTitle titleRef={titleRef} />
        <div role="alert" style={{ marginTop: 12 }}>
          Could not load households: {String(householdsError)}
        </div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer variant="wide" className="text-foreground">
        <GalleryTitle titleRef={titleRef} />
        <div className="text-muted-foreground" style={{ marginTop: 12 }}>
          No household available — seed the database first.
        </div>
      </PageContainer>
    );
  }

  if (probe === "loading") {
    return (
      <PageContainer variant="wide" className="text-foreground">
        <div>Loading…</div>
      </PageContainer>
    );
  }

  if (probe === "notFound") {
    return (
      <PageContainer variant="wide" className="text-foreground">
        <h1 className="page-header text-foreground">Page not found</h1>
        <Link to="/" className="text-link focus-ring">
          Back to catalog
        </Link>
      </PageContainer>
    );
  }

  if (probe === "error") {
    return (
      <PageContainer variant="wide" className="text-foreground">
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

  const all = garments ?? [];
  const isEmptyWardrobe = listState === "ok" && all.length === 0;
  const filtered = matchingGarments(all, filters);
  const usersById = new Map(users.map((u) => [u.id, u.display_name]));

  const wearerTextFor = (g: WardrobeGarment): string | null => {
    if (!g.wearer_id) return "Unassigned";
    return usersById.get(g.wearer_id) ?? null;
  };

  const extraWearerNeeded =
    !!activeWearer &&
    activeWearer !== "unassigned" &&
    !users.some((u) => u.id === activeWearer);
  const extraWearerLabel =
    peopleStatus === "ok"
      ? "Someone not in this household's list"
      : "Current person";

  const rememberedSentence = (
    <span style={{ fontSize: 13, color: "hsl(var(--muted-foreground))" }}>{REMEMBERED}</span>
  );

  const wearerRow = (() => {
    if (users.length > 4) {
      return (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
          <div>
            <label
              htmlFor="sg430-wearer-filter"
              style={{ display: "block", marginBottom: 8, fontSize: 13 }}
            >
              Who wears it
            </label>
            <select
              id="sg430-wearer-filter"
              className="sg-paper-control focus-ring"
              style={{ minHeight: 44, height: 44, width: "100%", minWidth: 200, fontSize: 13, borderRadius: 0 }}
              value={activeWearer}
              onChange={(e) => onWearerChange(e.target.value)}
            >
              <option value="">Everyone</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.display_name}
                </option>
              ))}
              <option value="unassigned">Unassigned</option>
              {extraWearerNeeded ? (
                <option value={activeWearer}>{extraWearerLabel}</option>
              ) : null}
            </select>
          </div>
          {rememberedSentence}
        </div>
      );
    }
    return (
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
        <ChoiceGroup
          label="Who wears it"
          hideLabel
          tone="filled"
          joined
          options={[
            { value: "", label: "Everyone" },
            ...users.map((u) => ({ value: u.id as string | null, label: u.display_name })),
            { value: "unassigned", label: "Unassigned" },
            ...(extraWearerNeeded
              ? [{ value: activeWearer as string | null, label: extraWearerLabel }]
              : []),
          ]}
          value={activeWearer || ""}
          onChange={(v) => onWearerChange(v ?? "")}
        />
        {rememberedSentence}
      </div>
    );
  })();

  const partOptions = [
    { value: null, label: "All parts", count: partCount(all, null, filters) },
    ...PARTS.map((p) => ({
      value: p.slug as string | null,
      label: p.pluralLabel,
      count: partCount(all, p.slug, filters),
    })),
  ];
  const knownPartSlugs = PARTS.map((p) => p.slug);
  if (activePart && !knownPartSlugs.includes(activePart)) {
    partOptions.push({
      value: activePart,
      label: activePart,
      count: partCount(all, activePart, filters),
    });
  }

  const colourCountsBase = { part: filters.part, wearer: filters.wearer };
  const paletteOrderedColours = paletteItems.filter(
    (slug) => colourCount(all, slug, colourCountsBase) > 0 || slug === activeColour
  );
  const extraColours: string[] = [];
  for (const g of all) {
    for (const c of coloursOf(g)) {
      if (
        !paletteItems.includes(c) &&
        !extraColours.includes(c) &&
        (colourCount(all, c, colourCountsBase) > 0 || c === activeColour)
      ) {
        extraColours.push(c);
      }
    }
  }
  if (
    activeColour &&
    !paletteOrderedColours.includes(activeColour) &&
    !extraColours.includes(activeColour)
  ) {
    extraColours.push(activeColour);
  }
  const colourOptions = [
    {
      value: null,
      label: "All colours",
      count: colourCount(all, null, colourCountsBase),
    },
    ...[...paletteOrderedColours, ...extraColours].map((slug) => ({
      value: slug as string | null,
      label: paletteOrderedColours.includes(slug) || paletteItems.includes(slug)
        ? paletteLabel(slug)
        : slug,
      swatch: slug,
      count: colourCount(all, slug, colourCountsBase),
    })),
  ];

  const showColourButton =
    all.some((g) => g.colour || g.colour2) || !!activeColour;

  const groups: Array<{ slug: string; label: string; items: WardrobeGarment[] }> = [];
  for (const p of PARTS) {
    const items = filtered.filter((g) => g.part === p.slug);
    if (items.length > 0) groups.push({ slug: p.slug, label: p.pluralLabel, items });
  }
  for (const g of filtered) {
    if (!knownPartSlugs.includes(g.part) && !groups.some((gr) => gr.slug === g.part)) {
      groups.push({
        slug: g.part,
        label: g.part,
        items: filtered.filter((x) => x.part === g.part),
      });
    }
  }

  const searchSuffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
  const listContent = filtered.length === 0 ? (
    <div
      style={{
        marginTop: 24,
        border: "1px dashed hsl(var(--line))",
        padding: 24,
      }}
    >
      <div>No clothes match these filters.</div>
      <button
        type="button"
        onClick={clearFilters}
        className="sg-paper-control focus-ring"
        style={{
          marginTop: 12,
          padding: "6px 12px",
          minHeight: 44,
          cursor: "pointer",
          fontSize: 13,
          borderRadius: 0,
        }}
      >
        Clear filters
      </button>
    </div>
  ) : (
    groups.map((gr) => (
      <section key={gr.slug} style={{ marginTop: 32 }}>
        <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
          {gr.label}{" "}
          <span style={{ fontWeight: 400, color: "hsl(var(--muted-foreground))" }}>
            {gr.items.length}
          </span>
        </h2>
        <ul
          className="sg414-gallery-grid"
          style={{ listStyle: "none", margin: "12px 0 0", padding: 0 }}
        >
          {gr.items.map((g) => (
            <li key={g.id}>
              <GarmentTile
                garment={g}
                householdId={effective}
                wearerName={wearerTextFor(g)}
                search={searchSuffix}
                chosen={chosenId === g.id}
                replace={panel !== undefined && !!chosenId}
                onOpen={onCardOpen}
              />
            </li>
          ))}
        </ul>
      </section>
    ))
  );

  const countText =
    listState === "ok" && !waitingForPeople && !isEmptyWardrobe
      ? `${countMatching(all, filters)} of ${all.length} garments shown`
      : null;

  return (
    <PageContainer variant="wide" className="text-foreground">
      <GalleryHeader countText={countText} titleRef={titleRef} />

      {listState === "loading" ? (
        <div style={{ marginTop: 12 }}>Loading clothes…</div>
      ) : null}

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

      {isEmptyWardrobe ? <div style={{ marginTop: 12 }}>Nothing here yet.</div> : null}

      {listState === "ok" && !isEmptyWardrobe && waitingForPeople ? (
        <>
          <div style={{ marginTop: 12 }}>{wearerRow}</div>
          <div style={{ marginTop: 12 }}>Loading clothes…</div>
        </>
      ) : null}

      {listState === "ok" && !isEmptyWardrobe && !waitingForPeople ? (
        <>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginTop: 12,
            }}
          >
            {wearerRow}
            <ChoiceGroup
              label="Part"
              hideLabel
              tone="filled"
              options={partOptions}
              value={activePart}
              onChange={(v) => setParam("part", v)}
            />
            {showColourButton ? (
              <div>
                <button
                  type="button"
                  aria-expanded={colourOpen}
                  aria-controls={COLOUR_PANEL_ID}
                  onClick={() => setColourOpen((o) => !o)}
                  className="sg-paper-control focus-ring"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "0 14px",
                    minHeight: 44,
                    height: 44,
                    cursor: "pointer",
                    fontSize: 13,
                    borderRadius: 0,
                    ...(activeColour
                      ? {
                          backgroundColor: "hsl(var(--primary))",
                          color: "hsl(var(--primary-foreground))",
                          borderColor: "hsl(var(--primary))",
                        }
                      : {}),
                  }}
                >
                  {activeColour ? (
                    <>
                      <span
                        aria-hidden="true"
                        style={{
                          width: 16,
                          height: 16,
                          flexShrink: 0,
                          display: "inline-block",
                          backgroundColor: paletteFill(activeColour),
                          border: "1px solid hsl(var(--ink))",
                        }}
                      />
                      Colour: {paletteLabel(activeColour)}
                    </>
                  ) : (
                    "Colour"
                  )}
                </button>
                <div id={COLOUR_PANEL_ID} hidden={!colourOpen} style={{ marginTop: 8 }}>
                  <ChoiceGroup
                    label="Colour"
                    hideLabel
                    tone="filled"
                    options={colourOptions}
                    value={activeColour}
                    onChange={(v) => setParam("colour", v)}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {panel !== undefined ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1fr) clamp(380px, 32vw, 460px)",
                columnGap: 32,
                alignItems: "start",
              }}
            >
              <div style={{ minWidth: 0 }}>{listContent}</div>
              <div style={{ minWidth: 0 }}>{panel}</div>
            </div>
          ) : (
            listContent
          )}
        </>
      ) : null}
    </PageContainer>
  );
}

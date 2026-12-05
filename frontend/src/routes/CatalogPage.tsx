import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  useAssets,
  useDeleteSavedSearch,
  useFacets,
  useSaveSearch,
  useSavedSearches,
} from "../hooks/useAssets";
import { fetchExpiryStatus, putBack } from "../api/client";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { ProductGrid } from "../components/catalog/ProductGrid";
import { groupCatalogPacks } from "../components/catalog/groupPacks";
import { AppShell } from "../components/shell/AppShell";
import { ItemInspectorDrawer } from "../components/shell/ItemInspectorDrawer";
import {
  CATEGORY_ALL,
  SORT_LABELS,
  sortCatalog,
  type CatalogStatusFilter,
  type Density,
  type SortOption,
} from "../components/shell/CatalogToolbar";
import { goneReasonLabel } from "../api/types";
import { assetToProductItem } from "../types/product";
import { labelAssetType } from "../lib/labels";
import type { Asset, ExpiryStatusResponse, SavedSearchQuery } from "../api/types";

function useDebounced<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}

// SG-328 (owner 2026-11-16): the catalog always opens in Standard Grid. The
// SG-212 / D-21 width rule is retired: no measure, no layout effect, no stored
// choice. The density toggle stays one click away.
//
// SG-330 R4: items per row is a setting, remembered per device. Wide screens
// offer 4 / 5 / 6 (default 5), narrow screens (< 640 px) offer 3 / 4
// (default 3). The choice is read and written inside try/catch so a denied
// store falls back to the default instead of breaking the page.
const PER_ROW_WIDE_KEY = "sg-per-row-wide";
const PER_ROW_NARROW_KEY = "sg-per-row-narrow";

function readPerRow(key: string, valid: readonly number[], fallback: number): number {
  try {
    const n = Number(window.localStorage.getItem(key));
    if (valid.includes(n)) return n;
  } catch {
    /* storage denied: fall through to the default */
  }
  return fallback;
}

function useIsNarrow(): boolean {
  const [narrow, setNarrow] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640
  );
  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < 640);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return narrow;
}

/**
 * SG-331 T6: the one attention line. Past is `1 item is past its date`, soon
 * is `2 run out this week` (singular and plural right); null when neither
 * needs the owner, so no line renders.
 */
export function formatAttentionLine(past: number, soon: number): string | null {
  if (past <= 0 && soon <= 0) return null;
  const pastPart = past === 1 ? "1 item is past its date" : `${past} items are past their date`;
  const soonPart = soon === 1 ? "1 runs out this week" : `${soon} run out this week`;
  if (past > 0 && soon > 0) return `${pastPart} and ${soonPart}.`;
  return `${past > 0 ? pastPart : soonPart}.`;
}

export function CatalogPage() {
  // SG-196 G1: household selection now comes from the shared context; the
  // effective-household derivation shape is unchanged.
  const { households, householdId } = useHouseholdContext();
  const [qRaw, setQRaw] = useState("");
  const q = useDebounced(qRaw, 200);
  const [category, setCategory] = useState<string>(CATEGORY_ALL);
  // SG-371 G3: an older saved search with `asset_type` reopens as a raw
  // `asset_type=` filter with the tabs on All (never as a kind tab); choosing
  // a tab or removing the chip drops it.
  const [legacyKind, setLegacyKind] = useState<string | null>(null);
  // SG-272 G2 (F13): the Gone view asks the list for `status=ARCHIVED` and
  // shows each gone row's reason with its Put back. Live is the default.
  const [statusFilter, setStatusFilter] = useState<CatalogStatusFilter>("live");
  // SG-331 T2: Use by, soonest first is the default sort.
  const [sort, setSort] = useState<SortOption>("useby");
  const [density, setDensity] = useState<Density>("grid");
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const isNarrow = useIsNarrow();
  const [perRowWide, setPerRowWide] = useState(() => readPerRow(PER_ROW_WIDE_KEY, [4, 5, 6], 5));
  const [perRowNarrow, setPerRowNarrow] = useState(() => readPerRow(PER_ROW_NARROW_KEY, [3, 4], 3));
  const changePerRowWide = (n: number) => {
    setPerRowWide(n);
    try {
      window.localStorage.setItem(PER_ROW_WIDE_KEY, String(n));
    } catch {
      /* storage denied: the page keeps the in-memory choice */
    }
  };
  const changePerRowNarrow = (n: number) => {
    setPerRowNarrow(n);
    try {
      window.localStorage.setItem(PER_ROW_NARROW_KEY, String(n));
    } catch {
      /* storage denied: the page keeps the in-memory choice */
    }
  };

  const [allItems, setAllItems] = useState<Asset[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedSavedSearchId, setSelectedSavedSearchId] = useState("");
  const qc = useQueryClient();
  const [goneNotice, setGoneNotice] = useState<string | null>(null);
  const [goneError, setGoneError] = useState<string | null>(null);

  const effectiveHousehold = useMemo(
    () => householdId || households?.[0]?.id || "",
    [householdId, households]
  );

  const putBackMut = useMutation({
    mutationFn: (assetId: string) => putBack(assetId, effectiveHousehold),
    onSuccess: (restored) => {
      setGoneNotice(`“${restored.display_name || "Item"}” is back in your catalog.`);
      setGoneError(null);
      qc.invalidateQueries({ queryKey: ["assets"] });
    },
    onError: (e: unknown) => {
      setGoneError(e instanceof Error ? e.message : String(e));
      setGoneNotice(null);
    },
  });

  const { data: savedSearchesData, isError: savedSearchesIsError, error: savedSearchesError } =
    useSavedSearches(effectiveHousehold);
  const savedSearches = useMemo(() => savedSearchesData?.items ?? [], [savedSearchesData]);
  const saveSearch = useSaveSearch(effectiveHousehold);
  const deleteSavedSearch = useDeleteSavedSearch(effectiveHousehold);

  // Saved searches are per-household: switching households drops the selection
  // so the dropdown shows THAT household's set (SG-068 G2).
  useEffect(() => {
    setSelectedSavedSearchId("");
  }, [effectiveHousehold]);

  // Facet counts share the list base (household + debounced `q` + the same
  // status scope the list uses, so Gone tab counts match the Gone rows).
  // The active kind is deliberately NOT sent, so every tab keeps showing the
  // count reachable by selecting it (SG-064 G1: counts omit their own dimension).
  // SG-371 G2: tabs come from `facets.kind` and the facets request carries the
  // same status scope as the list (Gone view → status=ARCHIVED, live → none).
  const { data: facets, isError: facetsIsError, error: facetsError } = useFacets(
    effectiveHousehold,
    q,
    statusFilter === "gone" ? "ARCHIVED" : undefined
  );
  const categoryCounts = useMemo(() => facets?.kind ?? {}, [facets]);
  // SG-331 T3: the gone count rides the already-loaded facets read — the
  // status facet ignores its own filter, so ARCHIVED is the household+q
  // gone count with no new request (undefined until the read lands).
  const goneCount = facets?.status?.ARCHIVED;

  // Pills come from the real `kind` population and speak the same
  // vocabulary the cards show (`labelAssetType`, SG-307 plain words): the raw
  // `unknown` facet key renders as `Uncategorized`, while selecting that tab
  // sends the REAL server filter `kind=unknown` (never `asset_type`).
  //
  // SG-118 G3: one tab per RAW facet key, never merged across keys. The server
  // filter is single-valued (`kind=<key>`), so a tab that merged two raw
  // keys would show a count it could not filter — a lie. Keys are sorted for a
  // deterministic tab order; if two raw keys render the same display label
  // (e.g. the `unknown` alias and a literal `Uncategorized`), the later one is
  // disambiguated with its raw key so every label maps to exactly one filter.
  // SG-371 G2: the SG-118 one-tab-per-key rule is kept, keyed on `kind`.
  const categoryOptions = useMemo(() => {
    // SG-331 T1: text tabs carry no counts — the label is the display word.
    // The SG-118 G3 one-pill-per-raw-key rule stays: a display collision is
    // still disambiguated with its raw key so every label maps to one filter.
    const options: { display: string; key: string; label: string }[] = [
      { display: CATEGORY_ALL, key: CATEGORY_ALL, label: CATEGORY_ALL },
    ];
    const usedLabels = new Set<string>([options[0].label]);
    for (const key of Object.keys(categoryCounts).sort()) {
      const display = labelAssetType(key);
      let label = display;
      if (usedLabels.has(label)) label = `${display} · ${key}`;
      usedLabels.add(label);
      options.push({ display, key, label });
    }
    return options;
  }, [categoryCounts]);

  const categories = useMemo(() => categoryOptions.map((option) => option.label), [categoryOptions]);
  const activeCategoryLabel =
    categoryOptions.find((option) => option.key === category)?.label ?? category;

  const handleCategoryChange = (label: string) => {
    const option = categoryOptions.find((entry) => entry.label === label);
    setCategory(option ? option.key : label);
    // SG-371 G3: choosing a tab drops the older-kind filter.
    setLegacyKind(null);
  };

  // reset accumulation when any server-side query dimension changes
  useEffect(() => {
    setAllItems([]);
    setCursor(undefined);
  }, [effectiveHousehold, q, category, statusFilter, legacyKind]);

  const { data, isLoading, isFetching, isError, error } = useAssets(
    effectiveHousehold,
    q,
    cursor,
    category === CATEGORY_ALL ? undefined : category,
    statusFilter === "gone" ? "ARCHIVED" : undefined,
    legacyKind ?? undefined
  );

  // SG-325 P8: the use-by date for every module's items. The status read with
  // no category carries the whole household (fetchExpiryStatus drops the empty
  // category param), joined here by asset id — the same join the Pantry uses.
  const expiryQuery = useQuery<ExpiryStatusResponse>({
    queryKey: ["expiry-status", effectiveHousehold],
    queryFn: () => fetchExpiryStatus(effectiveHousehold),
    enabled: !!effectiveHousehold,
  });
  // SG-330 R5: the join carries the countdown too, the same way as the date.
  const useByById = useMemo(() => {
    const map = new Map<string, { date: string; days: number }>();
    for (const row of expiryQuery.data?.rows ?? [])
      map.set(row.asset_id, { date: row.expiry_date, days: row.days_remaining });
    return map;
  }, [expiryQuery.data]);

  useEffect(() => {
    if (data?.items) {
      if (!cursor) {
        setAllItems(data.items);
      } else {
        setAllItems((prev) => [...prev, ...data.items]);
      }
    }
  }, [data, cursor]);

  const displayed = allItems.length ? allItems : (data?.items || []);
  const nextCursor = data?.next_cursor;

  // SG-331 T6: "past" is the expiry row bucket `expired`, "this week" is the
  // bucket `this-week` (api/types.ts ExpiryBucket — the same window the Pantry
  // calls use-soon). Rows are counted, not summary.by_bucket.
  const pastCount = (expiryQuery.data?.rows ?? []).filter((row) => row.bucket === "expired").length;
  const soonCount = (expiryQuery.data?.rows ?? []).filter((row) => row.bucket === "this-week").length;
  const attentionLine = formatAttentionLine(pastCount, soonCount);

  // The card/table rows hand back an id; the summary Asset for it is already in
  // the loaded page, which is all the drawer needs (it fetches the full record).
  const selectedAsset = useMemo(
    () => (selectedAssetId ? displayed.find((asset) => asset.id === selectedAssetId) ?? null : null),
    [displayed, selectedAssetId]
  );

  // Server owns `q` (FTS MATCH on `display_name`) and the kind filter
  // (`kind`); an older saved search owns the raw `asset_type` filter. This
  // only orders the loaded page. The evidence id the card
  // thumbnail reads comes from the list serializer's `evidence_ids` (SG-064 G3).
  //
  // SG-337: `visibleItems` stays one entry per pack — the table view and the
  // counts below read it. The grid reads `groupedItems`: live same-name packs
  // (already narrowed by the server `q`) folded into one card per name, the
  // group ordered by the same sort. The attention line and the title count
  // keep counting packs, not cards.
  const visibleItems = useMemo(() => {
    const items = displayed.map((asset) => {
      const item = assetToProductItem(asset);
      const firstEvidenceId = asset.evidence_ids?.[0];
      const withMedia = firstEvidenceId ? { ...item, evidenceId: firstEvidenceId } : item;
      const dated = useByById.get(asset.id);
      return { ...withMedia, useBy: dated?.date ?? null, daysRemaining: dated?.days ?? null };
    });
    return sortCatalog(items, sort);
  }, [displayed, sort, useByById]);
  const groupedItems = useMemo(
    () => groupCatalogPacks(visibleItems, sort),
    [visibleItems, sort]
  );

  const activeFilters = useMemo(() => {
    const filters: string[] = [];
    if (qRaw.trim()) filters.push(`Search: ${qRaw.trim()}`);
    if (category !== CATEGORY_ALL) filters.push(labelAssetType(category));
    // SG-381 G3: the Older-kind filter shows once as the content chip below
    // (older-kind-chip with Remove); it is not repeated in activeFilters, so
    // Clear all hides when nothing else is active.
    if (statusFilter === "gone") filters.push("Gone");
    if (sort !== "useby") filters.push(SORT_LABELS[sort]);
    return filters;
  }, [qRaw, category, statusFilter, sort]);

  const clearAll = () => {
    setQRaw("");
    setCategory(CATEGORY_ALL);
    setLegacyKind(null);
    setStatusFilter("live");
    setSort("useby");
    setSelectedSavedSearchId("");
  };

  const handleSaveSearch = () => {
    const name = window.prompt("Name this saved search");
    if (!name || !name.trim()) return;
    const query: SavedSearchQuery = {};
    if (qRaw.trim()) query.q = qRaw.trim();
    // SG-371 G3: a search saved from now on stores `kind`; saving while an
    // old chip is active stores `asset_type` unchanged.
    if (legacyKind) query.asset_type = legacyKind;
    else if (category !== CATEGORY_ALL) query.kind = category;
    saveSearch.mutate({ name: name.trim(), query });
  };

  // Applying a saved search sets the SAME state the pills/search box use, so
  // the existing reset effect (and the single `GET /v1/assets` path) re-queries
  // -- no second query language.
  // SG-371 G3: a search with `kind` selects that tab; an old search with
  // `asset_type` applies the raw `asset_type=` filter (same items as today),
  // shown as one removable Older-kind chip with the tabs on All.
  const handleSavedSearchSelect = (id: string) => {
    setSelectedSavedSearchId(id);
    const selected = savedSearches.find((saved) => saved.id === id);
    if (!selected) return;
    setQRaw(selected.query.q ?? "");
    if (selected.query.kind) {
      setCategory(selected.query.kind);
      setLegacyKind(null);
    } else if (selected.query.asset_type) {
      setCategory(CATEGORY_ALL);
      setLegacyKind(selected.query.asset_type);
    } else {
      setCategory(CATEGORY_ALL);
      setLegacyKind(null);
    }
  };

  const handleSavedSearchDelete = (id: string) => {
    deleteSavedSearch.mutate(id);
    if (selectedSavedSearchId === id) setSelectedSavedSearchId("");
  };

  return (
    <AppShell
      loadedCount={displayed.length}
      searchValue={qRaw}
      onSearchChange={setQRaw}
      categories={categories}
      activeCategory={activeCategoryLabel}
      onCategoryChange={handleCategoryChange}
      statusFilter={statusFilter}
      onStatusFilterChange={setStatusFilter}
      sort={sort}
      onSortChange={setSort}
      density={density}
      onDensityChange={setDensity}
      titleCount={statusFilter === "gone" ? displayed.length : density === "table" ? visibleItems.length : groupedItems.length}
      goneCount={goneCount}
      perRowWide={perRowWide}
      onPerRowWideChange={changePerRowWide}
      perRowNarrow={perRowNarrow}
      onPerRowNarrowChange={changePerRowNarrow}
      isNarrow={isNarrow}
      activeFilters={activeFilters}
      onClearAll={clearAll}
      savedSearches={savedSearches}
      selectedSavedSearchId={selectedSavedSearchId}
      onSavedSearchSelect={handleSavedSearchSelect}
      onSavedSearchDelete={handleSavedSearchDelete}
      onSaveSearch={handleSaveSearch}
    >
      <div data-testid="catalog-content-column">
        {legacyKind && (
          <div data-testid="older-kind-chip" style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 12 }}>
            <span style={{ fontSize: 13, padding: "2px 8px", borderRadius: 0, borderStyle: "solid", borderWidth: 1, borderColor: "hsl(var(--line))", backgroundColor: "hsl(var(--paper))", color: "hsl(var(--ink-muted))" }}>
              Older kind: {labelAssetType(legacyKind)}
            </span>
            <button
              type="button"
              aria-label="Remove older kind filter"
              onClick={() => setLegacyKind(null)}
              className="focus-ring"
              style={{ background: "none", border: "none", fontSize: 13, cursor: "pointer", textDecoration: "underline", color: "hsl(var(--link))" }}
            >
              Remove
            </button>
          </div>
        )}
        {facetsIsError && (
          <div role="alert">Could not load catalog facets: {String(facetsError)}</div>
        )}
        {savedSearchesIsError && (
          <div role="alert">Could not load saved searches: {String(savedSearchesError)}</div>
        )}
        {isError && (
          <div role="alert">Could not load the asset list: {String(error)}</div>
        )}
        {isLoading && !data ? (
          <ProductGrid
            items={[]}
            density={density}
            householdId={effectiveHousehold}
            loading
            limit={20}
            perRow={isNarrow ? perRowNarrow : perRowWide}
            narrow={isNarrow}
          />
        ) : (
          <>
            {statusFilter === "gone" ? (
              <section aria-label="Gone items" style={{ display: "grid", gap: 8 }}>
                {goneNotice && (
                  <div role="status" className="text-success" style={{ fontSize: 13 }}>{goneNotice}</div>
                )}
                {goneError && (
                  <div role="alert" className="text-danger" style={{ fontSize: 13 }}>{goneError}</div>
                )}
                {displayed.length === 0 && !isError && (
                  <div role="status" className="text-muted-foreground" style={{ fontSize: 13 }}>
                    Nothing is gone. Mark an item gone from its page and it will wait for you here.
                  </div>
                )}
                {displayed.map((gone) => {
                  const label = goneReasonLabel(gone.gone_reason);
                  return (
                    <div
                      key={gone.id}
                      style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", padding: 12, borderStyle: "solid", borderWidth: 1, borderColor: "hsl(var(--line))", borderRadius: 0, backgroundColor: "hsl(var(--paper))", color: "hsl(var(--ink))" }}
                    >
                      <Link
                        className="text-link focus-ring"
                        style={{ fontWeight: 600 }}
                        to={`/assets/${gone.id}?household_id=${effectiveHousehold}`}
                      >
                        {gone.display_name || "Unnamed item"}
                      </Link>
                      <span style={{ fontSize: 13, color: "hsl(var(--ink-muted))" }}>
                        Gone{label ? ` — ${label.toLowerCase()}` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => putBackMut.mutate(gone.id)}
                        disabled={putBackMut.isPending}
                        className="sg-paper-control focus-ring"
                        style={{ padding: "6px 12px", borderRadius: 0, cursor: "pointer", fontSize: 13 }}
                      >
                        {putBackMut.isPending ? "Putting back…" : "Put back"}
                      </button>
                    </div>
                  );
                })}
              </section>
            ) : (
            !(isError && displayed.length === 0) && (
              <>
                {statusFilter === "live" && category === CATEGORY_ALL && attentionLine ? (
                  <div
                    role="status"
                    data-testid="catalog-attention"
                    style={{ backgroundColor: "hsl(var(--past-bg))", color: "hsl(var(--past-fg))", padding: "8px 12px", fontSize: 13, marginBottom: 12 }}
                  >
                    {attentionLine}{" "}
                    <Link
                      className="focus-ring"
                      style={{ color: "inherit", fontWeight: 600 }}
                      to={`/expiry?household_id=${effectiveHousehold}`}
                    >
                      Show them
                    </Link>
                  </div>
                ) : null}
                <ProductGrid
                    items={density === "table" ? visibleItems : groupedItems}
                    density={density}
                    householdId={effectiveHousehold}
                    onSelect={setSelectedAssetId}
                    perRow={isNarrow ? perRowNarrow : perRowWide}
                    narrow={isNarrow}
                  />
                </>
              )
            )}
            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center" }}>
              {nextCursor && (
                <button
                  onClick={() => setCursor(nextCursor)}
                  disabled={isFetching}
                  className="sg-paper-control focus-ring"
                  style={{ padding: "8px 16px", borderRadius: 0, cursor: "pointer", fontSize: 13, minHeight: 44 }}
                >
                  {isFetching ? "Loading..." : "Load more"}
                </button>
              )}
              {isFetching && <span style={{ fontSize: 13, color: "hsl(var(--ink-muted))" }}>Fetching...</span>}
            </div>
            {selectedAsset ? (
              <ItemInspectorDrawer
                asset={selectedAsset}
                householdId={effectiveHousehold}
                onClose={() => setSelectedAssetId(null)}
              />
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}

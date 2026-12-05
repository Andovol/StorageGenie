import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, ChevronDown, Package } from "lucide-react";
import { useAsset, useTaxonomy } from "../hooks/useAssets";
import { quantityLeftText } from "../lib/quantityText";
import { EvidenceGallery } from "../components/EvidenceGallery";
import { ProvenanceBadge } from "../components/ProvenanceBadge";
import { PageContainer } from "../components/shell/PageContainer";
import {
  apiGet,
  apiPatch,
  apiPost,
  assignAssetLocation,
  classifyAsset,
  clearExpiryDate,
  createRelation,
  decrementQuantity,
  deleteRelation,
  enterManualExpiry,
  fetchHouseholdAssets,
  fetchLocations,
  fetchRelations,
  incrementQuantity,
  markGone,
  putBack,
  unassignAssetLocation,
  uploadEvidence,
} from "../api/client";
import type {
  Asset,
  AssetListResponse,
  AssetRelation,
  Assertion,
  GoneReason,
  LocationListResponse,
  RelationListResponse,
  TaxonomyResponse,
} from "../api/types";
import { goneReasonLabel } from "../api/types";
import { CONTROL_STYLE, THEMED_CONTROL_CLASS } from "../components/shell/CatalogToolbar";
import { UNTITLED_ASSET_NAME } from "../types/product";
import {
  expiryDateFrom,
  formatJobDate,
  formatPlainDate,
  formatUseByDate,
  formatUseByDayMonth,
  labelAssetType,
  labelExpiryState,
} from "../lib/labels";
import { findSameNamePacks, NOT_LIVE_STATUSES } from "../lib/sameNamePacks";
import type { SamePack } from "../lib/sameNamePacks";

// SG-082: per-press Enrich cap. UNCALIBRATED on purpose (`G-A9`): the value is
// a stated ceiling, not a measured cost. The button shows the last measured
// spend and refuses a press above the cap with a named reason.
export const ENRICH_PER_PRESS_CAP_USD = 0.05;

// SG-272 G3 (Q22): the counted rule. A unit of ml, l, g or kg (and their
// written-out names) is an amount — taking off "1" means nothing there, so it
// gets a quick edit instead of −1. Everything else (empty, pcs, bottles, cups,
// piece, dose, tablet, …) is counted and gets the one-tap −1 with a way back
// up. The rule is the design call, written down here and shared by the tests.
const AMOUNT_UNITS = new Set([
  "ml",
  "milliliter",
  "millilitre",
  "l",
  "liter",
  "litre",
  "g",
  "gram",
  "grams",
  "kg",
  "kilogram",
  "kilograms",
]);

export function isCountedUnit(unit: string | null | undefined): boolean {
  if (!unit || unit.trim() === "") return true;
  return !AMOUNT_UNITS.has(unit.trim().toLowerCase());
}

export function enrichCapRefusal(
  projectedSpendUsd: number,
  capUsd: number = ENRICH_PER_PRESS_CAP_USD
): string | null {
  if (!Number.isFinite(projectedSpendUsd)) {
    return "Cannot check the last spend, so Enrich stays off.";
  }
  if (projectedSpendUsd > capUsd) {
    return `Last spend $${projectedSpendUsd.toFixed(6)} is over the $${capUsd.toFixed(2)} cap, so Enrich stays off.`;
  }
  return null;
}

export function EnrichButton({
  lastSpendUsd,
  onRun,
  capUsd = ENRICH_PER_PRESS_CAP_USD,
}: {
  lastSpendUsd: number | null;
  onRun?: () => void;
  capUsd?: number;
}) {
  const [refusal, setRefusal] = useState<string | null>(null);
  function handleClick() {
    const reason = enrichCapRefusal(lastSpendUsd ?? 0, capUsd);
    if (reason) {
      setRefusal(reason);
      return;
    }
    setRefusal(null);
    onRun?.();
  }
  return (
    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
      <button
        type="button"
        onClick={handleClick}
        className="bg-primary text-primary-foreground focus-ring"
        style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer" }}
      >
        Enrich
      </button>
      <span className="text-muted-foreground" style={{ fontSize: 13 }}>
        Enrich costs up to ${capUsd.toFixed(2)} a press
      </span>
      {refusal && (
        <span role="alert" className="text-danger" style={{ fontSize: 13 }}>
          {refusal}
        </span>
      )}
    </div>
  );
}

// SG-113: the asset-detail location section. It reads the tree from the
// flag-gated list route: when the backend is dormant the route answers 404,
// the query errors, and the WHOLE section is hidden (no error, no fallback
// list). When enabled it shows the assigned locations and an assign select.
export function LocationsSection({
  asset,
  householdId,
}: {
  asset: Asset;
  householdId: string;
}) {
  const qc = useQueryClient();
  const { data: all, isError } = useQuery<LocationListResponse>({
    queryKey: ["locations", householdId],
    queryFn: () => fetchLocations(householdId),
    retry: false,
  });
  const assignMut = useMutation({
    mutationFn: (locationId: string) => assignAssetLocation(asset.id, locationId, householdId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["asset", asset.id] }),
  });
  const unassignMut = useMutation({
    mutationFn: (locationId: string) => unassignAssetLocation(asset.id, locationId, householdId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["asset", asset.id] }),
  });
  if (isError || !all) return null;
  const assigned = asset.locations || [];
  const assignedIds = new Set(assigned.map((l) => l.id));
  const available = all.items.filter((l) => !assignedIds.has(l.id));
  return (
    <section style={{ marginBottom: 16 }}>
      <h3>Locations</h3>
      {assigned.length === 0 ? (
        <div className="text-muted-foreground" style={{ fontSize: 13 }}>No locations assigned</div>
      ) : (
        <ul style={{ fontSize: 13, paddingLeft: 18 }}>
          {assigned.map((l) => (
            <li key={l.id} style={{ marginBottom: 4 }}>
              {l.name}{" "}
              <button
                type="button"
                onClick={() => unassignMut.mutate(l.id)}
                className="bg-card text-foreground border-border focus-ring"
                style={{ padding: "2px 8px", borderRadius: 0, borderStyle: "solid", borderWidth: 1, cursor: "pointer", fontSize: 13, minHeight: 44 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <select
        aria-label="Assign location"
        value=""
        onChange={(e) => {
          if (e.target.value) assignMut.mutate(e.target.value);
        }}
        className="bg-background text-foreground border-border focus-ring"
        style={{ padding: 6, borderRadius: 0, borderStyle: "solid", borderWidth: 1, fontSize: 13, maxWidth: "100%", minHeight: 44 }}
      >
        <option value="">Assign to location…</option>
        {available.map((l) => (
          <option key={l.id} value={l.id}>{l.name}</option>
        ))}
      </select>
    </section>
  );
}

// SG-114: the asset-detail relation section. It reads the flag-gated list
// route: when the backend is dormant the route answers 404, the query errors,
// and the WHOLE section is hidden (no error, no fallback list). When enabled it
// lists BOTH directions (each row labelled from this asset), creates a typed
// link, and deletes one. The target picker reads the always-on catalog list.
export function RelationsSection({
  asset,
  householdId,
}: {
  asset: Asset;
  householdId: string;
}) {
  const qc = useQueryClient();
  const { data: rels, isError } = useQuery<RelationListResponse>({
    queryKey: ["relations", asset.id, householdId],
    queryFn: () => fetchRelations(asset.id, householdId),
    retry: false,
  });
  const { data: assets } = useQuery<AssetListResponse>({
    queryKey: ["household-assets", householdId],
    queryFn: () => fetchHouseholdAssets(householdId),
    retry: false,
    enabled: !!rels,
  });
  const createMut = useMutation({
    mutationFn: (vars: { toAssetId: string; relationType: string }) =>
      createRelation(asset.id, vars.toAssetId, vars.relationType, householdId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["relations", asset.id, householdId] }),
  });
  const deleteMut = useMutation({
    mutationFn: (relationId: string) => deleteRelation(asset.id, relationId, householdId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["relations", asset.id, householdId] }),
  });
  const [toAssetId, setToAssetId] = useState("");
  const [relationType, setRelationType] = useState("related_to");
  if (isError || !rels) return null;
  const items = rels.items;
  // SG-318 W6: a backend "noname" stem reads as no name on screen.
  const plainName = (raw: string | null | undefined): string => {
    const trimmed = (raw ?? "").trim();
    if (!trimmed || trimmed.toLowerCase() === "noname") return "Unnamed item";
    return trimmed;
  };
  const nameById = new Map((assets?.items ?? []).map((a) => [a.id, plainName(a.display_name)]));
  const otherId = (rel: AssetRelation) =>
    rel.direction === "outgoing" ? rel.to_asset_id : rel.from_asset_id;
  const options = (assets?.items ?? []).filter((a) => a.id !== asset.id);
  const selectStyle = {
    padding: 6,
    borderRadius: 0,
    borderStyle: "solid" as const,
    borderWidth: 1,
    fontSize: 13,
    maxWidth: "100%",
    minHeight: 44,
  };
  return (
    <section style={{ marginBottom: 16 }}>
      <h3>Related assets</h3>
      {items.length === 0 ? (
        <div className="text-muted-foreground" style={{ fontSize: 13 }}>No related assets</div>
      ) : (
        <ul style={{ fontSize: 13, paddingLeft: 18 }}>
          {items.map((rel) => (
            <li key={rel.id} style={{ marginBottom: 4 }}>
              {nameById.get(otherId(rel)) ?? "Unnamed item"}{" "}
              <span style={{ color: "hsl(var(--ink-muted))" }}>
                ({rel.relation_type === "contains" ? "Contains" : "Related"})
              </span>{" "}
              <button
                type="button"
                onClick={() => deleteMut.mutate(rel.id)}
                className="bg-card text-foreground border-border focus-ring"
                style={{ padding: "2px 8px", borderRadius: 0, borderStyle: "solid", borderWidth: 1, cursor: "pointer", fontSize: 13, minHeight: 44 }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <select
          aria-label="Related asset"
          value={toAssetId}
          onChange={(e) => setToAssetId(e.target.value)}
          className="bg-background text-foreground border-border focus-ring"
          style={selectStyle}
        >
          <option value="">Select asset…</option>
          {options.map((a) => (
            <option key={a.id} value={a.id}>{plainName(a.display_name)}</option>
          ))}
        </select>
        <select
          aria-label="Relation type"
          value={relationType}
          onChange={(e) => setRelationType(e.target.value)}
          className="bg-background text-foreground border-border focus-ring"
          style={selectStyle}
        >
          <option value="related_to">Related</option>
          <option value="contains">Contains</option>
        </select>
        <button
          type="button"
          disabled={!toAssetId || createMut.isPending}
          onClick={() => createMut.mutate({ toAssetId, relationType })}
          className={`${toAssetId ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"} border-border focus-ring`}
          style={{ padding: "6px 12px", borderRadius: 0, borderStyle: "solid", borderWidth: 1, cursor: "pointer", minHeight: 44 }}
        >
          {createMut.isPending ? "Linking..." : "Link"}
        </button>
      </div>
    </section>
  );
}

function valueRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function plainFieldLabel(fieldPath: string): string {
  const lower = fieldPath.toLowerCase();
  if (lower.includes("classification") || lower.includes("category_proposed")) return "Shelf life";
  if (lower.includes("expiry_date") || lower.includes("expiry")) return "Expiry date";
  if (lower.includes("gone")) return "Gone reason";
  if (lower.includes("display_name")) return "Name";
  if (lower.includes("quantity")) return "Amount";
  if (lower.includes("condition")) return "Condition";
  if (lower.includes("location")) return "Location";
  if (lower.includes("asset_type") || lower === "category" || lower.endsWith("/category")) return "Kind of item";
  if (lower.includes("status")) return "Status";
  if (lower.includes("unit")) return "Unit";
  // SG-318 W2: never the bare "Detail" — humanize the last segment instead.
  const last = fieldPath.split("/").pop()?.split(":").pop() ?? fieldPath;
  const words = last.replace(/[_.]+/g, " ").trim();
  if (!words) return "Detail";
  return words.replace(/\b\w/g, (c) => c.toUpperCase());
}

function plainSourceLabel(sourceType: string): string {
  if (sourceType === "user") return "You entered";
  if (sourceType === "deterministic") return "Rule";
  if (sourceType === "extraction") return "Photo read";
  if (sourceType.startsWith("web:")) return "Web";
  return sourceType.replace(/[_.]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function plainStatusLabel(status: string): string {
  const key = (status ?? "").toUpperCase();
  if (key === "ACTIVE") return "Live";
  if (key === "ARCHIVED") return "Gone";
  return (status ?? "").replace(/[_.]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "—";
}

/**
 * SG-318 W2: every Details value in owner words — never "[object Object]".
 * Objects unpack to their meaningful field (a category through
 * labelAssetType, a date through the shared formatPlainDate, a status
 * through the label map); anything else reads "—", never raw JSON.
 */
function plainDetailValue(fieldPath: string, value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") {
    const lower = fieldPath.toLowerCase();
    if (lower.includes("classification") || lower.includes("category_proposed") || lower.includes("asset_type") || lower === "category" || lower.endsWith("/category"))
      return labelAssetType(value);
    if (lower.includes("expiry_date") || lower.includes("expiry")) {
      const dated = formatPlainDate(value);
      return dated || value;
    }
    if (lower.includes("status")) return plainStatusLabel(value);
    return value === "" ? "—" : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return "—";
    return value.map((entry) => plainDetailValue(fieldPath, entry)).join(", ");
  }
  if (typeof value === "object") {
    const rec = value as Record<string, unknown>;
    if (typeof rec.category === "string") return labelAssetType(rec.category);
    if (typeof rec.expiry_date === "string") return formatPlainDate(rec.expiry_date) || "—";
    if (typeof rec.value === "string" || typeof rec.value === "number") return plainDetailValue(fieldPath, rec.value);
    if (typeof rec.label === "string") {
      const lower = fieldPath.toLowerCase();
      if (lower.includes("classification") || lower.includes("category") || lower.includes("asset_type")) return labelAssetType(rec.label);
      return rec.label || "—";
    }
    if (typeof rec.status === "string") {
      const lower = fieldPath.toLowerCase();
      if (lower.includes("expiry")) return labelExpiryState(rec.status);
      return plainStatusLabel(rec.status);
    }
    if (typeof rec.reason === "string") return plainStatusLabel(rec.reason);
    return "—";
  }
  return String(value);
}

function plainActionLabel(action: string): string {
  const key = (action ?? "").toLowerCase();
  // SG-318 W3: audit actions in plain words.
  if (key === "asset.create" || key === "asset.lifecycle.created" || key === "asset_create") return "Added";
  if (key === "asset.accepted" || key === "asset_accepted") return "Accepted";
  if (key === "asset.update" || key === "asset.lifecycle.updated") return "Updated";
  if (key === "asset.attach_evidence") return "Photo added";
  if (key === "asset.gone" || key === "asset.archive") return "Marked gone";
  if (key === "asset.put_back") return "Put back";
  if (key === "asset.quantity_adjust") return "Amount changed";
  if (key === "asset.merge") return "Combined";
  if (key.includes("expiry") && (key.includes("manual") || key.includes("enter"))) return "Date entered by you";
  if (key.includes("expiry_date") || key.includes("expiry date")) return "Date entered by you";
  return action.replace(/[_.:]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function latestActiveAssertion(assertions: Assertion[], fieldPath: string): Assertion | null {
  return (
    assertions
      .filter(
        (item) =>
          item.field_path === fieldPath &&
          item.review_state !== "superseded" &&
          item.review_state !== "rejected"
      )
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0] ?? null
  );
}

// SG-324 P3: the Details table shows the current record only. Superseded rows
// (ProvenanceBadge "Replaced", the same word lib/labels.ts uses for the
// superseded expiry state) are history and stay in History, not Details. A
// Shelf life that repeats the Kind of item value adds no information, so it is
// dropped. Amount and Unit render as one Amount row ("300 ml").
// SG-371 G4: the repeat check compares against the same effective-kind value
// the Kind of item line shows (labelAssetType(detail.kind)).
export function visibleDetailAssertions(assertions: Assertion[], effectiveKindLabel?: string): Assertion[] {
  const current = assertions.filter(
    (item) => (item.review_state ?? "").toLowerCase() !== "superseded"
  );
  const kindValues = new Set(
    current
      .filter((item) => plainFieldLabel(item.field_path) === "Kind of item")
      .map((item) => plainDetailValue(item.field_path, item.value).trim().toLowerCase())
  );
  if (effectiveKindLabel) kindValues.add(effectiveKindLabel.trim().toLowerCase());
  return current.filter((item) => {
    if (plainFieldLabel(item.field_path) !== "Shelf life") return true;
    return !kindValues.has(plainDetailValue(item.field_path, item.value).trim().toLowerCase());
  });
}

export function detailAmountText(quantityText: string, unitText: string): string {
  const qty = (quantityText ?? "").trim();
  const unit = (unitText ?? "").trim();
  const qtyEmpty = !qty || qty === "—";
  const unitEmpty = !unit || unit === "—";
  if (qtyEmpty && unitEmpty) return "—";
  if (qtyEmpty) return unit;
  if (unitEmpty) return qty;
  return `${qty} ${unit}`;
}

// SG-336: whole days from the local today to an ISO date-only string.
// Negative when past, null when unreadable. Read by parts so no timezone
// shifts the day (the same reason formatUseByDate reads parts).
function daysUntilDateOnly(value: string | null | undefined): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? "");
  if (!match) return null;
  const now = new Date();
  const start = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((start - today) / 86400000);
}

// SG-336: one pack row's date line. A dated row reads "Use by 6 May 2030"; a
// past date reads the catalog's past wording (ProductCard.tsx:59, the narrow
// "Past · 6 May") in the catalog's past wash; none reads "No date".
function packDateLine(expiry: string | null): { text: string; past: boolean } {
  if (!expiry) return { text: "No date", past: false };
  const full = formatUseByDate(expiry);
  if (!full) return { text: "No date", past: false };
  const days = daysUntilDateOnly(expiry);
  if (typeof days === "number" && days < 0) {
    return { text: `Past · ${formatUseByDayMonth(expiry) || full}`, past: true };
  }
  return { text: `Use by ${full}`, past: false };
}

type EvidenceRef = { id: string; storage_key: string; sha256?: string; original_filename?: string };

function evidenceOf(detail: Asset | null): EvidenceRef[] {
  return (
    (detail as unknown as { evidence?: EvidenceRef[] } | null)?.evidence || []
  );
}

function thumbUrl(evidenceId: string, householdId: string, size = 256): string {
  const base = import.meta.env.VITE_API_BASE || "http://localhost:8003";
  return `${base}/v1/evidence/${evidenceId}/thumb/${size}?household_id=${householdId}`;
}

function fileUrl(evidenceId: string, householdId: string): string {
  const base = import.meta.env.VITE_API_BASE || "http://localhost:8003";
  return `${base}/v1/evidence/${evidenceId}/file?household_id=${householdId}`;
}

// SG-336: the per-pack expiry context the inline editor needs — the same
// classification/windows read the old page did for its one item, run per pack.
// A pack with no classification at all gets hasWindows true so a date can be
// typed; a non-perishable pack keeps the form hidden, as before.
function packExpiryContext(
  detail: Asset,
  taxonomy: TaxonomyResponse | undefined
): {
  activeAssertion: Assertion | null;
  categorySlug: string;
  hasWindows: boolean;
} {
  const assertions = detail.assertions || [];
  const classificationAssertion = latestActiveAssertion(
    assertions,
    "plugin:expiry-tracker/classification"
  );
  const classificationValue = valueRecord(classificationAssertion?.value);
  const currentCategory =
    typeof classificationValue?.category === "string" ? classificationValue.category : "";
  const profile = valueRecord(classificationValue?.profile);
  const hasProfileTierDefaults =
    profile !== null && Object.prototype.hasOwnProperty.call(profile, "tier_defaults");
  const profileTierDefaults = valueRecord(profile?.tier_defaults);
  const taxonomyCategories =
    taxonomy?.plugins.find((plugin) => plugin.plugin_id === "expiry-tracker")?.categories ?? [];
  const activeCategories = taxonomyCategories.filter((category) => category.active);
  const taxonomyCategory = activeCategories.find((category) => category.id === currentCategory);
  const computed =
    classificationAssertion !== null &&
    (hasProfileTierDefaults
      ? Object.keys(profileTierDefaults ?? {}).length > 0
      : (taxonomyCategory?.notification ?? "none") !== "none");
  return {
    activeAssertion: latestActiveAssertion(assertions, "plugin:expiry-tracker/expiry_date"),
    categorySlug: currentCategory,
    hasWindows: computed || classificationAssertion === null,
  };
}

// SG-351 G1/G2: one pack's quiet editor — kind first when missing, a date row
// (native input + app-words preview + small date-kind + quiet Clear) and an
// amount row, with one Save writing classify → date → amount. Counted −1/+1
// act at once, as today. Thrown away / Given away mark that pack gone.
const SG351_DATE_TYPE_LABELS: Record<string, string> = {
  expiry_date: "Expiry date",
  best_before: "Best before",
  use_by: "Use by",
  manufacture_date: "Manufacture date",
  period_after_opening: "Period after opening",
  batch_lot_code: "Batch/lot code",
  valid_until: "Valid until",
};

function PackEditor({
  detail,
  householdId,
  taxonomy,
  onGone,
}: {
  detail: Asset;
  householdId: string;
  taxonomy: TaxonomyResponse | undefined;
  onGone: (reason: GoneReason) => void;
}) {
  const qc = useQueryClient();
  const ctx = packExpiryContext(detail, taxonomy);
  const counted = isCountedUnit(detail.unit);
  const qtyValue = detail.quantity ?? null;
  const classificationAssertion = latestActiveAssertion(
    detail.assertions || [],
    "plugin:expiry-tracker/classification"
  );
  const isUnclassified = classificationAssertion === null;
  const activeCategories =
    taxonomy?.plugins.find((plugin) => plugin.plugin_id === "expiry-tracker")?.categories.filter((c) => c.active) ?? [];
  const kindHasDates = (kindId: string): boolean => {
    const found = activeCategories.find((c) => c.id === kindId);
    return (found?.notification ?? "none") !== "none";
  };
  const record = valueRecord(ctx.activeAssertion?.value);
  const activeDate = typeof record?.expiry_date === "string" ? (record.expiry_date as string) : "";
  const activeDateType = typeof record?.date_type === "string" ? (record.date_type as string) : null;
  const [kindChoice, setKindChoice] = useState("");
  const [savedKind, setSavedKind] = useState("");
  const [dateDraft, setDateDraft] = useState(activeDate);
  const [savedDate, setSavedDate] = useState(activeDate);
  const initialDefault = ctx.categorySlug === "documents_other" ? "valid_until" : "expiry_date";
  const [dateTypeOverride, setDateTypeOverride] = useState<string | null>(null);
  const [savedDateType, setSavedDateType] = useState(activeDateType ?? initialDefault);
  const effectiveKindForDefault = classificationAssertion ? ctx.categorySlug : kindChoice || ctx.categorySlug;
  const currentDefault = effectiveKindForDefault === "documents_other" ? "valid_until" : "expiry_date";
  const dateType = dateTypeOverride ?? activeDateType ?? currentDefault;
  const [quantity, setQuantity] = useState(detail.quantity != null ? String(detail.quantity) : "");
  const [unit, setUnit] = useState(detail.unit ?? "");
  const [savedQty, setSavedQty] = useState<number | null>(detail.quantity ?? null);
  const [savedUnit, setSavedUnit] = useState(detail.unit ?? "");
  const [saving, setSaving] = useState(false);
  const [warn, setWarn] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const classificationId = classificationAssertion ? classificationAssertion.id : undefined;

  const invalidatePacks = () => {
    qc.invalidateQueries({ queryKey: ["item-packs"] });
    qc.invalidateQueries({ queryKey: ["asset", detail.id] });
  };

  const decMut = useMutation({
    mutationFn: () => decrementQuantity(detail.id, householdId),
    onSuccess: invalidatePacks,
    onError: () => setWarn("The count did not change — try again."),
  });
  const incMut = useMutation({
    mutationFn: () => incrementQuantity(detail.id, householdId),
    onSuccess: () => {
      setWarn(null);
      invalidatePacks();
    },
    onError: () => setWarn("The count did not change — try again."),
  });

  const chosenHasDates = kindChoice ? kindHasDates(kindChoice) : false;
  const showDateRowResolved = isUnclassified ? (kindChoice === "" ? true : chosenHasDates) : ctx.hasWindows;
  const isProposedActive = (ctx.activeAssertion?.review_state ?? "").toLowerCase() === "proposed";
  const dateDisabled = isUnclassified && !chosenHasDates;
  const kindDirty = isUnclassified && kindChoice !== "" && savedKind !== kindChoice;
  const dateDirty = showDateRowResolved
    ? dateDraft !== savedDate || (dateDraft !== "" && dateType !== savedDateType) || (isProposedActive && dateDraft !== "" && dateDraft === savedDate)
    : false;
  const qtyTrimmed = quantity.trim();
  const unitTrimmed = unit.trim();
  const amountDirty =
    (qtyTrimmed !== "" && Number(qtyTrimmed) !== savedQty) ||
    (qtyTrimmed !== "" && savedQty === null) ||
    (unitTrimmed !== "" && unitTrimmed !== savedUnit);
  const amountPayload = (): Record<string, unknown> => {
    const payload: Record<string, unknown> = {};
    if (qtyTrimmed !== "") payload.quantity = Number(qtyTrimmed);
    if (unitTrimmed !== "") payload.unit = unitTrimmed;
    return payload;
  };
  const anythingDirty = kindDirty || dateDirty || amountDirty;

  async function saveAll() {
    if (saving || !anythingDirty) return;
    setSaving(true);
    setWarn(null);
    setOk(null);
    const savedNames: string[] = [];
    const failedNames: string[] = [];
    let expiryToken: string | undefined = ctx.activeAssertion?.id ?? undefined;
    if (kindDirty) {
      try {
        const result = await classifyAsset(detail.id, householdId, kindChoice, classificationId);
        const fresh = (result as { expiry_assertion?: { id?: string } | null })?.expiry_assertion?.id;
        if (typeof fresh === "string" && fresh) expiryToken = fresh;
        setSavedKind(kindChoice);
        savedNames.push("Kind");
      } catch {
        setSaving(false);
        setWarn("Kind did not save — try again.");
        return;
      }
    }
    if (dateDirty) {
      try {
        if (dateDraft === "") {
          await clearExpiryDate(detail.id, householdId, expiryToken);
        } else {
          await enterManualExpiry(
            detail.id,
            householdId,
            { expiry_date: dateDraft, date_type: dateType, source_evidence_ids: evidenceOf(detail).map((item) => item.id) },
            expiryToken
          );
        }
        setSavedDate(dateDraft);
        setSavedDateType(dateType);
        savedNames.push("Date");
      } catch {
        failedNames.push("Date");
      }
    }
    if (amountDirty) {
      try {
        await apiPatch(`/v1/assets/${detail.id}`, amountPayload(), { household_id: householdId }, { "If-Match": String(detail.version ?? 1) });
        if (qtyTrimmed !== "") setSavedQty(Number(qtyTrimmed));
        if (unitTrimmed !== "") setSavedUnit(unitTrimmed);
        savedNames.push("Amount");
      } catch {
        failedNames.push("Amount");
      }
    }
    setSaving(false);
    if (failedNames.length === 0) {
      setOk("Saved.");
      invalidatePacks();
      return;
    }
    const savedPart = savedNames.length > 0 ? `${savedNames.join(" and ")} saved; ` : "";
    const label = (n: string) => (savedNames.length > 0 && failedNames[0] === n ? n.toLowerCase() : n);
    setWarn(`${savedPart}${failedNames.map(label).join(" and ")} did not save — try again.`);
    if (savedNames.length > 0) invalidatePacks();
  }

  const previewWords = dateDraft ? formatUseByDate(dateDraft) || "No date" : "No date";

  return (
    <div data-testid={`pack-editor-${detail.id}`} aria-label="Pack editor" style={{ marginTop: 8 }}>
      {isUnclassified && (
        <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap", marginTop: 4 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
            Kind
            <select
              aria-label="Kind"
              value={kindChoice}
              onChange={(e) => setKindChoice(e.target.value)}
              className="bg-background text-foreground border-border focus-ring"
              style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }}
            >
              <option value="">Choose a kind</option>
              {activeCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      {showDateRowResolved && (
        <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap", marginTop: 8 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
            Date
            <input
              type="date"
              aria-label="Date"
              value={dateDraft}
              disabled={dateDisabled}
              onChange={(e) => setDateDraft(e.target.value)}
              className="bg-background text-foreground border-border focus-ring"
              style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }}
            />
          </label>
          <span data-testid="pack-date-words" className="text-muted-foreground" style={{ fontSize: 13 }}>{previewWords}</span>
          {isProposedActive && showDateRowResolved && (
            <span className="text-muted-foreground" style={{ fontSize: 13 }}>Proposed date</span>
          )}
          <label style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 13 }} className="text-muted-foreground">
            Date type
            <select
              aria-label="Date type"
              value={dateType}
              onChange={(e) => setDateTypeOverride(e.target.value)}
              disabled={dateDisabled}
              className="bg-background text-foreground border-border focus-ring"
              style={{ padding: 4, borderRadius: 0, borderStyle: "solid", borderWidth: 1, fontSize: 13, minHeight: 44 }}
            >
              {Object.entries(SG351_DATE_TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </label>
          {(dateDraft !== "" || savedDate !== "") && (
            <button
              type="button"
              onClick={() => setDateDraft("")}
              disabled={dateDisabled}
              className={`${THEMED_CONTROL_CLASS} focus-ring`}
              style={{ ...CONTROL_STYLE, minHeight: 44 }}
            >
              Clear date
            </button>
          )}
        </div>
      )}
      {dateDisabled && showDateRowResolved && (
        <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 4 }}>Choose a kind first</div>
      )}
      <section aria-label="Pack amount" style={{ marginTop: 12 }}>
        {counted ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              aria-label="Take off 1"
              onClick={() => decMut.mutate()}
              disabled={decMut.isPending || (qtyValue !== null && qtyValue <= 0)}
              className={THEMED_CONTROL_CLASS}
              style={{ ...CONTROL_STYLE, minHeight: 44 }}
            >
              {decMut.isPending ? "…" : "−1"}
            </button>
            <span className="text-foreground" style={{ fontSize: 13 }}>
              {quantityLeftText(qtyValue, detail.unit, counted)}
            </span>
            <button
              type="button"
              aria-label="Put 1 back on the count"
              onClick={() => incMut.mutate()}
              disabled={incMut.isPending}
              className={THEMED_CONTROL_CLASS}
              style={{ ...CONTROL_STYLE, minHeight: 44 }}
            >
              {incMut.isPending ? "…" : "+1"}
            </button>
          </div>
        ) : (
          <div className="text-muted-foreground" style={{ fontSize: 13 }}>
            {quantityLeftText(qtyValue, detail.unit, counted)}
          </div>
        )}
        <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap", marginTop: 8 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
            Quantity
            <input
              type="number"
              aria-label="Quantity"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="bg-background text-foreground border-border focus-ring"
              style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
            Unit
            <input
              aria-label="Unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="bg-background text-foreground border-border focus-ring"
              style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }}
            />
          </label>
          <button
            type="button"
            onClick={() => void saveAll()}
            disabled={saving || !anythingDirty}
            className="bg-primary text-primary-foreground focus-ring"
            style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer", minHeight: 44 }}
          >
            {saving ? "Saving…" : isProposedActive ? "Accept date" : "Save"}
          </button>
        </div>
        {warn && (
          <div role="alert" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{warn}</div>
        )}
        {ok && !warn && (
          <div role="status" className="text-success" style={{ fontSize: 13, marginTop: 6 }}>{ok}</div>
        )}
      </section>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
        <button
          type="button"
          onClick={() => onGone("thrown_away")}
          className={THEMED_CONTROL_CLASS}
          style={{ ...CONTROL_STYLE, minHeight: 44 }}
        >
          Thrown away
        </button>
        <button
          type="button"
          onClick={() => onGone("given_away")}
          className={THEMED_CONTROL_CLASS}
          style={{ ...CONTROL_STYLE, minHeight: 44 }}
        >
          Given away
        </button>
      </div>
    </div>
  );
}

export function AssetDetailPage() {
  const { id } = useParams();
  const [search] = useSearchParams();
  const householdId = search.get("household_id") || localStorage.getItem("household_id") || "";
  const { data: asset, isLoading } = useAsset(householdId, id || "");
  const { data: taxonomy } = useTaxonomy();
  const qc = useQueryClient();
  // SG-336: the opened item's own sections, now folded under "More about this
  // item" below History. Their state and handlers are unchanged; they still
  // read and write the opened item.
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState("");
  const [editQuantity, setEditQuantity] = useState("");
  const [editUnit, setEditUnit] = useState("");
  const [editCondition, setEditCondition] = useState("");
  const [attachFiles, setAttachFiles] = useState<File[] | null>(null);
  const [leftAttaching, setLeftAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [classificationChoice, setClassificationChoice] = useState<string | null>(null);
  const [classificationMessage, setClassificationMessage] = useState<string | null>(null);
  const [classificationError, setClassificationError] = useState<string | null>(null);
  const [goneMessage, setGoneMessage] = useState<string | null>(null);
  const [goneError, setGoneError] = useState<string | null>(null);
  const [qtyMessage, setQtyMessage] = useState<string | null>(null);
  const [qtyError, setQtyError] = useState<string | null>(null);
  // SG-336: the packs UI — which pack rows stay, the one notice, the open
  // editor, the two folds.
  const [goneIds, setGoneIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ name: string; assetId: string; reason: GoneReason } | null>(null);
  const [editingPackId, setEditingPackId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  // SG-348 G1: the partial-save notice carried in navigation state shows once
  // near the top, in the page's existing success-notice style (text-success
  // 13px — the same style as "Shelf life saved."). The router state and the
  // sg347_unsaved query value are cleared with a replace navigation so a
  // reload or a later visit shows nothing.
  const location = useLocation();
  const navigate = useNavigate();
  const [carriedNotice] = useState<string | null>(() => {
    const s = location.state as { notice?: unknown } | null;
    return typeof s?.notice === "string" && s.notice ? s.notice : null;
  });
  useEffect(() => {
    const s = location.state as { notice?: unknown } | null;
    const hasNotice = typeof s?.notice === "string" && !!s.notice;
    const params = new URLSearchParams(search.toString());
    const hasUnsaved = params.has("sg347_unsaved");
    if (hasNotice || hasUnsaved) {
      if (hasUnsaved) params.delete("sg347_unsaved");
      navigate(
        { pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" },
        { replace: true, state: null }
      );
    }
  }, []);

  const assertions = asset?.assertions || [];
  const classificationAssertion = latestActiveAssertion(
    assertions,
    "plugin:expiry-tracker/classification"
  );
  const classificationValue = valueRecord(classificationAssertion?.value);
  const currentCategory =
    typeof classificationValue?.category === "string" ? classificationValue.category : "";
  const profile = valueRecord(classificationValue?.profile);
  const hasProfileTierDefaults =
    profile !== null && Object.prototype.hasOwnProperty.call(profile, "tier_defaults");
  const profileTierDefaults = valueRecord(profile?.tier_defaults);
  const taxonomyCategories =
    taxonomy?.plugins.find((plugin) => plugin.plugin_id === "expiry-tracker")?.categories ?? [];
  const activeCategories = taxonomyCategories.filter((category) => category.active);
  const taxonomyCategory = activeCategories.find((category) => category.id === currentCategory);
  const hasWindows =
    classificationAssertion !== null &&
    (hasProfileTierDefaults
      ? Object.keys(profileTierDefaults ?? {}).length > 0
      : (taxonomyCategory?.notification ?? "none") !== "none");
  const selectedCategory = classificationChoice ?? currentCategory;
  // SG-271 G3 (F5/F12): the AI's shelf-life suggestion preselects the control
  // until the user confirms. It never classifies by itself — saving is the
  // user's explicit Confirm.
  const proposedAssertion =
    assertions.find(
      (entry) => entry.field_path === "category_proposed" || entry.field_path.endsWith("/category_proposed")
    ) ?? null;
  const proposedRaw =
    valueRecord(proposedAssertion?.value)?.value ?? proposedAssertion?.value;
  const proposedText = typeof proposedRaw === "string" ? proposedRaw : null;
  const normalizeShelfLife = (text: string) => text.trim().toLowerCase().replace(/[_\-\s]+/g, "");
  const suggestedCategory =
    proposedText !== null
      ? activeCategories.find((entry) => normalizeShelfLife(entry.id) === normalizeShelfLife(proposedText))?.id ?? null
      : null;
  const suggestedName =
    suggestedCategory !== null
      ? activeCategories.find((entry) => entry.id === suggestedCategory)?.name ?? suggestedCategory
      : null;
  const effectiveCategory = selectedCategory || suggestedCategory || "";
  const expiryAssertion = latestActiveAssertion(
    assertions,
    "plugin:expiry-tracker/expiry_date"
  );
  const expiryValue = valueRecord(expiryAssertion?.value);
  const hasActiveDate = typeof expiryValue?.expiry_date === "string";

  // SG-336: every live pack with the opened item's name, by the shared
  // findSameNamePacks rule, each with its full detail for amount, photo,
  // added date and inline editing.
  const nameKey = (asset?.display_name ?? "").trim();
  const packsQuery = useQuery({
    queryKey: ["item-packs", householdId, nameKey.toLowerCase()],
    queryFn: async (): Promise<{ packs: SamePack[]; details: (Asset | null)[] }> => {
      const packs = await findSameNamePacks(householdId, nameKey);
      const details = await Promise.all(
        packs.map(async (pack) => {
          try {
            return await apiGet<Asset>(`/v1/assets/${pack.id}`, { household_id: householdId });
          } catch {
            return null;
          }
        })
      );
      return { packs, details };
    },
    enabled: !!asset && !!nameKey && !!householdId,
    retry: false,
  });

  type PackRow = { pack: SamePack; detail: Asset | null };
  const allRows: PackRow[] = (packsQuery.data?.packs ?? []).map((pack, index) => ({
    pack,
    detail: packsQuery.data?.details[index] ?? null,
  }));
  const liveRows = allRows
    .filter(
      (row) =>
        !goneIds.includes(row.pack.id) &&
        (row.detail ? !NOT_LIVE_STATUSES.has(row.detail.status) : true)
    )
    .sort((a, b) => {
      // SG-336: soonest date first, no date last. ISO date-only strings
      // compare lexically; a missing date always sorts after a dated one.
      const aExp = (a.detail ? expiryDateFrom(a.detail.assertions) : null) ?? a.pack.expiry;
      const bExp = (b.detail ? expiryDateFrom(b.detail.assertions) : null) ?? b.pack.expiry;
      if (!aExp && !bExp) return 0;
      if (!aExp) return 1;
      if (!bExp) return -1;
      return aExp < bExp ? -1 : aExp > bExp ? 1 : 0;
    });

  const classifyMut = useMutation({
    mutationFn: (category: string) =>
      classifyAsset(asset?.id ?? "", householdId, category, classificationAssertion?.id),
    onSuccess: () => {
      // SG-371 G6: tabs, counts and List update without a reload.
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["asset-facets"] });
      qc.invalidateQueries({ queryKey: ["asset", id] });
      setClassificationChoice(null);
      setClassificationMessage("Shelf life saved.");
      setClassificationError(null);
    },
    onError: (caught: unknown) => {
      const text = caught instanceof Error ? caught.message : String(caught);
      setClassificationError(text);
      setClassificationMessage(null);
      if (/changed|409/i.test(text)) {
        qc.invalidateQueries({ queryKey: ["asset", id] });
        setClassificationChoice(null);
      }
    },
  });

  const patchMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiPatch(`/v1/assets/${id}`, payload, { household_id: householdId }, { "If-Match": String(asset?.version ?? 1) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset", id] });
      setEditing(false);
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
  });

  const putBackMut = useMutation({
    mutationFn: () => putBack(asset?.id ?? "", householdId),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["assets"] });
      setGoneMessage(`“${updated.display_name || "Item"}” is back in your catalog.`);
      setGoneError(null);
    },
    onError: (e: unknown) => {
      setGoneError(e instanceof Error ? e.message : String(e));
      setGoneMessage(null);
    },
  });

  const decMut = useMutation({
    mutationFn: () => decrementQuantity(asset?.id ?? "", householdId),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["assets"] });
      setQtyError(null);
      setQtyMessage(updated.quantity != null ? `Now ${updated.quantity} left.` : "Quantity changed.");
    },
    onError: (e: unknown) => {
      setQtyError(e instanceof Error ? e.message : String(e));
      setQtyMessage(null);
    },
  });

  const incMut = useMutation({
    mutationFn: () => incrementQuantity(asset?.id ?? "", householdId),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["assets"] });
      setQtyError(null);
      setQtyMessage(updated.quantity != null ? `Now ${updated.quantity} left.` : "Quantity changed.");
    },
    onError: (e: unknown) => {
      setQtyError(e instanceof Error ? e.message : String(e));
      setQtyMessage(null);
    },
  });

  const attachMut = useMutation({
    mutationFn: async () => {
      if (!attachFiles?.length || !id) throw new Error("No files selected");
      const ids: string[] = [];
      for (const f of Array.from(attachFiles)) {
        const ev = await uploadEvidence(householdId, f);
        ids.push(ev.id);
      }
      return apiPost(`/v1/assets/${id}/evidence`, { evidence_ids: ids }, { household_id: householdId });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["item-packs"] });
      setAttachFiles(null);
      (document.getElementById("attach-input") as HTMLInputElement | null)?.value &&
        ((document.getElementById("attach-input") as HTMLInputElement).value = "");
    },
    onError: (e: unknown) => setError(e instanceof Error ? e.message : String(e)),
  });

  // SG-352 G3: the paid Enrich action is off this page — no enrichMut, no request.

  // SG-351 G3: one pack's gone reason — Used up on the row, Thrown away /
  // Given away inside the editor, all marking that pack id only. The notice
  // names the reason; Undo restores that pack only.
  const packGoneMut = useMutation({
    mutationFn: (vars: { packId: string; name: string; reason: GoneReason }) => markGone(vars.packId, householdId, vars.reason),
    onSuccess: (_updated, vars) => {
      setGoneIds((prev) => (prev.includes(vars.packId) ? prev : [...prev, vars.packId]));
      setNotice({ name: vars.name, assetId: vars.packId, reason: vars.reason });
      qc.invalidateQueries({ queryKey: ["item-packs"] });
      qc.invalidateQueries({ queryKey: ["assets"] });
    },
  });

  // SG-336: Undo restores that pack only — no other pack's date, amount or
  // status changes.
  const packUndoMut = useMutation({
    mutationFn: (packId: string) => putBack(packId, householdId),
    onSuccess: (_updated, packId) => {
      setGoneIds((prev) => prev.filter((item) => item !== packId));
      setNotice((current) => (current?.assetId === packId ? null : current));
      qc.invalidateQueries({ queryKey: ["item-packs"] });
      qc.invalidateQueries({ queryKey: ["assets"] });
    },
  });

  // SG-336: Add another pack — the same create call the capture form's
  // "Add another pack" uses (AssetForm.tsx "Add another pack" button):
  // display_name + asset_type with an Idempotency-Key, no date, no photo.
  // The opened item's places ride along through the existing assign-location
  // call, one per assigned location. The new row opens with Edit so the date
  // can be typed.
  // SG-338 G2: the new pack also copies the opened item's shelf-life category
  // through the existing classification write, when the opened item has one.
  const addPackMut = useMutation({
    mutationFn: async () => {
      if (!asset) throw new Error("No item loaded");
      const created = await apiPost<{ id: string }>(
        "/v1/assets",
        { display_name: nameKey, asset_type: asset.asset_type },
        { household_id: householdId },
        { "Idempotency-Key": crypto.randomUUID() }
      );
      for (const loc of asset.locations ?? []) {
        try {
          await assignAssetLocation(created.id, loc.id, householdId);
        } catch {
          // The pack stays; a place that will not assign is reported below.
          setAddError(`Kept the new pack, but a place would not assign.`);
        }
      }
      const openedEntry = latestActiveAssertion(
        asset.assertions || [],
        "plugin:expiry-tracker/classification"
      );
      const openedValue = valueRecord(openedEntry?.value);
      const openedCategory =
        typeof openedValue?.category === "string" ? openedValue.category : "";
      if (openedCategory) {
        try {
          await classifyAsset(created.id, householdId, openedCategory);
        } catch {
          setAddError(`Kept the new pack, but its shelf life would not copy.`);
        }
      }
      return created;
    },
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["item-packs"] });
      qc.invalidateQueries({ queryKey: ["assets"] });
      setEditingPackId(created.id);
      if (!addError) setAddError(null);
    },
    onError: (e: unknown) => setAddError(e instanceof Error ? e.message : String(e)),
  });

  async function attachLeftFiles(files: FileList | null) {
    if (!files?.length || !id) return;
    setLeftAttaching(true);
    setError(null);
    try {
      const ids: string[] = [];
      for (const f of Array.from(files)) {
        const ev = await uploadEvidence(householdId, f);
        ids.push(ev.id);
      }
      await apiPost(`/v1/assets/${id}/evidence`, { evidence_ids: ids }, { household_id: householdId });
      qc.invalidateQueries({ queryKey: ["asset", id] });
      qc.invalidateQueries({ queryKey: ["item-packs"] });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLeftAttaching(false);
    }
  }

  if (isLoading) return <div style={{ padding: 24 }}>Loading...</div>;
  if (!asset) return <div style={{ padding: 24 }}>Asset not found — <Link to="/">back to catalog</Link></div>;

  const evidence = (asset as unknown as { evidence: { id: string; storage_key: string; sha256: string; original_filename: string }[] }).evidence || [];
  const audits = (asset as unknown as { audit_events: { id: string; action: string; actor: string; timestamp: string; before: unknown; after: unknown }[] }).audit_events || [];
  // SG-318 W6: "noname" (an evidence-file stem from the backend) reads as no name.
  const rawDisplay = (asset.display_name ?? "").trim();
  const displayName = !rawDisplay || rawDisplay.toLowerCase() === "noname" ? UNTITLED_ASSET_NAME : asset.display_name as string;
  const goneFromPayload = goneReasonLabel(asset.gone_reason);
  const goneFromAssertion = (() => {
    const entry = latestActiveAssertion(assertions, "gone.reason");
    if (!entry) return null;
    const value = valueRecord(entry.value);
    const raw = value ? value["reason"] : entry.value;
    return goneReasonLabel(typeof raw === "string" ? raw : null);
  })();
  const goneLabel = goneFromPayload ?? goneFromAssertion;
  const isGone = asset.status === "ARCHIVED" || goneLabel !== null;
  const counted = isCountedUnit(asset.unit);
  const qtyValue = asset.quantity ?? null;
  // SG-351 G4: unknown is not zero — None left only when the count is known and ≤ 0.
  const noneLeft = !isGone && counted && qtyValue !== null && qtyValue <= 0;
  // SG-371 G4: the Details repeat check reads the same effective kind as Kind of item.
  const effectiveKindEarly = (asset as Asset & { kind?: string }).kind ?? asset.asset_type;
  const detailVisible = visibleDetailAssertions(assertions, labelAssetType(effectiveKindEarly));
  const detailQtyRow = detailVisible.find((item) => plainFieldLabel(item.field_path) === "Amount") ?? null;
  const detailUnitRow = detailVisible.find((item) => plainFieldLabel(item.field_path) === "Unit") ?? null;
  const detailCombined =
    detailQtyRow && detailUnitRow
      ? detailAmountText(
          plainDetailValue(detailQtyRow.field_path, detailQtyRow.value),
          plainDetailValue(detailUnitRow.field_path, detailUnitRow.value)
        )
      : null;
  const saveClassification = () => {
    if (!effectiveCategory || classifyMut.isPending) return;
    if (
      effectiveCategory === "non_perishable" &&
      hasActiveDate &&
      !window.confirm("This will clear the active date; the old value stays in the audit.")
    ) {
      return;
    }
    classifyMut.mutate(effectiveCategory);
  };

  // SG-336: the heading facts. Kind from the effective kind (SG-371 G4: the
  // Pantry kind where one was saved, else the older field, else Uncategorized),
  // Where from the assigned places, Brand from the current brand assertion.
  // SG-371 G4: Kind of item shows labelAssetType(detail.kind) (Uncategorized
  // for unknown); the Shelf-life-repeat check below compares against the same value.
  const effectiveKindForLabel =
    (asset as Asset & { kind?: string }).kind ?? asset.asset_type;
  const kindLabel = labelAssetType(effectiveKindForLabel);
  const whereLabel = (asset.locations ?? []).map((l) => l.name).filter(Boolean).join(", ") || null;
  const brandAssertion =
    assertions
      .filter(
        (item) =>
          (item.field_path === "brand" || item.field_path.endsWith("/brand")) &&
          (item.review_state ?? "").toLowerCase() !== "superseded" &&
          (item.review_state ?? "").toLowerCase() !== "rejected"
      )
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""))[0] ?? null;
  const brandLabel = brandAssertion
    ? plainDetailValue(brandAssertion.field_path, brandAssertion.value)
    : "—";
  const mutedParts = [
    kindLabel,
    whereLabel,
    `${liveRows.length} pack${liveRows.length === 1 ? "" : "s"}`,
  ].filter((part): part is string => !!part);

  // SG-336: the tile photo — the opened item's photo, else the first pack in
  // the list that has one.
  const openedPhoto = evidence[0] ?? null;
  const fallbackPhoto =
    openedPhoto ??
    liveRows.map((row) => evidenceOf(row.detail)[0]).find(Boolean) ??
    null;

  const openEditor = (row: PackRow) => {
    setEditingPackId((current) => (current === row.pack.id ? null : row.pack.id));
  };

  return (
    <PageContainer className="text-foreground">
      <Link to={`/?household_id=${householdId}`} className="text-link focus-ring" style={{ fontSize: 13 }}>‹ Your things</Link>
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 8, alignItems: "flex-start" }}>
        <div style={{ flex: "0 1 520px", width: "100%", maxWidth: 520, minWidth: 0 }}>
          <div
            data-testid="item-photo"
            style={{
              aspectRatio: "1 / 1",
              width: "100%",
              backgroundColor: "hsl(var(--tile))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
              borderRadius: 0,
            }}
          >
            {fallbackPhoto ? (
              <img
                src={thumbUrl(fallbackPhoto.id, householdId)}
                alt={fallbackPhoto.original_filename ? `Photo of ${displayName}` : `Photo of ${displayName}`}
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            ) : (
              <Package aria-hidden="true" size={48} className="text-muted-foreground" />
            )}
          </div>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
            {fallbackPhoto && (
              <a
                href={fileUrl(fallbackPhoto.id, householdId)}
                target="_blank"
                rel="noreferrer"
                className="text-link focus-ring"
                style={{ fontSize: 13 }}
              >
                Open full size
              </a>
            )}
            <label className="text-link focus-ring" style={{ fontSize: 13, cursor: "pointer", display: "inline-flex", alignItems: "center", minHeight: 44 }}>
              {leftAttaching ? "Attaching…" : "Attach a photo"}
              <input
                type="file"
                multiple
                accept="image/*,.pdf"
                disabled={leftAttaching}
                onChange={(e) => void attachLeftFiles(e.target.files)}
                style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
              />
            </label>
          </div>
        </div>
        <div style={{ flex: "1 1 320px", minWidth: 0 }}>
          <h1 className="text-foreground" style={{ fontSize: 44, fontWeight: 600, margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>{displayName}</h1>
          <div data-testid="packs-muted" style={{ marginTop: 4, marginBottom: 13, fontSize: 13, color: "hsl(var(--ink-muted))" }}>
            {mutedParts.join(" · ")}
          </div>
          {carriedNotice ? (
            <div role="status" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{carriedNotice}</div>
          ) : null}

          <section aria-label="Packs">
            {packsQuery.isLoading && (
              <div className="text-muted-foreground" style={{ fontSize: 13 }}>Loading packs…</div>
            )}
            {packsQuery.isError && (
              <div role="alert" className="text-danger" style={{ fontSize: 13 }}>
                The packs would not load.
              </div>
            )}
            {!packsQuery.isLoading && liveRows.map((row) => {
              const detail = row.detail;
              const expiry = (detail ? expiryDateFrom(detail.assertions) : null) ?? row.pack.expiry;
              const line = packDateLine(expiry);
              const qtyText = detail?.quantity != null ? String(detail.quantity) : "—";
              const unitText = (detail?.unit ?? "").trim() || "—";
              const amount = detailAmountText(qtyText, unitText);
              const added = detail ? formatUseByDayMonth(detail.created_at) : "";
              const amountParts = [
                amount === "—" ? null : amount,
                added ? `added ${added}` : null,
              ].filter((part): part is string => !!part);
              const isEditing = editingPackId === row.pack.id;
              return (
                <div
                  key={row.pack.id}
                  data-testid={`pack-row-${row.pack.id}`}
                  style={{ padding: "12px 0", borderTop: "1px solid hsl(var(--line))" }}
                >
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                    <div
                      data-testid="pack-date"
                      className={line.past ? "bg-past text-past" : "text-foreground"}
                      style={{
                        fontWeight: 700,
                        fontSize: 15,
                        ...(line.past ? { padding: "2px 8px", borderRadius: 0 } : null),
                      }}
                    >
                      {line.text}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => openEditor(row)}
                        className={`${THEMED_CONTROL_CLASS} focus-ring`}
                        style={{ ...CONTROL_STYLE, cursor: "pointer", minHeight: 44 }}
                        aria-expanded={isEditing}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          packGoneMut.mutate({ packId: row.pack.id, name: (detail?.display_name ?? row.pack.name) as string, reason: "used_up" })
                        }
                        disabled={packGoneMut.isPending}
                        className={`${THEMED_CONTROL_CLASS} focus-ring`}
                        style={{ ...CONTROL_STYLE, cursor: "pointer", minHeight: 44 }}
                      >
                        Used up
                      </button>
                    </div>
                  </div>
                  {amountParts.length > 0 && (
                    <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 4 }}>
                      {amountParts.join(" · ")}
                    </div>
                  )}
                  {isEditing && detail && (
                    <PackEditor
                      detail={detail}
                      householdId={householdId}
                      taxonomy={taxonomy}
                      onGone={(reason) =>
                        packGoneMut.mutate({
                          packId: detail.id,
                          name: (detail.display_name ?? row.pack.name) as string,
                          reason,
                        })
                      }
                    />
                  )}
                </div>
              );
            })}
            {!packsQuery.isLoading && !packsQuery.isError && liveRows.length === 0 && (
              <div style={{ padding: "12px 0", borderTop: "1px solid hsl(var(--line))", fontSize: 13 }}>
                No live packs left for {displayName}.{" "}
                <Link to={`/?household_id=${householdId}`} className="text-link focus-ring">
                  Back to Your things
                </Link>
              </div>
            )}
          </section>

          {notice && (
            <div
              data-testid="pack-notice"
              role="status"
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 6,
                padding: "12px 0",
                fontSize: 13,
                color: "hsl(var(--ink))",
              }}
            >
              <span>{notice.name} {(goneReasonLabel(notice.reason)?.toLowerCase() ?? "used up")} · </span>
              <button
                type="button"
                onClick={() => packUndoMut.mutate(notice.assetId)}
                disabled={packUndoMut.isPending}
                className={`${THEMED_CONTROL_CLASS} focus-ring`}
                style={{ ...CONTROL_STYLE, minHeight: 44, cursor: "pointer" }}
              >
                {packUndoMut.isPending ? "…" : "Undo"}
              </button>
            </div>
          )}

          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => addPackMut.mutate()}
              disabled={addPackMut.isPending}
              className="bg-primary text-primary-foreground focus-ring"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 12px",
                borderRadius: 0,
                border: "none",
                cursor: "pointer",
                minHeight: 44,
              }}
            >
              <Plus size={16} aria-hidden="true" /> {addPackMut.isPending ? "Adding…" : "Add another pack"}
            </button>
            {addError && (
              <div role="alert" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{addError}</div>
            )}
          </div>

          <dl style={{ marginTop: 16, fontSize: 13, display: "grid", gap: 4 }}>
            {kindLabel && (
              <div style={{ display: "flex", gap: 8 }}>
                <dt className="text-muted-foreground">Kind of item</dt>
                <dd style={{ margin: 0 }}>{kindLabel}</dd>
              </div>
            )}
            {whereLabel && (
              <div style={{ display: "flex", gap: 8 }}>
                <dt className="text-muted-foreground">Where</dt>
                <dd style={{ margin: 0 }}>{whereLabel}</dd>
              </div>
            )}
            {brandLabel !== "—" && (
              <div style={{ display: "flex", gap: 8 }}>
                <dt className="text-muted-foreground">Brand</dt>
                <dd style={{ margin: 0 }}>{brandLabel}</dd>
              </div>
            )}
          </dl>

          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              onClick={() => setHistoryOpen((v) => !v)}
              aria-expanded={historyOpen}
              className="text-link focus-ring"
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4, minHeight: 44 }}
            >
              History ({audits.length} change{audits.length === 1 ? "" : "s"})
              <ChevronDown size={16} aria-hidden="true" style={{ transform: historyOpen ? "rotate(180deg)" : undefined }} />
            </button>
            {historyOpen && (
              <div style={{ marginTop: 8 }}>
                {audits.length === 0 ? (
                  <div style={{ fontSize: 13, color: "hsl(var(--ink-muted))" }}>No history</div>
                ) : (
                  <ul style={{ fontSize: 13, paddingLeft: 18, margin: 0 }}>
                    {audits.map((e) => (
                      <li key={e.id} style={{ marginBottom: 4 }}>
                        {plainActionLabel(e.action)} — {formatJobDate(e.timestamp) || "—"}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              className="text-link focus-ring"
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", fontSize: 13, display: "inline-flex", alignItems: "center", gap: 4, minHeight: 44 }}
            >
              More about this item
              <ChevronDown size={16} aria-hidden="true" style={{ transform: moreOpen ? "rotate(180deg)" : undefined }} />
            </button>
            {moreOpen && (
              <div style={{ marginTop: 8 }}>
                <section style={{ marginBottom: 16 }}>
                  <h3>Shelf life</h3>
                  {activeCategories.length === 0 ? (
                    <div className="text-muted-foreground" style={{ fontSize: 13 }}>
                      No shelf life options are available.
                    </div>
                  ) : (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <select
                        aria-label="Shelf life"
                        value={effectiveCategory}
                        onChange={(event) => setClassificationChoice(event.target.value)}
                        className="bg-background text-foreground border-border focus-ring"
                        style={{ padding: 6, borderRadius: 0, borderStyle: "solid", borderWidth: 1, fontSize: 13, maxWidth: "100%", minHeight: 44 }}
                      >
                        {effectiveCategory === "" && <option value="">Select a shelf life…</option>}
                        {activeCategories.map((category) => (
                          <option key={category.id} value={category.id}>{category.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={saveClassification}
                        disabled={!effectiveCategory || classifyMut.isPending}
                        className="bg-primary text-primary-foreground focus-ring"
                        style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer", minHeight: 44 }}
                      >
                        {classifyMut.isPending ? "Saving…" : "Save shelf life"}
                      </button>
                    </div>
                  )}
                  {!classificationAssertion && suggestedName && (
                    <div role="status" className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      The AI suggests {suggestedName}. Confirm below, or pick another shelf life.
                    </div>
                  )}
                  {!classificationAssertion && !suggestedName && proposedText && (
                    <div role="status" className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      The AI suggested “{proposedText}”, which matches no shelf life — pick the closest one below.
                    </div>
                  )}
                  {!classificationAssertion && (
                    <div role="status" className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      Choose a shelf life, then add a date if it has one.
                    </div>
                  )}
                  {effectiveCategory === "documents_other" && (
                    <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      Documents/other: renewal or validity dates. Keepsakes, letters and photos belong under Non-perishable.
                    </div>
                  )}
                  {effectiveCategory === "non_perishable" && (
                    <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      No date; no expiry reminder.
                    </div>
                  )}
                  {classificationMessage && (
                    <div role="status" className="text-success" style={{ fontSize: 13, marginTop: 6 }}>{classificationMessage}</div>
                  )}
                  {classificationError && (
                    <div role="alert" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{classificationError}</div>
                  )}
                </section>

                <section aria-label="Amount left" style={{ marginBottom: 16 }}>
                  <h3>Amount left</h3>
                  {counted ? (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        aria-label="Take off 1"
                        onClick={() => decMut.mutate()}
                        disabled={decMut.isPending || isGone || (qtyValue !== null && qtyValue <= 0)}
                        className={THEMED_CONTROL_CLASS}
                        style={{ ...CONTROL_STYLE, minHeight: 44, opacity: decMut.isPending || isGone || (qtyValue !== null && qtyValue <= 0) ? 0.5 : 1 }}
                      >
                        {decMut.isPending ? "…" : "−1"}
                      </button>
                      <span className="text-foreground" style={{ fontSize: 13 }}>
                        {quantityLeftText(qtyValue, asset.unit, counted)}
                      </span>
                      <button
                        type="button"
                        aria-label="Put 1 back on the count"
                        onClick={() => incMut.mutate()}
                        disabled={incMut.isPending || isGone}
                        className={THEMED_CONTROL_CLASS}
                        style={{ ...CONTROL_STYLE, minHeight: 44, opacity: incMut.isPending || isGone ? 0.5 : 1 }}
                      >
                        {incMut.isPending ? "…" : "+1"}
                      </button>
                    </div>
                  ) : (
                    <div className="text-muted-foreground" style={{ fontSize: 13 }}>
                      {quantityLeftText(qtyValue, asset.unit, counted)} — change the amount with Edit above.
                    </div>
                  )}
                  {noneLeft && (
                    <div role="status" className="text-muted-foreground" style={{ fontSize: 13, marginTop: 6 }}>
                      None left — mark it gone below.
                    </div>
                  )}
                  {qtyMessage && (
                    <div role="status" className="text-success" style={{ fontSize: 13, marginTop: 6 }}>{qtyMessage}</div>
                  )}
                  {qtyError && (
                    <div role="alert" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{qtyError}</div>
                  )}
                </section>

                <section style={{ marginBottom: 16 }}>
                  {/* SG-364 G5: the lone Use it up heading is gone (SG-351
                      removed its buttons, not its heading); only the gone
                      Put back stays here. Edit name and amount keeps its own
                      section below. */}
                  {isGone ? (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <span role="status" className="text-muted-foreground" style={{ fontSize: 13 }}>
                        Gone{goneLabel ? ` — ${goneLabel.toLowerCase()}` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => putBackMut.mutate()}
                        disabled={putBackMut.isPending}
                        className="bg-primary text-primary-foreground focus-ring"
                        style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer", minHeight: 44 }}
                      >
                        {putBackMut.isPending ? "Putting back…" : "Put back"}
                      </button>
                    </div>
                  ) : null}
                  {goneMessage && (
                    <div role="status" className="text-success" style={{ fontSize: 13, marginTop: 6 }}>{goneMessage}</div>
                  )}
                  {goneError && (
                    <div role="alert" className="text-danger" style={{ fontSize: 13, marginTop: 6 }}>{goneError}</div>
                  )}
                </section>

                <LocationsSection asset={asset} householdId={householdId} />

                <RelationsSection asset={asset} householdId={householdId} />

                <section style={{ marginBottom: 16 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setEditName(asset.display_name ?? "");
                      setEditQuantity(asset.quantity != null ? String(asset.quantity) : "");
                      setEditUnit(asset.unit ?? "");
                      setEditCondition(asset.condition ?? "");
                      setEditing((v) => !v);
                    }}
                    className={`${THEMED_CONTROL_CLASS} focus-ring`}
                    style={{ ...CONTROL_STYLE, cursor: "pointer", minHeight: 44 }}
                    aria-expanded={editing}
                  >
                    {editing ? "Cancel" : "Edit name and amount"}
                  </button>
                  {editing && (
                    <div style={{ borderRadius: 0, padding: 12, marginTop: 8, marginBottom: 16, borderStyle: "solid", borderWidth: 1, borderColor: "hsl(var(--line))", backgroundColor: "hsl(var(--paper))" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, alignItems: "center" }}>
                        <label htmlFor="edit-display-name" style={{ fontSize: 13 }}>Display name</label>
                        <input id="edit-display-name" value={editName} onChange={(e) => setEditName(e.target.value)} className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }} />
                        <label htmlFor="edit-quantity" style={{ fontSize: 13 }}>Quantity</label>
                        <input id="edit-quantity" type="number" value={editQuantity} onChange={(e) => setEditQuantity(e.target.value)} className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }} />
                        <label htmlFor="edit-unit" style={{ fontSize: 13 }}>Unit</label>
                        <input id="edit-unit" value={editUnit} onChange={(e) => setEditUnit(e.target.value)} className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }} />
                        <label htmlFor="edit-condition" style={{ fontSize: 13 }}>Condition</label>
                        <input id="edit-condition" value={editCondition} onChange={(e) => setEditCondition(e.target.value)} className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderRadius: 0, borderStyle: "solid", borderWidth: 1, minHeight: 44 }} />
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10 }}>
                        <button
                          onClick={() => {
                            const payload: Record<string, unknown> = { display_name: editName.trim() };
                            if (editQuantity.trim() !== "") payload.quantity = Number(editQuantity);
                            if (editUnit.trim() !== "") payload.unit = editUnit.trim();
                            if (editCondition.trim() !== "") payload.condition = editCondition.trim();
                            patchMut.mutate(payload);
                          }}
                          disabled={patchMut.isPending || !editName.trim()}
                          className="bg-primary text-primary-foreground focus-ring"
                          style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer", minHeight: 44 }}
                        >
                          {patchMut.isPending ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* SG-352 G3: the paid Enrich action is off this page — no button, no alternates. */}

                {error && <div className="text-danger" style={{ fontSize: 13, marginBottom: 12 }}>{error}</div>}

                {hasWindows && hasActiveDate && expiryAssertion?.review_state === "accepted" && (
                  <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 8 }}>
                    The date is kept when the category changes; check it still applies.
                  </div>
                )}

                <h3 className="detail-heading">Evidence</h3>
                <EvidenceGallery evidence={evidence} householdId={householdId} />
                <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <label htmlFor="attach-input" className={`${THEMED_CONTROL_CLASS} focus-ring`} style={{ ...CONTROL_STYLE, minHeight: 44, display: "inline-flex", alignItems: "center", cursor: "pointer" }}>
                    Choose files
                    <input id="attach-input" aria-label="Choose files" type="file" multiple accept="image/*,.pdf" onChange={(e) => setAttachFiles(e.target.files ? Array.from(e.target.files) : [])} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }} />
                  </label>
                  {attachFiles && attachFiles.length > 0 && (
                    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 4, width: "100%" }}>
                      {attachFiles.map((f, idx) => (
                        <li key={`${(f as File).name}-${idx}`} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
                          <span>{(f as File).name}</span>
                          <button type="button" aria-label={`Remove ${(f as File).name}`} onClick={() => { setAttachFiles((prev) => (prev ?? []).filter((_, i) => i !== idx)); const el = document.getElementById("attach-input") as HTMLInputElement | null; if (el) el.value = ""; }} className={`${THEMED_CONTROL_CLASS} focus-ring`} style={{ ...CONTROL_STYLE, minHeight: 44, cursor: "pointer" }}>
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {attachFiles && attachFiles.length > 0 && (
                    <button type="button" onClick={() => attachMut.mutate()} disabled={attachMut.isPending} className="bg-primary text-primary-foreground focus-ring" style={{ padding: "6px 12px", borderRadius: 0, border: "none", cursor: "pointer", minHeight: 44 }}>
                      {attachMut.isPending ? "Attaching..." : "Attach"}
                    </button>
                  )}
                </div>

                <h3 className="detail-heading">Details</h3>
                {(() => {
                  const baseRows = detailVisible
                    .filter((a) => {
                      if (plainFieldLabel(a.field_path) !== "Unit") return true;
                      return detailCombined === null;
                    })
                    .map((a) => {
                      const label = plainFieldLabel(a.field_path);
                      const value =
                        label === "Amount" && detailCombined !== null && detailQtyRow && a.id === detailQtyRow.id
                          ? detailCombined
                          : plainDetailValue(a.field_path, a.value);
                      return { a, label, value };
                    })
                    .filter(({ value }) => value !== "—" && String(value ?? "").trim() !== "");
                  // SG-381 G1: where a Kind of item statement exists, Details
                  // shows the effective kind (labelAssetType(detail.kind), the
                  // same value as the Kind of item line above) exactly once,
                  // never the older asset_type value when a Pantry kind is
                  // saved. Where no Kind statement exists, no line is added.
                  // Shapes without a served `kind` (old tests) keep their
                  // statement value so those keeps still hold.
                  const servedKind = (asset as Asset & { kind?: unknown }).kind;
                  const hasServedKind = typeof servedKind === "string" && servedKind !== "";
                  let rows = baseRows;
                  if (hasServedKind && baseRows.some((r) => r.label === "Kind of item")) {
                    let kept = false;
                    rows = [];
                    for (const r of baseRows) {
                      if (r.label !== "Kind of item") {
                        rows.push(r);
                        continue;
                      }
                      if (!kept) {
                        rows.push({ ...r, value: kindLabel });
                        kept = true;
                      }
                    }
                  }
                  if (assertions.length === 0 || rows.length === 0) {
                    return <div style={{ fontSize: 13, color: "hsl(var(--ink-muted))" }}>No details</div>;
                  }
                  return (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {rows.map(({ a, label, value }) => (
                        <div key={a.id}>
                          <div style={{ fontSize: 13 }}>{label}: {value}</div>
                          <div className="text-muted-foreground" style={{ fontSize: 13, marginTop: 2, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                            {a.source_type !== "user" ? <span>{plainSourceLabel(a.source_type)}</span> : null}
                            {/* SG-365 G3 (I49 remainder): a user-entered, kept line says nothing about its source or state. */}
                            {!(a.source_type === "user" && String(a.review_state ?? "").toLowerCase() === "accepted") ? (
                              <ProvenanceBadge state={a.review_state} />
                            ) : null}
                            {a.confidence != null ? <span>Confidence {String(a.confidence)}</span> : null}
                            {a.source_evidence_ids?.length ? <span>{a.source_evidence_ids.length} attached</span> : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

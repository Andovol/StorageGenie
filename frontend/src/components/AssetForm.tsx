import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { apiGet, apiPost, classifyAsset, enterManualExpiry, uploadEvidence } from "../api/client";
import { formatUseByDate } from "../lib/labels";
import { findSameNamePacks } from "../lib/sameNamePacks";
import type { SamePack } from "../lib/sameNamePacks";
import { CONTROL_STYLE, THEMED_CONTROL_CLASS } from "./shell/CatalogToolbar";
import { SERVER_CAP_LABEL } from "./shell/AssetImportModal";

type Props = {
  householdId: string;
  onCreated: (id: string, notice?: string) => void;
};

// SG-347 G3: the plain follow-up outcomes. Never a raw server message.
export const SG347_KIND_NOTICE = "Item added; its kind did not save — set it below";
export const SG347_DATE_NOTICE = "Item added; its date did not save — set it below";

type KindOption = { id: string; name: string; notification: string };

type PreviewFile = { file: File; shaPreview: string | null };

/**
 * SG-105 G2: the real `<input type="file">` stays in the DOM (and stays
 * focusable/announced), but is visually hidden behind its label so no native
 * white picker button leaks through the dark theme.
 */
const VISUALLY_HIDDEN: React.CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  borderWidth: 0,
};

async function sha256Hex(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const hash = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function AssetForm({ householdId, onCreated }: Props) {
  // SG-371 G6: best-effort invalidation (old isolated tests render without a
  // provider; the live form always has one).
  let qc: ReturnType<typeof useQueryClient> | null = null;
  try {
    qc = useQueryClient();
  } catch {
    qc = null;
  }
  const [displayName, setDisplayName] = useState("");
  // SG-347 G2: the chosen expiry-tracker category id ("" = Choose a kind).
  // The create payload keeps sending `asset_type: "unknown"` (no mapping).
  const [category, setCategory] = useState("");
  const [useBy, setUseBy] = useState("");
  const [kindOptions, setKindOptions] = useState<KindOption[]>([]);
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [condition, setCondition] = useState("");
  const [previewFiles, setPreviewFiles] = useState<PreviewFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [samePacks, setSamePacks] = useState<SamePack[] | null>(null);
  const offerRef = useRef<HTMLDivElement | null>(null);
  // SG-347 G3: one Idempotency-Key per form draft, made once and reused on
  // every retry of the create, so a retry never makes a second item.
  const idempotencyKeyRef = useRef<string | null>(null);
  if (idempotencyKeyRef.current === null) {
    idempotencyKeyRef.current = crypto.randomUUID();
  }

  // SG-347 G2: kind options come from the served taxonomy
  // (GET /v1/taxonomy, expiry-tracker plugin, active categories only), never
  // the hardcoded core asset_type list. A failed read leaves one option.
  useEffect(() => {
    let cancelled = false;
    async function loadKinds() {
      try {
        const body = await apiGet<{
          plugins: {
            plugin_id: string;
            categories: { id: string; name: string; active: boolean; notification: string }[];
          }[];
        }>("/v1/taxonomy");
        if (cancelled) return;
        const plugin = body?.plugins?.find((entry) => entry.plugin_id === "expiry-tracker");
        setKindOptions(
          (plugin?.categories ?? [])
            .filter((entry) => entry.active)
            .map((entry) => ({
              id: entry.id,
              name: entry.name,
              notification: entry.notification ?? "none",
            }))
        );
      } catch {
        if (!cancelled) setKindOptions([]);
      }
    }
    void loadKinds();
    return () => {
      cancelled = true;
    };
  }, []);

  // SG-347 G3: the taxonomy exposes no `has_expiry` field — the date-capable
  // signal is `notification !== "none"` (Non-perishable carries "none").
  const selectedKind = kindOptions.find((entry) => entry.id === category) ?? null;
  const kindHasDates = selectedKind !== null && selectedKind.notification !== "none";

  // SG-347 G5: the same-name offer is a decision at the button — focus moves
  // to it when it appears, the draft stays as typed.
  useEffect(() => {
    if (samePacks && samePacks.length > 0) {
      offerRef.current?.focus();
    }
  }, [samePacks]);

  const addFiles = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    const withSha: PreviewFile[] = await Promise.all(
      arr.map(async (f) => {
        try {
          const sha = await sha256Hex(f);
          return { file: f, shaPreview: sha.slice(0, 16) + "…" };
        } catch {
          return { file: f, shaPreview: null };
        }
      })
    );
    setPreviewFiles((prev) => [...prev, ...withSha]);
  }, []);

  const onDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      if (e.dataTransfer.files?.length) await addFiles(e.dataTransfer.files);
    },
    [addFiles]
  );

  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const files = e.clipboardData?.files;
      if (files && files.length) {
        e.preventDefault();
        await addFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [addFiles]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim() && previewFiles.length === 0) {
      setError("Add a photo or a display name");
      return;
    }
    if (!householdId) {
      setError("Household not selected");
      return;
    }
    // SG-347 G3: validate before creating — a date without a kind that keeps
    // dates is refused on the form, and nothing is created.
    if (useBy && (!category || !kindHasDates)) {
      setError("Choose a kind that keeps dates before adding a date");
      return;
    }
    // SG-347 G5: while the same-name offer is open, a second press of
    // Add to catalog only refocuses the offer — no repeat lookup, no create.
    if (samePacks && samePacks.length > 0) {
      offerRef.current?.focus();
      return;
    }
    // SG-304 G1: a live item with the same name is offered before anything is
    // uploaded or created. A failed lookup never blocks the create (today's path).
    const typedName = displayName.trim();
    if (typedName) {
      setSubmitting(true);
      setError(null);
      let matches: SamePack[] = [];
      try {
        matches = await findSameNamePacks(householdId, typedName);
      } catch {
        matches = [];
      }
      setSubmitting(false);
      if (matches.length > 0) {
        setSamePacks(matches);
        return;
      }
    }
    await createItem();
  }

  async function createItem() {
    if (!householdId) return;
    setSamePacks(null);
    setSubmitting(true);
    setError(null);
    try {
      const evidenceIds: string[] = [];
      for (const pf of previewFiles) {
        const ev = await uploadEvidence(householdId, pf.file);
        evidenceIds.push(ev.id);
      }
      const payload: Record<string, unknown> = {
        asset_type: "unknown",
      };
      const trimmedName = displayName.trim();
      if (trimmedName) payload.display_name = trimmedName;
      if (quantity !== "") {
        const q = Number(quantity);
        if (!Number.isNaN(q)) payload.quantity = q;
      }
      if (unit.trim()) payload.unit = unit.trim();
      if (condition.trim()) payload.condition = condition.trim();
      if (evidenceIds.length) payload.evidence_ids = evidenceIds;

      const asset = await apiPost<{ id: string }>(
        "/v1/assets",
        payload,
        { household_id: householdId },
        { "Idempotency-Key": idempotencyKeyRef.current ?? "" }
      );
      // SG-347 G3: create, then classify, then the date — in that order, the
      // date only if given. A blank date is never sent as a clear. Both
      // follow-ups carry no If-Match: each handler takes it as optional
      // (`backend/app/api/v1/plugins.py:~135` and `:189`, `_require_if_match`
      // only checks a header that is present), and a fresh item has no active
      // assertion to match. If a later call fails the item still exists: go
      // to its page with one plain message, never the raw server text.
      if (category) {
        try {
          await classifyAsset(asset.id, householdId, category);
          // SG-371 G6: tabs, counts and List update without a reload.
          qc?.invalidateQueries({ queryKey: ["assets"] });
          qc?.invalidateQueries({ queryKey: ["asset-facets"] });
          qc?.invalidateQueries({ queryKey: ["asset", asset.id] });
        } catch {
          onCreated(asset.id, SG347_KIND_NOTICE);
          return;
        }
        if (useBy && kindHasDates) {
          try {
            await enterManualExpiry(asset.id, householdId, {
              expiry_date: useBy,
              date_type: category === "documents_other" ? "valid_until" : "expiry_date",
              source_evidence_ids: evidenceIds,
            });
          } catch {
            onCreated(asset.id, SG347_DATE_NOTICE);
            return;
          }
        }
      }
      onCreated(asset.id, undefined);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span>Display name (optional)</span>
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          className="bg-background text-foreground border-border focus-ring"
          style={{ width: "100%", padding: 8, borderStyle: "solid", borderWidth: 1, borderRadius: 0 }}
          placeholder="e.g. Hammer"
        />
        <span className="text-muted-foreground" style={{ fontSize: 13 }}>Leave it blank and we use the photo's file name</span>
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span>Kind of item</span>
        <select className={THEMED_CONTROL_CLASS} value={category} onChange={(e) => setCategory(e.target.value)} style={{ ...CONTROL_STYLE, width: "100%", padding: 8 }}>
          <option value="">Choose a kind</option>
          {kindOptions.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.name}
            </option>
          ))}
        </select>
      </label>
      {kindHasDates ? (
        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span>Use by</span>
          <input
            type="date"
            aria-label="Use by"
            value={useBy}
            onChange={(e) => setUseBy(e.target.value)}
            className="bg-background text-foreground border-border focus-ring"
            style={{ width: "100%", padding: 8, borderStyle: "solid", borderWidth: 1, borderRadius: 0 }}
          />
          <span data-testid="add-date-words" className="text-muted-foreground" style={{ fontSize: 13 }}>{useBy ? formatUseByDate(useBy) || "No date" : "No date"}</span>
          <span className="text-muted-foreground" style={{ fontSize: 13 }}>Optional — saved with the item in the same step</span>
        </label>
      ) : null}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <label style={{ flex: "1 1 140px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span>Quantity</span>
          <input value={quantity} onChange={(e) => setQuantity(e.target.value)} type="number" step="any" className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderStyle: "solid", borderWidth: 1, borderRadius: 0, minWidth: 0 }} />
        </label>
        <label style={{ flex: "1 1 140px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span>Unit</span>
          <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="pcs, kg…" className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderStyle: "solid", borderWidth: 1, borderRadius: 0, minWidth: 0 }} />
        </label>
        <label style={{ flex: "1 1 140px", display: "flex", flexDirection: "column", gap: 4 }}>
          <span>Condition</span>
          <input value={condition} onChange={(e) => setCondition(e.target.value)} placeholder="new, used…" className="bg-background text-foreground border-border focus-ring" style={{ padding: 8, borderStyle: "solid", borderWidth: 1, borderRadius: 0, minWidth: 0 }} />
        </label>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className={dragOver ? "border-primary bg-accent" : "border-border bg-card-muted"}
        style={{
          borderStyle: "dashed",
          borderWidth: 2,
          borderRadius: 0,
          padding: 16,
          textAlign: "center",
        }}
      >
        <div className="text-muted-foreground" style={{ fontSize: 13, marginBottom: 8 }}>Drag &amp; drop photos here, click to select, or paste</div>
        <div style={{ display: "inline-flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          <label
            className={`${THEMED_CONTROL_CLASS} file-pick`}
            style={{ ...CONTROL_STYLE, display: "inline-flex", alignItems: "center" }}
          >
            Choose files
            <input
              type="file"
              multiple
              accept="image/*,.pdf"
              className={THEMED_CONTROL_CLASS}
              style={VISUALLY_HIDDEN}
              onChange={async (e) => {
                if (e.target.files?.length) await addFiles(e.target.files);
              }}
            />
          </label>
          <label
            className={`${THEMED_CONTROL_CLASS} file-pick`}
            style={{ ...CONTROL_STYLE, display: "inline-flex", alignItems: "center" }}
          >
            Take a photo
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className={THEMED_CONTROL_CLASS}
              style={VISUALLY_HIDDEN}
              onChange={async (e) => {
                if (e.target.files?.length) await addFiles(e.target.files);
              }}
            />
          </label>
        </div>
        <p className="text-muted-foreground" data-testid="manual-formats-note" style={{ fontSize: 13, margin: "10px 0 0" }}>
          PNG, JPG, WebP, TIFF, HEIC or PDF, up to {SERVER_CAP_LABEL} per file.
        </p>
        {previewFiles.length > 0 && (
          <ul style={{ textAlign: "left", marginTop: 12, paddingLeft: 16 }}>
            {previewFiles.map((pf, i) => (
              <li key={i} style={{ fontSize: 12, marginBottom: 4 }}>
                {pf.file.name} — {(pf.file.size / 1024).toFixed(1)} KB {pf.shaPreview && <span className="text-muted-foreground">SHA {pf.shaPreview}</span>}
                <button type="button" onClick={() => setPreviewFiles((prev) => prev.filter((_, idx) => idx !== i))} className={THEMED_CONTROL_CLASS} style={{ ...CONTROL_STYLE, marginLeft: 8 }}>
                  remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {samePacks && samePacks.length > 0 && (
        <div
          ref={offerRef}
          tabIndex={-1}
          role="status"
          aria-label="An item with this name already exists"
          data-testid="same-name-warning"
          className="bg-accent border-accent"
          style={{ padding: 10, borderStyle: "solid", borderWidth: 1, borderRadius: 0, fontSize: 13 }}
        >
          {samePacks.length === 1 ? (
            <div>
              You already have <strong>{samePacks[0].name}</strong>
              {samePacks[0].expiry ? ` (use by ${formatUseByDate(samePacks[0].expiry)}).` : " (no date set)."}
            </div>
          ) : (
            <>
              <div>You already have these:</div>
              <ul style={{ margin: "6px 0", paddingLeft: 18 }}>
                {samePacks.map((pack) => (
                  <li key={pack.id}>
                    <strong>{pack.name}</strong>
                    {pack.expiry ? ` (use by ${formatUseByDate(pack.expiry)})` : " (no date set)"}{" "}
                    <Link to={`/assets/${pack.id}?household_id=${householdId}`} className="text-link focus-ring">Open it</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
            <button type="button" onClick={() => void createItem()} disabled={submitting} className={THEMED_CONTROL_CLASS} style={CONTROL_STYLE}>
              Add another pack to it
            </button>
            {samePacks.length === 1 && (
              <Link to={`/assets/${samePacks[0].id}?household_id=${householdId}`} className="text-link focus-ring" style={{ fontSize: 13 }}>
                Open it
              </Link>
            )}
            <button type="button" onClick={() => setSamePacks(null)} disabled={submitting} className={THEMED_CONTROL_CLASS} style={CONTROL_STYLE}>
              Keep editing
            </button>
          </div>
        </div>
      )}
      {error && <div className="text-danger" style={{ fontSize: 13 }}>{error}</div>}
      <button type="submit" disabled={submitting} className="bg-primary text-primary-foreground focus-ring" style={{ padding: "10px 16px", borderRadius: 0, minHeight: 44, border: "none", cursor: submitting ? "not-allowed" : "pointer" }}>
        {submitting ? "Adding…" : "Add to catalog"}
      </button>
    </form>
  );
}

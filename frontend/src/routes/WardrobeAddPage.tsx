import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import {
  buildUrl,
  createGarment,
  fetchHouseholdUsers,
  fetchWardrobePalette,
  uploadEvidence,
  WardrobeSaveError,
  type GarmentCreateBody,
  type HouseholdUser,
} from "../api/client";
import { CropBox, type Crop } from "../components/wardrobe/CropBox";
import { paletteFill, paletteLabel } from "../components/wardrobe/palette";

// SG-411 W-c3: the six parts are written in the frontend (no parts endpoint
// exists); the single source is backend/app/services/asset_kind.py:19-24.
const PARTS = [
  { slug: "top", label: "Top" },
  { slug: "jacket", label: "Jacket" },
  { slug: "bottom", label: "Bottom" },
  { slug: "one-piece", label: "One-piece" },
  { slug: "shoes", label: "Shoes" },
  { slug: "accessory", label: "Accessory" },
];

function saveSentence(e: unknown): string {
  if (e instanceof WardrobeSaveError) {
    if (e.status === 422) {
      if (e.detail === "size too long")
        return "The label size is too long. Use 12 characters at most.";
      if (e.detail === "unknown wearer")
        return "That person is not in this household any more. Choose another or Unassigned.";
      if (e.detail === "unknown evidence" || e.detail === "evidence is not an image")
        return "The photo was not accepted. Choose another photo.";
      if (e.detail === "invalid crop")
        return "The crop was not accepted. Use the whole photo or draw it again.";
      return "Some details were not accepted. Check them and try again.";
    }
    if (e.status === 413) return "This item is too large to save.";
    return "Could not save. Try again.";
  }
  return "Could not save. Try again.";
}

/**
 * SG-409 W-c2 + SG-411 W-c3: the hidden Wardrobe add flow. Probe
 * GET /v1/wardrobe/palette (404 while `sg_wardrobe_enabled` is off -> a plain
 * not-found page), photo pick -> uploadEvidence -> the hand-built crop box,
 * then the garment's fields (part, colours, size, wearer, name) -> save
 * -> Saved + Add another. Holds {evidence_id, crop}; shows no numbers.
 */
export function WardrobeAddPage() {
  // Household exactly as frontend/src/routes/CapturePage.tsx:10-44 does.
  const {
    households,
    isError: householdsIsError,
    error: householdsError,
    householdId,
  } = useHouseholdContext();
  const effective = householdId || households?.[0]?.id || "";

  const [probe, setProbe] = useState<"loading" | "notFound" | "error" | "ok">("loading");
  const [probeTick, setProbeTick] = useState(0);
  const [paletteItems, setPaletteItems] = useState<string[] | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);
  const [part, setPart] = useState<string | null>(null);
  const [colour, setColour] = useState<string | null>(null);
  const [colour2, setColour2] = useState<string | null>(null);
  const [size, setSize] = useState("");
  const [wearerId, setWearerId] = useState("");
  const [name, setName] = useState("");
  const [users, setUsers] = useState<HouseholdUser[]>([]);
  const [usersFailed, setUsersFailed] = useState(false);
  const [savePending, setSavePending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [savedSummary, setSavedSummary] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const addAnotherRef = useRef<HTMLButtonElement | null>(null);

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
    fetchHouseholdUsers(effective).then(
      (list) => {
        if (!live) return;
        setUsers(list);
        setUsersFailed(false);
      },
      () => {
        if (!live) return;
        setUsers([]);
        setUsersFailed(true);
      }
    );
    return () => {
      live = false;
    };
  }, [effective, probe]);

  useEffect(() => {
    if (saved) addAnotherRef.current?.focus();
  }, [saved]);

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

  const onPick = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const ev = await uploadEvidence(effective, file);
      setEvidenceId(ev.id);
      setCrop(null);
      setThumbError(false);
    } catch (e) {
      const status = (e as { status?: unknown }).status;
      if (status === 413) setUploadError("This photo is too large to upload. Choose a smaller one.");
      else if (status === 422) setUploadError("This file could not be read as a photo. Choose another.");
      else setUploadError("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  if (saved) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Add clothing</h1>
        <div role="status">Saved.</div>
        {savedSummary ? <div style={{ marginTop: 8 }}>{savedSummary}</div> : null}
        <div style={{ marginTop: 12 }}>
          <button
            ref={addAnotherRef}
            type="button"
            onClick={() => {
              setEvidenceId(null);
              setCrop(null);
              setThumbError(false);
              setUploadError(null);
              setPart(null);
              setColour(null);
              setColour2(null);
              setSize("");
              setName("");
              setWearerId("");
              setSaveError(null);
              setSavedSummary(null);
              setSavePending(false);
              setSaved(false);
            }}
            className="sg-paper-control focus-ring"
            style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
          >
            Add another
          </button>
        </div>
      </PageContainer>
    );
  }

  const photoReady = Boolean(evidenceId && !thumbError);
  const canSaveInputs = Boolean(photoReady && part && colour);
  const saveDisabled = !canSaveInputs || savePending;

  const onSave = async () => {
    if (!canSaveInputs || savePending || !evidenceId || !part || !colour) return;
    setSavePending(true);
    setSaveError(null);
    const body: GarmentCreateBody = { part, colour, evidence_id: evidenceId };
    if (colour2) body.colour2 = colour2;
    const sizeTrimmed = size.trim();
    if (sizeTrimmed) body.size = sizeTrimmed;
    if (wearerId) body.wearer_id = wearerId;
    const nameTrimmed = name.trim();
    if (nameTrimmed) body.display_name = nameTrimmed;
    if (crop) body.crop = crop;
    try {
      await createGarment(effective, body);
      const partLabel = PARTS.find((p) => p.slug === part)?.label ?? part;
      const summary = nameTrimmed ? nameTrimmed : `${partLabel} · ${paletteLabel(colour)}`;
      setSavedSummary(summary);
      setSaved(true);
    } catch (e) {
      if (e instanceof WardrobeSaveError && e.status === 404 && e.detail === "Not Found") {
        setProbe("notFound");
        return;
      }
      setSaveError(saveSentence(e));
    } finally {
      setSavePending(false);
    }
  };

  const chipStyle = (selected: boolean): React.CSSProperties => ({
    padding: "6px 12px",
    minWidth: 44,
    minHeight: 44,
    cursor: "pointer",
    fontSize: 13,
    borderRadius: 0,
    fontWeight: selected ? 700 : 400,
    outline: selected ? "2px solid hsl(var(--link))" : undefined,
    outlineOffset: selected ? 1 : undefined,
  });

  const swatchStyle = (slug: string, selected: boolean): React.CSSProperties => ({
    backgroundColor: paletteFill(slug),
    color: "hsl(var(--ink))",
    border: "1px solid hsl(var(--border))",
    borderRadius: 0,
    padding: "6px 12px",
    minWidth: 44,
    minHeight: 44,
    cursor: "pointer",
    fontSize: 13,
    fontWeight: selected ? 700 : 400,
    outline: selected ? "2px solid hsl(var(--link))" : undefined,
    outlineOffset: selected ? 1 : undefined,
  });

  return (
    <PageContainer variant="form" className="text-foreground">
      <h1 className="page-header text-foreground">Add clothing</h1>
      <label
        htmlFor="sg409-photo-input"
        className="file-pick"
        style={{ display: "inline-block", cursor: "pointer", minHeight: 44 }}
      >
        Take or choose a photo
      </label>
      <input
        ref={inputRef}
        id="sg409-photo-input"
        type="file"
        accept="image/*"
        capture="environment"
        disabled={uploading}
        onChange={(e) => {
          void onPick(e.target.files?.[0]);
          e.target.value = "";
        }}
        style={{ display: "block", marginTop: 8 }}
      />
      {uploading ? <div role="status">Uploading…</div> : null}
      {uploadError ? <div role="alert">{uploadError}</div> : null}
      {evidenceId && !thumbError ? (
        <div style={{ marginTop: 16 }}>
          <CropBox
            src={buildUrl(`/v1/evidence/${evidenceId}/thumb/512`, { household_id: effective })}
            value={crop}
            onChange={setCrop}
            onError={() => setThumbError(true)}
          />
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="sg-paper-control focus-ring"
              style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
            >
              Choose another photo
            </button>
          </div>
        </div>
      ) : null}
      {thumbError ? (
        <div style={{ marginTop: 16 }}>
          <div role="alert">This photo could not be shown. Choose another.</div>
          <div style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => {
                setThumbError(false);
                inputRef.current?.click();
              }}
              className="sg-paper-control focus-ring"
              style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
            >
              Choose another photo
            </button>
          </div>
        </div>
      ) : null}

      <div style={{ marginTop: 20 }}>
        <div role="radiogroup" aria-label="Part">
          <div style={{ marginBottom: 8, fontSize: 13 }}>Part</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {PARTS.map((p) => (
              <button
                key={p.slug}
                type="button"
                role="radio"
                aria-checked={part === p.slug ? "true" : "false"}
                onClick={() => setPart(p.slug)}
                className="sg-paper-control focus-ring"
                style={chipStyle(part === p.slug)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div role="radiogroup" aria-label="Main colour" style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 8, fontSize: 13 }}>Main colour</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {(paletteItems ?? []).map((slug) => (
              <button
                key={slug}
                type="button"
                role="radio"
                aria-checked={colour === slug ? "true" : "false"}
                onClick={() => setColour(slug)}
                className="focus-ring"
                style={swatchStyle(slug, colour === slug)}
              >
                {paletteLabel(slug)}
              </button>
            ))}
          </div>
        </div>

        <div role="radiogroup" aria-label="Second colour" style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 8, fontSize: 13 }}>Second colour</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button
              type="button"
              role="radio"
              aria-checked={colour2 === null ? "true" : "false"}
              onClick={() => setColour2(null)}
              className="sg-paper-control focus-ring"
              style={chipStyle(colour2 === null)}
            >
              None
            </button>
            {(paletteItems ?? []).map((slug) => (
              <button
                key={slug}
                type="button"
                role="radio"
                aria-checked={colour2 === slug ? "true" : "false"}
                onClick={() => setColour2(slug)}
                className="focus-ring"
                style={swatchStyle(slug, colour2 === slug)}
              >
                {paletteLabel(slug)}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginTop: 16 }}>
          <label htmlFor="sg411-size" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            Label size
          </label>
          <input
            id="sg411-size"
            type="text"
            maxLength={12}
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="sg-paper-control focus-ring"
            style={{ display: "block", width: "100%", minHeight: 44, padding: "6px 10px" }}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <label htmlFor="sg411-wearer" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            Wearer
          </label>
          <select
            id="sg411-wearer"
            value={wearerId}
            onChange={(e) => setWearerId(e.target.value)}
            className="sg-paper-control focus-ring"
            style={{ display: "block", width: "100%", minHeight: 44, padding: "6px 10px" }}
          >
            <option value="">Unassigned</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.display_name}
              </option>
            ))}
          </select>
          {usersFailed ? (
            <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--muted-foreground))" }}>
              Could not load people. The item will be saved as Unassigned.
            </div>
          ) : null}
        </div>

        <div style={{ marginTop: 16 }}>
          <label htmlFor="sg411-name" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            Name
          </label>
          <input
            id="sg411-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="sg-paper-control focus-ring"
            style={{ display: "block", width: "100%", minHeight: 44, padding: "6px 10px" }}
          />
        </div>

        <div style={{ marginTop: 20 }}>
          <button
            type="button"
            onClick={() => void onSave()}
            disabled={saveDisabled}
            className="sg-paper-control focus-ring"
            style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
          >
            Save
          </button>
          {!canSaveInputs ? (
            <div style={{ marginTop: 8, fontSize: 13 }}>
              Choose a photo, a part and a main colour to save.
            </div>
          ) : null}
          {savePending ? <div role="status">Saving…</div> : null}
          {saveError ? <div role="alert">{saveError}</div> : null}
        </div>
      </div>
    </PageContainer>
  );
}

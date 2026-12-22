import { useEffect, useRef, useState, type CSSProperties } from "react";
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
import { paletteLabel } from "../components/wardrobe/palette";
import { PARTS } from "../components/wardrobe/parts";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";
import { saveSentence } from "../components/wardrobe/saveSentence";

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
  const [secondOpen, setSecondOpen] = useState(false);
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
        <h1 className="page-header text-foreground">Add garment</h1>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Add garment</h1>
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
        <h1 className="page-header text-foreground">Add garment</h1>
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
              setSecondOpen(false);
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
          <div style={{ marginTop: 12 }}>
            <Link to="/wardrobe" className="text-link focus-ring">
              See your clothes
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  const photoReady = Boolean(evidenceId && !thumbError);
  const canSaveInputs = Boolean(photoReady && part && colour);
  const saveDisabled = !canSaveInputs || savePending || uploading;
  const remainingCount = (photoReady ? 0 : 1) + (part ? 0 : 1) + (colour ? 0 : 1);
  const barHint = remainingCount === 0 ? "Ready" : `${remainingCount} to go`;
  const missingParts: string[] = [];
  if (!photoReady) missingParts.push("a photo");
  if (!part) missingParts.push("a part");
  if (!colour) missingParts.push("a main colour");
  const missingLine =
    missingParts.length === 0
      ? null
      : `Choose ${
          missingParts.length === 1
            ? missingParts[0]
            : missingParts.length === 2
              ? `${missingParts[0]} and ${missingParts[1]}`
              : `${missingParts[0]}, ${missingParts[1]} and ${missingParts[2]}`
        } to save.`;
  const saveButtonStyle: CSSProperties = saveDisabled
    ? {
        width: "100%",
        minHeight: 48,
        height: 48,
        fontSize: 15,
        fontWeight: 600,
        border: "none",
        borderRadius: 0,
        cursor: "not-allowed",
        backgroundColor: "hsl(var(--tile))",
        color: "hsl(var(--muted-foreground))",
      }
    : {
        width: "100%",
        minHeight: 48,
        height: 48,
        fontSize: 15,
        fontWeight: 600,
        border: "none",
        borderRadius: 0,
        cursor: "pointer",
        backgroundColor: "hsl(var(--primary))",
        color: "hsl(var(--primary-foreground))",
      };

  const onSave = async () => {
    if (!canSaveInputs || savePending || uploading || !evidenceId || !part || !colour) return;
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

  const photoInputDisabled = uploading || savePending;
  const photoInput = (
    <input
      ref={inputRef}
      id="sg409-photo-input"
      type="file"
      accept="image/*"
      capture="environment"
      disabled={photoInputDisabled}
      onChange={(e) => {
        void onPick(e.target.files?.[0]);
        e.target.value = "";
      }}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: 1,
        height: 1,
        opacity: 0,
        overflow: "hidden",
        margin: -1,
        padding: 0,
        border: 0,
      }}
    />
  );
  const bigPhotoLabel = (
    <label
      className="file-pick"
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: 230,
        border: "1px dashed hsl(var(--ink-muted))",
        backgroundColor: "hsl(var(--tile))",
        fontSize: 15,
        cursor: photoInputDisabled ? "not-allowed" : "pointer",
        color: photoInputDisabled ? "hsl(var(--muted-foreground))" : undefined,
      }}
    >
      <span>Take or choose a photo</span>
      {photoInput}
    </label>
  );
  const anotherPhotoLabel = (
    <label
      onClick={() => setThumbError(false)}
      className="sg-paper-control file-pick focus-ring"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 44,
        padding: "0 12px",
        fontSize: 13,
        cursor: photoInputDisabled ? "not-allowed" : "pointer",
        color: photoInputDisabled ? "hsl(var(--muted-foreground))" : undefined,
      }}
    >
      <span>Choose another photo</span>
      {photoInput}
    </label>
  );

  return (
    <PageContainer variant="form" className="text-foreground">
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
          minHeight: 44,
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        <Link
          to="/wardrobe"
          className="text-link focus-ring"
          style={{ fontSize: 13, height: 44, display: "inline-flex", alignItems: "center", padding: 0 }}
        >
          Cancel
        </Link>
        <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Add garment</h1>
        <div style={{ justifySelf: "end", fontSize: 13, color: "hsl(var(--ink-muted))" }}>{barHint}</div>
      </div>
      <fieldset
        disabled={savePending}
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
      >
      {!evidenceId ? bigPhotoLabel : null}
      {uploading ? <div role="status">Uploading…</div> : null}
      {uploadError ? <div role="alert">{uploadError}</div> : null}
      {evidenceId && !thumbError ? (
        <div style={{ marginTop: 16 }}>
          <CropBox
            framed
            extra={anotherPhotoLabel}
            src={buildUrl(`/v1/evidence/${evidenceId}/thumb/512`, { household_id: effective })}
            value={crop}
            onChange={setCrop}
            disabled={savePending}
            onError={() => setThumbError(true)}
          />
        </div>
      ) : null}
      {thumbError ? (
        <div style={{ marginTop: 16 }}>
          <div role="alert">This photo could not be shown. Choose another.</div>
          <div style={{ marginTop: 12 }}>{anotherPhotoLabel}</div>
        </div>
      ) : null}

      <div style={{ marginTop: 20 }}>
        <ChoiceGroup
          label="Part"
          options={PARTS.map((p) => ({ value: p.slug, label: p.label }))}
          value={part}
          onChange={(v) => setPart(v)}
          columns={3}
          tone="filled"
        />

        <div style={{ marginTop: 16 }}>
          <div style={{ marginBottom: 8, fontSize: 13 }}>
            Main colour{" "}
            {colour ? (
              <span style={{ fontWeight: 600 }}>{paletteLabel(colour)}</span>
            ) : (
              <span style={{ color: "hsl(var(--ink-muted))" }}>Not chosen</span>
            )}
          </div>
          <ChoiceGroup
            hideLabel
            label="Main colour"
            columns={8}
            swatchOnly
            options={(paletteItems ?? []).map((slug) => ({
              value: slug,
              label: paletteLabel(slug),
              swatch: slug,
            }))}
            value={colour}
            onChange={(v) => setColour(v)}
          />
        </div>

        <div style={{ marginTop: 16 }}>
          <div style={{ display: "flex", alignItems: "center", minHeight: 44, fontSize: 13 }}>
            <span>Second colour</span>
            <span
              style={{
                marginLeft: 8,
                fontWeight: colour2 ? 600 : 400,
                color: colour2 ? undefined : "hsl(var(--ink-muted))",
              }}
            >
              {colour2 ? paletteLabel(colour2) : "None"}
            </span>
            <button
              type="button"
              aria-expanded={secondOpen}
              onClick={() => {
                if (secondOpen) {
                  setSecondOpen(false);
                  setColour2(null);
                } else {
                  setSecondOpen(true);
                }
              }}
              className="sg-paper-control focus-ring"
              style={{ marginLeft: "auto", minHeight: 44, padding: "0 12px", cursor: "pointer" }}
            >
              {secondOpen ? "Remove" : "Add"}
            </button>
          </div>
          {secondOpen ? (
            <ChoiceGroup
              hideLabel
              label="Second colour"
              style={{ marginTop: 8 }}
              columns={8}
              swatchOnly
              options={(paletteItems ?? []).map((slug) => ({
                value: slug,
                label: paletteLabel(slug),
                swatch: slug,
              }))}
              value={colour2}
              onChange={(v) => setColour2(v)}
            />
          ) : null}
        </div>

        <div
          style={{
            marginTop: 16,
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
            gap: 12,
          }}
        >
          <div>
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

          <div>
            <label htmlFor="sg411-wearer" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
              Whose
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
          </div>
        </div>
        {usersFailed ? (
          <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--muted-foreground))" }}>
            Could not load people. The item will be saved as Unassigned.
          </div>
        ) : null}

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

      </div>
      </fieldset>
      <div style={{ marginTop: 20 }}>
        {saveError ? <div role="alert">{saveError}</div> : null}
        <button
          type="button"
          onClick={() => void onSave()}
          disabled={saveDisabled}
          className={saveDisabled ? "focus-ring" : "bg-primary text-primary-foreground focus-ring"}
          style={saveButtonStyle}
        >
          Save garment
        </button>
        {missingLine ? <div style={{ marginTop: 8, fontSize: 13 }}>{missingLine}</div> : null}
        {savePending ? <div role="status">Saving…</div> : null}
      </div>
    </PageContainer>
  );
}

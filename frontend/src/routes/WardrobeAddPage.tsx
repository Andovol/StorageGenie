import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import { buildUrl, fetchWardrobePalette, uploadEvidence } from "../api/client";
import { CropBox, type Crop } from "../components/wardrobe/CropBox";

/**
 * SG-409 W-c2: the hidden Wardrobe add flow, first screen. Reaches
 * GET /v1/wardrobe/palette (404 while `sg_wardrobe_enabled` is off -> a plain
 * not-found page), then photo pick -> uploadEvidence -> the hand-built crop
 * box. Holds {evidence_id, crop} in state for W-c3; nothing is saved here and
 * no numbers are shown.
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
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!effective) return;
    let live = true;
    fetchWardrobePalette().then(
      (result) => {
        if (!live) return;
        setProbe(result.notFound ? "notFound" : "ok");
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

  // G5: the page holds { evidence_id: evidenceId, crop } in state for W-c3;
  // nothing is saved here and no numbers are shown.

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
    </PageContainer>
  );
}

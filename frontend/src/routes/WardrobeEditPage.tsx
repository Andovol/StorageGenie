/**
 * SG-422 W-d4: the hidden garment editor (`/wardrobe/:id/edit`), linked from
 * the viewer's Edit. Route hidden like /wardrobe and /wardrobe/:id — no menu,
 * nav or link outside the Wardrobe pages points here. Household, probe,
 * loading, error and not-found pages behave and read exactly as the viewer's,
 * except the household-error / no-household headings and the heading above
 * the form read `Edit garment`. The form is an inner component whose state
 * starts from the loaded garment, remounted on every (re)load by a key that
 * includes a load counter, so Reload resets every field. PATCH sends only
 * what changed (garmentChanges), guarded by If-Match with the loaded version.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { PageContainer } from "../components/shell/PageContainer";
import {
  buildUrl,
  fetchGarment,
  fetchHouseholdUsers,
  fetchWardrobePalette,
  patchGarment,
  uploadEvidence,
  WardrobeSaveError,
  type HouseholdUser,
  type WardrobeGarment,
} from "../api/client";
import { CropBox, type Crop } from "../components/wardrobe/CropBox";
import { cropView } from "../components/wardrobe/cropView";
import { garmentCaption } from "../components/wardrobe/caption";
import { PARTS } from "../components/wardrobe/parts";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";
import { garmentChanges, type GarmentFormValues } from "../components/wardrobe/garmentChanges";
import { saveSentence } from "../components/wardrobe/saveSentence";
import { ColourFields, FormBar, saveButtonStyle } from "../components/wardrobe/formLook";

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
  padding: "6px 12px",
  minHeight: 44,
  minWidth: 44,
  cursor: "pointer",
  borderRadius: 0,
  fontSize: 13,
};

function PlainNotFound() {
  return (
    <PageContainer variant="form" className="text-foreground">
      <h1 className="page-header text-foreground">Page not found</h1>
      <Link to="/" className="text-link focus-ring" style={LINK_STYLE}>
        Back to catalog
      </Link>
    </PageContainer>
  );
}

function ItemNotFound({ searchSuffix = "" }: { searchSuffix?: string }) {
  return (
    <PageContainer variant="form" className="text-foreground">
      <h1 className="page-header text-foreground">Page not found</h1>
      <div style={{ fontSize: 13, color: "hsl(var(--ink))" }}>This item is not in your clothes.</div>
      <div>
        <Link to={`/wardrobe${searchSuffix}`} className="text-link focus-ring" style={LINK_STYLE}>
          Back to clothes
        </Link>
      </div>
    </PageContainer>
  );
}

type PeopleStatus = "pending" | "ok" | "failed";

function GarmentEditForm({
  garment,
  paletteItems,
  householdId,
  users,
  peopleStatus,
  onReload,
  onGone,
  searchSuffix = "",
}: {
  garment: WardrobeGarment;
  searchSuffix?: string;
  paletteItems: string[];
  householdId: string;
  users: HouseholdUser[];
  peopleStatus: PeopleStatus;
  onReload: () => void;
  onGone: (detail: string | null) => void;
}) {
  const navigate = useNavigate();
  const storedEvidence = garment.photo?.evidence_id ?? null;
  const storedCrop = garment.photo?.crop ?? null;

  const [part, setPart] = useState<string | null>(garment.part ?? null);
  const [colour, setColour] = useState<string | null>(garment.colour ?? null);
  const [colour2, setColour2] = useState<string | null>(garment.colour2 ?? null);
  const [secondOpen, setSecondOpen] = useState<boolean>(garment.colour2 ? true : false);
  const [size, setSize] = useState(garment.size ?? "");
  const [wearerId, setWearerId] = useState(garment.wearer_id ?? "");
  const [name, setName] = useState(garment.display_name ?? "");
  const [evidenceId, setEvidenceId] = useState<string | null>(storedEvidence);
  const [crop, setCrop] = useState<Crop | null>(storedCrop ? { ...storedCrop } : null);
  const [cropEditing, setCropEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);
  const [dims, setDims] = useState<{ W: number; H: number } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [savePending, setSavePending] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const liveRef = useRef(true);
  const saveInFlightRef = useRef(false);

  useEffect(() => {
    liveRef.current = true;
    return () => {
      liveRef.current = false;
    };
  }, []);

  useEffect(() => {
    setDims(null);
    setLoaded(false);
    setPhotoError(false);
  }, [evidenceId]);

  const formValues: GarmentFormValues = {
    part,
    colour,
    colour2,
    size,
    wearer_id: wearerId,
    display_name: name,
    evidence_id: evidenceId,
    crop,
  };
  const changes = garmentChanges(garment, formValues);
  const hasChanges = Object.keys(changes).length > 0;
  const isNewPhoto = evidenceId !== null && evidenceId !== storedEvidence;
  const newPhotoUnshowable = photoError && isNewPhoto;
  const canSave = hasChanges && !savePending && !uploading && !newPhotoUnshowable && !conflict;

  const onPick = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    setUploadError(null);
    try {
      const ev = await uploadEvidence(householdId, file);
      setEvidenceId(ev.id);
      setCrop(null);
      setPhotoError(false);
      setDims(null);
      setLoaded(false);
      setCropEditing(true);
    } catch (e) {
      const status = (e as { status?: unknown }).status;
      if (status === 413) setUploadError("This photo is too large to upload. Choose a smaller one.");
      else if (status === 422) setUploadError("This file could not be read as a photo. Choose another.");
      else setUploadError("Upload failed. Try again.");
    } finally {
      setUploading(false);
    }
  };

  const keepOldPhoto = () => {
    setEvidenceId(storedEvidence);
    setCrop(storedCrop ? { ...storedCrop } : null);
    setCropEditing(false);
    setPhotoError(false);
    setDims(null);
    setLoaded(false);
  };

  const onSave = async () => {
    if (!canSave || saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    setSavePending(true);
    setSaveError(null);
    try {
      await patchGarment(householdId, garment.id, garment.version as number, garmentChanges(garment, formValues));
      if (liveRef.current) navigate(`/wardrobe/${garment.id}${searchSuffix}`, { replace: true });
    } catch (e) {
      if (e instanceof WardrobeSaveError && e.status === 404) {
        onGone(e.detail);
      } else if (e instanceof WardrobeSaveError && e.status === 409) {
        setConflict(true);
      } else {
        setSaveError(saveSentence(e));
      }
    } finally {
      saveInFlightRef.current = false;
      if (liveRef.current) setSavePending(false);
    }
  };

  const caption = garmentCaption(garment);
  const storedWearer = garment.wearer_id ?? null;
  const showExtraWearer = storedWearer !== null && !users.some((u) => u.id === storedWearer);
  const view =
    loaded && dims && dims.W > 0 && dims.H > 0 ? cropView(crop, dims.W, dims.H) : null;
  const aspect = view?.aspect ?? 1;
  const boxStyle: CSSProperties = {
    width: "100%",
    maxWidth: `calc(var(--sg438-photo) * ${aspect})`,
    aspectRatio: String(aspect),
    position: "relative",
    overflow: "hidden",
    backgroundColor: "hsl(var(--tile))",
    borderRadius: 0,
  };
  const imgStyle: CSSProperties = view
    ? {
        position: "absolute",
        visibility: "visible",
        width: view.width,
        height: view.height,
        left: view.left,
        top: view.top,
      }
    : { position: "absolute", visibility: "hidden" };
  const thumbSrc =
    evidenceId !== null
      ? buildUrl(`/v1/evidence/${evidenceId}/thumb/512`, { household_id: householdId })
      : "";

  const photoLocked = uploading || savePending;
  const showable = Boolean(evidenceId && !photoError);
  const abovePhotoRow = Boolean(evidenceId || uploading || uploadError);
  const keepOldApplies = storedEvidence !== null && evidenceId !== storedEvidence;
  const photoLabelStyle: CSSProperties = evidenceId
    ? {
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 44,
        padding: "0 12px",
        fontSize: 13,
        cursor: photoLocked ? "not-allowed" : "pointer",
        color: photoLocked ? "hsl(var(--muted-foreground))" : undefined,
      }
    : {
        position: "relative",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: 230,
        border: "1px dashed hsl(var(--ink-muted))",
        backgroundColor: "hsl(var(--tile))",
        fontSize: 15,
        cursor: photoLocked ? "not-allowed" : "pointer",
        color: photoLocked ? "hsl(var(--muted-foreground))" : undefined,
      };

  return (
    <PageContainer variant="form" className="text-foreground">
      <FormBar
        cancelTo={`/wardrobe/${garment.id}${searchSuffix}`}
        title="Edit garment"
        hint={hasChanges ? "Changed" : "No changes"}
      />
      <fieldset
        disabled={savePending}
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}
      >
      {evidenceId && !photoError && cropEditing ? (
        <CropBox
          framed
          key={evidenceId}
          src={thumbSrc}
          value={crop}
          onChange={setCrop}
          disabled={savePending}
          onError={() => setPhotoError(true)}
        />
      ) : evidenceId && !photoError ? (
        <div className="sg438-photo-band">
          <div role="img" aria-label={caption} data-aspect={aspect.toFixed(4)} style={boxStyle}>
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
              onError={() => setPhotoError(true)}
            />
          </div>
        </div>
      ) : evidenceId && photoError ? (
        <div role="alert">
          {isNewPhoto ? "This photo could not be shown. Choose another." : "This photo could not be shown."}
        </div>
      ) : null}
      {uploading ? <div role="status">Uploading…</div> : null}
      {uploadError ? <div role="alert">{uploadError}</div> : null}
      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          marginTop: abovePhotoRow ? 12 : 0,
        }}
      >
        <label
          className={evidenceId ? "sg-paper-control file-pick focus-ring" : "file-pick"}
          style={photoLabelStyle}
        >
          <span>{evidenceId ? "Change photo" : "Add a photo"}</span>
          <input
            ref={inputRef}
            id="sg422-photo-input"
            type="file"
            accept="image/*"
            disabled={uploading}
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
        </label>
        {showable ? (
          <button
            type="button"
            onClick={() => setCropEditing((v) => !v)}
            className="sg-paper-control focus-ring"
            style={BUTTON_STYLE}
          >
            {cropEditing ? "Done" : "Edit crop"}
          </button>
        ) : null}
        {keepOldApplies ? (
          <button
            type="button"
            onClick={keepOldPhoto}
            className="sg-paper-control focus-ring"
            style={BUTTON_STYLE}
          >
            Keep the old photo
          </button>
        ) : null}
      </div>

      <div style={{ marginTop: 20 }}>
        <ChoiceGroup
          label="Part"
          options={PARTS.map((p) => ({ value: p.slug, label: p.label }))}
          value={part}
          onChange={(v) => setPart(v)}
          columns={3}
          tone="filled"
        />

        <ColourFields
          paletteItems={paletteItems}
          colour={colour}
          onColour={setColour}
          colour2={colour2}
          onColour2={setColour2}
          secondOpen={secondOpen}
          onSecondOpen={setSecondOpen}
        />

        <div
          style={{
            marginTop: 16,
            display: "grid",
            gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
            gap: 12,
          }}
        >
          <div>
            <label htmlFor="sg422-size" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
              Label size
            </label>
            <input
              id="sg422-size"
              type="text"
              maxLength={12}
              value={size}
              onChange={(e) => setSize(e.target.value)}
              className="sg-paper-control focus-ring"
              style={{ display: "block", width: "100%", minHeight: 44, padding: "6px 10px" }}
            />
          </div>

          <div>
            <label htmlFor="sg422-wearer" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
              Whose
            </label>
            <select
              id="sg422-wearer"
              value={wearerId}
              onChange={(e) => setWearerId(e.target.value)}
              className="sg-paper-control focus-ring"
              style={{ display: "block", width: "100%", minHeight: 44, padding: "6px 10px" }}
            >
              <option value="">Unassigned</option>
              {showExtraWearer ? (
                <option value={storedWearer as string}>
                  {peopleStatus === "ok" ? "Someone not in this household's list" : "Current person"}
                </option>
              ) : null}
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.display_name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {peopleStatus === "failed" ? (
          <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--muted-foreground))" }}>
            Could not load people. The wearer stays the same unless you choose Unassigned.
          </div>
        ) : null}

        <div style={{ marginTop: 16 }}>
          <label htmlFor="sg422-name" style={{ display: "block", fontSize: 13, marginBottom: 4 }}>
            Name
          </label>
          <input
            id="sg422-name"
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
          disabled={!canSave}
          className={!canSave ? "focus-ring" : "bg-primary text-primary-foreground focus-ring"}
          style={saveButtonStyle(!canSave)}
        >
          Save garment
        </button>
        {!hasChanges ? <div style={{ marginTop: 8, fontSize: 13 }}>Nothing changed yet.</div> : null}
        {savePending ? <div role="status">Saving…</div> : null}
        {conflict ? (
          <div style={{ marginTop: 12 }}>
            <div role="alert">This item changed elsewhere. Reload to see the latest.</div>
            <div style={{ marginTop: 8, fontSize: 13 }}>Reloading replaces what you typed here.</div>
            <button
              type="button"
              onClick={onReload}
              className="sg-paper-control focus-ring"
              style={{ ...BUTTON_STYLE, marginTop: 12 }}
            >
              Reload
            </button>
          </div>
        ) : null}
      </div>
    </PageContainer>
  );
}

export function WardrobeEditPage() {
  const {
    households,
    isError: householdsIsError,
    error: householdsError,
    householdId,
  } = useHouseholdContext();
  const effective = householdId || households?.[0]?.id || "";
  const { id: garmentId } = useParams<{ id: string }>();
  const [editorSearchParams] = useSearchParams();
  const searchSuffix = editorSearchParams.toString() ? `?${editorSearchParams.toString()}` : "";

  const [probe, setProbe] = useState<"loading" | "notFound" | "error" | "ok">("loading");
  const [probeTick, setProbeTick] = useState(0);
  const [paletteItems, setPaletteItems] = useState<string[]>([]);
  const [itemState, setItemState] = useState<
    | { kind: "loading" }
    | { kind: "notFound"; detail: string | null }
    | { kind: "error" }
    | { kind: "ok"; garment: WardrobeGarment }
  >({ kind: "loading" });
  const [itemTick, setItemTick] = useState(0);
  const [loadCounter, setLoadCounter] = useState(0);
  const [gone, setGone] = useState<{ detail: string | null } | null>(null);
  const [users, setUsers] = useState<HouseholdUser[]>([]);
  const [peopleStatus, setPeopleStatus] = useState<PeopleStatus>("pending");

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
    if (!effective || probe !== "ok" || !garmentId) return;
    let live = true;
    setItemState({ kind: "loading" });
    fetchGarment(effective, garmentId).then(
      (result) => {
        if (!live) return;
        if (result.notFound) setItemState({ kind: "notFound", detail: result.detail });
        else if (typeof result.garment.version !== "number") setItemState({ kind: "error" });
        else {
          setGone(null);
          setItemState({ kind: "ok", garment: result.garment });
          setLoadCounter((c) => c + 1);
        }
      },
      () => {
        if (!live) return;
        setItemState({ kind: "error" });
      }
    );
    return () => {
      live = false;
    };
  }, [effective, probe, garmentId, itemTick]);

  const reloadGarment = () => {
    setItemState({ kind: "loading" });
    setItemTick((t) => t + 1);
  };

  if (householdsIsError) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Edit garment</h1>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer variant="form" className="text-foreground">
        <h1 className="page-header text-foreground">Edit garment</h1>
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
    return <PlainNotFound />;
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
          style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
        >
          Try again
        </button>
      </PageContainer>
    );
  }

  if (gone) {
    return gone.detail === "Not Found" ? <PlainNotFound /> : <ItemNotFound searchSuffix={searchSuffix} />;
  }

  if (itemState.kind === "loading") {
    return (
      <PageContainer variant="form" className="text-foreground">
        <div>Loading…</div>
      </PageContainer>
    );
  }

  if (itemState.kind === "notFound" && itemState.detail === "Not Found") {
    return <PlainNotFound />;
  }

  if (itemState.kind === "notFound") {
    return <ItemNotFound searchSuffix={searchSuffix} />;
  }

  if (itemState.kind === "error") {
    return (
      <PageContainer variant="form" className="text-foreground">
        <div role="alert">Could not load this item.</div>
        <button
          type="button"
          onClick={reloadGarment}
          className="sg-paper-control focus-ring"
          style={{ padding: "6px 12px", minHeight: 44, cursor: "pointer" }}
        >
          Try again
        </button>
      </PageContainer>
    );
  }

  return (
    <GarmentEditForm
      key={`${itemState.garment.id}:${loadCounter}`}
      garment={itemState.garment}
      paletteItems={paletteItems}
      householdId={effective}
      users={users}
      peopleStatus={peopleStatus}
      onReload={reloadGarment}
      onGone={(detail) => setGone({ detail })}
      searchSuffix={searchSuffix}
    />
  );
}

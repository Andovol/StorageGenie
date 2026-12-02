import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useHouseholdContext } from "../hooks/HouseholdContext";
import { AssetForm, SG347_KIND_NOTICE } from "../components/AssetForm";
import { AssetImportModal } from "../components/shell/AssetImportModal";
import { PageContainer } from "../components/shell/PageContainer";
import { CONTROL_STYLE, THEMED_CONTROL_CLASS } from "../components/shell/CatalogToolbar";

export function CapturePage() {
  // SG-196 G1: selection state lives in the shared context; the household
  // failure branch now reads the context's error state.
  const {
    households,
    isError: householdsIsError,
    error: householdsError,
    householdId,
  } = useHouseholdContext();
  const navigate = useNavigate();
  // SG-347 G1: the photo-only bulk import stays reachable from /capture as a
  // visible secondary action between the heading and the form (in view on a
  // phone without scrolling), opening the existing import dialog unchanged.
  const [importOpen, setImportOpen] = useState(false);

  const effective = householdId || households?.[0]?.id || "";

  if (householdsIsError) {
    return (
      <PageContainer className="text-foreground">
        <h1 className="page-header text-foreground">Add an item</h1>
        <div role="alert">Could not load households: {String(householdsError)}</div>
      </PageContainer>
    );
  }

  if (!effective) {
    return (
      <PageContainer className="text-foreground">
        <h1 className="page-header text-foreground">Add an item</h1>
        <div className="text-muted-foreground">No household available — seed the database first.</div>
      </PageContainer>
    );
  }

  // SG-347 G4: the heading, the bulk-import link and the form share the one
  // form-width container, so the heading's left edge is the form's left edge
  // at 1280 and at 390.
  return (
    <PageContainer variant="form" className="text-foreground">
      <h1 className="page-header text-foreground">Add an item</h1>
      <div style={{ margin: "0 0 12px" }}>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className={`${THEMED_CONTROL_CLASS} focus-ring`}
          style={{ ...CONTROL_STYLE, minHeight: 44 }}
        >
          Add several from photos
        </button>
      </div>
      <AssetForm
        householdId={effective}
        onCreated={(id, notice) => {
          const params = new URLSearchParams({ household_id: effective });
          if (notice) params.set("sg347_unsaved", notice === SG347_KIND_NOTICE ? "kind" : "date");
          navigate(
            { pathname: `/assets/${id}`, search: `?${params.toString()}` },
            notice ? { state: { notice } } : undefined
          );
        }}
      />
      {importOpen ? (
        <AssetImportModal householdId={effective} onClose={() => setImportOpen(false)} />
      ) : null}
    </PageContainer>
  );
}

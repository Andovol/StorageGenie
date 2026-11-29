import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AssetDetailPage, EnrichButton, enrichCapRefusal, ENRICH_PER_PRESS_CAP_USD } from "./AssetDetailPage";

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  apiPost: vi.fn(),
  uploadEvidence: vi.fn(),
  enterManualExpiry: vi.fn(),
  clearExpiryDate: vi.fn(),
  classifyAsset: vi.fn(),
  fetchLocations: vi.fn(),
  assignAssetLocation: vi.fn(),
  unassignAssetLocation: vi.fn(),
  fetchRelations: vi.fn(),
  createRelation: vi.fn(),
  deleteRelation: vi.fn(),
  fetchHouseholdAssets: vi.fn(),
}));
vi.mock("../api/client", () => api);

const evidence = [
  { id: "ev-1", sha256: "sha", storage_key: "key", original_filename: "photo.jpg" },
];

function assertion(
  id: string,
  field_path: string,
  value: unknown,
  review_state: string,
  created_at: string | null = null
) {
  return { id, field_path, value, source_type: "user", review_state, confidence: null, source_evidence_ids: [], created_at };
}

function classificationAssertion(
  id: string,
  category: string,
  tierDefaults: Record<string, number>,
  created_at = "2026-10-01T00:00:00+00:00"
) {
  return assertion(
    id,
    "plugin:expiry-tracker/classification",
    {
      category,
      label: category,
      profile: {
        notification_tier: Object.keys(tierDefaults)[0] ?? null,
        notification_days: Object.values(tierDefaults)[0] ?? null,
        tier_defaults: tierDefaults,
        opened_date_tracking: false,
        disposal_guidance: false,
      },
    },
    "accepted",
    created_at
  );
}

const taxonomy = {
  plugins: [
    {
      plugin_id: "expiry-tracker",
      version: "1.0.0",
      categories: [
        { id: "food_beverages", name: "Food & beverages", active: true, notification: "tiered-30-7-1", opened_date_tracking: false, chat: "category" },
        { id: "household_chemicals", name: "Household chemicals", active: true, notification: "basic-expiry", opened_date_tracking: false, chat: "fallback" },
        { id: "documents_other", name: "Documents/other", active: true, notification: "long-lead-60-30", opened_date_tracking: false, chat: "fallback" },
        { id: "non_perishable", name: "Non-perishable", active: true, notification: "none", opened_date_tracking: false, chat: "none" },
        { id: "retired_category", name: "Retired category", active: false, notification: "none", opened_date_tracking: false, chat: "none" },
      ],
      date_types: ["expiry_date", "valid_until"],
      units: ["piece"],
    },
  ],
};

let assetBody: Record<string, unknown>;
let taxonomyBody: typeof taxonomy;

const before = {
  id: "asset-1",
  household_id: "hh",
  display_name: "Milk",
  asset_type: "product",
  status: "ACTIVE",
  quantity: 2,
  unit: "piece",
  condition: null,
  version: 1,
  created_at: "2026-09-14T00:00:00+00:00",
  updated_at: null,
  evidence,
  assertions: [assertion("a-name", "display_name", "Milk", "accepted"), assertion("a-qty-old", "quantity", 2, "accepted")],
  audit_events: [],
};

const after = {
  ...before,
  version: 2,
  quantity: 3,
  assertions: [
    assertion("a-name", "display_name", "Milk", "accepted"),
    assertion("a-qty-old", "quantity", 2, "superseded"),
    assertion("a-qty-new", "quantity", 3, "accepted"),
  ],
  audit_events: [{ id: "ae-1", action: "asset.update", actor: "api", timestamp: "2026-09-14T00:00:01+00:00", before: {}, after: { quantity: 3 } }],
};

const needsEvidence = {
  ...before,
  assertions: [
    assertion("a-name", "display_name", "Milk", "accepted"),
    classificationAssertion("a-class", "food_beverages", { critical: 1, urgent: 7, upcoming: 30 }),
    assertion("a-exp", "plugin:expiry-tracker/expiry_date", { status: "unknown" }, "needs_evidence"),
  ],
};

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/assets/asset-1?household_id=hh"]}>
        <Routes>
          <Route path="/assets/:id" element={<AssetDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function openMore() {
  fireEvent.click(await screen.findByRole("button", { name: "More about this item" }));
}

async function openHistory() {
  fireEvent.click(await screen.findByRole("button", { name: /History \(/ }));
}

async function openPackEdit(packId: string) {
  await screen.findAllByTestId("pack-date");
  const row = screen.getByTestId(`pack-row-${packId}`);
  fireEvent.click(within(row).getByRole("button", { name: "Edit" }));
  return row;
}

afterEach(() => {
  vi.clearAllMocks();
});

beforeEach(() => {
  assetBody = before;
  taxonomyBody = taxonomy;
  // The asset and taxonomy reads share one client; route them by path.
  api.apiGet.mockImplementation((path: string) => {
    if (path.includes("/v1/taxonomy")) return Promise.resolve(taxonomyBody);
    if (path === "/v1/assets") {
      const b = assetBody as Record<string, unknown>;
      return Promise.resolve({
        items: [{ id: b["id"], display_name: b["display_name"], status: b["status"] }],
        next_cursor: null,
      });
    }
    return Promise.resolve(assetBody);
  });
  // Default: the location tree route is dormant (backend flag OFF -> 404), so
  // the section hides unless a test opts in with a resolved value.
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  // Default: the relation surface is dormant too (flag OFF -> 404).
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
});

describe("AssetDetailPage", () => {
  test("editing quantity patches via PATCH and shows the superseded prior value in history", async () => {
    assetBody = before;
    api.apiPatch.mockImplementation(() => {
      assetBody = after;
      return Promise.resolve(after);
    });
    renderPage();

    // SG-338: name/amount editing now lives in More > Edit name and amount.
    await screen.findByRole("heading", { name: "Milk" });
    await openMore();
    fireEvent.click(await screen.findByRole("button", { name: "Edit name and amount" }));
    fireEvent.change(await screen.findByLabelText("Quantity"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(api.apiPatch).toHaveBeenCalledWith(
        "/v1/assets/asset-1",
        expect.objectContaining({ display_name: "Milk", quantity: 3 }),
        { household_id: "hh" },
        { "If-Match": "1" }
      )
    );
    // SG-324 P3: superseded rows stay in History, not Details — the Details
    // "Replaced" badge is gone; SG-318 W3: "asset.update" is the "Updated" history row (was "Asset Update").
    // SG-338: History now stays folded until opened — same entries.
    await openHistory();
    expect(screen.queryByText("Replaced")).toBeNull();
    expect(await screen.findByText("Updated", { exact: false })).toBeInTheDocument();
  });

  test("a needs_evidence asset offers hand entry beside its detail and refuses an empty date", async () => {
    assetBody = needsEvidence;
    api.enterManualExpiry.mockResolvedValue({ assertion: null, resolved_review_task_ids: [] });
    renderPage();

    // SG-351: one quiet editor per pack — the date row (native input +
    // app-words preview) plus a single Save; empty stays refused.
    const row = await openPackEdit("asset-1");
    const dateInput = within(row).getByLabelText("Date") as HTMLInputElement;
    expect(dateInput.value).toBe("");
    expect(within(row).getByTestId("pack-date-words")).toHaveTextContent("No date");
    const save = within(row).getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();

    fireEvent.change(dateInput, { target: { value: "2030-05-06" } });
    expect(within(row).getByTestId("pack-date-words")).toHaveTextContent("6 May 2030");
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);

    await waitFor(() =>
      expect(api.enterManualExpiry).toHaveBeenCalledWith(
        "asset-1",
        "hh",
        expect.objectContaining({ expiry_date: "2030-05-06", source_evidence_ids: ["ev-1"] }),
        "a-exp"
      )
    );
  });
});

describe("EnrichButton per-press cap (SG-082)", () => {
  test("the item page carries no Enrich button (retired from page — SG-352 packet G3: No paid button on the item page)", async () => {
    assetBody = before;
    renderPage();

    // SG-352 G3 retired the paid button from this page (packet: "Remove the
    // EnrichButton and WebAlternates use from this page and the enrichMut
    // that serves it. Keep the EnrichButton export and its own tests"). The
    // property now lives with EnrichButton alone (see the tests below).
    await screen.findAllByTestId("pack-date");
    await openMore();
    await waitFor(() => expect(screen.queryByText(/Enrich/i)).toBeNull());
    expect(screen.queryByText(`Enrich costs up to $${ENRICH_PER_PRESS_CAP_USD.toFixed(2)} a press`)).toBeNull();
    expect(screen.queryByRole("button", { name: "Enrich" })).toBeNull();
  });

  test("cap helper refuses above the cap with a named reason (seen-to-fail) and allows below", () => {
    expect(enrichCapRefusal(0.01)).toBeNull();
    expect(enrichCapRefusal(0.06)).toBe(
      "Last spend $0.060000 is over the $0.05 cap, so Enrich stays off."
    );
  });

  test("a press above the cap is refused and never runs; below the cap it runs", () => {
    const run = vi.fn();
    const { rerender } = render(<EnrichButton lastSpendUsd={0.06} onRun={run} />);

    expect(screen.getByText("Enrich costs up to $0.05 a press")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Enrich" }));
    expect(run).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Last spend $0.060000 is over the $0.05 cap, so Enrich stays off."
    );

    rerender(<EnrichButton lastSpendUsd={0.01} onRun={run} />);
    fireEvent.click(screen.getByRole("button", { name: "Enrich" }));
    expect(run).toHaveBeenCalledTimes(1);
  });

  test("the item page sends no enrich request (retired from page — SG-352 packet G3: No paid button on the item page)", async () => {
    assetBody = before;
    api.apiPost.mockResolvedValue({ candidate_id: "cand-1", state: "proposed" });
    renderPage();

    // SG-352 G3 retired the wired Enrich handler from this page (packet: "no
    // enrichMut, no request"). No Enrich button exists to press, so no
    // /v1/enrich/ call can leave the page.
    await screen.findAllByTestId("pack-date");
    await openMore();
    await waitFor(() => expect(screen.queryByText(/Enrich/i)).toBeNull());

    await waitFor(() =>
      expect(api.apiPost.mock.calls.filter(([path]) => String(path).includes("/v1/enrich/"))).toEqual([])
    );
  });

  test("the item page shows no brand alternates (retired from page — SG-352 packet G3: No paid button on the item page)", async () => {
    assetBody = before;
    api.apiPost.mockResolvedValue({
      candidate_id: "cand-1",
      state: "proposed",
      web_alternates: [
        {
          field: "brand",
          value: "Jacobs Cronat Gold",
          source_type: "web:OpenFoodFacts",
          source_url: "https://world.openfoodfacts.org/api/v2/search?search_terms=Jacobs",
          retrieved_at: "2026-09-25T00:00:00+00:00",
        },
      ],
    });
    renderPage();

    // SG-352 G3 retired the alternates section from this page (packet:
    // "Remove the EnrichButton and WebAlternates use from this page"). The
    // Brand/Web wording property now lives with EnrichButton-adjacent
    // surfaces, not here.
    await screen.findAllByTestId("pack-date");
    await openMore();
    await waitFor(() => expect(screen.queryByText(/Enrich/i)).toBeNull());
    expect(screen.queryByRole("region", { name: "Web alternates" })).toBeNull();
    expect(screen.queryByText("Jacobs Cronat Gold")).toBeNull();
  });
});

describe("LocationsSection (SG-113)", () => {
  const fridge = { id: "loc-1", household_id: "hh", name: "Fridge", parent_id: null, created_at: null, updated_at: null };
  const freezer = { id: "loc-2", household_id: "hh", name: "Freezer", parent_id: null, created_at: null, updated_at: null };

  test("hides the whole section when the backend reports the tree disabled", async () => {
    assetBody = before;
    renderPage();

    await screen.findByRole("heading", { name: "Milk" });
    // SG-338: Locations now lives behind More — still hidden when dormant.
    await openMore();
    await waitFor(() => expect(screen.queryByText("Locations")).not.toBeInTheDocument());
  });

  test("shows the empty state for an asset with no assignments (never an error)", async () => {
    assetBody = before;
    api.fetchLocations.mockResolvedValueOnce({ items: [fridge] });
    renderPage();

    // SG-338: Locations now lives behind More — same empty state.
    await openMore();
    expect(await screen.findByText("Locations")).toBeInTheDocument();
    expect(await screen.findByText("No locations assigned")).toBeInTheDocument();
  });

  test("lists assigned locations, assigns from the select and unassigns", async () => {
    assetBody = { ...before, locations: [fridge] };
    api.fetchLocations.mockResolvedValueOnce({ items: [fridge, freezer] });
    api.assignAssetLocation.mockResolvedValue({ status: "assigned", asset_id: "asset-1", location_id: "loc-2" });
    api.unassignAssetLocation.mockResolvedValue({ status: "unassigned", asset_id: "asset-1", location_id: "loc-1" });
    renderPage();

    // SG-338: Locations now lives behind More — same rows. (The Where
    // heading fact above the packs also reads Fridge, so wait for the
    // section's own select and scope the row to it.)
    await openMore();
    const select = await screen.findByLabelText("Assign location");
    const locSection = select.closest("section") as HTMLElement;
    expect(within(locSection).getByText("Fridge")).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Fridge" })).not.toBeInTheDocument();

    fireEvent.change(select, { target: { value: "loc-2" } });
    await waitFor(() =>
      expect(api.assignAssetLocation).toHaveBeenCalledWith("asset-1", "loc-2", "hh")
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(api.unassignAssetLocation).toHaveBeenCalledWith("asset-1", "loc-1", "hh")
    );
  });
});

describe("RelationsSection (SG-114)", () => {
  const screwdriver = {
    id: "asset-2",
    household_id: "hh",
    display_name: "Screwdriver",
    asset_type: "product",
    status: "ACTIVE",
    quantity: null,
    unit: null,
    condition: null,
    version: 1,
    created_at: "2026-09-14T00:00:00+00:00",
    updated_at: null,
  };
  const relation = {
    id: "rel-1",
    household_id: "hh",
    from_asset_id: "asset-1",
    to_asset_id: "asset-2",
    relation_type: "contains",
    direction: "outgoing" as const,
    created_at: null,
    updated_at: null,
  };

  test("hides the whole section when the backend reports relations disabled", async () => {
    assetBody = before;
    renderPage();

    await screen.findByRole("heading", { name: "Milk" });
    // SG-338: relations now live behind More — still hidden when dormant.
    await openMore();
    await waitFor(() => expect(screen.queryByText("Related assets")).not.toBeInTheDocument());
  });

  test("shows the empty state for an unlinked asset (never an error)", async () => {
    assetBody = before;
    api.fetchRelations.mockResolvedValueOnce({ items: [] });
    api.fetchHouseholdAssets.mockResolvedValueOnce({ items: [before, screwdriver], next_cursor: null });
    renderPage();

    // SG-338: relations now live behind More — same empty state.
    await openMore();
    expect(await screen.findByText("Related assets")).toBeInTheDocument();
    expect(await screen.findByText("No related assets")).toBeInTheDocument();
  });

  test("lists both directions, creates a link and deletes one", async () => {
    assetBody = { ...before, relations: [relation] };
    api.fetchRelations.mockResolvedValue({ items: [relation] });
    api.fetchHouseholdAssets.mockResolvedValue({ items: [before, screwdriver], next_cursor: null });
    api.createRelation.mockResolvedValue(relation);
    api.deleteRelation.mockResolvedValue({ status: "deleted", id: "rel-1" });
    renderPage();

    // SG-338: relations now live behind More — same rows.
    await openMore();
    // The linked asset is named and its type is labelled in plain words from
    // this asset (SG-301 G2: the raw "(type, direction)" pair is gone).
    expect(await screen.findByText("(Contains)")).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Screwdriver" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Related asset"), { target: { value: "asset-2" } });
    fireEvent.change(screen.getByLabelText("Relation type"), { target: { value: "contains" } });
    fireEvent.click(screen.getByRole("button", { name: "Link" }));
    await waitFor(() =>
      expect(api.createRelation).toHaveBeenCalledWith("asset-1", "asset-2", "contains", "hh")
    );

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() =>
      expect(api.deleteRelation).toHaveBeenCalledWith("asset-1", "rel-1", "hh")
    );
  });
});

const classifiedFood = {
  ...before,
  assertions: [
    classificationAssertion("a-class", "food_beverages", { critical: 1, urgent: 7, upcoming: 30 }),
    assertion(
      "a-exp-old",
      "plugin:expiry-tracker/expiry_date",
      { expiry_date: "2020-01-01", date_type: "expiry_date" },
      "superseded",
      "2026-01-01T00:00:00+00:00"
    ),
    assertion(
      "a-exp",
      "plugin:expiry-tracker/expiry_date",
      { expiry_date: "2030-05-06", date_type: "best_before" },
      "accepted",
      "2026-01-02T00:00:00+00:00"
    ),
  ],
};

function assetReads(): number {
  return api.apiGet.mock.calls.filter(([path]) => String(path).includes("/v1/assets/asset-1")).length;
}

describe("classification control (SG-258)", () => {
  test("lists active categories, shows the current one, saves with the token and re-reads", async () => {
    assetBody = {
      ...before,
      assertions: [classificationAssertion("a-class", "food_beverages", { upcoming: 30 })],
    };
    api.classifyAsset.mockResolvedValue({});
    renderPage();

    // SG-338: the shelf-life control now lives behind More — same control.
    await openMore();
    const select = await screen.findByLabelText("Shelf life");
    const options = within(select).getAllByRole("option").map((option) => option.textContent);
    expect(options).toEqual(
      expect.arrayContaining([
        "Food & beverages",
        "Household chemicals",
        "Documents/other",
        "Non-perishable",
      ])
    );
    expect(options).not.toContain("Retired category");
    expect(select).toHaveValue("food_beverages");

    const beforeReads = assetReads();
    fireEvent.change(select, { target: { value: "documents_other" } });
    assetBody = {
      ...before,
      assertions: [classificationAssertion("a-class-2", "documents_other", { upcoming: 30, long_lead: 60 })],
    };
    fireEvent.click(screen.getByRole("button", { name: "Save shelf life" }));

    await waitFor(() =>
      expect(api.classifyAsset).toHaveBeenCalledWith("asset-1", "hh", "documents_other", "a-class")
    );
    await waitFor(() => expect(assetReads()).toBeGreaterThan(beforeReads));
    expect(await screen.findByText("Shelf life saved.")).toBeInTheDocument();
  });

  test("a 409 shows the reload message and re-reads the asset", async () => {
    assetBody = {
      ...before,
      assertions: [classificationAssertion("a-class", "food_beverages", { upcoming: 30 })],
    };
    api.classifyAsset.mockRejectedValue(new Error("This item changed; reload the asset"));
    renderPage();

    // SG-338: the shelf-life control now lives behind More — same control.
    await openMore();
    const beforeReads = assetReads();
    fireEvent.change(await screen.findByLabelText("Shelf life"), {
      target: { value: "household_chemicals" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save shelf life" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This item changed; reload the asset"
    );
    await waitFor(() => expect(assetReads()).toBeGreaterThan(beforeReads));
  });

  test("an empty taxonomy shows a message instead of an empty select", async () => {
    taxonomyBody = { plugins: [] };
    renderPage();

    // SG-338: the shelf-life section now lives behind More — same message.
    await openMore();
    expect(
      await screen.findByText("No shelf life options are available.")
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Shelf life")).not.toBeInTheDocument();
  });

  test("a move to Non-perishable confirms before clearing the active date", async () => {
    assetBody = classifiedFood;
    api.classifyAsset.mockResolvedValue({});
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderPage();

    // SG-338: the shelf-life control now lives behind More — same control.
    await openMore();
    const select = await screen.findByLabelText("Shelf life");
    fireEvent.change(select, { target: { value: "non_perishable" } });
    fireEvent.click(screen.getByRole("button", { name: "Save shelf life" }));

    expect(confirm).toHaveBeenCalledWith(
      "This will clear the active date; the old value stays in the audit."
    );
    expect(api.classifyAsset).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByRole("button", { name: "Save shelf life" }));
    await waitFor(() =>
      expect(api.classifyAsset).toHaveBeenCalledWith("asset-1", "hh", "non_perishable", "a-class")
    );
    confirm.mockRestore();
  });
});

describe("ExpiryEntryForm integration (SG-258)", () => {
  test("pre-fills the active expiry row, never the superseded one", async () => {
    assetBody = classifiedFood;
    renderPage();

    // SG-351: the quiet pack editor pre-fills the active date with its kind
    // and app-words preview; one Save writes only what changed. The kept-date
    // note stays in More.
    const row = await openPackEdit("asset-1");
    const editor = within(row).getByTestId("pack-editor-asset-1");
    expect(within(editor).getByLabelText("Date")).toHaveValue("2030-05-06");
    expect(within(editor).getByTestId("pack-date-words")).toHaveTextContent("6 May 2030");
    expect(within(editor).getByLabelText("Date type")).toHaveValue("best_before");
    expect(within(editor).getByRole("button", { name: "Save" })).toBeDisabled();
    await openMore();
    expect(
      screen.getByText("The date is kept when the category changes; check it still applies.")
    ).toBeInTheDocument();
  });

  test("Clear writes the null active and empties the form", async () => {
    assetBody = classifiedFood;
    api.clearExpiryDate.mockImplementation(() => {
      assetBody = {
        ...before,
        assertions: [
          classificationAssertion("a-class", "food_beverages", { critical: 1, urgent: 7, upcoming: 30 }),
          assertion(
            "a-exp",
            "plugin:expiry-tracker/expiry_date",
            { expiry_date: "2030-05-06", date_type: "best_before" },
            "superseded",
            "2026-01-02T00:00:00+00:00"
          ),
          assertion(
            "a-exp-cleared",
            "plugin:expiry-tracker/expiry_date",
            null,
            "accepted",
            "2026-01-03T00:00:00+00:00"
          ),
        ],
      };
      return Promise.resolve({ asset_id: "asset-1", assertion: null });
    });
    renderPage();

    // SG-351: Clear date quietly empties the draft; the single Save sends the
    // clear with the active token, then the draft reads empty.
    const editRow = await openPackEdit("asset-1");
    const editor = within(editRow).getByTestId("pack-editor-asset-1");
    fireEvent.click(within(editor).getByRole("button", { name: "Clear date" }));
    expect((within(editor).getByLabelText("Date") as HTMLInputElement).value).toBe("");
    fireEvent.click(within(editor).getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(api.clearExpiryDate).toHaveBeenCalledWith("asset-1", "hh", "a-exp")
    );
    await waitFor(() => expect(screen.getByLabelText("Date")).toHaveValue(""));
    expect(screen.queryByRole("button", { name: "Clear date" })).not.toBeInTheDocument();
  });

  test("a proposed row offers Accept date and sends the active token", async () => {
    api.enterManualExpiry.mockResolvedValue({});
    assetBody = {
      ...before,
      assertions: [
        classificationAssertion("a-class", "food_beverages", { critical: 1, urgent: 7, upcoming: 30 }),
        assertion(
          "a-proposed",
          "plugin:expiry-tracker/expiry_date",
          { expiry_date: "2030-05-06", date_type: "expiry_date" },
          "proposed",
          "2026-01-02T00:00:00+00:00"
        ),
      ],
    };
    renderPage();

    // SG-338: the manual date form now lives in the pack row's Edit.
    await openPackEdit("asset-1");
    fireEvent.click(await screen.findByRole("button", { name: "Accept date" }));

    await waitFor(() =>
      expect(api.enterManualExpiry).toHaveBeenCalledWith(
        "asset-1",
        "hh",
        expect.objectContaining({ expiry_date: "2030-05-06" }),
        "a-proposed"
      )
    );
  });

  test("a documents row shows the form with Valid until", async () => {
    assetBody = {
      ...before,
      assertions: [
        classificationAssertion("a-doc", "documents_other", { upcoming: 30, long_lead: 60 }),
        assertion(
          "a-doc-exp",
          "plugin:expiry-tracker/expiry_date",
          null,
          "accepted",
          "2026-01-02T00:00:00+00:00"
        ),
      ],
    };
    renderPage();

    // SG-351: the quiet pack editor defaults a documents pack to Valid until
    // (no Manual card on this page any more).
    const docRow = await openPackEdit("asset-1");
    const docEditor = within(docRow).getByTestId("pack-editor-asset-1");
    expect(within(docEditor).queryByText("Manual date entry")).toBeNull();
    expect(within(docEditor).queryByText("Manual expiry entry")).toBeNull();
    expect(within(docEditor).getByLabelText("Date type")).toHaveValue("valid_until");
  });

  test("a non-perishable row hides the form", async () => {
    assetBody = {
      ...before,
      assertions: [classificationAssertion("a-none", "non_perishable", {})],
    };
    renderPage();

    // SG-338: a non-perishable pack keeps the date form hidden even with
    // its row editor open — same rule, opened editor.
    const npRow = await openPackEdit("asset-1");
    await screen.findByRole("heading", { name: "Milk" });
    expect(within(npRow).queryByText("Manual expiry entry")).not.toBeInTheDocument();
    expect(screen.queryByText("Manual date entry")).not.toBeInTheDocument();
  });

  test("an unclassified item says what comes next and keeps the date form hidden (SG-270 G5)", async () => {
    assetBody = before;
    renderPage();
    // SG-338: the guidance now reads in More about this item; no date form
    // intrudes before a pack row's Edit is opened. (The opened per-pack
    // editor deliberately offers a date field even unclassified — T3 —
    // so the form check stays at page level here.)
    await openMore();
    expect(
      await screen.findByText("Choose a shelf life, then add a date if it has one.")
    ).toBeInTheDocument();
    expect(screen.queryByText("Manual expiry entry")).not.toBeInTheDocument();
    expect(screen.queryByText("Manual date entry")).not.toBeInTheDocument();
  });
});

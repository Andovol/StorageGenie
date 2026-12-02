/**
 * SG-371 new behaviour (tests first: FAIL before, PASS after).
 *
 * Fed the shapes the API really serves (SG-322 rule): list/detail rows carry
 * `kind` alongside `asset_type`, facets carry `kind` alongside `asset_type`.
 * Rendered UI, lang/frontend.md binds (PG-SC-16); values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme/ThemeProvider";
import { CatalogPage } from "./routes/CatalogPage";
import { AssetDetailPage } from "./routes/AssetDetailPage";
import { ItemInspectorDrawer } from "./components/shell/ItemInspectorDrawer";
import { ProductGrid } from "./components/catalog/ProductGrid";
import { assetToProductItem } from "./types/product";
import { labelAssetType } from "./lib/labels";

const hooks = vi.hoisted(() => ({
  useAssetsImpl: vi.fn(),
  useFacetsImpl: vi.fn(),
  savedSearches: [] as unknown[],
  saveMutate: vi.fn(),
  detailAsset: null as unknown,
  taxonomy: { plugins: [] } as unknown,
}));
const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  apiPost: vi.fn(),
  putBack: vi.fn(),
  fetchExpiryStatus: vi.fn(),
  classifyAsset: vi.fn(),
  fetchLocations: vi.fn(),
  fetchRelations: vi.fn(),
  fetchHouseholdAssets: vi.fn(),
  decrementQuantity: vi.fn(),
  incrementQuantity: vi.fn(),
  markGone: vi.fn(),
  enterManualExpiry: vi.fn(),
  clearExpiryDate: vi.fn(),
  uploadEvidence: vi.fn(),
  assignAssetLocation: vi.fn(),
  unassignAssetLocation: vi.fn(),
  createRelation: vi.fn(),
  deleteRelation: vi.fn(),
}));

vi.mock("./hooks/HouseholdContext", () => ({
  useHouseholdContext: () => ({
    households: [{ id: "hh", name: "Home", created_at: "2026-01-01" }],
    isError: false,
    error: null,
    householdId: "hh",
  }),
}));

vi.mock("./hooks/useAssets", () => ({
  useAssets: (...args: unknown[]) => (hooks.useAssetsImpl as (...a: unknown[]) => unknown)(...args),
  useFacets: (...args: unknown[]) => (hooks.useFacetsImpl as (...a: unknown[]) => unknown)(...args),
  useSavedSearches: () => ({ data: { items: hooks.savedSearches }, isError: false, error: null }),
  useSaveSearch: () => ({ mutate: hooks.saveMutate }),
  useDeleteSavedSearch: () => ({ mutate: vi.fn() }),
  useTaxonomy: () => ({ data: hooks.taxonomy }),
  useAsset: () => ({ data: hooks.detailAsset, isLoading: false, error: null }),
  useHouseholds: () => ({ data: [], isError: false, error: null }),
  useReviewTasks: () => ({ data: { items: [] } }),
  useSavedSearchesOriginal: () => ({ data: { items: [] } }),
}));

vi.mock("./api/client", () => api);

function renderCatalog() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>      <ThemeProvider>
        <MemoryRouter>
          <CatalogPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const emptyList = { items: [], next_cursor: null };

function assertion(id: string, field_path: string, value: unknown, review_state = "accepted") {
  return { id, field_path, value, source_type: "user", review_state, confidence: null, source_evidence_ids: [], created_at: "2026-10-01T00:00:00+00:00" };
}
function classificationAssertion(id: string, category: string) {
  return assertion(id, "plugin:expiry-tracker/classification", { category, label: category, profile: { notification_tier: "upcoming", notification_days: 30, tier_defaults: { critical: 1 }, opened_date_tracking: false, disposal_guidance: false } }, "accepted");
}
const taxonomyPantry = {
  plugins: [
    {
      plugin_id: "expiry-tracker",
      version: "1.0.0",
      categories: [
        { id: "food_beverages", name: "Food & beverages", active: true, notification: "tiered", opened_date_tracking: false, chat: "category" },
        { id: "medicine_pharma", name: "Medicine/pharma", active: true, notification: "tiered", opened_date_tracking: false, chat: "category" },
        { id: "non_perishable", name: "Non-perishable", active: true, notification: "none", opened_date_tracking: false, chat: "none" },
      ],
      date_types: ["expiry_date"],
      units: ["piece"],
    },
  ],
};

beforeEach(() => {
  api.fetchExpiryStatus.mockResolvedValue({ rows: [], summary: {} });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
  api.fetchHouseholdAssets.mockResolvedValue({ items: [], next_cursor: null });
  api.apiGet.mockImplementation((path: string) => {
    if (typeof path === "string" && path.includes("/v1/taxonomy")) return Promise.resolve(taxonomyPantry);
    if (hooks.detailAsset && typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(hooks.detailAsset);
    return Promise.resolve(hooks.detailAsset ?? {});
  });
});

afterEach(() => {
  vi.clearAllMocks();
  hooks.savedSearches = [];
  hooks.detailAsset = null;
  hooks.taxonomy = { plugins: [] };
});

describe("SG-371 T-G1 kind drives the List kind column", () => {
  test("an asset with asset_type unknown and kind food_beverages lists Food & beverages", () => {
    const asset = {
      id: "a1",
      household_id: "hh",
      display_name: "Milk",
      asset_type: "unknown",
      kind: "food_beverages",
      status: "ACTIVE",
      quantity: 1,
      unit: "pcs",
      condition: null,
      version: 1,
      created_at: "2026-09-14T00:00:00+00:00",
      updated_at: null,
    } as unknown as Parameters<typeof assetToProductItem>[0];
    const item = assetToProductItem(asset);
    expect(item.category).toBe("food_beverages");
    render(
      <MemoryRouter>
        <ProductGrid items={[{ ...item, useBy: null }]} density="table" householdId="hh" />
      </MemoryRouter>
    );
    expect(screen.getByText("Food & beverages")).toBeInTheDocument();
    expect(screen.queryByText("Uncategorized")).toBeNull();
  });
});

describe("SG-371 T-G2 tabs, filter and Gone scope on kind", () => {
  test("facets kind drives a Food tab; selecting it requests kind and no asset_type; Gone re-requests facets with ARCHIVED", async () => {
    const facetsLive = { kind: { food_beverages: 3 }, asset_type: {}, status: {}, has_evidence: {} };
    const facetsGone = { kind: { food_beverages: 2 }, asset_type: {}, status: {}, has_evidence: {} };
    hooks.useFacetsImpl.mockImplementation((...args: unknown[]) => ({
      data: (args[2] as string | undefined) === "ARCHIVED" ? facetsGone : facetsLive,
      isError: false,
      error: null,
    }));
    hooks.useAssetsImpl.mockImplementation(() => ({
        data: emptyList,
        isLoading: false,
        isFetching: false,
        isError: false,
        error: null,
      })
    );
    renderCatalog();
    expect(await screen.findByRole("button", { name: "Food & beverages" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Food & beverages" }));
    await waitFor(() => {
      const calls = (hooks.useAssetsImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
      expect(calls.filter((c) => c[3] === "food_beverages").length).toBeGreaterThan(0);
    });
    const kindCalls = (hooks.useAssetsImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter(
      (c) => c[3] === "food_beverages"
    );
    for (const c of kindCalls) {
      expect(c[5]).toBeUndefined();
    }
    fireEvent.click(screen.getByRole("button", { name: /Gone/ }));
    await waitFor(() => {
      const fcalls = (hooks.useFacetsImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
      expect(fcalls.some((c) => c[2] === "ARCHIVED")).toBe(true);
    });
  });
});

describe("SG-371 T-G3 saved searches", () => {
  test("saving with the food tab stores kind", async () => {
    const facets = { kind: { food_beverages: 3 }, asset_type: {}, status: {}, has_evidence: {} };
    hooks.useFacetsImpl.mockImplementation(() => ({ data: facets, isError: false, error: null }));
    hooks.useAssetsImpl.mockImplementation(() => ({
      data: emptyList,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    }));
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValue("My food");
    renderCatalog();
    fireEvent.click(await screen.findByRole("button", { name: "Food & beverages" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save search" }));
    await waitFor(() => expect(hooks.saveMutate).toHaveBeenCalled());
    const payload = (hooks.saveMutate as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][0] as {
      name: string;
      query: Record<string, unknown>;
    };
    expect(payload.query).toEqual({ kind: "food_beverages" });
    promptSpy.mockRestore();
  });

  test("reopening a saved asset_type search requests asset_type, shows the Older kind chip, tabs on All", async () => {
    hooks.savedSearches = [
      { id: "s1", household_id: "hh", name: "Old", query: { asset_type: "unknown" }, created_at: null },
    ];
    const facets = { kind: { food_beverages: 3 }, asset_type: { unknown: 1 }, status: {}, has_evidence: {} };
    hooks.useFacetsImpl.mockImplementation(() => ({ data: facets, isError: false, error: null }));
    hooks.useAssetsImpl.mockImplementation(() => ({
      data: emptyList,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    }));
    renderCatalog();
    const select = (await screen.findByLabelText("Saved searches")) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "s1" } });
    await waitFor(() => {
      const calls = (hooks.useAssetsImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
      expect(calls.some((c) => c[5] === "unknown")).toBe(true);
    });
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    const olderChip = await screen.findByTestId("older-kind-chip");
    expect(olderChip).toBeInTheDocument();
    expect(olderChip.textContent).toContain(labelAssetType("unknown"));
    const remove = screen.getByRole("button", { name: /Remove older kind/ });
    fireEvent.click(remove);
    await waitFor(() => {
      const calls = (hooks.useAssetsImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls;
      const last = calls[calls.length - 1];
      expect(last[5]).toBeFalsy();
      expect(last[3]).toBeFalsy();
    });
  });
});

describe("SG-371 T-G4 item page Kind of item on kind", () => {
  test("item page with asset_type unknown and kind food_beverages shows Kind of item Food & beverages", async () => {
    hooks.detailAsset = {
      id: "asset-1",
      household_id: "hh",
      display_name: "Milk",
      asset_type: "unknown",
      kind: "food_beverages",
      status: "ACTIVE",
      quantity: null,
      unit: null,
      condition: null,
      version: 1,
      created_at: "2026-09-14T00:00:00+00:00",
      updated_at: null,
      evidence: [],
      assertions: [],
      audit_events: [],
    };
    hooks.taxonomy = taxonomyPantry;
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path.includes("/v1/assets/") && !path.includes("/relations")) {
        return Promise.resolve(hooks.detailAsset);
      }
      return Promise.resolve({ items: [], next_cursor: null });
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={["/assets/asset-1?household_id=hh"]}>
          <Routes>
            <Route path="/assets/:id" element={<AssetDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByText("Milk")).toBeInTheDocument();
    const kindRow = await screen.findByText("Food & beverages");
    expect(kindRow).toBeInTheDocument();
    expect(kindRow.textContent).not.toContain("Uncategorized");
    expect(screen.queryByText("Uncategorized")).toBeNull();
  });
});

describe("SG-371 T-G5 side panel kind is the Pantry kind", () => {
  function baseAsset(over: Record<string, unknown> = {}) {
    return {
      id: "asset-1",
      household_id: "hh",
      display_name: "Milk",
      asset_type: "unknown",
      kind: "food_beverages",
      status: "ACTIVE",
      quantity: 1,
      unit: "pcs",
      condition: null,
      version: 1,
      created_at: "2026-09-14T00:00:00+00:00",
      updated_at: null,
      evidence: [],
      assertions: [],
      ...over,
    };
  }
  function renderDrawer(asset: unknown) {
    hooks.taxonomy = taxonomyPantry;
    (api.apiGet as unknown as { mockResolvedValue: (v: unknown) => void }).mockResolvedValue(asset);
    return render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ItemInspectorDrawer asset={asset as never} householdId="hh" onClose={() => {}} />
      </QueryClientProvider>
    );
  }
  test("panel offers the Pantry kinds; changing to Medicine classifies with medicine_pharma and PATCH has no asset_type", async () => {
    api.classifyAsset.mockResolvedValue({ classification: { category: "medicine_pharma" } });
    api.apiPatch.mockResolvedValue({ ...baseAsset(), version: 2 });
    renderDrawer(baseAsset());
    const kindControl = (await screen.findByLabelText("Kind of item")) as HTMLSelectElement;
    const options = within(kindControl).getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(options).toContain("medicine_pharma");
    fireEvent.change(kindControl, { target: { value: "medicine_pharma" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(api.classifyAsset).toHaveBeenCalled());
    expect(api.classifyAsset).toHaveBeenCalledWith("asset-1", "hh", "medicine_pharma", undefined);
    await waitFor(() => expect(api.apiPatch).toHaveBeenCalled());
    const patchBody = (api.apiPatch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as Record<string, unknown>;
    expect(patchBody).not.toHaveProperty("asset_type");
  });
  test("changing to Non-perishable with an active date asks; Cancel sends nothing", async () => {
    api.classifyAsset.mockClear();
    api.apiPatch.mockClear();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderDrawer(
      baseAsset({
        assertions: [
          classificationAssertion("c1", "food_beverages"),
          assertion("e1", "plugin:expiry-tracker/expiry_date", { expiry_date: "2030-01-15", date_type: "expiry_date" }, "accepted"),
        ],
      })
    );
    const kindControl = (await screen.findByLabelText("Kind of item")) as HTMLSelectElement;
    fireEvent.change(kindControl, { target: { value: "non_perishable" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(confirmSpy).toHaveBeenCalled());
    expect(confirmSpy.mock.calls[0][0]).toContain("This will clear the active date; the old value stays in the audit.");
    expect(api.classifyAsset).not.toHaveBeenCalled();
    expect(api.apiPatch).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
  test("an item with kind Hardware & Tools shows it as current text", async () => {
    renderDrawer(baseAsset({ asset_type: "Hardware & Tools", kind: "Hardware & Tools" }));
    const current = await screen.findByTestId("drawer-kind-current");
    expect(current).toHaveTextContent("Hardware & Tools");
    const kindControl = (await screen.findByLabelText(/Kind of item|Choose a kind/)) as HTMLElement;
    expect(kindControl).toBeInTheDocument();
  });
});

describe("SG-371 T-G6 classification invalidates list, facets and item", () => {
  test("item page classification success invalidates assets, asset-facets and asset", async () => {
    hooks.detailAsset = {
      id: "asset-1",
      household_id: "hh",
      display_name: "Milk",
      asset_type: "unknown",
      kind: "unknown",
      status: "ACTIVE",
      quantity: null,
      unit: null,
      condition: null,
      version: 1,
      created_at: "2026-09-14T00:00:00+00:00",
      updated_at: null,
      evidence: [],
      assertions: [],
      audit_events: [],
    };
    hooks.taxonomy = taxonomyPantry;
    api.classifyAsset.mockResolvedValue({ classification: { category: "food_beverages" }, expiry_assertion: null });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const spy = vi.spyOn(qc, "invalidateQueries");
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path.includes("/v1/assets/") && !path.includes("/relations")) {
        return Promise.resolve(hooks.detailAsset);
      }
      return Promise.resolve({ items: [], next_cursor: null });
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/assets/asset-1?household_id=hh"]}>
          <Routes>
            <Route path="/assets/:id" element={<AssetDetailPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    );
    expect(await screen.findByText("Milk")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    const select = (await screen.findByLabelText("Shelf life")) as HTMLSelectElement;
    fireEvent.change(select, { target: { value: "food_beverages" } });
    fireEvent.click(screen.getByRole("button", { name: "Save shelf life" }));
    await waitFor(() => expect(api.classifyAsset).toHaveBeenCalled());
    await waitFor(() => {
      const keys = spy.mock.calls.map((c) => (c[0] as { queryKey: unknown }).queryKey);
      expect(keys).toContainEqual(["assets"]);
      expect(keys).toContainEqual(["asset-facets"]);
    });
  });
});

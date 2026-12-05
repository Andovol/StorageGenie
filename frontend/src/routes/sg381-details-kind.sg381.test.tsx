/**
 * SG-381 I61 + I67 (tests first: FAIL before, PASS after).
 *
 * Fed the shapes the API really serves (SG-322 rule): list/detail rows carry
 * `kind` alongside `asset_type`; classification rows carry
 * `{category, label, profile}` (backend/tests/test_sg369_effective_kind.py
 * SG-322 rule). Rendered UI, lang/frontend.md binds (PG-SC-16); values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import { CatalogPage } from "./CatalogPage";
import { AssetDetailPage } from "./AssetDetailPage";
import { labelAssetType } from "../lib/labels";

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

vi.mock("../hooks/HouseholdContext", () => ({
  useHouseholdContext: () => ({
    households: [{ id: "hh", name: "Home", created_at: "2026-01-01" }],
    isError: false,
    error: null,
    householdId: "hh",
  }),
}));

vi.mock("../hooks/useAssets", () => ({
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

vi.mock("../api/client", () => api);

function renderCatalog() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <MemoryRouter>
          <CatalogPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function renderDetail() {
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

function baseDetailAsset(over: Record<string, unknown> = {}) {
  return {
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
    ...over,
  };
}

describe("SG-381 T-1 I61 Details shows the effective kind", () => {
  test("asset_type unknown + kind food_beverages shows one Kind Food & beverages, no Uncategorized", async () => {
    hooks.detailAsset = baseDetailAsset({
      asset_type: "unknown",
      kind: "food_beverages",
      assertions: [
        assertion("a-type", "asset_type", "unknown"),
        classificationAssertion("a-class", "food_beverages"),
      ],
    });
    hooks.taxonomy = taxonomyPantry;
    renderDetail();
    expect(await screen.findByText("Milk")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    const detailsHeading = await screen.findByText("Details");
    const details = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement;
    expect(within(details).getByText("Kind of item: Food & beverages")).toBeInTheDocument();
    expect(within(details).getAllByText(/Kind of item/).length).toBe(1);
    expect(screen.queryByText("Uncategorized")).toBeNull();
  });
});

describe("SG-381 T-2 keep free-typed kind", () => {
  test("kind Hardware & Tools shows Kind of item Hardware & Tools", async () => {
    hooks.detailAsset = baseDetailAsset({
      display_name: "Hammer",
      asset_type: "Hardware & Tools",
      kind: "Hardware & Tools",
      assertions: [assertion("a-type", "asset_type", "Hardware & Tools")],
    });
    hooks.taxonomy = taxonomyPantry;
    renderDetail();
    expect(await screen.findByText("Hammer")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    const detailsHeading = await screen.findByText("Details");
    const details = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement;
    expect(within(details).getByText("Kind of item: Hardware & Tools")).toBeInTheDocument();
  });
});

describe("SG-381 T-3 keep never-classified", () => {
  test("kind unknown shows Kind of item Uncategorized", async () => {
    hooks.detailAsset = baseDetailAsset({
      asset_type: "unknown",
      kind: "unknown",
      assertions: [assertion("a-type", "asset_type", "unknown")],
    });
    hooks.taxonomy = taxonomyPantry;
    renderDetail();
    expect(await screen.findByText("Milk")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    const detailsHeading = await screen.findByText("Details");
    const details = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement;
    expect(within(details).getByText("Kind of item: Uncategorized")).toBeInTheDocument();
  });
});

describe("SG-381 T-4 keep Shelf life repeat drop", () => {
  test("Shelf life equal to effective kind stays hidden", async () => {
    hooks.detailAsset = {
      ...baseDetailAsset({ asset_type: "product", kind: "food_beverages" }),
      display_name: "Juice",
      assertions: [
        assertion("a-kind", "asset_type", "food_beverages", "accepted"),
        classificationAssertion("a-shelf", "food_beverages"),
      ],
    };
    hooks.taxonomy = taxonomyPantry;
    renderDetail();
    await screen.findByRole("heading", { name: "Juice" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    const detailsHeading = await screen.findByText("Details");
    const details = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement;
    expect(within(details).getByText("Kind of item: Food & beverages")).toBeInTheDocument();
    expect(within(details).queryByText(/Shelf life/)).toBeNull();
  });
});

describe("SG-381 T-5 I67 one Older kind chip", () => {
  test("old asset_type search shows Older kind once; Remove drops asset_type", async () => {
    hooks.savedSearches = [
      { id: "s1", household_id: "hh", name: "Old uncategorized", query: { asset_type: "unknown" }, created_at: null },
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
    expect(screen.getAllByText(/Older kind: Uncategorized/).length).toBe(1);
    expect(labelAssetType("unknown")).toBe("Uncategorized");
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

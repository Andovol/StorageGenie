import { describe, expect, test, vi, afterEach, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AssetDetailPage } from "./routes/AssetDetailPage";

// SG-348 G1 tests-first: the carried partial-save notice shows once.
// Fed the shapes the API really sends (copies routes/AssetDetailPage.test.tsx).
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
vi.mock("./api/client", () => api);

const taxonomy = {
  plugins: [
    {
      plugin_id: "expiry-tracker",
      version: "1.0.0",
      categories: [
        { id: "food_beverages", name: "Food & beverages", active: true, notification: "tiered-30-7-1", opened_date_tracking: false, chat: "category" },
        { id: "non_perishable", name: "Non-perishable", active: true, notification: "none", opened_date_tracking: false, chat: "none" },
      ],
      date_types: ["expiry_date", "valid_until"],
      units: ["piece"],
    },
  ],
};

const assetBody = {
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
  evidence: [],
  assertions: [],
  audit_events: [],
};

function renderWithState(state: unknown, path = "/assets/asset-1?household_id=hh&sg347_unsaved=date") {
  let observed: unknown = "unset";
  function Probe() {
    const loc = useLocation();
    observed = loc.state;
    return null;
  }
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[{ pathname: "/assets/asset-1", search: "?household_id=hh&sg347_unsaved=date", state } as never]}>
        <Routes>
          <Route path="/assets/:id" element={<><AssetDetailPage /><Probe /></>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
  void path;
  return () => observed;
}

beforeEach(() => {
  api.apiGet.mockImplementation((p: string) => {
    if (p.includes("/v1/taxonomy")) return Promise.resolve(taxonomy);
    if (p === "/v1/assets") return Promise.resolve({ items: [], next_cursor: null });
    return Promise.resolve(assetBody);
  });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-348 G1 carried notice", () => {
  test("with state notice shows that text once in a role=status element", async () => {
    renderWithState({ notice: "Item added; its date did not save — set it below" });
    const el = await screen.findByText("Item added; its date did not save — set it below");
    expect(el).toBeInTheDocument();
    expect(el).toHaveAttribute("role", "status");
    expect(screen.getAllByText("Item added; its date did not save — set it below")).toHaveLength(1);
  });

  test("without state shows no such element", async () => {
    renderWithState(null);
    await screen.findByRole("heading", { name: "Milk" });
    expect(screen.queryByText(/did not save — set it below/)).toBeNull();
  });

  test("after the first render the router state is cleared (replace with null)", async () => {
    const readState = renderWithState({ notice: "Item added; its date did not save — set it below" });
    await screen.findByText("Item added; its date did not save — set it below");
    await waitFor(() => expect(readState()).toBeNull());
  });
});

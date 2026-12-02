import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AssetDetailPage, isCountedUnit } from "./AssetDetailPage";

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  apiPost: vi.fn(),
  uploadEvidence: vi.fn(),
  enterManualExpiry: vi.fn(),
  clearExpiryDate: vi.fn(),
  classifyAsset: vi.fn(),
  markGone: vi.fn(),
  putBack: vi.fn(),
  decrementQuantity: vi.fn(),
  incrementQuantity: vi.fn(),
  fetchLocations: vi.fn(),
  assignAssetLocation: vi.fn(),
  unassignAssetLocation: vi.fn(),
  fetchRelations: vi.fn(),
  createRelation: vi.fn(),
  deleteRelation: vi.fn(),
  fetchHouseholdAssets: vi.fn(),
}));
vi.mock("../api/client", () => api);

function assertion(id: string, field_path: string, value: unknown, review_state: string) {
  return { id, field_path, value, source_type: "user", review_state, confidence: null, source_evidence_ids: [], created_at: "2026-10-01T00:00:00+00:00" };
}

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

function shell(overrides: Record<string, unknown> = {}) {
  return {
    id: "asset-272",
    household_id: "hh",
    display_name: "Milk",
    asset_type: "product",
    status: "ACTIVE",
    gone_reason: null,
    quantity: 3,
    unit: "pcs",
    condition: null,
    version: 1,
    created_at: "2026-09-14T00:00:00+00:00",
    updated_at: null,
    evidence: [],
    audit_events: [],
    assertions: [],
    ...overrides,
  };
}

let assetBody: Record<string, unknown>;

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/assets/asset-272?household_id=hh"]}>
        <Routes>
          <Route path="/assets/:id" element={<AssetDetailPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

afterEach(() => {
  vi.clearAllMocks();
});

beforeEach(() => {
  api.apiGet.mockImplementation((path: string) => {
    if (path.includes("/v1/taxonomy")) return Promise.resolve(taxonomy);
    if (path === "/v1/assets") {
      const b = assetBody as Record<string, unknown>;
      return Promise.resolve({
        items: [{ id: b["id"], display_name: b["display_name"], status: b["status"] }],
        next_cursor: null,
      });
    }
    return Promise.resolve(assetBody);
  });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
});

function openMore() {
  fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
}

function moreScope() {
  // SG-365: the Use it up region name is gone (SG-364 G5); scope More by its toggle.
  return screen.getByRole("button", { name: "More about this item" }).parentElement as HTMLElement;
}

describe("AssetDetailPage SG-272 counted rule", () => {
  test("empty, pcs and bottles count; ml, g, kg and l are amounts", () => {
    expect(isCountedUnit(null)).toBe(true);
    expect(isCountedUnit("")).toBe(true);
    expect(isCountedUnit("pcs")).toBe(true);
    expect(isCountedUnit("bottles")).toBe(true);
    expect(isCountedUnit("piece")).toBe(true);
    expect(isCountedUnit("ml")).toBe(false);
    expect(isCountedUnit("g")).toBe(false);
    expect(isCountedUnit("kg")).toBe(false);
    expect(isCountedUnit("l")).toBe(false);
  });
});

describe("AssetDetailPage SG-272 quantities", () => {
  test("a counted item offers one-tap −1 and a way back up", async () => {
    assetBody = shell({ quantity: 3, unit: "pcs" });
    api.decrementQuantity.mockResolvedValue(shell({ quantity: 2, unit: "pcs" }));
    api.incrementQuantity.mockResolvedValue(shell({ quantity: 4, unit: "pcs" }));
    renderPage();
    // SG-338: the amount controls now live behind More about this item.
    await screen.findAllByTestId("pack-date");
    openMore();
    const minus = await screen.findByRole("button", { name: "Take off 1" });
    expect(screen.getByRole("button", { name: "Put 1 back on the count" })).toBeInTheDocument();
    expect(screen.getByText("3 left")).toBeInTheDocument();
    fireEvent.click(minus);
    await waitFor(() => expect(api.decrementQuantity).toHaveBeenCalledWith("asset-272", "hh"));
  });

  test("an amount item takes a quick edit instead of −1", async () => {
    assetBody = shell({ quantity: 500, unit: "ml" });
    renderPage();
    // SG-338: the amount section now lives behind More about this item.
    await screen.findAllByTestId("pack-date");
    openMore();
    expect(await screen.findByText(/change the amount with Edit above/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Take off 1" })).toBeNull();
  });

  test("at 0 a counted item reads None left with −1 refused", async () => {
    assetBody = shell({ quantity: 0, unit: "" });
    renderPage();
    // SG-338: the amount section now lives behind More about this item.
    await screen.findAllByTestId("pack-date");
    openMore();
    expect(await screen.findByText("None left — mark it gone below.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Take off 1" })).toBeDisabled();
  });
});

describe("AssetDetailPage SG-272 gone and put back", () => {
  test("a live item offers the three reasons; Used up marks it gone", async () => {
    // SG-351: every way a pack leaves lives at the pack — row Used up, editor
    // Thrown away / Given away; More keeps no live gone button (Put back only
    // for a gone item). Each reason still sends its reason for that pack.
    assetBody = shell({});
    api.markGone.mockResolvedValue(shell({ status: "ARCHIVED", gone_reason: "used_up" }));
    const { unmount } = renderPage();
    await screen.findAllByTestId("pack-date");
    const row = screen.getByTestId("pack-row-asset-272");
    expect(within(row).getByRole("button", { name: "Used up" })).toBeInTheDocument();
    fireEvent.click(within(row).getByRole("button", { name: "Edit" }));
    const editorRow = await screen.findByTestId("pack-row-asset-272");
    expect(within(editorRow).getByRole("button", { name: "Thrown away" })).toBeInTheDocument();
    expect(within(editorRow).getByRole("button", { name: "Given away" })).toBeInTheDocument();
    fireEvent.click(within(editorRow).getByRole("button", { name: "Used up" }));
    await waitFor(() => expect(api.markGone).toHaveBeenCalledWith("asset-272", "hh", "used_up"));
    openMore();
    // SG-365: gone controls without the removed region name; same property — More keeps no live gone buttons.
    expect(screen.queryByRole("region", { name: "Use it up" })).toBeNull();
    expect(screen.queryByText("Use it up")).toBeNull();
    const more = moreScope();
    expect(within(more).queryByRole("button", { name: "Used up" })).toBeNull();
    expect(within(more).queryByRole("button", { name: "Thrown away" })).toBeNull();
    expect(within(more).queryByRole("button", { name: "Given away" })).toBeNull();
    unmount();
    vi.clearAllMocks();

    assetBody = shell({});
    api.markGone.mockResolvedValue(shell({ status: "ARCHIVED", gone_reason: "thrown_away" }));
    const second = renderPage();
    await screen.findAllByTestId("pack-date");
    const row2 = screen.getByTestId("pack-row-asset-272");
    fireEvent.click(within(row2).getByRole("button", { name: "Edit" }));
    const editor2 = await screen.findByTestId("pack-row-asset-272");
    fireEvent.click(within(editor2).getByRole("button", { name: "Thrown away" }));
    await waitFor(() => expect(api.markGone).toHaveBeenCalledWith("asset-272", "hh", "thrown_away"));
    second.unmount();
    vi.clearAllMocks();

    assetBody = shell({});
    api.markGone.mockResolvedValue(shell({ status: "ARCHIVED", gone_reason: "given_away" }));
    renderPage();
    await screen.findAllByTestId("pack-date");
    const row3 = screen.getByTestId("pack-row-asset-272");
    fireEvent.click(within(row3).getByRole("button", { name: "Edit" }));
    const editor3 = await screen.findByTestId("pack-row-asset-272");
    fireEvent.click(within(editor3).getByRole("button", { name: "Given away" }));
    await waitFor(() => expect(api.markGone).toHaveBeenCalledWith("asset-272", "hh", "given_away"));
  });

  test("a gone item reads Gone with Put back and never a raw state name", async () => {
    assetBody = shell({ status: "ARCHIVED", gone_reason: "used_up" });
    api.putBack.mockResolvedValue(shell({ status: "ACTIVE", gone_reason: null }));
    renderPage();
    // SG-365: the gone state now reads in More without the Use it up region name.
    await screen.findAllByTestId("pack-date").catch(() => []);
    openMore();
    const moreGone = moreScope();
    expect(await within(moreGone).findByText("Gone — used up")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Use it up" })).toBeNull();
    expect(screen.queryByText("ARCHIVED", { exact: true })).toBeNull();
    fireEvent.click(within(moreGone).getByRole("button", { name: "Put back" }));
    await waitFor(() => expect(api.putBack).toHaveBeenCalledWith("asset-272", "hh"));
  });
});

describe("AssetDetailPage SG-272 G0b I2", () => {
  test("the AI suggestion notes render at body size, not 12 px", async () => {
    assetBody = shell({
      assertions: [assertion("a-cat", "category_proposed", "food_beverages", "proposed")],
    });
    renderPage();
    // SG-338: the shelf-life note now lives behind More about this item.
    await screen.findAllByTestId("pack-date");
    openMore();
    const note = await screen.findByText(/The AI suggests Food & beverages/);
    expect(note).toHaveStyle({ fontSize: "13px" });
  });
});

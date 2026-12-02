import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AssetDetailPage } from "./AssetDetailPage";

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

function classificationAssertion(id: string, category: string) {
  return assertion(id, "plugin:expiry-tracker/classification", {
    category,
    label: category,
    profile: { notification_tier: "upcoming", notification_days: 30, tier_defaults: { critical: 1, urgent: 7, upcoming: 30 }, opened_date_tracking: false, disposal_guidance: false },
  }, "accepted");
}

function expiryAssertion(id: string, date: string, dateType = "expiry_date") {
  return assertion(id, "plugin:expiry-tracker/expiry_date", { expiry_date: date, date_type: dateType }, "accepted");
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

function packShell(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    household_id: "hh",
    display_name: "Honey",
    asset_type: "product",
    status: "ACTIVE",
    gone_reason: null,
    quantity: 2,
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

let detailById: Record<string, Record<string, unknown>>;
let openedId = "pack-a";

function renderPage(path = `/assets/${openedId}?household_id=hh`) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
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
  detailById = {};
  api.apiGet.mockImplementation((path: string) => {
    if (path.includes("/v1/taxonomy")) return Promise.resolve(taxonomy);
    if (path === "/v1/assets") {
      const items = Object.values(detailById).map((b) => ({
        id: b["id"],
        display_name: b["display_name"],
        status: b["status"],
      }));
      return Promise.resolve({ items, next_cursor: null });
    }
    const m = /^\/v1\/assets\/([^/]+)$/.exec(path);
    if (m && detailById[m[1]]) return Promise.resolve(detailById[m[1]]);
    if (m && m[1] === openedId && detailById[openedId]) return Promise.resolve(detailById[openedId]);
    return Promise.reject(new Error(`unexpected GET ${path}`));
  });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
  api.enterManualExpiry.mockResolvedValue({ asset_id: "x", assertion: null, resolved_review_task_ids: [] });
  api.clearExpiryDate.mockResolvedValue({ asset_id: "x", assertion: null });
  api.classifyAsset.mockResolvedValue({ plugin_id: "expiry-tracker", version: "1.0.0", classification: { category: "food_beverages", label: "Food" }, expiry_assertion: null, review_task: null, resolved_review_task_ids: [] });
  api.apiPatch.mockImplementation((path: string) => Promise.resolve({ id: path }));
  api.markGone.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ARCHIVED", gone_reason: "thrown_away" })));
  api.putBack.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ACTIVE", gone_reason: null })));
  api.decrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 1 })));
  api.incrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 3 })));
});

async function openEditorFor(packId: string) {
  const row = await screen.findByTestId(`pack-row-${packId}`);
  const edit = within(row).getByRole("button", { name: "Edit" });
  fireEvent.click(edit);
  const editorRow = await screen.findByTestId(`pack-row-${packId}`);
  return editorRow;
}

describe("SG-351 G1 quiet rows one Save", () => {
  test("T-G1a: classified date+amount one Save calls expiry then PATCH with pack id", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-a", "2026-01-01")],
      }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    expect(within(editor).queryByText(/Manual expiry entry/i)).toBeNull();
    expect(within(editor).queryByText(/Manual date entry/i)).toBeNull();
    const dateInput = within(editor).getByLabelText("Date") as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: "2026-12-02" } });
    expect(within(editor).getByTestId("pack-date-words")).toHaveTextContent("2 Dec 2026");
    const qty = within(editor).getByLabelText("Quantity") as HTMLInputElement;
    fireEvent.change(qty, { target: { value: "3" } });
    const save = within(editor).getByRole("button", { name: "Save" });
    fireEvent.click(save);
    await waitFor(() => expect(api.enterManualExpiry).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(api.apiPatch).toHaveBeenCalledTimes(1));
    expect(api.enterManualExpiry).toHaveBeenCalledWith("pack-a", "hh", expect.objectContaining({ expiry_date: "2026-12-02" }), expect.anything());
    expect(api.apiPatch).toHaveBeenCalledWith("/v1/assets/pack-a", expect.objectContaining({ quantity: 3 }), expect.objectContaining({ household_id: "hh" }), expect.anything());
    const expiryOrder = (api.enterManualExpiry as unknown as { mock: { invocationCallOrder: number[] } }).mock.invocationCallOrder[0];
    const patchOrder = (api.apiPatch as unknown as { mock: { invocationCallOrder: number[] } }).mock.invocationCallOrder[0];
    expect(expiryOrder).toBeLessThan(patchOrder);
  });

  test("T-G1b: only amount changed sends only PATCH", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-a", "2026-12-02")],
      }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    const qty = within(editor).getByLabelText("Quantity") as HTMLInputElement;
    fireEvent.change(qty, { target: { value: "3" } });
    fireEvent.click(within(editor).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.apiPatch).toHaveBeenCalledTimes(1));
    expect(api.enterManualExpiry).not.toHaveBeenCalled();
    expect(api.clearExpiryDate).not.toHaveBeenCalled();
    expect(api.classifyAsset).not.toHaveBeenCalled();
  });

  test("T-G1c: date saves PATCH fails keeps draft second Save only PATCH no raw text", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-a", "2026-01-01")],
      }),
    };
    api.enterManualExpiry.mockResolvedValueOnce({ asset_id: "pack-a", assertion: null, resolved_review_task_ids: [] });
    api.apiPatch.mockRejectedValueOnce(new Error("Version mismatch: expected 1, got 2"));
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    fireEvent.change(within(editor).getByLabelText("Date"), { target: { value: "2026-12-02" } });
    fireEvent.change(within(editor).getByLabelText("Quantity"), { target: { value: "3" } });
    fireEvent.click(within(editor).getByRole("button", { name: "Save" }));
    const warn = await within(editorRow).findByText(/amount did not save/i);
    expect(warn).toBeInTheDocument();
    expect(warn).not.toHaveClass("text-success");
    expect(within(editorRow).queryByText(/Version mismatch/i)).toBeNull();
    expect((within(editorRow).getByLabelText("Quantity") as HTMLInputElement).value).toBe("3");
    const expiryCalls = (api.enterManualExpiry as unknown as { mock: { calls: unknown[][] } }).mock.calls.length;
    expect(expiryCalls).toBe(1);
    api.apiPatch.mockResolvedValueOnce({ id: "pack-a" });
    fireEvent.click(within(editorRow).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.apiPatch).toHaveBeenCalledTimes(2));
    expect(api.enterManualExpiry).toHaveBeenCalledTimes(1);
  });
});

describe("SG-351 G2 kind first", () => {
  test("T-G2: unclassified Kind first disabled date then classify before expiry; dateless hides date", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", { display_name: "Honey", quantity: 2, unit: "pcs", version: 1, assertions: [] }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    const kind = within(editor).getByLabelText("Kind") as HTMLSelectElement;
    expect(kind).toBeInTheDocument();
    expect(within(editor).getByText("Choose a kind")).toBeInTheDocument();
    const dateInput = within(editor).getByLabelText("Date") as HTMLInputElement;
    expect(dateInput).toBeDisabled();
    expect(within(editor).getByText(/Choose a kind first/i)).toBeInTheDocument();
    fireEvent.change(kind, { target: { value: "food_beverages" } });
    const enabledDate = within(editor).getByLabelText("Date") as HTMLInputElement;
    expect(enabledDate).not.toBeDisabled();
    fireEvent.change(enabledDate, { target: { value: "2026-12-02" } });
    fireEvent.click(within(editor).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.classifyAsset).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(api.enterManualExpiry).toHaveBeenCalledTimes(1));
    expect(api.classifyAsset).toHaveBeenCalledWith("pack-a", "hh", "food_beverages", undefined);
    const clsOrder = (api.classifyAsset as unknown as { mock: { invocationCallOrder: number[] } }).mock.invocationCallOrder[0];
    const expOrder = (api.enterManualExpiry as unknown as { mock: { invocationCallOrder: number[] } }).mock.invocationCallOrder[0];
    expect(clsOrder).toBeLessThan(expOrder);
    fireEvent.change(within(editor).getByLabelText("Kind"), { target: { value: "non_perishable" } });
    await waitFor(() => expect(within(editor).queryByLabelText("Date")).toBeNull());
  });
});

describe("SG-351 G3 every way a pack leaves", () => {
  test("T-G3: Thrown away in pack B editor marks pack B only; More has no live gone buttons; gone keeps Put back", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", { display_name: "Honey", quantity: 2, unit: "pcs", version: 1, assertions: [classificationAssertion("cls-a", "food_beverages")] }),
      "pack-b": packShell("pack-b", { display_name: "Honey", quantity: 1, unit: "pcs", version: 1, assertions: [classificationAssertion("cls-b", "food_beverages")] }),
    };
    const { unmount } = renderPage();
    const editorRowB = await openEditorFor("pack-b");
    const editorB = within(editorRowB).getByTestId("pack-editor-pack-b");
    fireEvent.click(within(editorB).getByRole("button", { name: "Thrown away" }));
    await waitFor(() => expect(api.markGone).toHaveBeenCalledTimes(1));
    expect(api.markGone).toHaveBeenCalledWith("pack-b", "hh", "thrown_away");
    expect(api.markGone).not.toHaveBeenCalledWith("pack-a", expect.anything(), expect.anything());
    const noticeEl = await screen.findByTestId("pack-notice");
    expect(noticeEl).toHaveTextContent(/thrown away/i);
    expect(noticeEl).toHaveTextContent(/Undo/i);
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    // SG-365: More keeps no live gone buttons, found without the removed Use it up region name.
    expect(screen.queryByRole("region", { name: "Use it up" })).toBeNull();
    expect(screen.queryByText("Use it up")).toBeNull();
    const moreScope351 = screen.getByRole("button", { name: "More about this item" }).parentElement as HTMLElement;
    expect(within(moreScope351).queryByRole("button", { name: "Used up" })).toBeNull();
    expect(within(moreScope351).queryByRole("button", { name: "Thrown away" })).toBeNull();
    expect(within(moreScope351).queryByRole("button", { name: "Given away" })).toBeNull();
    unmount();
    vi.clearAllMocks();
    detailById = {
      "pack-a": packShell("pack-a", { display_name: "Honey", status: "ARCHIVED", gone_reason: "used_up", quantity: 2, unit: "pcs", version: 2, assertions: [classificationAssertion("cls-a", "food_beverages")] }),
    };
    renderPage();
    await screen.findByRole("button", { name: "More about this item" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    // SG-365: gone keeps Put back, found by its button name without the region.
    const moreGone351 = screen.getByRole("button", { name: "More about this item" }).parentElement as HTMLElement;
    expect(await within(moreGone351).findByRole("button", { name: "Put back" })).toBeInTheDocument();
    expect(await within(moreGone351).findByText("Gone — used up")).toBeInTheDocument();
  });
});

describe("SG-351 G4 unknown is not zero", () => {
  test("T-G4: null count never None left; zero count None left", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", { display_name: "Honey", quantity: null, unit: "pcs", version: 1, assertions: [classificationAssertion("cls-a", "food_beverages")] }),
    };
    const { unmount } = renderPage();
    await screen.findAllByTestId("pack-date");
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    expect(await screen.findByText(/No count yet/i)).toBeInTheDocument();
    expect(screen.queryByText(/None left/i)).toBeNull();
    unmount();
    vi.clearAllMocks();
    detailById = {
      "pack-a": packShell("pack-a", { display_name: "Honey", quantity: 0, unit: "pcs", version: 1, assertions: [classificationAssertion("cls-a", "food_beverages")] }),
    };
    beforeEachSet();
    renderPage();
    await screen.findAllByTestId("pack-date");
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    expect(await screen.findByText(/None left/i)).toBeInTheDocument();
  });
});

function beforeEachSet() {
  api.apiGet.mockImplementation((path: string) => {
    if (path.includes("/v1/taxonomy")) return Promise.resolve(taxonomy);
    if (path === "/v1/assets") {
      const items = Object.values(detailById).map((b) => ({
        id: b["id"],
        display_name: b["display_name"],
        status: b["status"],
      }));
      return Promise.resolve({ items, next_cursor: null });
    }
    const m = /^\/v1\/assets\/([^/]+)$/.exec(path);
    if (m && detailById[m[1]]) return Promise.resolve(detailById[m[1]]);
    return Promise.reject(new Error(`unexpected GET ${path}`));
  });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
}

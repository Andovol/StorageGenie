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

function assertion(id: string, field_path: string, value: unknown, review_state: string, extra: Record<string, unknown> = {}) {
  return { id, field_path, value, source_type: "user", review_state, confidence: null, source_evidence_ids: [], created_at: "2026-10-01T00:00:00+00:00", ...extra };
}

function classificationAssertion(id: string, category: string) {
  return assertion(id, "plugin:expiry-tracker/classification", {
    category,
    label: category,
    profile: { notification_tier: "upcoming", notification_days: 30, tier_defaults: { critical: 1, urgent: 7, upcoming: 30 }, opened_date_tracking: false, disposal_guidance: false },
  }, "accepted");
}

function expiryAssertion(id: string, date: string, review_state = "accepted", dateType = "expiry_date") {
  return assertion(id, "plugin:expiry-tracker/expiry_date", { expiry_date: date, date_type: dateType }, review_state);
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

function renderPage(path = `/assets/${openedId}?household_id=hh`, state: unknown = null) {
  const entry = state ? { pathname: `/assets/${openedId}`, search: "?household_id=hh", state } : path;
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[entry as never]}>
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
    return Promise.reject(new Error(`unexpected GET ${path}`));
  });
  api.fetchLocations.mockRejectedValue(new Error("locations disabled"));
  api.fetchRelations.mockRejectedValue(new Error("relations disabled"));
  api.enterManualExpiry.mockResolvedValue({ asset_id: "x", assertion: null, resolved_review_task_ids: [] });
  api.clearExpiryDate.mockResolvedValue({ asset_id: "x", assertion: null });
  api.classifyAsset.mockResolvedValue({ plugin_id: "expiry-tracker", version: "1.0.0", classification: { category: "food_beverages", label: "Food" }, expiry_assertion: null, review_task: null, resolved_review_task_ids: [] });
  api.apiPatch.mockImplementation((path: string) => Promise.resolve({ id: path }));
  api.apiPost.mockResolvedValue({ id: "ev-new" });
  api.uploadEvidence.mockImplementation((_hh: string, f: File) => Promise.resolve({ id: `ev-${(f as File).name}`, sha256: "s", storage_key: "k", size_bytes: 1 }));
  api.markGone.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ARCHIVED", gone_reason: "used_up" })));
  api.putBack.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ACTIVE", gone_reason: null })));
  api.decrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 1 })));
  api.incrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 3 })));
});

async function openEditorFor(packId: string) {
  const row = await screen.findByTestId(`pack-row-${packId}`);
  const edit = within(row).getByRole("button", { name: "Edit" });
  fireEvent.click(edit);
  return await screen.findByTestId(`pack-row-${packId}`);
}

async function openMore() {
  fireEvent.click(await screen.findByRole("button", { name: "More about this item" }));
}

describe("SG-352 G0b accept a proposed date", () => {
  test("T-G0b: proposed date Save reads Accept date and sends unchanged date with token", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-prop", "2030-05-06", "proposed")],
      }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    expect(within(editor).getByText(/Proposed date/i)).toBeInTheDocument();
    const accept = within(editor).getByRole("button", { name: "Accept date" });
    expect(accept).toBeInTheDocument();
    fireEvent.click(accept);
    await waitFor(() => expect(api.enterManualExpiry).toHaveBeenCalledTimes(1));
    expect(api.enterManualExpiry).toHaveBeenCalledWith("pack-a", "hh", expect.objectContaining({ expiry_date: "2030-05-06" }), "exp-prop");
  });

  test("T-G0b-stop: accepted unchanged date Save sends nothing", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-acc", "2026-12-02", "accepted")],
      }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    expect(within(editor).queryByText(/Proposed date/i)).toBeNull();
    const save = within(editor).getByRole("button", { name: "Save" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(api.enterManualExpiry).not.toHaveBeenCalled();
    expect(api.clearExpiryDate).not.toHaveBeenCalled();
    expect(api.apiPatch).not.toHaveBeenCalled();
  });
});

describe("SG-352 G1 attach in one clear control", () => {
  test("T-G1: Choose files lists names, Remove drops one, Attach uploads the rest", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages")],
      }),
    };
    renderPage();
    await screen.findAllByTestId("pack-date");
    await openMore();
    const choose = await screen.findByLabelText(/Choose files/i);
    expect(choose).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Attach evidence" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Attach" })).toBeNull();
    const f1 = new File(["a"], "photo1.png", { type: "image/png" });
    const f2 = new File(["b"], "photo2.png", { type: "image/png" });
    fireEvent.change(choose, { target: { files: [f1, f2] } });
    expect(await screen.findByText("photo1.png")).toBeInTheDocument();
    expect(await screen.findByText("photo2.png")).toBeInTheDocument();
    const removes = await screen.findAllByRole("button", { name: /Remove/i });
    expect(removes).toHaveLength(2);
    fireEvent.click(removes[0]);
    expect(screen.queryByText("photo1.png")).toBeNull();
    expect(screen.getByText("photo2.png")).toBeInTheDocument();
    const attach = await screen.findByRole("button", { name: "Attach" });
    expect(attach).toBeEnabled();
    fireEvent.click(attach);
    await waitFor(() => expect(api.uploadEvidence).toHaveBeenCalledTimes(1));
    expect(api.uploadEvidence).toHaveBeenCalledWith("hh", expect.objectContaining({ name: "photo2.png" }));
  });
});

describe("SG-352 G2 details in plain words", () => {
  test("T-G2: no table, Amount statement with source beneath, no dash cells", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 500,
        unit: "ml",
        version: 1,
        assertions: [
          classificationAssertion("cls-a", "food_beverages"),
          assertion("a-qty", "quantity", 500, "accepted"),
          assertion("a-unit", "unit", "ml", "accepted"),
          assertion("a-empty", "display_name", "", "accepted"),
          // SG-365: one non-user line so the test proves a user line shows no
          // source word while a non-user line keeps one.
          assertion("e-photo", "custom_note_photo", "delta", "accepted", { source_type: "extraction" }),
        ],
      }),
    };
    renderPage();
    await screen.findAllByTestId("pack-date");
    await openMore();
    const moreRegion = await screen.findByRole("button", { name: "More about this item" });
    expect(moreRegion).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
    expect(await screen.findByText("Amount: 500 ml")).toBeInTheDocument();
    // SG-365: user-entered lines show no source word (SG-364 G6 + SG-365 G3 hide You entered and Kept).
    expect(screen.queryByText(/You entered/i)).toBeNull();
    expect(await screen.findByText("Photo read")).toBeInTheDocument();
    expect(screen.queryByText("—")).toBeNull();
    const detailsHeading = await screen.findByText("Details");
    const detailsRows = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement;
    expect(detailsRows.textContent ?? "").not.toContain("—");
  });
});

describe("SG-352 G3 no paid button on the item page", () => {
  test("T-G3: no Enrich text and no enrich request", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages")],
      }),
    };
    renderPage();
    await screen.findAllByTestId("pack-date");
    await openMore();
    await waitFor(() => expect(screen.queryByText(/Enrich/i)).toBeNull());
    expect(screen.queryByText(/costs up to/i)).toBeNull();
    const enrichCalls = (api.apiPost as unknown as { mock: { calls: unknown[][] } }).mock.calls.filter((c) => String(c[0]).includes("/v1/enrich/"));
    expect(enrichCalls).toHaveLength(0);
  });
});

describe("SG-352 G4 every control a phone can tap", () => {
  test("T-G4: Undo is a real control and every listed control is >=44px", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        status: "ARCHIVED",
        gone_reason: "used_up",
        version: 2,
        assertions: [classificationAssertion("cls-a", "food_beverages")],
      }),
      "pack-b": packShell("pack-b", {
        display_name: "Honey",
        quantity: 1,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-b", "food_beverages")],
      }),
    };
    renderPage();
    const rowB = await screen.findByTestId("pack-row-pack-b");
    fireEvent.click(within(rowB).getByRole("button", { name: "Used up" }));
    const undo = await screen.findByRole("button", { name: "Undo" });
    expect(undo.tagName).toBe("BUTTON");
    const undoStyle = (undo as HTMLElement).style;
    expect(undoStyle.padding).not.toBe("0px");
    expect(undoStyle.padding).not.toBe("0");
    expect(undo.className).toMatch(/sg-paper-control|border/);
    const minH = (el: Element | null) => (el as HTMLElement | null)?.style?.minHeight ?? "";
    const num = (v: string) => parseInt(v, 10) || 0;
    expect(num(minH(undo))).toBeGreaterThanOrEqual(44);

    await openMore();
    const history = await screen.findByRole("button", { name: /History/i });
    expect(num(minH(history))).toBeGreaterThanOrEqual(44);
    const more = screen.getByRole("button", { name: "More about this item" });
    expect(num(minH(more))).toBeGreaterThanOrEqual(44);
    const editToggle = await screen.findByRole("button", { name: "Edit name and amount" });
    expect(num(minH(editToggle))).toBeGreaterThanOrEqual(44);
    fireEvent.click(editToggle);
    const save = await screen.findByRole("button", { name: "Save" });
    expect(num(minH(save))).toBeGreaterThanOrEqual(44);
    const choose = await screen.findByLabelText(/Choose files/i);
    const chooseLabel = (choose as HTMLElement).closest("label") ?? (choose as HTMLElement).parentElement;
    const chooseH = num((chooseLabel as HTMLElement)?.style?.minHeight ?? "") || num(minH(choose));
    expect(chooseH).toBeGreaterThanOrEqual(44);
    const putBack = await screen.findByRole("button", { name: "Put back" });
    expect(num(minH(putBack))).toBeGreaterThanOrEqual(44);

    const f1 = new File(["a"], "g4-one.png", { type: "image/png" });
    const f2 = new File(["b"], "g4-two.png", { type: "image/png" });
    fireEvent.change(choose, { target: { files: [f1, f2] } });
    const removes = await screen.findAllByRole("button", { name: /Remove/i });
    for (const r of removes) expect(num(minH(r))).toBeGreaterThanOrEqual(44);
    const attach = await screen.findByRole("button", { name: "Attach" });
    expect(num(minH(attach))).toBeGreaterThanOrEqual(44);
  });
});

describe("SG-352 G5 a failure looks like a failure", () => {
  test("T-G5: carried failure is warning style, success stays success", async () => {
    openedId = "pack-a";
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-a", "2026-01-01", "accepted")],
      }),
    };
    const { unmount } = renderPage(`/assets/${openedId}?household_id=hh`, { notice: "Date did not save — try again." });
    const fail = await screen.findByText(/did not save/i);
    expect(fail).toBeInTheDocument();
    expect(fail).not.toHaveClass("text-success");
    expect(fail.className).toMatch(/text-danger|text-soon|badge-amber/);
    unmount();
    vi.clearAllMocks();
    beforeEachSet();
    detailById = {
      "pack-a": packShell("pack-a", {
        display_name: "Honey",
        quantity: 2,
        unit: "pcs",
        version: 1,
        assertions: [classificationAssertion("cls-a", "food_beverages"), expiryAssertion("exp-a", "2026-01-01", "accepted")],
      }),
    };
    renderPage();
    const editorRow = await openEditorFor("pack-a");
    const editor = within(editorRow).getByTestId("pack-editor-pack-a");
    fireEvent.change(within(editor).getByLabelText("Date"), { target: { value: "2026-12-02" } });
    fireEvent.click(within(editor).getByRole("button", { name: "Save" }));
    const ok = await within(editorRow).findByText("Saved.");
    expect(ok).toHaveClass("text-success");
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
  api.enterManualExpiry.mockResolvedValue({ asset_id: "pack-a", assertion: null, resolved_review_task_ids: [] });
  api.clearExpiryDate.mockResolvedValue({ asset_id: "pack-a", assertion: null });
  api.classifyAsset.mockResolvedValue({ plugin_id: "expiry-tracker", version: "1.0.0", classification: { category: "food_beverages", label: "Food" }, expiry_assertion: null, review_task: null, resolved_review_task_ids: [] });
  api.apiPatch.mockImplementation((path: string) => Promise.resolve({ id: path }));
  api.apiPost.mockResolvedValue({ id: "ev-new" });
  api.uploadEvidence.mockImplementation((_hh: string, f: File) => Promise.resolve({ id: `ev-${(f as File).name}`, sha256: "s", storage_key: "k", size_bytes: 1 }));
}

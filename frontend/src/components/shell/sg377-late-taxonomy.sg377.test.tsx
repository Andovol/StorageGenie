/**
 * SG-377 I59: side panel keeps typed fields when the kind list lands late.
 *
 * Fed the shapes the API really sends (SG-322 rule): asset, assertion and
 * /v1/taxonomy shapes copied from frontend/src/sg371-effective-kind.sg371.test.tsx.
 * Rendered UI, lang/frontend.md binds (PG-SC-16); values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * This slice changes no visible style.
 */
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ItemInspectorDrawer } from "./ItemInspectorDrawer";

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPatch: vi.fn(),
  classifyAsset: vi.fn(),
}));
vi.mock("../../api/client", () => api);

// Copied from sg371 test (SG-322 rule): assertion + classification shapes.
function assertion(id: string, field_path: string, value: unknown, review_state = "accepted") {
  return { id, field_path, value, source_type: "user", review_state, confidence: null, source_evidence_ids: [], created_at: "2026-10-01T00:00:00+00:00" };
}
function classificationAssertion(id: string, category: string) {
  return assertion(id, "plugin:expiry-tracker/classification", { category, label: category, profile: { notification_tier: "upcoming", notification_days: 30, tier_defaults: { critical: 1 }, opened_date_tracking: false, disposal_guidance: false } }, "accepted");
}
// Copied from sg371 test: /v1/taxonomy response shape.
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

// Copied from sg371 test: asset shape (list/detail rows carry kind + asset_type).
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

function renderDrawer(asset: unknown, client?: QueryClient) {
  const qc = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const result = render(
    <QueryClientProvider client={qc}>
      <ItemInspectorDrawer asset={asset as never} householdId="hh" onClose={() => {}} />
    </QueryClientProvider>
  );
  return { ...result, client: qc };
}

beforeEach(() => {
  api.apiGet.mockReset();
  api.apiPatch.mockReset();
  api.classifyAsset.mockReset();
  api.classifyAsset.mockResolvedValue({ classification: { category: "medicine_pharma" } });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-377 T-1 late taxonomy keeps typed fields (I59)", () => {
  test("typing before /v1/taxonomy lands keeps name, amount, unit, condition and shows Food & beverages", async () => {
    const asset = baseAsset({ display_name: "Milk", quantity: 1, unit: "pcs", condition: "good", kind: "food_beverages", asset_type: "unknown", version: 1, assertions: [classificationAssertion("c1", "food_beverages")] });
    // Hold the taxonomy answer back with a promise resolved by hand — order is certain, never a timer.
    let resolveTaxonomy!: (value: unknown) => void;
    const taxonomyPromise = new Promise<unknown>((resolve) => {
      resolveTaxonomy = resolve;
    });
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path === "/v1/taxonomy") return taxonomyPromise;
      if (typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(asset);
      return Promise.resolve(null);
    });
    renderDrawer(asset);
    // Panel is usable before the taxonomy lands; type immediately — no wait for taxonomy here.
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Oat milk" } });
    fireEvent.change(screen.getByLabelText("Quantity"), { target: { value: "5" } });
    fireEvent.change(screen.getByLabelText("Unit"), { target: { value: "boxes" } });
    fireEvent.change(screen.getByLabelText("Condition"), { target: { value: "chilled" } });
    // Taxonomy lands late.
    resolveTaxonomy(taxonomyPantry);
    // Kind choice shows the stored Pantry kind once served.
    expect(await screen.findByRole("option", { name: "Food & beverages" })).toBeInTheDocument();
    const kindControl = screen.getByLabelText("Kind of item") as HTMLSelectElement;
    expect(kindControl.value).toBe("food_beverages");
    // Every typed value is still in its field.
    expect(screen.getByLabelText("Title")).toHaveValue("Oat milk");
    expect((screen.getByLabelText("Quantity") as HTMLInputElement).value).toBe("5");
    expect(screen.getByLabelText("Unit")).toHaveValue("boxes");
    expect(screen.getByLabelText("Condition")).toHaveValue("chilled");
  });
});

describe("SG-377 T-2 keep: different item resets every field", () => {
  test("re-render with a different id shows the new item values", async () => {
    const first = baseAsset({ id: "asset-1", display_name: "Milk", quantity: 1, unit: "pcs", condition: "good", kind: "food_beverages", version: 1 });
    const second = baseAsset({ id: "asset-2", display_name: "Beans", quantity: 9, unit: "cans", condition: "fresh", kind: "food_beverages", version: 1 });
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path === "/v1/taxonomy") return Promise.resolve(taxonomyPantry);
      if (typeof path === "string" && path.includes("asset-2")) return Promise.resolve(second);
      if (typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(first);
      return Promise.resolve(null);
    });
    const { rerender, client } = renderDrawer(first);
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Food & beverages" })).toBeInTheDocument();
    rerender(
      <QueryClientProvider client={client}>
        <ItemInspectorDrawer asset={second as never} householdId="hh" onClose={() => {}} />
      </QueryClientProvider>
    );
    expect(await screen.findByDisplayValue("Beans")).toBeInTheDocument();
    expect((screen.getByLabelText("Quantity") as HTMLInputElement).value).toBe("9");
    expect(screen.getByLabelText("Unit")).toHaveValue("cans");
    expect(screen.getByLabelText("Condition")).toHaveValue("fresh");
  });
});

describe("SG-377 T-3 keep: higher version resets to saved values", () => {
  test("re-render same id at higher version shows the new name", async () => {
    const v1 = baseAsset({ id: "asset-1", display_name: "Milk", quantity: 1, unit: "pcs", condition: "good", version: 1 });
    const v2 = baseAsset({ id: "asset-1", display_name: "Oat milk saved", quantity: 1, unit: "pcs", condition: "good", version: 2 });
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path === "/v1/taxonomy") return Promise.resolve(taxonomyPantry);
      if (typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(v1);
      return Promise.resolve(null);
    });
    const { rerender, client } = renderDrawer(v1);
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: "Food & beverages" })).toBeInTheDocument();
    // Drop the cached asset so the re-rendered record (higher version) becomes current.
    await client.removeQueries({ queryKey: ["asset", "asset-1"] });
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path === "/v1/taxonomy") return Promise.resolve(taxonomyPantry);
      if (typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(v2);
      return Promise.resolve(null);
    });
    rerender(
      <QueryClientProvider client={client}>
        <ItemInspectorDrawer asset={v2 as never} householdId="hh" onClose={() => {}} />
      </QueryClientProvider>
    );
    expect(await screen.findByDisplayValue("Oat milk saved")).toBeInTheDocument();
  });
});

describe("SG-377 T-4 keep: older free-typed kind stays as current text", () => {
  test("Hardware & Tools with late taxonomy shows current text with Choose a kind", async () => {
    const asset = baseAsset({ asset_type: "Hardware & Tools", kind: "Hardware & Tools", display_name: "Drill", quantity: 1, unit: "pcs", condition: "used", version: 1 });
    let resolveTaxonomy!: (value: unknown) => void;
    const taxonomyPromise = new Promise<unknown>((resolve) => {
      resolveTaxonomy = resolve;
    });
    api.apiGet.mockImplementation((path: string) => {
      if (typeof path === "string" && path === "/v1/taxonomy") return taxonomyPromise;
      if (typeof path === "string" && path.startsWith("/v1/assets/")) return Promise.resolve(asset);
      return Promise.resolve(null);
    });
    renderDrawer(asset);
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    resolveTaxonomy(taxonomyPantry);
    expect(await screen.findByRole("option", { name: "Food & beverages" })).toBeInTheDocument();
    expect(await screen.findByTestId("drawer-kind-current")).toHaveTextContent("Hardware & Tools");
    const kindControl = screen.getByLabelText("Kind of item") as HTMLSelectElement;
    expect(kindControl.value).toBe("");
  });
});

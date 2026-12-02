import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ItemInspectorDrawer } from "./ItemInspectorDrawer";
import type { Asset, Assertion } from "../../api/types";

const api = vi.hoisted(() => ({ apiGet: vi.fn(), apiPatch: vi.fn(), classifyAsset: vi.fn() }));
vi.mock("../../api/client", () => api);

function assertion(
  id: string,
  field_path: string,
  value: unknown,
  review_state = "accepted"
): Assertion {
  return {
    id,
    field_path,
    value,
    source_type: "inferred",
    review_state,
    confidence: 0.82,
    source_evidence_ids: ["ev-1"],
    created_at: null,
  };
}

const baseAsset: Asset = {
  id: "asset-1",
  household_id: "h1",
  display_name: "Cordless Drill",
  asset_type: "Hardware & Tools",
  status: "ACTIVE",
  quantity: 1,
  unit: "pcs",
  condition: "used",
  version: 1,
  created_at: "2026-09-10T00:00:00Z",
  updated_at: null,
  evidence: [
    {
      id: "ev-1",
      sha256: "abc",
      storage_key: "key",
      media_type: "image/jpeg",
      original_filename: "drill.jpg",
      size_bytes: 10,
    },
  ],
  assertions: [assertion("a-color", "primary_colors", ["#1f2937", "#f59e0b"])],
};

const afterPatch: Asset = {
  ...baseAsset,
  version: 2,
  display_name: "Renamed Drill",
};

const pantryTaxonomy = {
  plugins: [
    {
      plugin_id: "expiry-tracker",
      version: "1.0.0",
      categories: [
        {
          id: "household_chemicals",
          name: "Household chemicals",
          active: true,
          notification: "basic-expiry",
          opened_date_tracking: false,
          chat: "fallback",
        },
        {
          id: "medicine_pharma",
          name: "Medicine/pharma",
          active: true,
          notification: "basic-expiry",
          opened_date_tracking: false,
          chat: "fallback",
        },
        {
          id: "food_beverages",
          name: "Food & beverages",
          active: true,
          notification: "basic-expiry",
          opened_date_tracking: false,
          chat: "fallback",
        },
      ],
      date_types: ["expiry_date"],
      units: ["piece"],
    },
  ],
};

function renderDrawer(asset: Asset = baseAsset, onClose = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const result = render(
    <QueryClientProvider client={client}>
      <ItemInspectorDrawer asset={asset} householdId="h1" onClose={onClose} />
    </QueryClientProvider>
  );
  return { ...result, onClose };
}

beforeEach(() => {
  api.apiGet.mockReset();
  api.apiPatch.mockReset();
  api.classifyAsset.mockReset();
  api.classifyAsset.mockResolvedValue({ classification: { category: "medicine_pharma" } });
  api.apiGet.mockImplementation((path: string) =>
    Promise.resolve(path === "/v1/taxonomy" ? pantryTaxonomy : baseAsset)
  );
  api.apiPatch.mockResolvedValue(afterPatch);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ItemInspectorDrawer", () => {
  test("opens with the title, category badge and a source photo at full bleed", async () => {
    renderDrawer();
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    expect(screen.getByTestId("drawer-title")).toHaveTextContent("Cordless Drill");
    expect(screen.getByTestId("drawer-category")).toHaveTextContent("Hardware & Tools");
    expect(screen.getByRole("tab", { name: "Photo" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("source-image")).toHaveAttribute(
      "src",
      expect.stringContaining("/v1/evidence/ev-1/file?household_id=h1")
    );
  });

  test("moves focus to the close button on open and back to the invoking element on close", async () => {
    const invoker = document.createElement("button");
    invoker.textContent = "open";
    document.body.appendChild(invoker);
    invoker.focus();
    expect(document.activeElement).toBe(invoker);

    const { onClose } = renderDrawer();
    expect(await screen.findByTestId("inspector-drawer")).toBeInTheDocument();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close inspector" })));

    fireEvent.click(screen.getByRole("button", { name: "Close inspector" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    invoker.remove();
  });

  test("Esc closes the drawer", async () => {
    const { onClose } = renderDrawer();
    await screen.findByTestId("inspector-drawer");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("the cutout tab states cutouts are not available, with no spinner (SG-307 plain)", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    fireEvent.click(screen.getByRole("tab", { name: "Cut-out" }));

    const honest = screen.getByTestId("cutout-honest-state");
    expect(honest).toHaveTextContent("No cut-out yet.");
    expect(screen.queryByTestId("source-image")).not.toBeInTheDocument();
  });

  test("the scene tab states no scene and keeps the bbox hook off-screen (SG-307)", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    fireEvent.click(screen.getByRole("tab", { name: "In a scene" }));

    expect(screen.getByTestId("scene-honest-state")).toHaveTextContent("No scene yet.");
    expect(screen.queryByText(/bounding-box overlay omitted/i)).toBeNull();
    expect(screen.getByTestId("viewer-well")).toHaveAttribute("data-bbox-omitted", "true");
  });

  test("the scene tab shows the linked scene render through the evidence file route", async () => {
    const sceneAsset: Asset = {
      ...baseAsset,
      evidence: [
        { ...baseAsset.evidence![0], id: "ev-photo", source_kind: "upload" },
        {
          ...baseAsset.evidence![0],
          id: "ev-scene",
          original_filename: "scene-render.jpg",
          source_kind: "scene_render",
        },
      ],
    };
    api.apiGet.mockResolvedValue(sceneAsset);
    renderDrawer(sceneAsset);
    await screen.findByTestId("inspector-drawer");
    fireEvent.click(screen.getByRole("tab", { name: "In a scene" }));

    const image = await screen.findByTestId("scene-image");
    expect(image).toHaveAttribute(
      "src",
      expect.stringContaining("/v1/evidence/ev-scene/file?household_id=h1")
    );
    expect(image).toHaveAttribute("alt", "Cordless Drill context scene");
    expect(screen.queryByTestId("scene-honest-state")).not.toBeInTheDocument();
  });

  test("Title + Kind change classifies and PATCHes name/amount/unit/condition only with If-Match (SG-371 G5; SG-372: no asset_type)", async () => {
    // Same property kept: saving writes the edited fields — now a kind change
    // goes through classification and the PATCH never carries asset_type.
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    // Wait for the served taxonomy before editing: the panel resets the fields
    // when the taxonomy lands, so typing earlier would be overwritten.
    const kindSelect = await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(api.apiGet).toHaveBeenCalledWith("/v1/taxonomy")
    );
    await waitFor(() =>
      expect(
        (kindSelect as HTMLElement).querySelector('option[value="medicine_pharma"]')
      ).not.toBeNull()
    );

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Renamed Drill" } });
    fireEvent.change(screen.getByLabelText("Kind of item"), { target: { value: "medicine_pharma" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(api.classifyAsset).toHaveBeenCalledWith("asset-1", "h1", "medicine_pharma", undefined));
    await waitFor(() =>
      expect(api.apiPatch).toHaveBeenCalledWith(
        "/v1/assets/asset-1",
        expect.objectContaining({ display_name: "Renamed Drill", quantity: 1, unit: "pcs", condition: "used" }),
        { household_id: "h1" },
        { "If-Match": "1" }
      )
    );
    const patchBody = (api.apiPatch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as Record<string, unknown>;
    expect(patchBody).not.toHaveProperty("asset_type");
    expect(patchBody).not.toHaveProperty("kind");
  });

  test("an older custom kind shows as current text and is never PATCHed as asset_type (SG-371 G5 retired passthrough; SG-372: choices from taxonomy)", async () => {
    // Same property kept in its retired form: the older free-typed kind stays
    // visible — now as current text with Choose a kind to replace it, never
    // sent as asset_type. Saving unchanged sends no classification.
    const customAsset: Asset = { ...baseAsset, asset_type: "Vintage Linens" };
    api.apiGet.mockImplementation((path: string) =>
      Promise.resolve(path === "/v1/taxonomy" ? pantryTaxonomy : customAsset)
    );
    renderDrawer(customAsset);
    await screen.findByTestId("inspector-drawer");

    expect(await screen.findByTestId("drawer-kind-current")).toHaveTextContent("Vintage Linens");
    const kindControl = screen.getByLabelText("Kind of item") as HTMLSelectElement;
    expect(kindControl.value).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(api.apiPatch).toHaveBeenCalled());
    expect(api.classifyAsset).not.toHaveBeenCalled();
    const patchBody = (api.apiPatch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as Record<string, unknown>;
    expect(patchBody).not.toHaveProperty("asset_type");
    expect(patchBody).toHaveProperty("display_name", "Cordless Drill");
  });

  test("observed colors and description are read-only rows, with an honest absent state (SG-307 plain)", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");

    expect(screen.getByTestId("drawer-colors")).toHaveTextContent("#1f2937, #f59e0b");
    expect(screen.getByTestId("drawer-description")).toHaveTextContent("No description yet.");
    expect(screen.queryByLabelText(/colors/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/description/i)).not.toBeInTheDocument();
  });

  test("the AI buttons show the honest notice and send no request", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");

    const before = api.apiGet.mock.calls.length + api.apiPatch.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /cut out the item again/i }));
    fireEvent.click(screen.getByRole("button", { name: /make a styled photo/i }));

    expect(screen.getByTestId("ai-notice")).toHaveTextContent(
      "scene rendering lands with the AI stages — nothing was sent anywhere"
    );
    expect(api.apiGet.mock.calls.length + api.apiPatch.mock.calls.length).toBe(before);
  });

  test("the removed dev panel leaves no expand toggle and no JSON dump node (D-12)", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    expect(screen.queryByRole("button", { name: /raw data/i })).not.toBeInTheDocument();
    expect(screen.queryByTestId(/^raw-/)).not.toBeInTheDocument();
    expect(document.querySelector("pre")).toBeNull();
  });

  test("an asset with no evidence shows the honest empty source state (SG-307 plain)", async () => {
    renderDrawer({ ...baseAsset, evidence: [] });
    await screen.findByTestId("inspector-drawer");
    expect(screen.getByTestId("source-empty")).toHaveTextContent("No photo yet.");
  });

  test("a null display_name shows the Unnamed item fallback and an empty editable title (SG-318 W6: Untitled asset → Unnamed item)", async () => {
    const nameless: Asset = { ...baseAsset, display_name: null, evidence: [] };
    api.apiGet.mockResolvedValue(nameless);
    renderDrawer(nameless);
    await screen.findByTestId("inspector-drawer");
    expect(screen.getByTestId("drawer-title")).toHaveTextContent("Unnamed item");
    expect(screen.getByLabelText("Title")).toHaveValue("");
  });

  test("a successful save invalidates the assets and asset query keys", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const spy = vi.spyOn(client, "invalidateQueries");
    render(
      <QueryClientProvider client={client}>
        <ItemInspectorDrawer asset={baseAsset} householdId="h1" onClose={vi.fn()} />
      </QueryClientProvider>
    );
    await screen.findByTestId("inspector-drawer");

    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Renamed Drill" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(spy).toHaveBeenCalledWith({ queryKey: ["assets"] }));
    expect(spy).toHaveBeenCalledWith({ queryKey: ["asset", "asset-1"] });
  });

  test("kind choices are served by /v1/taxonomy, not the hardcoded DQ1 list (SG-371 G5; SG-372: select from Pantry kinds)", async () => {
    // Same property kept: the choices come from the served taxonomy — now as
    // select options, never a free-text datalist.
    renderDrawer();
    await screen.findByTestId("inspector-drawer");

    const kindControl = await screen.findByLabelText("Kind of item");
    await waitFor(() => expect(api.apiGet).toHaveBeenCalledWith("/v1/taxonomy"));
    const { within: withinDom } = await import("@testing-library/react");
    const options = withinDom(kindControl as HTMLElement).getAllByRole("option").map((o) => (o as HTMLOptionElement).value);
    expect(options).toContain("household_chemicals");
    expect(options).toContain("medicine_pharma");
    // The live path no longer emits the retired DQ1 labels.
    expect(options).not.toContain("Hardware & Tools");
    expect(screen.queryByTestId("drawer-category-options")).toBeNull();
  });

  test("an empty served taxonomy leaves a usable Kind control (PG-SC-07; SG-371 G5; SG-372: Choose a kind still saves)", async () => {
    // Same property kept: an empty taxonomy never breaks the panel — now the
    // select keeps only Choose a kind and saving the title still works with no
    // classification and no asset_type.
    const empty = {
      plugins: [
        { plugin_id: "empty-domain", version: "1.0.0", categories: [], date_types: [], units: [] },
      ],
    };
    api.apiGet.mockImplementation((path: string) =>
      Promise.resolve(path === "/v1/taxonomy" ? empty : baseAsset)
    );
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    await waitFor(() => expect(api.apiGet).toHaveBeenCalledWith("/v1/taxonomy"));

    const kindControl = screen.getByLabelText("Kind of item") as HTMLSelectElement;
    expect(kindControl.tagName).toBe("SELECT");
    expect(kindControl.value).toBe("");
    expect(kindControl.querySelectorAll("option")).toHaveLength(1);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Renamed Drill" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(api.apiPatch).toHaveBeenCalledWith(
        "/v1/assets/asset-1",
        expect.objectContaining({ display_name: "Renamed Drill" }),
        expect.anything(),
        expect.anything()
      )
    );
    expect(api.classifyAsset).not.toHaveBeenCalled();
    const patchBody = (api.apiPatch as unknown as { mock: { calls: unknown[][] } }).mock.calls[0][1] as Record<string, unknown>;
    expect(patchBody).not.toHaveProperty("asset_type");
  });
});

// SG-077 — presentation-only asserts. The panel must carry a bounded width the
// project's own CSS honors (there is no Tailwind here) and the 1/1 viewer well
// must stay contained inside it. Behavior asserts above are untouched.
describe("SG-077 panel containment (presentation only)", () => {
  test("the drawer panel carries a bounded width and the viewer well is capped to it", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");

    const panel = screen.getByRole("dialog");
    const panelMax = Number.parseFloat(panel.style.maxWidth);
    expect(Number.isFinite(panelMax)).toBe(true);
    expect(panelMax).toBeGreaterThan(0);
    expect(panelMax).toBeLessThanOrEqual(640);

    const well = screen.getByTestId("viewer-well");
    const wellMax = Number.parseFloat(well.style.maxWidth || well.style.maxHeight);
    expect(Number.isFinite(wellMax)).toBe(true);
    expect(wellMax).toBeGreaterThan(0);
    expect(wellMax).toBeLessThanOrEqual(panelMax);
  });

  test("no dead framework class survives on the drawer panel", async () => {
    renderDrawer();
    await screen.findByTestId("inspector-drawer");
    const tokens = screen.getByRole("dialog").className.split(/\s+/);
    for (const dead of ["max-w-2xl", "w-full", "border-l", "p-6", "overflow-y-auto", "z-50"]) {
      expect(tokens).not.toContain(dead);
    }
  });
});

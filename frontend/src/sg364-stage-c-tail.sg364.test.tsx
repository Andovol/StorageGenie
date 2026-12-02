import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppHeader } from "./components/shell/AppHeader";
import { ThemeProvider } from "./theme/ThemeProvider";
import { AssetForm } from "./components/AssetForm";
import { CapturePage } from "./routes/CapturePage";
import { CandidateCard } from "./components/CandidateCard";
import { ProductGrid } from "./components/catalog/ProductGrid";
import { AssetDetailPage } from "./routes/AssetDetailPage";
import { EvidenceGallery } from "./components/EvidenceGallery";
import { formatUseByDate } from "./lib/labels";
import type { Candidate } from "./api/types";

vi.mock("./hooks/HouseholdContext", () => ({
  useHouseholdContext: () => ({
    households: [{ id: "hh-1", name: "H", created_at: "2026-01-01T00:00:00+00:00" }],
    isError: false,
    error: null,
    householdId: "hh-1",
  }),
  HouseholdProvider: ({ children }: { children: React.ReactNode }) => children,
}));

const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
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

function baseApi() {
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
  api.classifyAsset.mockResolvedValue({ plugin_id: "expiry-tracker", version: "1.0.0", classification: null, expiry_assertion: null, review_task: null, resolved_review_task_ids: [] });
  api.apiPatch.mockImplementation((path: string) => Promise.resolve({ id: path }));
  api.markGone.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ARCHIVED", gone_reason: "thrown_away" })));
  api.putBack.mockImplementation((id: string) => Promise.resolve(packShell(id, { status: "ACTIVE", gone_reason: null })));
  api.decrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 1 })));
  api.incrementQuantity.mockImplementation((id: string) => Promise.resolve(packShell(id, { quantity: 3 })));
}

let detailById: Record<string, Record<string, unknown>> = {};
let openedId = "pack-a";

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

function assertion(id: string, field_path: string, value: unknown, review_state: string, source_type = "user") {
  return { id, field_path, value, source_type, review_state, confidence: null, source_evidence_ids: [], created_at: "2026-10-01T00:00:00+00:00" };
}

function classificationAssertion(id: string, category: string) {
  return assertion(id, "plugin:expiry-tracker/classification", {
    category,
    label: category,
    profile: { notification_tier: "upcoming", notification_days: 30, tier_defaults: { critical: 1, urgent: 7, upcoming: 30 }, opened_date_tracking: false, disposal_guidance: false },
  }, "accepted");
}

function renderDetailPage(path = `/assets/${openedId}?household_id=hh`) {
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

beforeEach(() => {
  detailById = {};
  openedId = "pack-a";
  baseApi();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-364 T-G1 header Add item stays on one line", () => {
  test("header Add item link declares nowrap and minHeight >= 44", () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <AppHeader loadedCount={0} searchValue="" onSearchChange={() => {}} />
        </MemoryRouter>
      </ThemeProvider>
    );
    const link = screen.getByRole("link", { name: "Add item" });
    expect(link.style.whiteSpace).toBe("nowrap");
    const minH = parseInt(link.style.minHeight || "0", 10);
    expect(minH).toBeGreaterThanOrEqual(44);
  });
});

describe("SG-364 T-G2 add page square and tappable", () => {
  test("no non-zero borderRadius in add form; both add actions minHeight >= 44", async () => {
    const { container, unmount } = render(
      <MemoryRouter>
        <AssetForm householdId="hh-1" onCreated={() => {}} />
      </MemoryRouter>
    );
    await waitFor(() => expect(api.apiGet).toHaveBeenCalled());
    const bad: string[] = [];
    container.querySelectorAll("*").forEach((el) => {
      const v = (el as HTMLElement).style?.borderRadius;
      if (v && v !== "" && v !== "0" && v !== "0px") bad.push(`${(el as HTMLElement).tagName}:${v}`);
    });
    expect(bad).toEqual([]);
    const submit = screen.getByRole("button", { name: "Add to catalog" });
    expect(parseInt(submit.style.minHeight || "0", 10)).toBeGreaterThanOrEqual(44);
    unmount();
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter initialEntries={["/capture"]}>
          <CapturePage />
        </MemoryRouter>
      </QueryClientProvider>
    );
    const bulk = await screen.findByRole("button", { name: "Add several from photos" });
    expect(parseInt((bulk as HTMLElement).style.minHeight || "0", 10)).toBeGreaterThanOrEqual(44);
    expect((bulk as HTMLElement).style.borderRadius === "" || (bulk as HTMLElement).style.borderRadius === "0" || (bulk as HTMLElement).style.borderRadius === "0px").toBe(true);
  });
});

describe("SG-364 T-G3 dates in app words", () => {
  test("add form shows app words beside date input and keeps YYYY-MM-DD payload", async () => {
    render(
      <MemoryRouter>
        <AssetForm householdId="hh-1" onCreated={() => {}} />
      </MemoryRouter>
    );
    await waitFor(() => expect(api.apiGet).toHaveBeenCalled());
    fireEvent.change(screen.getByLabelText("Kind of item"), { target: { value: "food_beverages" } });
    const dateInput = await screen.findByLabelText("Use by") as HTMLInputElement;
    expect(screen.getByText("No date")).toBeInTheDocument();
    fireEvent.change(dateInput, { target: { value: "2027-06-20" } });
    const expected = formatUseByDate("2027-06-20");
    expect(expected).not.toBe("");
    expect(await screen.findByText(expected)).toBeInTheDocument();
    expect(dateInput.value).toBe("2027-06-20");
    expect(screen.queryByText("06/20/2027")).toBeNull();
  });

  test("review card shows app words and Accept keeps YYYY-MM-DD", () => {
    const onDecision = vi.fn();
    const candidate: Candidate = {
      id: "cand-364",
      state: "proposed",
      job_id: "job-364",
      evidence_ids: [],
      fields: {
        display_name: { value: "Milk", confidence: 0.9, source_type: "extraction" },
        expiry_date: { value: "2027-06-20", confidence: 0.9, source_type: "extraction" },
      },
      dedup_matches: [],
      review_task_ids: [],
      blocking_review_task_ids: [],
    };
    render(
      <MemoryRouter>
        <CandidateCard candidate={candidate} householdId="hh-1" onDecision={onDecision} />
      </MemoryRouter>
    );
    const expected = formatUseByDate("2027-06-20");
    expect(screen.getByText(expected)).toBeInTheDocument();
    const input = screen.getByLabelText("Use by") as HTMLInputElement;
    expect(input.value).toBe("2027-06-20");
    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onDecision).toHaveBeenCalledWith("accept", expect.objectContaining({ expiry_date: "2027-06-20" }));
  });
});

describe("SG-364 T-G4 list scroll cue", () => {
  test("cue shows on overflow, hides when equal; region keyboard scrollable", async () => {
    const items = [
      { id: "p1", name: "Honey", category: "food_beverages", tags: [], dateAdded: "2026-09-14T00:00:00+00:00", status: "raw" as const, metadata: {}, useBy: "2027-06-20" },
    ];
    render(
      <MemoryRouter>
        <ProductGrid items={items} density="table" householdId="hh" />
      </MemoryRouter>
    );
    const region = screen.getByTestId("table-scroll");
    expect(region.getAttribute("tabindex") ?? (region as HTMLElement).tabIndex.toString()).toBe("0");
    Object.defineProperty(region, "scrollWidth", { value: 800, configurable: true });
    Object.defineProperty(region, "clientWidth", { value: 375, configurable: true });
    Object.defineProperty(region, "scrollLeft", { value: 0, configurable: true, writable: true });
    fireEvent.scroll(region);
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(screen.queryByTestId("table-scroll-cue")).not.toBeNull());
    Object.defineProperty(region, "scrollWidth", { value: 375, configurable: true });
    Object.defineProperty(region, "clientWidth", { value: 375, configurable: true });
    fireEvent.scroll(region);
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(screen.queryByTestId("table-scroll-cue")).toBeNull());
  });
});

describe("SG-364 T-G5 no lone heading", () => {
  test("item page has no Use it up heading; Edit name and amount stays", async () => {
    detailById = {
      "pack-a": packShell("pack-a", { assertions: [classificationAssertion("cls-a", "food_beverages")] }),
    };
    renderDetailPage();
    await screen.findByRole("button", { name: "More about this item" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Edit name and amount" })).toBeInTheDocument());
    expect(screen.queryByRole("heading", { name: "Use it up" })).toBeNull();
    expect(screen.queryByText("Use it up")).toBeNull();
  });
});

describe("SG-364 T-G6 details source once", () => {
  test("three user lines show no You entered; extraction line keeps Photo read", async () => {
    detailById = {
      "pack-a": packShell("pack-a", {
        assertions: [
          { ...assertion("u1", "custom_note_a", "alpha", "accepted", "user") },
          { ...assertion("u2", "custom_note_b", "beta", "accepted", "user") },
          { ...assertion("u3", "custom_note_c", "gamma", "accepted", "user") },
          { ...assertion("e1", "custom_note_d", "delta", "accepted", "extraction") },
        ],
      }),
    };
    renderDetailPage();
    await screen.findByRole("button", { name: "More about this item" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    await waitFor(() => expect(screen.getByText(/alpha/)).toBeInTheDocument());
    expect(screen.queryByText("You entered")).toBeNull();
    expect(screen.getByText("Photo read")).toBeInTheDocument();
  });
});

describe("SG-364 T-G7 13px floor", () => {
  test("Date type label+select and Details muted lines are 13px", async () => {
    detailById = {
      "pack-a": packShell("pack-a", {
        assertions: [
          classificationAssertion("cls-a", "food_beverages"),
          assertion("exp-a", "plugin:expiry-tracker/expiry_date", { expiry_date: "2026-01-01", date_type: "expiry_date" }, "accepted"),
          { ...assertion("u1", "custom_note_a", "alpha", "accepted", "user") },
        ],
      }),
    };
    renderDetailPage();
    const row = await screen.findByTestId("pack-row-pack-a");
    fireEvent.click(within(row).getByRole("button", { name: "Edit" }));
    const editor = await within(row).findByTestId("pack-editor-pack-a");
    const dateTypeLabel = within(editor).getByText("Date type");
    expect((dateTypeLabel as HTMLElement).style.fontSize).toBe("13px");
    const dateTypeSelect = within(editor).getByLabelText("Date type") as HTMLElement;
    expect(dateTypeSelect.style.fontSize).toBe("13px");
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    await waitFor(() => expect(screen.getByText(/alpha/)).toBeInTheDocument());
    const detailsHeading = screen.getByRole("heading", { name: "Details" });
    const detailsWrap = (detailsHeading as HTMLElement).nextElementSibling as HTMLElement | null;
    expect(detailsWrap).not.toBeNull();
    const muted = (detailsWrap as HTMLElement).querySelectorAll(".text-muted-foreground");
    expect(muted.length).toBeGreaterThan(0);
    muted.forEach((el) => {
      expect((el as HTMLElement).style.fontSize).toBe("13px");
    });
  });
});

describe("SG-364 T-G8 no empty evidence link", () => {
  test("nameless evidence renders non-empty link text; no empty <a>", () => {
    const { container } = render(
      <EvidenceGallery evidence={[{ id: "ev-1", storage_key: "k1" }]} householdId="hh" />
    );
    const links = container.querySelectorAll("a");
    expect(links.length).toBeGreaterThan(0);
    links.forEach((a) => {
      expect(a.textContent?.trim() ?? "").not.toBe("");
    });
    const link = screen.getByRole("link");
    expect(link.textContent?.trim() ?? "").not.toBe("");
    expect(link.className).toMatch(/text-link/);
  });
});

describe("SG-365 T-G3 user accepted hides Kept", () => {
  test("three user accepted lines show no Kept", async () => {
    detailById = {
      "pack-a": packShell("pack-a", {
        assertions: [
          { ...assertion("u1", "custom_note_a", "alpha", "accepted", "user") },
          { ...assertion("u2", "custom_note_b", "beta", "accepted", "user") },
          { ...assertion("u3", "custom_note_c", "gamma", "accepted", "user") },
        ],
      }),
    };
    renderDetailPage();
    await screen.findByRole("button", { name: "More about this item" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    await waitFor(() => expect(screen.getByText(/alpha/)).toBeInTheDocument());
    expect(screen.getByText(/beta/)).toBeInTheDocument();
    expect(screen.getByText(/gamma/)).toBeInTheDocument();
    expect(screen.queryByText("Kept")).toBeNull();
  });

  test("stop: proposed user line keeps Suggested; extraction accepted keeps Kept", async () => {
    detailById = {
      "pack-a": packShell("pack-a", {
        assertions: [
          { ...assertion("p1", "custom_note_a", "delta", "proposed", "user") },
          { ...assertion("e1", "custom_note_b", "epsilon", "accepted", "extraction") },
        ],
      }),
    };
    renderDetailPage();
    await screen.findByRole("button", { name: "More about this item" });
    fireEvent.click(screen.getByRole("button", { name: "More about this item" }));
    await waitFor(() => expect(screen.getByText(/delta/)).toBeInTheDocument());
    expect(screen.getByText("Suggested")).toBeInTheDocument();
    expect(screen.getByText("Kept")).toBeInTheDocument();
    expect(screen.getByText("Photo read")).toBeInTheDocument();
  });
});

describe("SG-365 T-G4 cue re-measures on rows", () => {
  test("wider rows show cue without scroll or resize", async () => {
    const narrow = [
      { id: "p1", name: "H", category: "food_beverages", tags: [], dateAdded: "2026-09-14T00:00:00+00:00", status: "raw" as const, metadata: {}, useBy: "2027-06-20" },
    ];
    const wide = [
      { id: "p1", name: "Honey with a very long name that overflows the narrow region", category: "food_beverages", tags: [], dateAdded: "2026-09-14T00:00:00+00:00", status: "raw" as const, metadata: {}, useBy: "2027-06-20" },
      { id: "p2", name: "Second long name that widens the table further", category: "food_beverages", tags: [], dateAdded: "2026-09-14T00:00:00+00:00", status: "raw" as const, metadata: {}, useBy: "2027-06-20" },
    ];
    const { rerender } = render(
      <MemoryRouter>
        <ProductGrid items={narrow} density="table" householdId="hh" />
      </MemoryRouter>
    );
    const region = screen.getByTestId("table-scroll");
    Object.defineProperty(region, "scrollWidth", { value: 375, configurable: true });
    Object.defineProperty(region, "clientWidth", { value: 375, configurable: true });
    Object.defineProperty(region, "scrollLeft", { value: 0, configurable: true, writable: true });
    fireEvent.scroll(region);
    window.dispatchEvent(new Event("resize"));
    await waitFor(() => expect(screen.queryByTestId("table-scroll-cue")).toBeNull());
    Object.defineProperty(region, "scrollWidth", { value: 800, configurable: true });
    rerender(
      <MemoryRouter>
        <ProductGrid items={wide} density="table" householdId="hh" />
      </MemoryRouter>
    );
    await waitFor(() => expect(screen.queryByTestId("table-scroll-cue")).not.toBeNull());
  });
});

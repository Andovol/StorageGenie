import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "./theme/ThemeProvider";
import { ProductCard, type CatalogProduct } from "./components/catalog/ProductCard";
import { ProductGrid } from "./components/catalog/ProductGrid";
import { groupCatalogPacks } from "./components/catalog/groupPacks";
import { assetToProductItem } from "./types/product";
import { labelAssetType } from "./lib/labels";
import { CatalogPage } from "./routes/CatalogPage";
import { CandidateCard } from "./components/CandidateCard";
import { ReviewPage } from "./routes/ReviewPage";
import { AssetForm } from "./components/AssetForm";
import type { Asset, Candidate } from "./api/types";

// SG-356: shapes copied from frontend/src/api/types.ts and the SG-272 / SG-304
// mocks (SG-322 rule) — real Asset rows through assetToProductItem, real
// Candidate fields as GET /v1/candidates/{id} serves them.
const hooks = vi.hoisted(() => ({ useAssetsImpl: vi.fn() }));
const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  apiPatch: vi.fn(),
  candidateDecision: vi.fn(),
  candidateSplit: vi.fn(),
  classifyAsset: vi.fn(),
  fetchExpiryStatus: vi.fn(),
  putBack: vi.fn(),
  uploadEvidence: vi.fn(),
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
  useAssets: (...args: unknown[]) => hooks.useAssetsImpl(...args),
  useFacets: () => ({ data: { asset_type: {}, status: {}, has_evidence: {} }, isError: false, error: null }),
  useSavedSearches: () => ({ data: { items: [] }, isError: false, error: null }),
  useSaveSearch: () => ({ mutate: vi.fn() }),
  useDeleteSavedSearch: () => ({ mutate: vi.fn() }),
  useTaxonomy: () => ({ data: { plugins: [] } }),
  useAsset: () => ({ data: null }),
  useReviewTasks: () => ({ data: { items: [], next_cursor: null, total: 0 } }),
}));

vi.mock("./api/client", () => api);

afterEach(() => {
  vi.clearAllMocks();
});

function asset(id: string, name: string): Asset {
  return {
    id,
    household_id: "hh",
    display_name: name,
    asset_type: "food_beverages",
    status: "ACTIVE",
    quantity: null,
    unit: null,
    condition: null,
    version: 1,
    created_at: "2026-09-10T00:00:00Z",
    updated_at: null,
  };
}

function cardItem(a: Asset): CatalogProduct {
  const base = assetToProductItem(a);
  return { ...base, useBy: "2030-05-06", daysRemaining: 100 };
}

// 13 packs, 10 distinct names (Milk/Bread/Eggs doubled) -> 10 cards.
// The packet names "three names twice and one name three times (10 cards)":
// three doubles alone give 13 packs -> 10 cards (10 + 3 extra); a triple in
// the same set would give 14-15 packs, so the triple pattern is noted but the
// 13 -> 10 pass example uses the three doubles.
function thirteenAssets(): Asset[] {
  const rows: Asset[] = [];
  const push = (id: string, name: string) => rows.push(asset(id, name));
  push("milk-1", "Milk");
  push("milk-2", "Milk");
  push("bread-1", "Bread");
  push("bread-2", "Bread");
  push("eggs-1", "Eggs");
  push("eggs-2", "Eggs");
  push("cheese-1", "Cheese");
  push("yogurt-1", "Yogurt");
  push("butter-1", "Butter");
  push("apples-1", "Apples");
  push("rice-1", "Rice");
  push("pasta-1", "Pasta");
  push("oil-1", "Olive Oil");
  return rows;
}

function renderPage() {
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

describe("SG-356 T-G1 kind once", () => {
  test("a grid card shows its name and date but no Food & beverages text; the List still shows the kind", () => {
    const item = cardItem(asset("g1", "Olive Oil"));
    const { unmount } = render(
      <MemoryRouter>
        <ProductCard item={item} householdId="hh" />
      </MemoryRouter>
    );
    expect(screen.getByText("Olive Oil")).toBeInTheDocument();
    expect(screen.getByTestId("product-date-wide")).toHaveTextContent("Use by 6 May 2030");
    expect(screen.queryByTestId("product-kind")).toBeNull();
    expect(screen.queryByText("Food & beverages")).toBeNull();
    expect(screen.queryByText(labelAssetType("food_beverages"))).toBeNull();
    unmount();

    render(
      <MemoryRouter>
        <ProductGrid items={[item]} density="table" householdId="hh" />
      </MemoryRouter>
    );
    expect(screen.getByText("Food & beverages")).toBeInTheDocument();
  });
});

describe("SG-356 T-G2 count is what the view shows", () => {
  test("13 packs, three names twice (10 cards) -> grid title 10 things; switch to List -> 13 packs", async () => {
    const rows = thirteenAssets();
    expect(rows).toHaveLength(13);
    const products = rows.map((a) => {
      const base = assetToProductItem(a);
      return { ...base, useBy: null as string | null, daysRemaining: null as number | null };
    });
    // Sanity: grouping the rendered array gives 10 cards.
    expect(groupCatalogPacks(products, "useby")).toHaveLength(10);

    const resp = { items: rows, next_cursor: null };
    hooks.useAssetsImpl.mockImplementation(() => ({
      data: resp,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    }));
    api.fetchExpiryStatus.mockResolvedValue({ rows: [], summary: {} });
    renderPage();

    expect(await screen.findByText("10 things")).toBeInTheDocument();
    expect(screen.queryByText("13 things")).toBeNull();
    expect(screen.queryByText("13 packs")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(await screen.findByText("13 packs")).toBeInTheDocument();
    expect(screen.queryByText("10 things")).toBeNull();
  });
});

describe("SG-356 T-G3 whole names", () => {
  test("the card name element sets a two-line clamp", () => {
    const item = cardItem(asset("g3-long", "A very long name that should wrap to two lines in the grid card"));
    render(
      <MemoryRouter>
        <ProductCard item={item} householdId="hh" />
      </MemoryRouter>
    );
    const name = screen.getByText(item.name);
    const inline = name.style.getPropertyValue("-webkit-line-clamp") || (name.style as unknown as Record<string, string>).webkitLineClamp;
    // Property asserted: -webkit-line-clamp (inline WebkitLineClamp).
    expect(String(inline)).toBe("2");
  });
});

function pendingCandidate(): Candidate {
  return {
    id: "candidate-356-pending",
    state: "proposed",
    job_id: "job-356",
    fields: {
      display_name: { value: "Olive Oil", confidence: 0.97, source_type: "ocr" },
      expiry_date: { value: "2032-06-18", confidence: 0.9, source_type: "ocr" },
      identifier: null,
      asset_type: { value: "unknown", confidence: null, source_type: "deterministic" },
      status: { value: "ACTIVE", confidence: null, source_type: "deterministic" },
    },
    dedup_matches: [],
    review_task_ids: [],
    blocking_review_task_ids: [],
    evidence_ids: ["evidence-356"],
  };
}

function serveReviewPage(read: object) {
  api.apiGet.mockImplementation((path: string) => {
    if (path.startsWith("/v1/candidates/")) return Promise.resolve(read);
    if (path === "/v1/assets/asset-olive-356") {
      return Promise.resolve({
        id: "asset-olive-356",
        display_name: "Olive Oil",
        assertions: [{ field_path: "expiry_date", value: "2030-05-06", review_state: "accepted" }],
      });
    }
    return Promise.resolve({ items: [], next_cursor: null, total: 0 });
  });
}

function renderReviewPage(candidateId: string) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[`/review/${candidateId}?household_id=hh-356`]}>
        <Routes>
          <Route path="/review/:candidateId" element={<ReviewPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("SG-356 T-G4a one heading", () => {
  test("a pending candidate -> exactly one heading Check this item; no Review workspace; committed -> In your catalog, no Check this item", async () => {
    const pending = { ...pendingCandidate(), asset_id: null };
    serveReviewPage(pending);
    const first = renderReviewPage(pending.id);
    expect(await screen.findByRole("heading", { name: "Check this item" })).toBeInTheDocument();
    // One top-level heading: exactly one h1 reading Check this item.
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.querySelector("h1")?.textContent).toBe("Check this item");
    expect(screen.queryByText("Review workspace")).toBeNull();
    first.unmount();

    const committed = { ...pending, state: "accepted", asset_id: "asset-olive-356" };
    serveReviewPage(committed);
    renderReviewPage(committed.id);
    expect(await screen.findByRole("heading", { name: "In your catalog" })).toBeInTheDocument();
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "Check this item" })).toBeNull();
    expect(screen.queryByText("Review workspace")).toBeNull();
  });
});

describe("SG-356 T-G4b system fields hidden but kept", () => {
  test("fields include asset_type unknown and status ACTIVE -> neither label nor value shown; Accept keeps both", () => {
    const onDecision = vi.fn();
    render(
      <MemoryRouter>
        <CandidateCard candidate={pendingCandidate()} householdId="hh" onDecision={onDecision} />
      </MemoryRouter>
    );
    expect(screen.queryByText("Kind of item")).toBeNull();
    expect(screen.queryByText("Status")).toBeNull();
    expect(screen.queryByDisplayValue("unknown")).toBeNull();
    expect(screen.queryByDisplayValue("ACTIVE")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Accept" }));
    expect(onDecision).toHaveBeenCalledWith("accept", expect.objectContaining({ asset_type: "unknown", status: "ACTIVE" }));
    const payload = onDecision.mock.calls[0][1] as Record<string, unknown>;
    expect(payload).toEqual(expect.objectContaining({ asset_type: "unknown", status: "ACTIVE" }));
  });

  test("It's another pack likewise keeps both system fields", () => {
    const onDecision = vi.fn();
    const dup: Candidate = {
      ...pendingCandidate(),
      dedup_matches: [{ type: "duplicate_of_asset", asset_id: "asset-olive-356", evidence_id: "evidence-356" }],
    };
    render(
      <MemoryRouter>
        <CandidateCard candidate={dup} householdId="hh" onDecision={onDecision} duplicateOf={{ name: "Olive Oil", expiry: "2030-05-06" }} />
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole("button", { name: "It's another pack" }));
    expect(onDecision).toHaveBeenLastCalledWith("accept", expect.objectContaining({ asset_type: "unknown", status: "ACTIVE" }), { asNewPack: true });
  });
});

describe("SG-356 T-G4c plain card and blocked line", () => {
  test("no Confidence: text on the card; the blocked card reads Finish checking this item in the Inbox first.", () => {
    const { unmount } = render(
      <MemoryRouter>
        <CandidateCard candidate={pendingCandidate()} householdId="hh" onDecision={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.queryByText(/Confidence:/)).toBeNull();
    unmount();

    const blocked: Candidate = { ...pendingCandidate(), review_task_ids: ["t1"], blocking_review_task_ids: ["t1"], dedup_matches: [] };
    render(
      <MemoryRouter>
        <CandidateCard candidate={blocked} householdId="hh" onDecision={vi.fn()} />
      </MemoryRouter>
    );
    expect(screen.queryByText(/Confidence:/)).toBeNull();
    const article = screen.getByRole("article");
    expect(article.textContent).toContain("Finish checking this item in the Inbox first.");
    const link = screen.getByRole("link", { name: "Inbox" });
    expect(link.getAttribute("href") ?? "").toContain("/inbox");
  });
});

describe("SG-356 T-G5 phone floor and square corners", () => {
  test("the formats note is 13px; Load more, Accept and duplicate choices declare minHeight >=44; the card borderRadius is 0", async () => {
    api.apiGet.mockImplementation((path: string) => {
      if (path === "/v1/taxonomy") return Promise.resolve({ plugins: [] });
      if (path === "/v1/assets") return Promise.resolve({ items: [], next_cursor: null, total: 0 });
      return Promise.resolve({ items: [], next_cursor: null, total: 0 });
    });
    const form = render(
      <MemoryRouter>
        <AssetForm householdId="hh" onCreated={() => {}} />
      </MemoryRouter>
    );
    expect(form.getByTestId("manual-formats-note").style.fontSize).toBe("13px");
    form.unmount();

    // Catalog Load more minHeight.
    const rows = thirteenAssets();
    hooks.useAssetsImpl.mockImplementation(() => ({
      data: { items: rows, next_cursor: "cursor-1" },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    }));
    api.fetchExpiryStatus.mockResolvedValue({ rows: [], summary: {} });
    const catalogView = renderPage();
    const loadMore = await screen.findByRole("button", { name: "Load more" });
    expect(Number.parseFloat(loadMore.style.minHeight)).toBeGreaterThanOrEqual(44);
    catalogView.unmount();

    // Review inputs, Accept, duplicate choices, card radius.
    const onDecision = vi.fn();
    const dup: Candidate = {
      ...pendingCandidate(),
      dedup_matches: [{ type: "duplicate_of_asset", asset_id: "asset-olive-356", evidence_id: "evidence-356" }],
    };
    const card = render(
      <MemoryRouter>
        <CandidateCard candidate={dup} householdId="hh" onDecision={onDecision} duplicateOf={{ name: "Olive Oil", expiry: "2030-05-06" }} />
      </MemoryRouter>
    );
    for (const name of ["It's another pack", "It's the same pack"]) {
      const b = within(card.container).getByRole("button", { name });
      expect(Number.parseFloat((b as HTMLElement).style.minHeight)).toBeGreaterThanOrEqual(44);
    }
    expect(within(card.container).getByRole("article").style.borderRadius).toMatch(/^0/);
    // Review inputs are >=44px tall.
    for (const input of within(card.container).getAllByPlaceholderText("Unknown")) {
      expect(Number.parseFloat((input as HTMLElement).style.minHeight)).toBeGreaterThanOrEqual(44);
    }
    card.unmount();
    // Accept is hidden on duplicates; use a plain card for Accept.
    const plain = render(
      <MemoryRouter>
        <CandidateCard candidate={pendingCandidate()} householdId="hh" onDecision={vi.fn()} />
      </MemoryRouter>
    );
    const acceptPlain = within(plain.container).getByRole("button", { name: "Accept" });
    expect(Number.parseFloat((acceptPlain as HTMLElement).style.minHeight)).toBeGreaterThanOrEqual(44);
    plain.unmount();

    // List row action minHeight.
    const grid = render(
      <MemoryRouter>
        <ProductGrid items={[cardItem(asset("row-1", "Milk"))]} density="table" householdId="hh" />
      </MemoryRouter>
    );
    const more = within(grid.container).getByRole("button", { name: "More actions for Milk" });
    expect(Number.parseFloat((more as HTMLElement).style.minHeight)).toBeGreaterThanOrEqual(44);
    grid.unmount();
  });
});

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import App from "./App";
import { ThemeProvider } from "./theme/ThemeProvider";
import { HouseholdProvider } from "./hooks/HouseholdContext";
import { AssetForm } from "./components/AssetForm";
import { AppHeader } from "./components/shell/AppHeader";
import { CapturePage } from "./routes/CapturePage";

// SG-347 tests-first: one *Add item* that makes any item, with its kind and
// date, in one step. Fed the shapes the API really sends: the taxonomy shape
// below copies the TaxonomyResponse type (`frontend/src/api/types.ts:~383`:
// plugins[].plugin_id/version/categories[].id/name/active/notification/
// opened_date_tracking/chat + date_types/units) and the served body an
// existing test mocks (`routes/AssetDetailPage.test.tsx` taxonomy fixture).
const api = vi.hoisted(() => ({
  apiGet: vi.fn(),
  apiPost: vi.fn(),
  uploadEvidence: vi.fn(),
  classifyAsset: vi.fn(),
  enterManualExpiry: vi.fn(),
  fetchAiSettings: vi.fn(),
  updateAiModel: vi.fn(),
  buildUrl: (path: string) => path,
}));
vi.mock("./api/client", () => api);

const taxonomy = {
  plugins: [
    {
      plugin_id: "expiry-tracker",
      version: "1.0.0",
      categories: [
        { id: "food_beverages", name: "Food & beverages", active: true, notification: "tiered-30-7-1", opened_date_tracking: false, chat: "category" },
        { id: "medicine_pharma", name: "Medicine/pharma", active: true, notification: "tiered-short", opened_date_tracking: false, chat: "category" },
        { id: "cosmetics_personal_care", name: "Cosmetics/personal care", active: true, notification: "tiered-90-30-7", opened_date_tracking: false, chat: "none" },
        { id: "household_chemicals", name: "Household chemicals", active: true, notification: "basic-expiry", opened_date_tracking: false, chat: "fallback" },
        { id: "documents_other", name: "Documents/other", active: true, notification: "long-lead-60-30", opened_date_tracking: false, chat: "fallback" },
        { id: "non_perishable", name: "Non-perishable", active: true, notification: "none", opened_date_tracking: false, chat: "none" },
        { id: "retired_category", name: "Retired category", active: false, notification: "none", opened_date_tracking: false, chat: "none" },
      ],
      date_types: ["expiry_date", "valid_until"],
      units: ["piece"],
    },
  ],
};

const households = [{ id: "hh-1", name: "Home", created_at: "2026-01-01T00:00:00Z" }];
const emptyList = { items: [], next_cursor: null, total: 0 };

function baseReads(sameNameRows: { id: string; name: string; status?: string; expiry: string | null }[] = []) {
  api.apiGet.mockImplementation((path: string) => {
    if (path === "/v1/households") return Promise.resolve(households);
    if (path === "/v1/taxonomy") return Promise.resolve(taxonomy);
    if (path === "/v1/assets") {
      return Promise.resolve({
        items: sameNameRows.map((row) => ({
          id: row.id,
          display_name: row.name,
          status: row.status ?? "ACTIVE",
        })),
        next_cursor: null,
        total: sameNameRows.length,
      });
    }
    const row = sameNameRows.find((candidate) => path === `/v1/assets/${candidate.id}`);
    if (row) {
      return Promise.resolve({
        id: row.id,
        display_name: row.name,
        assertions: row.expiry
          ? [{ field_path: "expiry_date", value: row.expiry, review_state: "accepted" }]
          : [],
      });
    }
    return Promise.resolve(emptyList);
  });
}

function providers(children: React.ReactNode) {
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <HouseholdProvider>{children}</HouseholdProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

function renderForm(onCreated: (id: string, notice?: string) => void = () => {}) {
  return render(
    <MemoryRouter>
      <AssetForm householdId="hh-1" onCreated={onCreated} />
    </MemoryRouter>
  );
}

function fillName(value: string) {
  fireEvent.change(screen.getByPlaceholderText("e.g. Hammer"), { target: { value } });
}

function chooseKind(categoryId: string) {
  fireEvent.change(screen.getByLabelText("Kind of item"), { target: { value: categoryId } });
}

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Add to catalog" }));
}

beforeEach(() => {
  window.localStorage.clear();
  api.apiGet.mockReset();
  api.apiPost.mockReset();
  api.uploadEvidence.mockReset();
  api.classifyAsset.mockReset();
  api.enterManualExpiry.mockReset();
  api.fetchAiSettings.mockReset();
  api.updateAiModel.mockReset();
  api.classifyAsset.mockResolvedValue({ classification: { category: "food_beverages" } });
  api.enterManualExpiry.mockResolvedValue({ asset_id: "asset-9" });
  api.fetchAiSettings.mockResolvedValue({
    provider_id: "fake",
    model_id: "m1",
    allowed_model_ids: ["m1"],
    consent: false,
    per_job_cap: null,
    monthly_cap: null,
    prompt_category: "food",
  });
  baseReads();
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-347 G1 one way in", () => {
  test("the catalog header Add item link goes to /capture and opens no import dialog", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/"]}>
            <Routes>
              <Route
                path="/"
                element={
                  <HouseholdProvider>
                    <AppHeader loadedCount={0} searchValue="" onSearchChange={vi.fn()} />
                    <div>catalog probe</div>
                  </HouseholdProvider>
                }
              />
              <Route path="/capture" element={<div>capture probe</div>} />
            </Routes>
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );

    const link = await screen.findByRole("link", { name: "Add item" });
    // 44 px touch target at 390 px: the word stays visible (no icon-only
    // shortening) and the hit area is at least 44 px tall.
    expect(link.style.minHeight).toBe("44px");
    fireEvent.click(link);

    expect(await screen.findByText("capture probe")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Import assets" })).not.toBeInTheDocument();
  });

  test("the legacy nav Add item link goes to /capture and opens no import dialog", async () => {
    api.apiGet.mockImplementation((path: string) => {
      if (path === "/v1/households") return Promise.resolve(households);
      if (path === "/v1/taxonomy") return Promise.resolve(taxonomy);
      if (path === "/v1/review-tasks") return Promise.resolve(emptyList);
      if (path === "/v1/assets") return Promise.resolve(emptyList);
      if (path === "/v1/assets/facets")
        return Promise.resolve({ asset_type: {}, status: {}, has_evidence: {} });
      if (path === "/v1/saved-searches") return Promise.resolve(emptyList);
      return Promise.resolve(null);
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/settings"]}>
            <App />
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );

    const link = await screen.findByRole("link", { name: "Add item" });
    expect(link.style.minHeight).toBe("44px");
    fireEvent.click(link);

    expect(await screen.findByText("Add an item")).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Import assets" })).not.toBeInTheDocument();
  });

  test("on /capture Add several from photos opens the existing import dialog", async () => {
    render(
      <MemoryRouter initialEntries={["/capture"]}>
        <Routes>
          <Route path="/capture" element={providers(<CapturePage />)} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Add several from photos" })
    );

    expect(await screen.findByRole("dialog", { name: "Import assets" })).toBeInTheDocument();
  });
});

describe("SG-347 G2 the kind people see", () => {
  test("the Kind of item select lists Choose a kind plus the active category labels, never core asset_type values", async () => {
    renderForm();

    const select = await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(within(select as HTMLSelectElement).getByRole("option", { name: "Food & beverages" })).toBeInTheDocument()
    );
    const names = within(select as HTMLSelectElement)
      .getAllByRole("option")
      .map((option) => option.textContent);
    expect(names[0]).toBe("Choose a kind");
    expect(names).toEqual(
      expect.arrayContaining([
        "Food & beverages",
        "Medicine/pharma",
        "Cosmetics/personal care",
        "Household chemicals",
        "Documents/other",
        "Non-perishable",
      ])
    );
    expect(names).not.toEqual(expect.arrayContaining(["Retired category"]));
    for (const legacy of ["equipment", "product", "component", "consumable", "container", "document", "collection"]) {
      expect(within(select as HTMLSelectElement).queryByRole("option", { name: legacy })).toBeNull();
    }
  });
});

describe("SG-347 G3 the date in the same step", () => {
  test("name Honey with Food & beverages and a date creates, classifies, saves the date, then navigates", async () => {
    api.apiPost.mockImplementation((path: string) => {
      if (path === "/v1/assets") return Promise.resolve({ id: "asset-9" });
      return Promise.reject(new Error(`unexpected POST ${path}`));
    });
    const onCreated = vi.fn();
    renderForm(onCreated);

    await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(
        within(screen.getByLabelText("Kind of item") as HTMLSelectElement).getByRole("option", {
          name: "Food & beverages",
        })
      ).toBeInTheDocument()
    );
    fillName("Honey");
    chooseKind("food_beverages");
    const dateInput = await screen.findByLabelText("Use by");
    fireEvent.change(dateInput, { target: { value: "2027-03-04" } });
    submit();

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith("asset-9", undefined));
    // The calls are, in order: create, classify, save the date.
    expect(api.apiPost.mock.calls.map(([path]) => String(path))).toEqual(["/v1/assets"]);
    expect(api.apiPost.mock.calls[0][1]).toMatchObject({ asset_type: "unknown", display_name: "Honey" });
    expect(api.classifyAsset).toHaveBeenCalledWith("asset-9", "hh-1", "food_beverages");
    expect(api.enterManualExpiry).toHaveBeenCalledWith(
      "asset-9",
      "hh-1",
      expect.objectContaining({ expiry_date: "2027-03-04" })
    );
    expect(api.classifyAsset.mock.invocationCallOrder[0]).toBeLessThan(
      api.enterManualExpiry.mock.invocationCallOrder[0]
    );
    // The manual add never calls the import run path.
    expect(
      api.apiPost.mock.calls.some(([path]) => String(path).startsWith("/v1/imports"))
    ).toBe(false);
  });

  test("a kind without dates shows no date field and creates only the item, still asset_type unknown", async () => {
    api.apiPost.mockResolvedValue({ id: "asset-10" });
    const onCreated = vi.fn();
    renderForm(onCreated);

    await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(
        within(screen.getByLabelText("Kind of item") as HTMLSelectElement).getByRole("option", {
          name: "Non-perishable",
        })
      ).toBeInTheDocument()
    );
    fillName("Mug");
    chooseKind("non_perishable");

    expect(screen.queryByLabelText("Use by")).toBeNull();
    submit();

    await waitFor(() => expect(onCreated).toHaveBeenCalledWith("asset-10", undefined));
    expect(api.apiPost).toHaveBeenCalledTimes(1);
    expect(api.apiPost.mock.calls[0][1]).toMatchObject({ asset_type: "unknown", display_name: "Mug" });
  });

  test("a failed classification still lands on the item page with one plain message and no raw server text", async () => {
    api.apiPost.mockImplementation((path: string) => {
      if (path === "/v1/assets") return Promise.resolve({ id: "asset-11" });
      return Promise.reject(new Error(`unexpected POST ${path}`));
    });
    api.classifyAsset.mockRejectedValue(new Error("kind boom 422"));
    const onCreated = vi.fn();
    renderForm(onCreated);

    await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(
        within(screen.getByLabelText("Kind of item") as HTMLSelectElement).getByRole("option", {
          name: "Food & beverages",
        })
      ).toBeInTheDocument()
    );
    fillName("Honey");
    chooseKind("food_beverages");
    submit();

    await waitFor(() =>
      expect(onCreated).toHaveBeenCalledWith(
        "asset-11",
        "Item added; its kind did not save — set it below"
      )
    );
    expect(screen.queryByText(/kind boom/)).toBeNull();
  });

  test("a date with no kind creates nothing and shows a plain message", async () => {
    const onCreated = vi.fn();
    renderForm(onCreated);

    await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(
        within(screen.getByLabelText("Kind of item") as HTMLSelectElement).getByRole("option", {
          name: "Food & beverages",
        })
      ).toBeInTheDocument()
    );
    // A date-capable kind reveals the date field; clearing the kind keeps the
    // date and must refuse the create.
    fillName("Honey");
    chooseKind("food_beverages");
    fireEvent.change(await screen.findByLabelText("Use by"), { target: { value: "2027-03-04" } });
    chooseKind("");
    submit();

    expect(await screen.findByText("Choose a kind that keeps dates before adding a date")).toBeInTheDocument();
    expect(api.apiPost).not.toHaveBeenCalled();
    expect(onCreated).not.toHaveBeenCalled();
  });

  test("a failed create retried reuses one Idempotency-Key per draft", async () => {
    const onCreated = vi.fn();
    let attempts = 0;
    api.apiPost.mockImplementation((path: string) => {
      attempts += 1;
      if (path === "/v1/assets" && attempts === 1) return Promise.reject(new Error("create boom 500"));
      if (path === "/v1/assets") return Promise.resolve({ id: "asset-12" });
      return Promise.reject(new Error(`unexpected POST ${path}`));
    });
    renderForm(onCreated);

    await screen.findByLabelText("Kind of item");
    fillName("Honey");
    submit();
    expect(await screen.findByText("create boom 500")).toBeInTheDocument();
    submit();
    await waitFor(() => expect(onCreated).toHaveBeenCalledWith("asset-12", undefined));
    const keys = api.apiPost.mock.calls
      .filter(([path]) => path === "/v1/assets")
      .map(([, , , headers]) => (headers as Record<string, string>)["Idempotency-Key"]);
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
    expect(typeof keys[0]).toBe("string");
  });
});

describe("SG-347 G5 the same-name offer is a decision at the button", () => {
  function serveOlive() {
    baseReads([{ id: "asset-a", name: "Olive Oil", expiry: "2030-05-06" }]);
    api.apiPost.mockResolvedValue({ id: "asset-new" });
  }

  test("a same-name match moves focus to the offer, keeps the draft, and a second Add press makes no second lookup", async () => {
    serveOlive();
    renderForm();

    fillName("Olive Oil");
    submit();

    const warning = await screen.findByTestId("same-name-warning");
    expect(warning).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByPlaceholderText("e.g. Hammer")).toHaveValue("Olive Oil");
    expect(screen.getByRole("button", { name: "Add another pack to it" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open it" })).toHaveAttribute(
      "href",
      "/assets/asset-a?household_id=hh-1"
    );
    expect(screen.getByRole("button", { name: "Keep editing" })).toBeInTheDocument();

    const lookups = api.apiGet.mock.calls.filter(([path]) => path === "/v1/assets").length;
    submit();
    await waitFor(() =>
      expect(screen.getByTestId("same-name-warning")).toBeInTheDocument()
    );
    expect(api.apiGet.mock.calls.filter(([path]) => path === "/v1/assets")).toHaveLength(lookups);
    expect(api.apiPost).not.toHaveBeenCalled();
  });
});

describe("SG-347 G1 capture page secondary action", () => {
  test("Add several from photos sits between the heading and the form", async () => {
    render(
      <MemoryRouter initialEntries={["/capture"]}>
        <Routes>
          <Route path="/capture" element={providers(<CapturePage />)} />
        </Routes>
      </MemoryRouter>
    );

    const heading = await screen.findByText("Add an item");
    const bulk = await screen.findByRole("button", { name: "Add several from photos" });
    const form = screen.getByPlaceholderText("e.g. Hammer");
    expect(heading.compareDocumentPosition(bulk) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(bulk.compareDocumentPosition(form) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("the item page stub receives the unsaved-kind notice through navigation (T-G3c end to end)", async () => {
    function ItemStub() {
      const location = useLocation();
      const notice = (location.state as { notice?: string } | null)?.notice ?? "";
      return (
        <div>
          <div>item probe {location.pathname}</div>
          {notice ? <div role="status">{notice}</div> : null}
        </div>
      );
    }
    api.apiPost.mockImplementation((path: string) => {
      if (path === "/v1/assets") return Promise.resolve({ id: "asset-11" });
      return Promise.reject(new Error(`unexpected POST ${path}`));
    });
    api.classifyAsset.mockRejectedValue(new Error("kind boom 422"));
    render(
      <MemoryRouter initialEntries={["/capture"]}>
        <Routes>
          <Route path="/capture" element={providers(<CapturePage />)} />
          <Route path="/assets/:id" element={<ItemStub />} />
        </Routes>
      </MemoryRouter>
    );

    await screen.findByLabelText("Kind of item");
    await waitFor(() =>
      expect(
        within(screen.getByLabelText("Kind of item") as HTMLSelectElement).getByRole("option", {
          name: "Food & beverages",
        })
      ).toBeInTheDocument()
    );
    fillName("Honey");
    chooseKind("food_beverages");
    submit();

    expect(await screen.findByText("item probe /assets/asset-11")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Item added; its kind did not save — set it below"
    );
    expect(screen.queryByText(/kind boom/)).toBeNull();
  });
});

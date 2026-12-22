/**
 * SG-422 G8 tests-first: the hidden garment editor /wardrobe/:id/edit.
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square
 * corners. Screenshots are not part of this slice (W-e photographs every
 * Wardrobe screen); component tests only.
 * Renders <App /> at /wardrobe/A/edit (route proved too) with the household
 * mock, useAssets mock, okJson/errJson, users and App wrapper of
 * sg416-wardrobe-viewer.sg416.test.tsx. A probe beside <App /> in the same
 * MemoryRouter reports pathname + navigation type.
 * jsdom does not load images: drive load/error on the <img> after defining
 * naturalWidth/naturalHeight; CropBox buttons need no load so crop edits are
 * driven without pointer events.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigationType } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";

const householdCtl = { mode: "ok" as "ok" | "error" | "empty" };

vi.mock("../hooks/HouseholdContext", () => ({
  useHouseholdContext: () => {
    if (householdCtl.mode === "error") {
      return { households: undefined, isError: true, error: new Error("down"), householdId: "" };
    }
    if (householdCtl.mode === "empty") {
      return { households: [], isError: false, error: null, householdId: "" };
    }
    return {
      households: [{ id: "h1", name: "Home", created_at: "2026-01-01T00:00:00Z" }],
      isError: false,
      error: null,
      householdId: "h1",
    };
  },
  HouseholdProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock("../hooks/useAssets", () => {
  const EMPTY_LIST = { items: [], next_cursor: null, total: 0 };
  const EMPTY_FACETS = { asset_type: {}, kind: {}, status: {}, has_evidence: {} };
  const EMPTY_SAVED = { items: [] };
  const EMPTY_TAXONOMY = { plugins: [] };
  const noop = () => {};
  return {
    useAssets: () => ({ data: EMPTY_LIST, isLoading: false, isFetching: false, isError: false, error: null }),
    useFacets: () => ({ data: EMPTY_FACETS, isError: false, error: null }),
    useSavedSearches: () => ({ data: EMPTY_SAVED, isError: false, error: null }),
    useSaveSearch: () => ({ mutate: noop }),
    useDeleteSavedSearch: () => ({ mutate: noop }),
    useTaxonomy: () => ({ data: EMPTY_TAXONOMY }),
    useAsset: () => ({ data: null, isLoading: false, error: null }),
    useHouseholds: () => ({ data: [], isError: false, error: null }),
    useReviewTasks: () => ({ data: EMPTY_SAVED }),
  };
});

function okJson(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, statusText: "OK", json: async () => body } as unknown as Response;
}
function errJson(status: number, body: unknown): Response {
  return { ok: false, status, statusText: "", json: async () => body } as unknown as Response;
}

const USERS = [
  { id: "u1", household_id: "h1", display_name: "Alice", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  { id: "u2", household_id: "h1", display_name: "Bob", email: null, created_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-02T00:00:00Z" },
];

type GarmentJson = Record<string, unknown>;
function garmentA(over: GarmentJson = {}): GarmentJson {
  return {
    id: "A",
    display_name: "Rain coat",
    part: "jacket",
    colour: "navy",
    colour2: "white",
    size: "M",
    wearer_id: "u2",
    photo: { evidence_id: "evA", crop: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 } },
    sources: {},
    version: 3,
    ...over,
  };
}

function LocationProbe() {
  const loc = useLocation();
  const navType = useNavigationType();
  return (
    <>
      <div data-testid="sg422-pathname">{loc.pathname}</div>
      <div data-testid="sg422-navtype">{navType}</div>
    </>
  );
}

type PatchCall = { url: string; headers: Record<string, string>; body: unknown };
const patchCalls: PatchCall[] = [];
let garmentCallCount = 0;
let currentGarment: () => GarmentJson = () => garmentA();
let garmentGetHandler: () => Promise<Response> = async () => okJson(currentGarment());
let paletteHandler: () => Promise<Response> = async () => okJson({ items: ["black", "navy", "white"] });
let usersHandler: () => Promise<Response> = async () => okJson(USERS);
let uploadHandler: () => Promise<Response> = async () =>
  okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
let patchHandler: (call: PatchCall) => Promise<Response> = async () => okJson(garmentA({ version: 4 }));

function stubFetch() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
      const u = String(url);
      const method = (init?.method ?? "GET").toUpperCase();
      if (u.includes("/v1/wardrobe/palette")) return paletteHandler();
      if (u.includes("/v1/evidence") && method === "POST") return uploadHandler();
      if (u.includes("/users")) return usersHandler();
      if (/\/v1\/wardrobe\/garments\/A(\?|$)/.test(u)) {
        if (method === "PATCH") {
          const call: PatchCall = {
            url: u,
            headers: init?.headers ?? {},
            body: init?.body ? JSON.parse(init.body) : undefined,
          };
          patchCalls.push(call);
          return patchHandler(call);
        }
        garmentCallCount += 1;
        return garmentGetHandler();
      }
      if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [currentGarment()] });
      return okJson({ items: [], next_cursor: null, total: 0 });
    })
  );
}

function renderApp() {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <MemoryRouter initialEntries={["/wardrobe/A/edit"]}>
          <App />
          <LocationProbe />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

async function renderEditor() {
  const utils = renderApp();
  expect(await screen.findByRole("heading", { name: "Edit garment" })).toBeInTheDocument();
  return utils;
}

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const pickPhoto = () =>
  fireEvent.change(screen.getByLabelText(/Change photo|Add a photo/), {
    target: { files: [new File(["x"], "photo.jpg", { type: "image/jpeg" })] },
  });

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
  patchCalls.length = 0;
  garmentCallCount = 0;
  currentGarment = () => garmentA();
  garmentGetHandler = async () => okJson(currentGarment());
  paletteHandler = async () => okJson({ items: ["black", "navy", "white"] });
  usersHandler = async () => okJson(USERS);
  uploadHandler = async () => okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
  patchHandler = async () => okJson(garmentA({ version: 4 }));
  stubFetch();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-422 T1 stored values shown", () => {
  test("every field shows the stored value; Save disabled; no CropBox; no capture", async () => {
    const { container } = await renderEditor();
    await waitFor(() => expect(screen.getByLabelText("Whose")).toHaveValue("u2"));
    expect(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Jacket" })).toHaveAttribute("aria-checked", "true");
    expect(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Navy" })).toHaveAttribute("aria-checked", "true");
    expect(within(screen.getByRole("radiogroup", { name: "Second colour" })).getByRole("radio", { name: "White" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByLabelText("Label size")).toHaveValue("M");
    expect(screen.getByLabelText("Whose")).toHaveValue("u2");
    await waitFor(() => expect(screen.getByLabelText("Whose")).toHaveTextContent("Bob"));
    expect(screen.getByLabelText("Name")).toHaveValue("Rain coat");
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
    expect(screen.getByText("Nothing changed yet.")).toBeInTheDocument();
    expect(screen.queryByTestId("sg409-cropbox")).toBeNull();
    const file = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(file).not.toBeNull();
    expect(file.hasAttribute("capture")).toBe(false);
    expect(screen.getByLabelText("Change photo")).toBe(file);
  });
});

describe("SG-422 T2 name save", () => {
  test("one PATCH {display_name} with If-Match 3; viewer shows Parka via REPLACE", async () => {
    patchHandler = async () => {
      currentGarment = () => garmentA({ display_name: "Parka", version: 4 });
      return okJson(currentGarment());
    };
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("heading", { name: "Parka" })).toBeInTheDocument();
    expect(patchCalls.length).toBe(1);
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
    expect(patchCalls[0].headers["If-Match"]).toBe("3");
    expect(patchCalls[0].url).toContain("household_id=h1");
    expect(screen.getByTestId("sg422-pathname")).toHaveTextContent("/wardrobe/A");
    expect(screen.getByTestId("sg422-navtype")).toHaveTextContent("REPLACE");
  });
});

describe("SG-422 T3 clear fields", () => {
  test("cleared name/size, None, Unassigned send nulls", async () => {
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Label size"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    fireEvent.change(screen.getByLabelText("Whose"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: null, size: null, colour2: null, wearer_id: null });
  });
});

describe("SG-422 T4 trimmed-equal name", () => {
  test("surrounding spaces alone: Nothing changed yet, Save disabled", async () => {
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "  Rain coat  " } });
    expect(screen.getByText("Nothing changed yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
  });
});

describe("SG-422 T5 crop edits", () => {
  test("Use whole photo then Done sends {crop:null}", async () => {
    await renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "Edit crop" }));
    expect(await screen.findByTestId("sg409-cropbox")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Use whole photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ crop: null });
  });

  test("Use whole photo then Add crop sends the default crop", async () => {
    await renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "Edit crop" }));
    await screen.findByTestId("sg409-cropbox");
    fireEvent.click(screen.getByRole("button", { name: "Use whole photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Add crop" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } });
  });
});

describe("SG-422 T6 photo replacement", () => {
  test("upload opens CropBox on ev-9; Save sends evidence_id only", async () => {
    await renderEditor();
    pickPhoto();
    const box = await screen.findByTestId("sg409-cropbox");
    expect(box.querySelector("img")?.getAttribute("src") ?? "").toContain("ev-9");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ evidence_id: "ev-9" });
  });

  test("upload + Add crop sends both keys", async () => {
    await renderEditor();
    pickPhoto();
    await screen.findByTestId("sg409-cropbox");
    fireEvent.click(screen.getByRole("button", { name: "Add crop" }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ evidence_id: "ev-9", crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 } });
  });

  test("upload then Keep the old photo restores Nothing changed yet", async () => {
    const { container } = await renderEditor();
    pickPhoto();
    await screen.findByTestId("sg409-cropbox");
    fireEvent.click(screen.getByRole("button", { name: "Keep the old photo" }));
    expect(screen.getByText("Nothing changed yet.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
    expect(container.querySelector('[data-testid="sg409-photo"]')).toBeNull();
  });
});

describe("SG-422 T7 upload failure keeps old photo", () => {
  test("413 shows the add-page sentence; old photo shown; name saves without evidence_id", async () => {
    uploadHandler = async () => errJson(413, { detail: "too large" });
    const { container } = await renderEditor();
    pickPhoto();
    expect(await screen.findByText("This photo is too large to upload. Choose a smaller one.")).toBeInTheDocument();
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img.getAttribute("src") ?? "").toContain("evA");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });
});

describe("SG-422 T8 upload in flight disables Save", () => {
  test("Save disabled while the upload promise is held; enabled after", async () => {
    const held = deferred<Response>();
    uploadHandler = async () => held.promise;
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
    pickPhoto();
    await waitFor(() => expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled());
    await act(async () => {
      held.resolve(okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 }));
    });
    await waitFor(() => expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled());
  });
});

describe("SG-422 T9 conflict and Reload", () => {
  test("409 sentences + Reload; Reload resets to version 4 Coat two; next save sends If-Match 4", async () => {
    let patchCount = 0;
    patchHandler = async () => {
      patchCount += 1;
      if (patchCount === 1) return errJson(409, { detail: "Version mismatch: expected 3, got 4" });
      return okJson(garmentA({ display_name: "Coat three", version: 5 }));
    };
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("This item changed elsewhere. Reload to see the latest.")).toBeInTheDocument();
    expect(screen.getByText("Reloading replaces what you typed here.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
    currentGarment = () => garmentA({ display_name: "Coat two", version: 4 });
    fireEvent.click(screen.getByRole("button", { name: "Reload" }));
    await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("Coat two"));
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Coat three" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(2));
    expect(patchCalls[1].headers["If-Match"]).toBe("4");
    expect(patchCalls[1].body).toEqual({ display_name: "Coat three" });
  });
});

describe("SG-422 T10 save errors", () => {
  test("422 unknown wearer: sentence, typed name kept, Save enabled", async () => {
    patchHandler = async () => errJson(422, { detail: "unknown wearer" });
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(
      await screen.findByText("That person is not in this household any more. Choose another or Unassigned.")
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Parka");
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
  });

  test("PATCH 404 Not Found: the wordless page", async () => {
    patchHandler = async () => errJson(404, { detail: "Not Found" });
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    // Page text outside the app navigation bar and this test's own location
    // probe (which prints the pathname): strip the probe testids first.
    const clone = document.body.cloneNode(true) as HTMLElement;
    clone.querySelectorAll('[data-testid="sg422-pathname"],[data-testid="sg422-navtype"]').forEach((el) => el.remove());
    const text = (clone.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing", "clothes"]) expect(text).not.toContain(w);
  });

  test("PATCH 404 Garment not found: item page", async () => {
    patchHandler = async () => errJson(404, { detail: "Garment not found" });
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("This item is not in your clothes.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to clothes" })).toHaveAttribute("href", "/wardrobe");
  });
});

describe("SG-422 T11 wearer outside the list", () => {
  test("stored u9 with people loaded: extra option; name-only save sends no wearer_id", async () => {
    currentGarment = () => garmentA({ wearer_id: "u9" });
    await renderEditor();
    const wearer = screen.getByLabelText("Whose") as HTMLSelectElement;
    await waitFor(() => expect(wearer.value).toBe("u9"));
    expect(wearer).toHaveTextContent("Someone not in this household's list");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });

  test("people 500: Current person + sentence; same save sends no wearer_id", async () => {
    usersHandler = async () => errJson(500, { detail: "boom" });
    await renderEditor();
    expect(
      await screen.findByText("Could not load people. The wearer stays the same unless you choose Unassigned.")
    ).toBeInTheDocument();
    const wearer = screen.getByLabelText("Whose") as HTMLSelectElement;
    expect(wearer.value).toBe("u2");
    expect(wearer).toHaveTextContent("Current person");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });
});

describe("SG-422 T12 probe and household", () => {
  test("palette 404: Page not found, no garment request", async () => {
    paletteHandler = async () => errJson(404, { detail: "Not Found" });
    renderApp();
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(garmentCallCount).toBe(0);
  });

  test("no household: Edit garment heading + SG-416 sentence", async () => {
    householdCtl.mode = "empty";
    renderApp();
    expect(await screen.findByRole("heading", { name: "Edit garment" })).toBeInTheDocument();
    expect(screen.getByText("No household available — seed the database first.")).toBeInTheDocument();
  });
});

describe("SG-422 T13 late save does not pull back", () => {
  test("double click = one PATCH; Cancel, Back to clothes, resolve: gallery stays", async () => {
    const held = deferred<Response>();
    patchHandler = async () => held.promise;
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(patchCalls.length).toBe(1);
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
    expect(await screen.findByRole("heading", { name: "Rain coat" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("link", { name: "Back to clothes" }));
    expect(await screen.findByRole("heading", { name: "Wardrobe" })).toBeInTheDocument();
    await act(async () => {
      held.resolve(okJson(garmentA({ display_name: "Parka", version: 4 })));
    });
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByTestId("sg422-pathname")).toHaveTextContent("/wardrobe");
    expect(screen.getByRole("heading", { name: "Wardrobe" })).toBeInTheDocument();
  });
});

describe("SG-422 T14 photo load failures", () => {
  test("stored photo error: sentence, no Edit crop, name still saves", async () => {
    const { container } = await renderEditor();
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).not.toBeNull();
    fireEvent.error(img);
    expect(await screen.findByText("This photo could not be shown.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit crop" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });

  test("new photo error: Choose another sentence and Save disabled", async () => {
    const { container } = await renderEditor();
    pickPhoto();
    await screen.findByTestId("sg409-cropbox");
    const img = container.querySelector('[data-testid="sg409-photo"]') as HTMLImageElement;
    fireEvent.error(img);
    expect(await screen.findByText("This photo could not be shown. Choose another.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
  });
});

describe("SG-422 T15 no photo / colour not in palette", () => {
  test("photo null, colour null: Add a photo, no Main colour checked, name-only body", async () => {
    currentGarment = () => garmentA({ photo: null, colour: null });
    await renderEditor();
    expect(screen.getByLabelText("Add a photo")).toBeInTheDocument();
    const group = screen.getByRole("radiogroup", { name: "Main colour" });
    for (const btn of Array.from(group.querySelectorAll('[role="radio"]'))) {
      expect(btn).toHaveAttribute("aria-checked", "false");
    }
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });

  test("colour teal not in palette: none checked, nothing sent for it", async () => {
    currentGarment = () => garmentA({ colour: "teal" });
    await renderEditor();
    const group = screen.getByRole("radiogroup", { name: "Main colour" });
    for (const btn of Array.from(group.querySelectorAll('[role="radio"]'))) {
      expect(btn).toHaveAttribute("aria-checked", "false");
    }
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ display_name: "Parka" });
  });
});

describe("SG-422 T16 load and save failures", () => {
  test("garment GET 500: Could not load this item; Try again shows the form", async () => {
    let gets = 0;
    garmentGetHandler = async () => {
      gets += 1;
      if (gets === 1) return errJson(500, { detail: "boom" });
      return okJson(garmentA());
    };
    renderApp();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this item.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Edit garment" })).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Rain coat");
  });

  test("garment without version: Could not load this item; Try again shows the form", async () => {
    let first = true;
    garmentGetHandler = async () => {
      if (first) {
        first = false;
        const g = garmentA();
        delete g["version"];
        return okJson(g);
      }
      return okJson(garmentA());
    };
    renderApp();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this item.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Edit garment" })).toBeInTheDocument();
  });

  test("PATCH 500: Could not save. Try again.; typed name kept; Save enabled", async () => {
    patchHandler = async () => errJson(500, { detail: "boom" });
    await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save. Try again.");
    expect(screen.getByLabelText("Name")).toHaveValue("Parka");
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
  });
});

describe("SG-422 T17 stored picture hidden until load", () => {
  test("hidden first; after load shows cropView 200% / -50%", async () => {
    const { container } = await renderEditor();
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).not.toBeNull();
    expect((img as HTMLElement).style.visibility).toBe("hidden");
    Object.defineProperty(img, "naturalWidth", { value: 400, configurable: true });
    Object.defineProperty(img, "naturalHeight", { value: 300, configurable: true });
    fireEvent.load(img);
    await waitFor(() => expect((img as HTMLElement).style.visibility).not.toBe("hidden"));
    expect((img as HTMLElement).style.width).toBe("200%");
    expect((img as HTMLElement).style.left).toBe("-50%");
  });
});

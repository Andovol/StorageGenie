/**
 * SG-426: fields lock while a save runs (I115). Mocks copied from
 * sg422-wardrobe-editor.sg422.test.tsx (editor via App) and
 * sg411-wardrobe-add-fields.sg411.test.tsx (add page direct).
 * Rendered UI, lang/frontend.md binds; no DESIGN.md in this repo — values
 * are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square
 * corners. jsdom does no layout.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigationType } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";
import { WardrobeAddPage } from "./WardrobeAddPage";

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
      <div data-testid="sg426-pathname">{loc.pathname}</div>
      <div data-testid="sg426-navtype">{navType}</div>
    </>
  );
}

type PatchCall = { url: string; headers: Record<string, string>; body: unknown };
const patchCalls: PatchCall[] = [];
let currentGarment: () => GarmentJson = () => garmentA();
let garmentGetHandler: () => Promise<Response> = async () => okJson(currentGarment());
let paletteHandler: () => Promise<Response> = async () => okJson({ items: ["black", "navy", "white"] });
let usersHandler: () => Promise<Response> = async () => okJson(USERS);
let uploadHandler: () => Promise<Response> = async () =>
  okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
let patchHandler: (call: PatchCall) => Promise<Response> = async () => okJson(garmentA({ version: 4 }));
let createHandler: () => Promise<Response> = async () =>
  okJson(
    {
      id: "g-xyz",
      display_name: null,
      part: "top",
      colour: "black",
      colour2: null,
      size: null,
      wearer_id: null,
      photo: { evidence_id: "ev-9", crop: null },
      sources: {},
      version: 1,
    },
    201
  );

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
        return garmentGetHandler();
      }
      if (u.includes("/v1/wardrobe/garments") && method === "POST") return createHandler();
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
  await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("Rain coat"));
  return utils;
}

function renderAddPage() {
  return render(
    <MemoryRouter>
      <WardrobeAddPage />
    </MemoryRouter>
  );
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

const pickEditorPhoto = () =>
  fireEvent.change(screen.getByLabelText(/Change photo|Add a photo/), {
    target: { files: [new File(["x"], "photo.jpg", { type: "image/jpeg" })] },
  });

async function uploadAddPhoto() {
  const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
  fireEvent.change(input, {
    target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] },
  });
  await screen.findByTestId("sg409-photo");
  return input;
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
  patchCalls.length = 0;
  currentGarment = () => garmentA();
  garmentGetHandler = async () => okJson(currentGarment());
  paletteHandler = async () => okJson({ items: ["black", "navy", "white"] });
  usersHandler = async () => okJson(USERS);
  uploadHandler = async () => okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
  patchHandler = async () => okJson(garmentA({ version: 4 }));
  createHandler = async () =>
    okJson(
      {
        id: "g-xyz",
        display_name: null,
        part: "top",
        colour: "black",
        colour2: null,
        size: null,
        wearer_id: null,
        photo: { evidence_id: "ev-9", crop: null },
        sources: {},
        version: 1,
      },
      201
    );
  stubFetch();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-426 T5 editor locks while PATCH held, unlocks after 422", () => {
  test("held save disables file/name/size/wearer/radios/Done/Use whole photo; Cancel live; 422 restores", async () => {
    const held = deferred<Response>();
    patchHandler = async () => held.promise;
    const { container } = await renderEditor();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Edit crop" }));
    await screen.findByTestId("sg409-cropbox");
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await screen.findByText("Saving…");

    const file = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(file).toBeDisabled();
    expect(screen.getByLabelText("Name")).toBeDisabled();
    expect(screen.getByLabelText("Label size")).toBeDisabled();
    expect(screen.getByLabelText("Whose")).toBeDisabled();
    const radios = screen.getAllByRole("radio");
    expect(radios.length).toBeGreaterThan(0);
    for (const r of radios) expect(r).toBeDisabled();
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Use whole photo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();
    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).not.toHaveAttribute("disabled");
    expect(cancel).toHaveAttribute("href", "/wardrobe/A");

    await act(async () => {
      held.resolve(errJson(422, { detail: "unknown wearer" }));
    });
    expect(
      await screen.findByText(
        "That person is not in this household any more. Choose another or Unassigned."
      )
    ).toBeInTheDocument();
    expect(file).not.toBeDisabled();
    expect(screen.getByLabelText("Name")).toHaveValue("Parka");
    expect(screen.getByLabelText("Name")).not.toBeDisabled();
    expect(screen.getByLabelText("Label size")).not.toBeDisabled();
    expect(screen.getByLabelText("Whose")).not.toBeDisabled();
    for (const r of screen.getAllByRole("radio")) expect(r).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Done" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Use whole photo" })).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
  });
});

describe("SG-426 T6 editor Keep the old photo locks during held save", () => {
  test("new photo chosen, held save: Keep the old photo and file input disabled", async () => {
    const held = deferred<Response>();
    patchHandler = async () => held.promise;
    const { container } = await renderEditor();
    pickEditorPhoto();
    await screen.findByTestId("sg409-cropbox");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    const file = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(screen.getByRole("button", { name: "Keep the old photo" })).not.toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await screen.findByText("Saving…");
    expect(screen.getByRole("button", { name: "Keep the old photo" })).toBeDisabled();
    expect(file).toBeDisabled();
    await act(async () => {
      held.resolve(errJson(422, { detail: "unknown wearer" }));
    });
    await screen.findByRole("alert");
    expect(screen.getByRole("button", { name: "Keep the old photo" })).not.toBeDisabled();
    expect(file).not.toBeDisabled();
  });
});

describe("SG-426 T7 add page locks while save held; Save disabled during upload", () => {
  test("held save disables file/radios/fields; 500 restores with values kept, Save enabled", async () => {
    const held = deferred<Response>();
    createHandler = async () => held.promise;
    renderAddPage();
    await uploadAddPhoto();
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" })
    );
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", {
        name: "Black",
      })
    );
    fireEvent.change(screen.getByLabelText(/Label size/i), { target: { value: "M" } });
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "Tee" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await screen.findByText("Saving…");

    expect(screen.getByLabelText("Choose another photo")).toBeDisabled();
    for (const r of screen.getAllByRole("radio")) expect(r).toBeDisabled();
    expect(screen.getByLabelText(/Label size/i)).toBeDisabled();
    expect(screen.getByLabelText(/Whose/i)).toBeDisabled();
    expect(screen.getByLabelText(/^Name/i)).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();

    await act(async () => {
      held.resolve(errJson(500, { detail: "boom" }));
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save. Try again.");
    expect(screen.getByLabelText("Choose another photo")).not.toBeDisabled();
    for (const r of screen.getAllByRole("radio")) expect(r).not.toBeDisabled();
    expect(screen.getByLabelText(/Label size/i)).toHaveValue("M");
    expect(screen.getByLabelText(/^Name/i)).toHaveValue("Tee");
    expect(
      within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" })
    ).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
  });

  test("everything chosen, second upload held: Save disabled until it resolves", async () => {
    renderAddPage();
    await uploadAddPhoto();
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" })
    );
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", {
        name: "Black",
      })
    );
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();

    const held = deferred<Response>();
    uploadHandler = async () => held.promise;
    const input = screen.getByLabelText("Choose another photo") as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["bytes2"], "p2.jpg", { type: "image/jpeg" })] },
    });
    await waitFor(() => expect(screen.getByText("Uploading…")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Save garment" })).toBeDisabled();

    await act(async () => {
      held.resolve(okJson({ id: "ev-10", sha256: "y", storage_key: "k2", size_bytes: 2 }, 201));
    });
    await waitFor(() => expect(screen.queryByText("Uploading…")).toBeNull());
    expect(screen.getByRole("button", { name: "Save garment" })).toBeEnabled();
  });
});

/**
 * SG-438 Look 5: the editor in the approved look. Rendered UI,
 * lang/frontend.md binds (PG-SC-16); route /wardrobe/:id/edit. This repo has
 * no DESIGN.md — values are frontend/src/theme/tokens.css (Midnight),
 * Instrument Sans, square corners. Component tests only; jsdom does no
 * layout (heights/places/page length measured by the Architect in a browser).
 * Mocks as sg422; palette with all sixteen names.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";
import { WardrobeAddPage } from "./WardrobeAddPage";

const householdCtl = { mode: "ok" as "ok" | "error" | "empty" };
vi.mock("../hooks/HouseholdContext", () => ({
  useHouseholdContext: () => {
    if (householdCtl.mode === "error") return { households: undefined, isError: true, error: new Error("down"), householdId: "" };
    if (householdCtl.mode === "empty") return { households: [], isError: false, error: null, householdId: "" };
    return { households: [{ id: "h1", name: "Home", created_at: "2026-01-01T00:00:00Z" }], isError: false, error: null, householdId: "h1" };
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
const PALETTE16 = ["black","white","grey","navy","blue","light-blue","green","olive","yellow","orange","red","pink","purple","brown","beige","cream"];
const USERS = [
  { id: "u1", household_id: "h1", display_name: "Alice", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  { id: "u2", household_id: "h1", display_name: "Bob", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
];
type GarmentJson = Record<string, unknown>;
function garmentA(over: GarmentJson = {}): GarmentJson {
  return {
    id: "A", display_name: "Rain coat", part: "jacket", colour: "navy", colour2: "white",
    size: "M", wearer_id: "u2",
    photo: { evidence_id: "evA", crop: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 } },
    sources: {}, version: 3, ...over,
  };
}
function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="sg438-pathname">{loc.pathname + loc.search}</div>;
}
type PatchCall = { url: string; headers: Record<string, string>; body: unknown };
const patchCalls: PatchCall[] = [];
let currentGarment: () => GarmentJson = () => garmentA();
let usersHandler: () => Promise<Response> = async () => okJson(USERS);
let uploadHandler: () => Promise<Response> = async () => okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
let patchHandler: (call: PatchCall) => Promise<Response> = async () => okJson(garmentA({ version: 4 }));
let uploadCount = 0;
function stubFetch() {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
    const u = String(url);
    const method = (init?.method ?? "GET").toUpperCase();
    if (u.includes("/v1/wardrobe/palette")) return okJson({ items: PALETTE16 });
    if (u.includes("/v1/evidence") && method === "POST") { uploadCount += 1; return uploadHandler(); }
    if (u.includes("/users")) return usersHandler();
    if (/\/v1\/wardrobe\/garments\/A(\?|$)/.test(u)) {
      if (method === "PATCH") {
        const call: PatchCall = { url: u, headers: init?.headers ?? {}, body: init?.body ? JSON.parse(init.body) : undefined };
        patchCalls.push(call);
        return patchHandler(call);
      }
      return okJson(currentGarment());
    }
    if (u.includes("/v1/wardrobe/garments") && method === "POST") return okJson(garmentA(), 201);
    if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [currentGarment()] });
    return okJson({ items: [], next_cursor: null, total: 0 });
  }));
}
function renderApp(entry = "/wardrobe/A/edit?part=jacket&x=1") {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[entry]}>
          <App />
          <LocationProbe />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
async function renderEditor(entry?: string) {
  const utils = renderApp(entry);
  const heading = await screen.findByRole("heading", { name: "Edit garment" });
  await waitFor(() => expect(screen.getByLabelText("Name")).toHaveValue("Rain coat"));
  return { utils, heading };
}
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}
function loadPreviewImg(container: HTMLElement) {
  const img = container.querySelector('img[src*="evA"]') as HTMLImageElement;
  Object.defineProperty(img, "naturalWidth", { value: 400, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: 300, configurable: true });
  fireEvent.load(img);
  return img;
}
const SENTENCE = "Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.";
beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
  patchCalls.length = 0;
  uploadCount = 0;
  currentGarment = () => garmentA();
  usersHandler = async () => okJson(USERS);
  uploadHandler = async () => okJson({ id: "ev-9", sha256: "x", storage_key: "k", size_bytes: 1 });
  patchHandler = async () => okJson(garmentA({ version: 4 }));
  stubFetch();
});
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("SG-438 Y1 the bar", () => {
  test("Cancel keeps search, one h1 Edit garment at 18px, No changes then Changed, exactly one Cancel link", async () => {
    const { heading } = await renderEditor();
    expect(heading.tagName).toBe("H1");
    expect(heading.style.fontSize).toBe("18px");
    const h1s = Array.from(document.querySelectorAll("h1")).filter((h) => h.textContent === "Edit garment");
    expect(h1s).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: "Cancel" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/wardrobe/A?part=jacket&x=1");
    expect(screen.getByText("No changes")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    expect(await screen.findByText("Changed")).toBeInTheDocument();
    expect(screen.queryByText("No changes")).toBeNull();
  });
});

describe("SG-438 Y2 the band", () => {
  test("band class; role=img inside it, maxWidth holds var(--sg438-photo) and aspect, no 240px", async () => {
    const { utils } = await renderEditor("/wardrobe/A/edit");
    loadPreviewImg(utils.container);
    const box = await screen.findByRole("img");
    await waitFor(() => expect(box.getAttribute("data-aspect")).toBe("1.3333"));
    const band = box.parentElement as HTMLElement;
    expect(band.className).toContain("sg438-photo-band");
    const maxWidth = box.style.maxWidth || box.getAttribute("style") || "";
    expect(maxWidth).toContain("var(--sg438-photo)");
    expect(maxWidth).toContain("1.3333");
    expect(box.getAttribute("style") ?? "").not.toContain("240px");
    expect(box.style.width).toBe("100%");
  });
});

describe("SG-438 Y3 Edit crop", () => {
  test("framed CropBox with shade, four marks, N3 sentence; same button reads Done and keeps focus; Done brings band back", async () => {
    const { utils } = await renderEditor("/wardrobe/A/edit");
    loadPreviewImg(utils.container);
    await screen.findByRole("img");
    const btn = screen.getByRole("button", { name: "Edit crop" }) as HTMLButtonElement;
    btn.focus();
    fireEvent.click(btn);
    const cropbox = await screen.findByTestId("sg409-cropbox");
    const img = cropbox.querySelector('[data-testid="sg409-photo"]') as HTMLImageElement;
    fireEvent.load(img);
    expect(await screen.findByText(SENTENCE)).toBeInTheDocument();
    const shade = Array.from(cropbox.querySelectorAll("*")).find((el) => (el as HTMLElement).style.boxShadow?.includes("9999px"));
    expect(shade).toBeDefined();
    for (const name of ["Top left corner", "Top right corner", "Bottom left corner", "Bottom right corner"]) {
      const handle = screen.getByRole("button", { name });
      expect(handle.querySelector('span[aria-hidden="true"]')).not.toBeNull();
    }
    expect(screen.getByRole("button", { name: "Done" })).toBe(btn);
    expect(document.activeElement).toBe(btn);
    fireEvent.click(btn);
    expect(await screen.findByRole("img")).toBeInTheDocument();
    expect(screen.queryByTestId("sg409-cropbox")).toBeNull();
  });
});

describe("SG-438 Y4 the file input never moves", () => {
  test("same element before Edit crop, while editing, after Done, after label press, after upload; inside label, focusable, no capture", async () => {
    const { utils } = await renderEditor("/wardrobe/A/edit");
    loadPreviewImg(utils.container);
    await screen.findByRole("img");
    const input = utils.container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(input.closest("label")).not.toBeNull();
    expect(screen.getByLabelText("Change photo")).toBe(input);
    expect(input.hasAttribute("capture")).toBe(false);
    expect(input.style.display).not.toBe("none");
    input.focus();
    expect(document.activeElement).toBe(input);
    fireEvent.click(screen.getByRole("button", { name: "Edit crop" }));
    await screen.findByTestId("sg409-cropbox");
    expect(screen.getByLabelText("Change photo")).toBe(input);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    await screen.findByRole("img");
    expect(screen.getByLabelText("Change photo")).toBe(input);
    fireEvent.click(screen.getByText("Change photo"));
    expect(screen.getByLabelText("Change photo")).toBe(input);
    fireEvent.change(input, { target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] } });
    await screen.findByTestId("sg409-cropbox");
    expect(utils.container.querySelector('input[type="file"]')).toBe(input);
    expect(screen.getByLabelText("Change photo")).toBe(input);
  });
});

describe("SG-438 Y5 no photo / broken photos", () => {
  test("no photo: dashed Add a photo box, no band, no Edit crop", async () => {
    currentGarment = () => garmentA({ photo: null });
    const { utils } = await renderEditor("/wardrobe/A/edit");
    const input = screen.getByLabelText("Add a photo") as HTMLInputElement;
    const label = input.closest("label") as HTMLElement;
    expect(label.textContent).toContain("Add a photo");
    expect(label.getAttribute("style") ?? "").toContain("dashed");
    expect(label.style.height).toBe("230px");
    expect(label.style.width).toBe("100%");
    expect(utils.container.querySelector(".sg438-photo-band")).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit crop" })).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });
  test("stored photo fails: sentence, Change photo still there, no Edit crop", async () => {
    const { utils } = await renderEditor("/wardrobe/A/edit");
    const img = utils.container.querySelector('img[src*="evA"]') as HTMLImageElement;
    fireEvent.error(img);
    expect(await screen.findByText("This photo could not be shown.")).toBeInTheDocument();
    expect(screen.getByLabelText("Change photo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit crop" })).toBeNull();
    expect(screen.queryByRole("img")).toBeNull();
  });
  test("new photo fails while editing: Choose another sentence, no CropBox/Done, Keep+Change there; next pick on same input shown", async () => {
    let n = 0;
    uploadHandler = async () => { n += 1; return okJson({ id: `ev-new${n}`, sha256: "x", storage_key: "k", size_bytes: 1 }); };
    const { utils } = await renderEditor("/wardrobe/A/edit");
    const input = utils.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["x"], "p.jpg", { type: "image/jpeg" })] } });
    const box = await screen.findByTestId("sg409-cropbox");
    fireEvent.error(box.querySelector('[data-testid="sg409-photo"]') as HTMLImageElement);
    expect(await screen.findByText("This photo could not be shown. Choose another.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId("sg409-cropbox")).toBeNull());
    expect(screen.queryByRole("button", { name: "Done" })).toBeNull();
    expect(screen.getByRole("button", { name: "Keep the old photo" })).toBeInTheDocument();
    expect(screen.getByLabelText("Change photo")).toBe(input);
    fireEvent.change(input, { target: { files: [new File(["y"], "p2.jpg", { type: "image/jpeg" })] } });
    const box2 = await screen.findByTestId("sg409-cropbox");
    expect(box2.querySelector("img")?.getAttribute("src") ?? "").toContain("ev-new2");
    expect(uploadCount).toBe(2);
  });
});

describe("SG-438 Y6 Part", () => {
  test("three columns, stored one filled", async () => {
    await renderEditor("/wardrobe/A/edit");
    const group = screen.getByRole("radiogroup", { name: "Part" });
    const grid = Array.from(group.querySelectorAll("div")).find((d) => (d as HTMLElement).style.display === "grid") as HTMLElement;
    expect(grid.getAttribute("style") ?? "").toContain("repeat(3, minmax(0, 1fr))");
    const chosen = within(group).getByRole("radio", { name: "Jacket" }) as HTMLElement;
    expect(chosen).toHaveAttribute("aria-checked", "true");
    expect(chosen.style.backgroundColor).toContain("--primary");
  });
});

describe("SG-438 Y7 colours", () => {
  test("stored names in words beside both labels; second open at start checked; Remove closes, None, save sends colour2 null", async () => {
    await renderEditor("/wardrobe/A/edit");
    expect(screen.getByText("Main colour")).toHaveTextContent("Navy");
    expect(screen.getByText("Second colour").parentElement).toHaveTextContent("White");
    const second = screen.getByRole("radiogroup", { name: "Second colour" });
    expect(within(second).getByRole("radio", { name: "White" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull());
    expect(screen.getByText("Second colour").parentElement).toHaveTextContent("None");
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(patchCalls.length).toBe(1));
    expect(patchCalls[0].body).toEqual({ colour2: null });
  });
  test("garment without a second colour starts closed with Add", async () => {
    currentGarment = () => garmentA({ colour2: null });
    await renderEditor("/wardrobe/A/edit");
    expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(screen.getByText("Second colour").parentElement).toHaveTextContent("None");
  });
});

describe("SG-438 Y8 Label size and Whose", () => {
  test("share a two-column grid; failed-people line outside it, words unchanged", async () => {
    usersHandler = async () => errJson(500, { detail: "boom" });
    await renderEditor("/wardrobe/A/edit");
    const size = screen.getByLabelText("Label size");
    const whose = screen.getByLabelText("Whose");
    const line = await screen.findByText("Could not load people. The wearer stays the same unless you choose Unassigned.");
    const grid = Array.from(document.querySelectorAll("div")).find((d) =>
      (d as HTMLElement).style.display === "grid" && (d as HTMLElement).contains(size) && (d as HTMLElement).contains(whose)
    ) as HTMLElement | undefined;
    expect(grid, "two-column grid holding Label size and Whose").toBeDefined();
    expect((grid as HTMLElement).getAttribute("style") ?? "").toContain("minmax(0, 1fr) minmax(0, 1fr)");
    expect((grid as HTMLElement).contains(line)).toBe(false);
    expect((grid as HTMLElement).compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("SG-438 Y9 Save garment", () => {
  test("disabled look with Nothing changed yet on its own 13px line; enabled look after a change", async () => {
    await renderEditor("/wardrobe/A/edit");
    const btn = screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.style.backgroundColor).toContain("--tile");
    expect(btn.style.cursor).toBe("not-allowed");
    expect(btn.style.width).toBe("100%");
    const nothing = screen.getByText("Nothing changed yet.");
    expect(nothing.tagName).toBe("DIV");
    expect(nothing.style.fontSize).toBe("13px");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    await waitFor(() => expect(btn.disabled).toBe(false));
    expect(btn.style.backgroundColor).toContain("--primary");
    expect(btn.style.cursor).toBe("pointer");
  });
  test("while held: disabled look and Saving… exactly once", async () => {
    const held = deferred<Response>();
    patchHandler = async () => held.promise;
    await renderEditor("/wardrobe/A/edit");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    expect(screen.getAllByText("Saving…")).toHaveLength(1);
    const btn = screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.style.backgroundColor).toContain("--tile");
    await act(async () => { held.resolve(errJson(500, { detail: "boom" })); });
  });
  test("after a failed save the sentence stands before the button; typed value kept", async () => {
    patchHandler = async () => errJson(500, { detail: "boom" });
    await renderEditor("/wardrobe/A/edit");
    fireEvent.change(screen.getByLabelText("Name"), { target: { value: "Parka" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    const alert = await screen.findByText("Could not save. Try again.");
    const btn = screen.getByRole("button", { name: "Save garment" });
    expect(alert.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByLabelText("Name")).toHaveValue("Parka");
  });
});

const BASE_NO_PHOTO: string = "<div data-testid=\"form-container\" data-variant=\"form\" class=\"page-container page-container--form text-foreground\" style=\"width: 100%; max-width: 520px; margin-left: auto; margin-right: auto; padding: 24px;\"><div style=\"display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); min-height: 44px; align-items: center; margin-bottom: 12px;\"><a class=\"text-link focus-ring\" style=\"font-size: 13px; height: 44px; display: inline-flex; align-items: center; padding: 0px;\" href=\"/wardrobe\">Cancel</a><h1 style=\"font-size: 18px; font-weight: 600; margin: 0px;\">Add garment</h1><div style=\"justify-self: end; font-size: 13px; color: hsl(var(--ink-muted));\">3 to go</div></div><fieldset style=\"border: 0px; padding: 0px; margin: 0px; min-width: 0;\"><label class=\"file-pick\" style=\"position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 230px; border: 1px dashed hsl(var(--ink-muted)); background-color: hsl(var(--tile)); font-size: 15px; cursor: pointer;\"><span>Take or choose a photo</span><input id=\"sg409-photo-input\" type=\"file\" accept=\"image/*\" capture=\"environment\" style=\"position: absolute; top: 0px; left: 0px; width: 1px; height: 1px; opacity: 0; overflow: hidden; margin: -1px; padding: 0px; border: 0px;\"></label><div style=\"margin-top: 20px;\"><div role=\"radiogroup\" aria-label=\"Part\"><div style=\"margin-bottom: 8px; font-size: 13px;\">Part</div><div style=\"display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;\"><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"0\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Top</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Jacket</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Bottom</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">One-piece</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Shoes</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Accessory</button></div></div><div style=\"margin-top: 16px;\"><div style=\"margin-bottom: 8px; font-size: 13px;\">Main colour <span style=\"color: hsl(var(--ink-muted));\">Not chosen</span></div><div role=\"radiogroup\" aria-label=\"Main colour\"><div style=\"display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px;\"><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Black\" title=\"Black\" tabindex=\"0\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(17, 17, 17); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"White\" title=\"White\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(255, 255, 255); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Grey\" title=\"Grey\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(140, 140, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Navy\" title=\"Navy\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(31, 42, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Blue\" title=\"Blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(47, 93, 168); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Light blue\" title=\"Light blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(156, 195, 230); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Green\" title=\"Green\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(58, 125, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Olive\" title=\"Olive\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 107, 46); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Yellow\" title=\"Yellow\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 197, 71); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Orange\" title=\"Orange\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(224, 123, 57); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Red\" title=\"Red\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(192, 57, 43); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Pink\" title=\"Pink\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 160, 180); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Purple\" title=\"Purple\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(108, 74, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Brown\" title=\"Brown\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 66, 38); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Beige\" title=\"Beige\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(216, 195, 160); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Cream\" title=\"Cream\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(243, 235, 211); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button></div></div></div><div style=\"margin-top: 16px;\"><div style=\"display: flex; align-items: center; min-height: 44px; font-size: 13px;\"><span>Second colour</span><span style=\"margin-left: 8px; font-weight: 400; color: hsl(var(--ink-muted));\">None</span><button type=\"button\" aria-expanded=\"false\" class=\"sg-paper-control focus-ring\" style=\"margin-left: auto; min-height: 44px; padding: 0px 12px; cursor: pointer;\">Add</button></div></div><div style=\"margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;\"><div><label for=\"sg411-size\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Label size</label><input id=\"sg411-size\" type=\"text\" maxlength=\"12\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\" value=\"\"></div><div><label for=\"sg411-wearer\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Whose</label><select id=\"sg411-wearer\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\"><option value=\"\">Unassigned</option><option value=\"u1\">Alice</option></select></div></div><div style=\"margin-top: 16px;\"><label for=\"sg411-name\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Name</label><input id=\"sg411-name\" type=\"text\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\" value=\"\"></div></div></fieldset><div style=\"margin-top: 20px;\"><button type=\"button\" disabled=\"\" class=\"focus-ring\" style=\"width: 100%; min-height: 48px; height: 48px; font-size: 15px; font-weight: 600; border-radius: 0; cursor: not-allowed; background-color: hsl(var(--tile)); color: hsl(var(--muted-foreground));\">Save garment</button><div style=\"margin-top: 8px; font-size: 13px;\">Choose a photo, a part and a main colour to save.</div></div></div>";
const BASE_PHOTO: string = "<div data-testid=\"form-container\" data-variant=\"form\" class=\"page-container page-container--form text-foreground\" style=\"width: 100%; max-width: 520px; margin-left: auto; margin-right: auto; padding: 24px;\"><div style=\"display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); min-height: 44px; align-items: center; margin-bottom: 12px;\"><a class=\"text-link focus-ring\" style=\"font-size: 13px; height: 44px; display: inline-flex; align-items: center; padding: 0px;\" href=\"/wardrobe\">Cancel</a><h1 style=\"font-size: 18px; font-weight: 600; margin: 0px;\">Add garment</h1><div style=\"justify-self: end; font-size: 13px; color: hsl(var(--ink-muted));\">2 to go</div></div><fieldset style=\"border: 0px; padding: 0px; margin: 0px; min-width: 0;\"><div><div data-testid=\"sg409-cropbox\" style=\"width: 100%;\"><div data-testid=\"sg436-photo-tile\" style=\"width: 100%; background-color: hsl(var(--tile)); display: flex; justify-content: center; align-items: flex-start;\"><div data-testid=\"sg426-photo-frame\" style=\"position: relative; display: block; width: fit-content; max-width: 100%;\"><img data-testid=\"sg409-photo\" src=\"http://localhost:8003/v1/evidence/ev-1/thumb/512?household_id=h1\" alt=\"Uploaded clothing photo\" draggable=\"false\" class=\"sg436-framed-img\" style=\"display: block; max-width: 100%; height: auto; width: auto;\"><div aria-hidden=\"true\" style=\"position: absolute; inset: 0; overflow: hidden; pointer-events: none;\"><div style=\"position: absolute; left: 10%; top: 10%; width: 80%; height: 80%; box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.55);\"></div></div><div tabindex=\"0\" aria-label=\"Crop area\" class=\"focus-ring\" style=\"position: absolute; left: 10%; top: 10%; width: 80%; height: 80%; border: 1px solid rgb(255, 255, 255); border-radius: 0; box-sizing: border-box;\"><button type=\"button\" aria-label=\"Top left corner\" class=\"sg409-crop-handle focus-ring\" style=\"position: absolute; left: 0px; top: 0px; transform: translate(-50%, -50%); margin-left: 0px; background-color: transparent; border-radius: 0; padding: 0px; cursor: pointer;\"><span aria-hidden=\"true\" style=\"position: absolute; left: 50%; top: 50%; width: 18px; height: 18px; box-sizing: border-box; border-top: 4px solid rgb(255, 255, 255); border-left: 4px solid rgb(255, 255, 255); pointer-events: none;\"></span></button><button type=\"button\" aria-label=\"Top right corner\" class=\"sg409-crop-handle focus-ring\" style=\"position: absolute; right: 0px; top: 0px; transform: translate(50%, -50%); background-color: transparent; border-radius: 0; padding: 0px; cursor: pointer;\"><span aria-hidden=\"true\" style=\"position: absolute; right: 50%; top: 50%; width: 18px; height: 18px; box-sizing: border-box; border-top: 4px solid rgb(255, 255, 255); border-right: 4px solid rgb(255, 255, 255); pointer-events: none;\"></span></button><button type=\"button\" aria-label=\"Bottom left corner\" class=\"sg409-crop-handle focus-ring\" style=\"position: absolute; left: 0px; bottom: 0px; transform: translate(-50%, 50%); margin-left: 0px; background-color: transparent; border-radius: 0; padding: 0px; cursor: pointer;\"><span aria-hidden=\"true\" style=\"position: absolute; left: 50%; bottom: 50%; width: 18px; height: 18px; box-sizing: border-box; border-bottom: 4px solid rgb(255, 255, 255); border-left: 4px solid rgb(255, 255, 255); pointer-events: none;\"></span></button><button type=\"button\" aria-label=\"Bottom right corner\" class=\"sg409-crop-handle focus-ring\" style=\"position: absolute; right: 0px; bottom: 0px; transform: translate(50%, 50%); background-color: transparent; border-radius: 0; padding: 0px; cursor: pointer;\"><span aria-hidden=\"true\" style=\"position: absolute; right: 50%; bottom: 50%; width: 18px; height: 18px; box-sizing: border-box; border-bottom: 4px solid rgb(255, 255, 255); border-right: 4px solid rgb(255, 255, 255); pointer-events: none;\"></span></button></div></div></div><div style=\"margin-top: 12px; font-size: 13px; color: hsl(var(--ink-muted));\">Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.</div><div style=\"margin-top: 12px; display: flex; gap: 8px; flex-wrap: wrap; align-items: center;\"><button type=\"button\" class=\"sg-paper-control focus-ring\" style=\"padding: 4px 10px; border-radius: 0; border-style: solid; border-width: 1px; font-size: 13px; cursor: pointer; min-height: 44px;\">Use whole photo</button><label class=\"sg-paper-control file-pick focus-ring\" style=\"position: relative; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 0px 12px; font-size: 13px; cursor: pointer;\"><span>Choose another photo</span><input id=\"sg409-photo-input\" type=\"file\" accept=\"image/*\" capture=\"environment\" style=\"position: absolute; top: 0px; left: 0px; width: 1px; height: 1px; opacity: 0; overflow: hidden; margin: -1px; padding: 0px; border: 0px;\"></label></div></div></div><div style=\"margin-top: 20px;\"><div role=\"radiogroup\" aria-label=\"Part\"><div style=\"margin-bottom: 8px; font-size: 13px;\">Part</div><div style=\"display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px;\"><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"0\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Top</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Jacket</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Bottom</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">One-piece</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Shoes</button><button type=\"button\" role=\"radio\" aria-checked=\"false\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px 4px; min-width: 0; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center; justify-content: center; text-align: center;\">Accessory</button></div></div><div style=\"margin-top: 16px;\"><div style=\"margin-bottom: 8px; font-size: 13px;\">Main colour <span style=\"color: hsl(var(--ink-muted));\">Not chosen</span></div><div role=\"radiogroup\" aria-label=\"Main colour\"><div style=\"display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px;\"><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Black\" title=\"Black\" tabindex=\"0\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(17, 17, 17); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"White\" title=\"White\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(255, 255, 255); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Grey\" title=\"Grey\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(140, 140, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Navy\" title=\"Navy\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(31, 42, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Blue\" title=\"Blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(47, 93, 168); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Light blue\" title=\"Light blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(156, 195, 230); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Green\" title=\"Green\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(58, 125, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Olive\" title=\"Olive\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 107, 46); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Yellow\" title=\"Yellow\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 197, 71); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Orange\" title=\"Orange\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(224, 123, 57); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Red\" title=\"Red\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(192, 57, 43); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Pink\" title=\"Pink\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 160, 180); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Purple\" title=\"Purple\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(108, 74, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Brown\" title=\"Brown\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 66, 38); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Beige\" title=\"Beige\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(216, 195, 160); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Cream\" title=\"Cream\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(243, 235, 211); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button></div></div></div><div style=\"margin-top: 16px;\"><div style=\"display: flex; align-items: center; min-height: 44px; font-size: 13px;\"><span>Second colour</span><span style=\"margin-left: 8px; font-weight: 400; color: hsl(var(--ink-muted));\">None</span><button type=\"button\" aria-expanded=\"true\" class=\"sg-paper-control focus-ring\" style=\"margin-left: auto; min-height: 44px; padding: 0px 12px; cursor: pointer;\">Remove</button></div><div role=\"radiogroup\" aria-label=\"Second colour\" style=\"margin-top: 8px;\"><div style=\"display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 6px;\"><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Black\" title=\"Black\" tabindex=\"0\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(17, 17, 17); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"White\" title=\"White\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(255, 255, 255); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Grey\" title=\"Grey\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(140, 140, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Navy\" title=\"Navy\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(31, 42, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Blue\" title=\"Blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(47, 93, 168); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Light blue\" title=\"Light blue\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(156, 195, 230); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Green\" title=\"Green\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(58, 125, 68); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Olive\" title=\"Olive\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 107, 46); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Yellow\" title=\"Yellow\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 197, 71); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Orange\" title=\"Orange\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(224, 123, 57); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Red\" title=\"Red\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(192, 57, 43); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Pink\" title=\"Pink\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(232, 160, 180); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Purple\" title=\"Purple\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(108, 74, 140); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Brown\" title=\"Brown\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(107, 66, 38); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Beige\" title=\"Beige\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(216, 195, 160); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button><button type=\"button\" role=\"radio\" aria-checked=\"false\" aria-label=\"Cream\" title=\"Cream\" tabindex=\"-1\" class=\"sg-paper-control focus-ring\" style=\"padding: 0px; min-width: 0; min-height: 36px; cursor: pointer; border-radius: 0; background-color: rgb(243, 235, 211); border: 1px solid hsl(var(--ink-muted)); display: block;\"></button></div></div></div><div style=\"margin-top: 16px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px;\"><div><label for=\"sg411-size\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Label size</label><input id=\"sg411-size\" type=\"text\" maxlength=\"12\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\" value=\"\"></div><div><label for=\"sg411-wearer\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Whose</label><select id=\"sg411-wearer\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\"><option value=\"\">Unassigned</option><option value=\"u1\">Alice</option></select></div></div><div style=\"margin-top: 16px;\"><label for=\"sg411-name\" style=\"display: block; font-size: 13px; margin-bottom: 4px;\">Name</label><input id=\"sg411-name\" type=\"text\" class=\"sg-paper-control focus-ring\" style=\"display: block; width: 100%; min-height: 44px; padding: 6px 10px;\" value=\"\"></div></div></fieldset><div style=\"margin-top: 20px;\"><button type=\"button\" disabled=\"\" class=\"focus-ring\" style=\"width: 100%; min-height: 48px; height: 48px; font-size: 15px; font-weight: 600; border-radius: 0; cursor: not-allowed; background-color: hsl(var(--tile)); color: hsl(var(--muted-foreground));\">Save garment</button><div style=\"margin-top: 8px; font-size: 13px;\">Choose a part and a main colour to save.</div></div></div>";
function stripNewAttrs(html: string): string {
  return html.replace(/ id="sg438-second-colour[^"]*"/g, "").replace(/ aria-describedby="[^"]*"/g, "").replace(/ justify-self: start;/g, "");
}
function stubFetchAdd() {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: { method?: string }) => {
    const u = String(url);
    if (u.includes("/v1/wardrobe/palette")) return okJson({ items: PALETTE16 });
    if (u.includes("/users")) return okJson(USERS.slice(0, 1));
    if (u.includes("/v1/evidence") && (init?.method ?? "GET").toUpperCase() === "POST") return okJson({ id: "ev-1", sha256: "abc", storage_key: "k", media_type: "image/jpeg", size_bytes: 12, original_filename: "photo.jpg" }, 201);
    if (u.includes("/v1/wardrobe/garments") && (init?.method ?? "GET").toUpperCase() === "POST") return okJson({}, 201);
    return okJson({ items: [] });
  }));
}
async function untilAddReady() {
  await screen.findByRole("radiogroup", { name: "Part" });
  await waitFor(() => expect(within(screen.getByRole("radiogroup", { name: "Main colour" })).getAllByRole("radio")).toHaveLength(16));
  await waitFor(() => expect((screen.getByLabelText(/Whose/i) as HTMLSelectElement).textContent).toContain("Alice"));
}
describe("SG-438 Y10 control: add page form HTML equals BASE (new attributes stripped)", () => {
  test("no photo", async () => {
    stubFetchAdd();
    const { container } = render(<MemoryRouter><WardrobeAddPage /></MemoryRouter>);
    await untilAddReady();
    expect(stripNewAttrs(container.innerHTML)).toBe(BASE_NO_PHOTO);
  });
  test("with a photo, a crop and the second colour open", async () => {
    stubFetchAdd();
    const { container } = render(<MemoryRouter><WardrobeAddPage /></MemoryRouter>);
    await untilAddReady();
    const input = await screen.findByLabelText("Take or choose a photo");
    fireEvent.change(input, { target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] } });
    const img = await screen.findByTestId("sg409-photo") as HTMLImageElement;
    fireEvent.load(img);
    fireEvent.click(await screen.findByRole("button", { name: "Add crop" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Use whole photo" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await screen.findByRole("radiogroup", { name: "Second colour" });
    expect(stripNewAttrs(container.innerHTML)).toBe(BASE_PHOTO);
  });
});

describe("SG-439 Y11 Cancel width", () => {
  test("Cancel link justifySelf is start on the editor and on the add page", async () => {
    const { utils } = await renderEditor();
    expect((screen.getByRole("link", { name: "Cancel" }) as HTMLElement).style.justifySelf).toBe("start");
    utils.unmount();
    stubFetchAdd();
    render(<MemoryRouter><WardrobeAddPage /></MemoryRouter>);
    await untilAddReady();
    expect((screen.getByRole("link", { name: "Cancel" }) as HTMLElement).style.justifySelf).toBe("start");
  });
});

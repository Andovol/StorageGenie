/**
 * SG-432 Look 2: wide-screen side panel at /wardrobe/:id.
 * Rendered UI, lang/frontend.md binds; no DESIGN.md — values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Mounted through App with a switchable matchMedia mock.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useNavigationType, type NavigateFunction } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";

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
  const noop = () => {};
  return {
    useAssets: () => ({ data: EMPTY_LIST, isLoading: false, isFetching: false, isError: false, error: null }),
    useFacets: () => ({ data: EMPTY_FACETS, isError: false, error: null }),
    useSavedSearches: () => ({ data: EMPTY_SAVED, isError: false, error: null }),
    useSaveSearch: () => ({ mutate: noop }),
    useDeleteSavedSearch: () => ({ mutate: noop }),
    useTaxonomy: () => ({ data: { plugins: [] } }),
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
  { id: "u2", household_id: "h1", display_name: "Sam", email: null, created_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-02T00:00:00Z" },
];
type G = Record<string, unknown>;
const baseGarments = (): G[] => [
  { id: "coat", display_name: "Rain coat", part: "jacket", colour: "navy", colour2: null, size: "M", wearer_id: "u2", photo: null, sources: {}, version: 3 },
  { id: "tee", display_name: "Tee", part: "top", colour: "white", colour2: null, size: "M", wearer_id: null, photo: null, sources: {}, version: 1 },
  { id: "jeans", display_name: "Jeans", part: "bottom", colour: "navy", colour2: null, size: "32", wearer_id: "u2", photo: null, sources: {}, version: 1 },
];
let garments: G[] = baseGarments();
let listCalls = 0;
let garmentCalls: string[] = [];
let palette404 = false;

function stubFetch() {
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    const u = String(url);
    const method = (init?.method ?? "GET").toUpperCase();
    if (u.includes("/v1/wardrobe/palette")) return palette404 ? errJson(404, { detail: "Not Found" }) : okJson({ items: ["navy", "white", "black"] });
    if (u.includes("/users")) return okJson(USERS);
    const single = u.match(/\/v1\/wardrobe\/garments\/([^/?]+)/);
    if (single) {
      const id = single[1];
      const g = garments.find((x) => x.id === id);
      if (method === "PATCH") {
        const body = init?.body ? (JSON.parse(init.body) as G) : {};
        if (g) Object.assign(g, body, { version: ((g.version as number) ?? 1) + 1 });
        return okJson(g ?? {});
      }
      garmentCalls.push(id);
      if (!g) return errJson(404, { detail: "Garment not found" });
      return okJson(g);
    }
    if (u.includes("/v1/wardrobe/garments")) { listCalls += 1; return okJson({ items: garments }); }
    return okJson({ items: [], next_cursor: null, total: 0 });
  }));
}

// Switchable matchMedia
const wideState = { value: false };
const mqListeners = new Map<string, Set<(e: { matches: boolean; media: string }) => void>>();
function installMatchMedia() {
  const widthQuery = "(min-width: 1024px)";
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => {
      if (!mqListeners.has(query)) mqListeners.set(query, new Set());
      const listeners = mqListeners.get(query)!;
      const mq = {
        media: query,
        onchange: null as null | ((e: unknown) => void),
        get matches() { return query === widthQuery ? wideState.value : false; },
        addEventListener: (_t: string, cb: (e: { matches: boolean; media: string }) => void) => { listeners.add(cb); },
        removeEventListener: (_t: string, cb: (e: { matches: boolean; media: string }) => void) => { listeners.delete(cb); },
        addListener: (cb: (e: { matches: boolean; media: string }) => void) => { listeners.add(cb); },
        removeListener: (cb: (e: { matches: boolean; media: string }) => void) => { listeners.delete(cb); },
        dispatchEvent: () => true,
      };
      return mq;
    },
  });
}
function setWide(v: boolean) {
  wideState.value = v;
  act(() => {
    mqListeners.get("(min-width: 1024px)")?.forEach((cb) => cb({ matches: v, media: "(min-width: 1024px)" }));
  });
}

let navigateFn: NavigateFunction | null = null;
function LocationProbe() {
  const loc = useLocation();
  const navType = useNavigationType();
  navigateFn = useNavigate();
  return (<>
    <div data-testid="sg432-pathname">{loc.pathname}</div>
    <div data-testid="sg432-search">{loc.search}</div>
    <div data-testid="sg432-navtype">{navType}</div>
  </>);
}
function renderApp(entry: string, wide: boolean) {
  wideState.value = wide;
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
const pathname = () => screen.getByTestId("sg432-pathname").textContent;
const search = () => screen.getByTestId("sg432-search").textContent ?? "";
const navtype = () => screen.getByTestId("sg432-navtype").textContent;
const panel = () => screen.getByRole("complementary", { name: "Chosen garment" });
async function untilCards() {
  expect(await screen.findByRole("link", { name: /Rain coat/ })).toBeInTheDocument();
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
  garments = baseGarments();
  listCalls = 0; garmentCalls = []; palette404 = false;
  mqListeners.clear();
  installMatchMedia();
  stubFetch();
});
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); document.body.innerHTML = ""; });

describe("SG-432 P1 wide gallery hint", () => {
  test("hint line, no garment aside, three cards", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    expect(screen.getByText("Choose a garment to see it here.")).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Chosen garment" })).toBeNull();
    for (const n of ["Rain coat", "Tee", "Jeans"]) expect(screen.getByRole("link", { name: new RegExp(n) })).toBeInTheDocument();
  });
});

describe("SG-432 P2 wide open", () => {
  test("panel h2, one h1, aria-current, focus, PUSH, one list request", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    const h2 = await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(pathname()).toBe("/wardrobe/coat");
    expect(screen.getByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /Rain coat/ })).toHaveAttribute("aria-current", "true");
    expect(document.activeElement).toBe(h2);
    expect(navtype()).toBe("PUSH");
    expect(listCalls).toBe(1);
  });
});

describe("SG-432 P3 wide replace then close", () => {
  test("Jeans REPLACE, Close focuses jeans card, hint returns", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    fireEvent.click(screen.getByRole("link", { name: /Jeans/ }));
    await within(panel()).findByRole("heading", { name: "Jeans", level: 2 });
    expect(navtype()).toBe("REPLACE");
    expect(listCalls).toBe(1);
    fireEvent.click(within(panel()).getByRole("link", { name: "Close" }));
    await waitFor(() => expect(pathname()).toBe("/wardrobe"));
    expect(screen.getByText("Choose a garment to see it here.")).toBeInTheDocument();
    const card = screen.getByRole("link", { name: /Jeans/ });
    await waitFor(() => expect(document.activeElement).toBe(card));
  });
});

describe("SG-432 P4 wide filters travel", () => {
  test("query in address, Edit/Close addresses, filter hides card but panel stays", async () => {
    renderApp("/wardrobe?part=jacket&colour=navy", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(pathname()).toBe("/wardrobe/coat");
    expect(search()).toContain("part=jacket");
    expect(search()).toContain("colour=navy");
    expect(within(panel()).getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/wardrobe/coat/edit?part=jacket&colour=navy");
    expect(within(panel()).getByRole("link", { name: "Close" })).toHaveAttribute("href", "/wardrobe?part=jacket&colour=navy");
    fireEvent.click(within(panel()).getByRole("link", { name: "Close" }));
    await waitFor(() => expect(pathname()).toBe("/wardrobe"));
    expect(search()).toContain("part=jacket");
    // reopen, then choose Tops filter hiding the chosen card
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    const tops = within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: /Tops/ });
    fireEvent.click(tops);
    await waitFor(() => expect(search()).toContain("part=top"));
    expect(pathname()).toBe("/wardrobe/coat");
    expect(within(panel()).getByRole("heading", { name: "Rain coat", level: 2 })).toBeInTheDocument();
    expect(document.querySelector('[aria-current="true"]')).toBeNull();
  });
});

describe("SG-432 P5 wide direct + remembered wearer", () => {
  test("direct: gallery+panel no focus; wearer u2 joins query, path stays", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u2");
    renderApp("/wardrobe/coat", true);
    await within(await screen.findByRole("complementary", { name: "Chosen garment" })).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(screen.getByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    expect(document.activeElement).toBe(document.body);
    await waitFor(() => expect(search()).toContain("wearer=u2"));
    expect(pathname()).toBe("/wardrobe/coat");
  });
});

describe("SG-432 P6 wide unknown id", () => {
  test("not-in-clothes in panel, three cards beside", async () => {
    renderApp("/wardrobe/nope", true);
    const p = await screen.findByRole("complementary", { name: "Chosen garment" });
    expect(await within(p).findByText("This item is not in your clothes.")).toBeInTheDocument();
    expect(within(p).getByRole("link", { name: "Close" })).toBeInTheDocument();
    await untilCards();
    for (const n of ["Rain coat", "Tee", "Jeans"]) expect(screen.getByRole("link", { name: new RegExp(n) })).toBeInTheDocument();
  });
});

describe("SG-432 P7 palette 404 plain page", () => {
  test.each([
    ["wide", "/wardrobe", true], ["wide", "/wardrobe/coat", true],
    ["narrow", "/wardrobe", false], ["narrow", "/wardrobe/coat", false],
  ])("%s %s: exactly one heading Page not found, no hidden words", async (_label, entry, wide) => {
    palette404 = true;
    renderApp(entry as string, wide as boolean);
    const headings = await screen.findAllByRole("heading", { name: "Page not found" });
    expect(headings).toHaveLength(1);
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    const appRoot = document.querySelector("div.text-foreground") as HTMLElement;
    const text = (appRoot?.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing", "clothes"]) expect(text).not.toContain(w);
  });
});

describe("SG-432 P8 narrow open/back scroll+focus", () => {
  test("card opens full page h1, hidden gallery, back restores scroll, one list; same via Back", async () => {
    Object.defineProperty(window, "scrollY", { value: 321, configurable: true });
    const scrollTo = vi.fn();
    (window as unknown as { scrollTo: unknown }).scrollTo = scrollTo;
    renderApp("/wardrobe", false);
    await untilCards();
    expect(listCalls).toBe(1);
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    expect(await screen.findByRole("heading", { name: "Rain coat", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to clothes" })).toBeInTheDocument();
    expect(screen.queryByRole("complementary", { name: "Chosen garment" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Wardrobe" })).toBeNull();
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0));
    fireEvent.click(screen.getByRole("link", { name: "Back to clothes" }));
    await waitFor(() => expect(pathname()).toBe("/wardrobe"));
    expect(screen.getAllByRole("link", { name: /Rain coat|Tee|Jeans/ }).length).toBeGreaterThanOrEqual(3);
    expect(listCalls).toBe(1);
    expect(scrollTo).toHaveBeenCalledWith(0, 321);
    const card = screen.getByRole("link", { name: /Rain coat/ });
    await waitFor(() => expect(document.activeElement).toBe(card));
    // reopen then browser Back (navigate -1 => POP)
    scrollTo.mockClear();
    fireEvent.click(card);
    expect(await screen.findByRole("heading", { name: "Rain coat", level: 1 })).toBeInTheDocument();
    await waitFor(() => expect(scrollTo).toHaveBeenCalledWith(0, 0));
    act(() => { navigateFn?.(-1); });
    await waitFor(() => expect(pathname()).toBe("/wardrobe"));
    expect(listCalls).toBe(1);
    expect(scrollTo).toHaveBeenCalledWith(0, 321);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("link", { name: /Rain coat/ })));
  });
});

describe("SG-432 P9 narrow direct no list until back", () => {
  test("no list request, Back mounts gallery once", async () => {
    renderApp("/wardrobe/tee", false);
    expect(await screen.findByRole("heading", { name: "Tee", level: 1 })).toBeInTheDocument();
    expect(listCalls).toBe(0);
    fireEvent.click(screen.getByRole("link", { name: "Back to clothes" }));
    await untilCards();
    await waitFor(() => expect(listCalls).toBe(1));
  });
});

describe("SG-432 P10 crossing widths", () => {
  test("wide->narrow->wide garment stays, no new list request", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(listCalls).toBe(1);
    setWide(false);
    expect(await screen.findByRole("heading", { name: "Rain coat", level: 1 })).toBeInTheDocument();
    expect(listCalls).toBe(1);
    setWide(true);
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(listCalls).toBe(1);
  });
});

describe("SG-432 P11 editor returns with query", () => {
  test("Cancel and save both return to /wardrobe/coat?part=jacket", async () => {
    renderApp("/wardrobe?part=jacket", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    fireEvent.click(within(panel()).getByRole("link", { name: "Edit" }));
    expect(await screen.findByRole("heading", { name: "Edit garment" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cancel" })).toHaveAttribute("href", "/wardrobe/coat?part=jacket");
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));
    await within(await screen.findByRole("complementary", { name: "Chosen garment" })).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(pathname()).toBe("/wardrobe/coat");
    expect(search()).toContain("part=jacket");
    // again with a save
    fireEvent.click(within(panel()).getByRole("link", { name: "Edit" }));
    const size = await screen.findByLabelText("Label size");
    fireEvent.change(size, { target: { value: "L" } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await within(await screen.findByRole("complementary", { name: "Chosen garment" })).findByRole("heading", { name: "Rain coat", level: 2 });
    await waitFor(() => expect(pathname()).toBe("/wardrobe/coat"));
    expect(search()).toContain("part=jacket");
  });
});

describe("SG-432 P12 control standalone pages", () => {
  test("gallery and viewer alone with no props give today's headings/links", async () => {
    const { WardrobeGalleryPage } = await import("./WardrobeGalleryPage");
    const { WardrobeViewerPage } = await import("./WardrobeViewerPage");
    const g = render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/wardrobe"]}><Routes><Route path="/wardrobe" element={<WardrobeGalleryPage />} /></Routes></MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );
    await untilCards();
    expect(screen.getByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Rain coat/ })).toHaveAttribute("href", "/wardrobe/coat");
    g.unmount();
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/wardrobe/coat"]}><Routes><Route path="/wardrobe/:id" element={<WardrobeViewerPage />} /></Routes></MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );
    expect(await screen.findByRole("heading", { name: "Rain coat", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to clothes" })).toHaveAttribute("href", "/wardrobe");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/wardrobe/coat/edit");
  });
});

describe("SG-433 P13 wide panel sticks", () => {
  test("panel sticky, grid has no align-items start", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    const p = panel() as HTMLElement;
    await within(p).findByRole("heading", { name: "Rain coat", level: 2 });
    expect(p.style.position).toBe("sticky");
    let grid: HTMLElement | null = p;
    while (grid && grid.style.display !== "grid") grid = grid.parentElement;
    expect(grid).not.toBeNull();
    expect(grid!.style.alignItems).not.toBe("start");
    expect((p.parentElement as HTMLElement).style.marginTop).toBe("32px");
  });
});

describe("SG-433 P14 chosen card outline", () => {
  test("chosen card last child is outline span, no box-shadow, others none", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    const chosen = screen.getByRole("link", { name: /Rain coat/ }) as HTMLElement;
    expect(chosen.getAttribute("aria-current")).toBe("true");
    expect(chosen.style.position).toBe("relative");
    expect(chosen.style.boxShadow).toBe("");
    const last = chosen.lastElementChild as HTMLElement;
    expect(last).not.toBeNull();
    expect(last.tagName).toBe("SPAN");
    expect(last.hasAttribute("data-chosen-outline")).toBe(true);
    expect(last.getAttribute("aria-hidden")).toBe("true");
    expect(last.style.border).toContain("2px solid");
    expect(last.style.position).toBe("absolute");
    expect(last.style.pointerEvents).toBe("none");
    expect(document.querySelectorAll("[data-chosen-outline]")).toHaveLength(1);
    for (const name of [/Tee/, /Jeans/]) {
      const other = screen.getByRole("link", { name }) as HTMLElement;
      expect(other.style.boxShadow).toBe("");
      expect(other.querySelector("[data-chosen-outline]")).toBeNull();
    }
  });
});

describe("SG-433 P15 wide choosing/closing never scrollTo (control)", () => {
  test("wide choose and close do not call window.scrollTo", async () => {
    const scrollTo = vi.fn();
    (window as unknown as { scrollTo: unknown }).scrollTo = scrollTo;
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    fireEvent.click(within(panel()).getByRole("link", { name: "Close" }));
    await waitFor(() => expect(pathname()).toBe("/wardrobe"));
    expect(screen.getByText("Choose a garment to see it here.")).toBeInTheDocument();
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("SG-435 P16 panel scrollbar follows theme", () => {
  test("wide, garment chosen, panel scrollbarColor names --ink-muted", async () => {
    renderApp("/wardrobe", true);
    await untilCards();
    fireEvent.click(screen.getByRole("link", { name: /Rain coat/ }));
    await within(panel()).findByRole("heading", { name: "Rain coat", level: 2 });
    const sc = (panel().style as unknown as Record<string, string>).scrollbarColor ?? "";
    expect(sc).toContain("var(--ink-muted)");
  });
});

/**
 * SG-430 G7: the Wardrobe gallery in the approved look (L1-L10, G1-G6).
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Mocks reuse sg420-wardrobe-filters.sg420.test.tsx:1-160 pattern. jsdom does no layout:
 * sizes on screen wait for the pictures; here we assert styles, names, counts, URLs.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import { cropView } from "../components/wardrobe/cropView";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";
import { PARTS } from "../components/wardrobe/parts";
// @ts-expect-error: node:fs is available in the vitest runtime; @types/node is intentionally not a project dependency
import { readFileSync } from "node:fs";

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
  { id: "u2", household_id: "h1", display_name: "Sam", email: null, created_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-02T00:00:00Z" },
];
const FIVE = [
  ...USERS,
  { id: "u3", household_id: "h1", display_name: "Pat", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  { id: "u4", household_id: "h1", display_name: "Jo", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  { id: "u5", household_id: "h1", display_name: "Kim", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
];

function g(id: string, display_name: string | null, part: string, colour: string | null, colour2: string | null, wearer_id: string | null, photo: unknown = null) {
  return { id, display_name, part, colour, colour2, size: null, wearer_id, photo, sources: {}, version: 1 };
}
const SEVEN = [
  g("g1", "Rain coat", "jacket", "navy", "white", "u2", { evidence_id: "ev-rain", crop: null }),
  g("g2", "Tee", "top", "white", null, null, { evidence_id: "ev-tee", crop: { x: 0, y: 0.25, w: 1, h: 0.5 } }),
  g("g3", "Shirt", "top", "black", null, "u1"),
  g("g4", "Jeans", "bottom", "navy", null, "u2"),
  g("g5", "Dress", "one-piece", "black", null, "u1"),
  g("g6", "Boots", "shoes", "black", null, "u2"),
  g("g7", "Old thing", "cape", null, null, "u9"),
];

function LocationProbe() {
  const loc = useLocation();
  const navType = useNavigationType();
  return (
    <>
      <div data-testid="loc-search">{loc.search}</div>
      <div data-testid="loc-navtype">{navType}</div>
    </>
  );
}

async function renderAt(path: string) {
  const galleryPath = "./WardrobeGalleryPage";
  const { WardrobeGalleryPage } = await import(/* @vite-ignore */ galleryPath);
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/wardrobe" element={<WardrobeGalleryPage />} />
      </Routes>
      <LocationProbe />
    </MemoryRouter>
  );
}

type FetchOpts = {
  garments?: unknown[];
  users?: unknown[];
  usersStatus?: number;
  usersPromise?: Promise<Response>;
  garmentsFailFirst?: boolean;
};

function stubFetch(opts: FetchOpts = {}) {
  const calls: string[] = [];
  let garmentN = 0;
  const fetchMock = vi.fn(async (url: string) => {
    const u = String(url);
    calls.push(u);
    if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "white", "navy"] });
    if (u.includes("/v1/wardrobe/garments")) {
      garmentN += 1;
      if (opts.garmentsFailFirst && garmentN === 1) return errJson(500, { detail: "boom" });
      return okJson({ items: opts.garments ?? SEVEN });
    }
    if (u.includes("/users")) {
      if (opts.usersPromise) return opts.usersPromise;
      if (opts.usersStatus === 500) return errJson(500, { detail: "boom" });
      return okJson(opts.users ?? USERS);
    }
    return errJson(404, { detail: "Not Found" });
  });
  vi.stubGlobal("fetch", fetchMock);
  return { calls, fetchMock };
}

function garmentCalls(calls: string[]): string[] {
  return calls.filter((u) => u.includes("/v1/wardrobe/garments"));
}
function paramsOf(u: string): URLSearchParams {
  return new URL(u, "http://x").searchParams;
}
async function flush(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
function radio(groupName: string, optionName: string) {
  return within(screen.getByRole("radiogroup", { name: groupName })).getByRole("radio", { name: optionName });
}
async function openColour() {
  const btn = screen.getByRole("button", { name: /Colour/ });
  if (btn.getAttribute("aria-expanded") !== "true") fireEvent.click(btn);
  return btn;
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-430 U1 wide page, heading, count, Add garment", () => {
  test("Wardrobe heading, 7 of 7, filled Add garment, wide container 1440", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    expect(await screen.findByRole("status")).toHaveTextContent("7 of 7 garments shown");
    const add = screen.getByRole("link", { name: "Add garment" });
    expect(add).toHaveAttribute("href", "/wardrobe/add");
    expect((add as HTMLElement).style.height).toBe("44px");
    const container = screen.getByTestId("page-container");
    expect(container).toHaveAttribute("data-variant", "wide");
    expect((container as HTMLElement).style.maxWidth).toBe("1440px");
  });
});

describe("SG-430 U2 groups by part", () => {
  test("headings and counts in PARTS order, cape last, no Accessories, right cards", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    const heads = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.trim());
    expect(heads).toEqual(["Tops 2", "Jackets 1", "Bottoms 1", "One-pieces 1", "Shoes 1", "cape 1"]);
    const sectionFor = (name: string) =>
      screen.getAllByRole("heading", { level: 2 }).find((h) => h.textContent?.includes(name))?.closest("section") as HTMLElement;
    expect(within(sectionFor("Tops")).getAllByRole("link").map((a) => a.getAttribute("aria-label"))).toEqual(["Tee", "Shirt"]);
    expect(within(sectionFor("Jackets")).getAllByRole("link").map((a) => a.getAttribute("aria-label"))).toEqual(["Rain coat"]);
    expect(within(sectionFor("cape")).getAllByRole("link").map((a) => a.getAttribute("aria-label"))).toEqual(["Old thing"]);
  });
});

describe("SG-430 U3 one request only", () => {
  test("exactly one unfiltered garments request after part, colour and wearer clicks", async () => {
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    await flush();
    fireEvent.click(radio("Part", "Tops, 2"));
    await openColour();
    fireEvent.click(radio("Colour", "White, 1"));
    fireEvent.click(radio("Who wears it", "Sam"));
    await flush(60);
    const gc = garmentCalls(calls);
    expect(gc.length).toBe(1);
    expect(paramsOf(gc[0]).get("part")).toBeNull();
    expect(paramsOf(gc[0]).get("colour")).toBeNull();
    expect(paramsOf(gc[0]).get("wearer")).toBeNull();
    expect(paramsOf(gc[0]).get("household_id")).toBe("h1");
  });
});

describe("SG-430 U4 part filter", () => {
  test("Tops: Tee+Shirt, 2 of 7, part counts unchanged, colour counts narrowed, replace URL", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    fireEvent.click(radio("Part", "Tops, 2"));
    await waitFor(() => expect(screen.queryByRole("link", { name: "Rain coat" })).toBeNull());
    expect(screen.getByRole("link", { name: "Tee" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Shirt" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 of 7 garments shown");
    expect(radio("Part", "All parts, 7")).toBeInTheDocument();
    expect(radio("Part", "Jackets, 1")).toBeInTheDocument();
    expect(radio("Part", "Tops, 2")).toHaveAttribute("aria-checked", "true");
    await openColour();
    expect(radio("Colour", "All colours, 2")).toBeInTheDocument();
    expect(radio("Colour", "Black, 1")).toBeInTheDocument();
    expect(radio("Colour", "White, 1")).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: "Navy, 2" })).toBeNull();
    expect(screen.getByTestId("loc-search").textContent).toContain("part=top");
    expect(screen.getByTestId("loc-navtype").textContent).toBe("REPLACE");
  });
});

describe("SG-430 U5 Colour button", () => {
  test("closed on load, opens, palette order, second colour match, ?colour=navy filled button", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    const btn = screen.getByRole("button", { name: "Colour" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    const panelId = btn.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId as string)).toHaveAttribute("hidden");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById(panelId as string)).not.toHaveAttribute("hidden");
    const colourRadios = within(screen.getByRole("radiogroup", { name: "Colour" })).getAllByRole("radio");
    expect(colourRadios.map((r) => r.getAttribute("aria-label"))).toEqual([
      "All colours, 7",
      "Black, 3",
      "White, 2",
      "Navy, 2",
    ]);
  });
  test("?colour=navy on load: button closed, reads Colour: Navy, Rain coat + Jeans", async () => {
    stubFetch();
    await renderAt("/wardrobe?colour=navy");
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jeans" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Tee" })).toBeNull();
    const btn = screen.getByRole("button", { name: "Colour: Navy" });
    expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("status")).toHaveTextContent("2 of 7 garments shown");
  });
  test("?colour=white shows Rain coat by second colour and Tee", async () => {
    stubFetch();
    await renderAt("/wardrobe?colour=white");
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tee" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Shirt" })).toBeNull();
  });
});

describe("SG-430 U6 wearer joined buttons and drop-down over four people", () => {
  test("Everyone, Alice, Sam, Unassigned in one group; choosing stores and sets URL; remembered sentence", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    const group = screen.getByRole("radiogroup", { name: "Who wears it" });
    expect(within(group).getAllByRole("radio").map((r) => r.textContent?.trim())).toEqual([
      "Everyone",
      "Alice",
      "Sam",
      "Unassigned",
    ]);
    expect(radio("Who wears it", "Everyone")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Remembered on this device. Everyone can see every garment.")).toBeInTheDocument();
    fireEvent.click(radio("Who wears it", "Sam"));
    await waitFor(() => expect(radio("Who wears it", "Sam")).toHaveAttribute("aria-checked", "true"));
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("u2");
    expect(screen.getByTestId("loc-search").textContent).toContain("wearer=u2");
    expect(screen.getByTestId("loc-navtype").textContent).toBe("REPLACE");
  });
  test("five people: drop-down with same choices in its place", async () => {
    stubFetch({ users: FIVE });
    await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    const sel = (await screen.findByLabelText("Who wears it")) as HTMLSelectElement;
    expect(Array.from(sel.querySelectorAll("option")).map((o) => o.textContent)).toEqual([
      "Everyone",
      "Alice",
      "Sam",
      "Pat",
      "Jo",
      "Kim",
      "Unassigned",
    ]);
    expect(screen.queryByRole("radiogroup", { name: "Who wears it" })).toBeNull();
    fireEvent.change(sel, { target: { value: "u2" } });
    await waitFor(() => expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("u2"));
    expect(screen.getByTestId("loc-search").textContent).toContain("wearer=u2");
  });
});

describe("SG-430 U7 remembered wearer waiting / dropped / kept / unknown in URL", () => {
  test("u9 remembered, people pending: Loading clothes…, no cards, no no-match, Current person; then all cards, key removed", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    let resolveUsers!: (r: Response) => void;
    const usersPromise = new Promise<Response>((res) => {
      resolveUsers = res;
    });
    const { calls } = stubFetch({ usersPromise });
    await renderAt("/wardrobe");
    await flush(60);
    expect(garmentCalls(calls).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Loading clothes…")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Rain coat" })).toBeNull();
    expect(screen.queryByText("No clothes match these filters.")).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Part" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect(radio("Who wears it", "Current person")).toHaveAttribute("aria-checked", "true");
    await act(async () => {
      resolveUsers(okJson(USERS));
    });
    expect(await screen.findByRole("link", { name: "Old thing" })).toBeInTheDocument();
    await waitFor(() => expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBeNull());
    expect(screen.getByTestId("loc-search").textContent).not.toContain("wearer=");
  });
  test("u9 remembered, people failed: filtered to u9, Current person chosen, key kept", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    stubFetch({ usersStatus: 500 });
    await renderAt("/wardrobe");
    expect(await screen.findByRole("link", { name: "Old thing" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Rain coat" })).toBeNull();
    expect(radio("Who wears it", "Current person")).toHaveAttribute("aria-checked", "true");
    expect(radio("Who wears it", "Everyone")).toHaveAttribute("aria-checked", "false");
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("u9");
  });
  test("?wearer=u9 with people loaded: Someone not in this household's list chosen", async () => {
    stubFetch();
    await renderAt("/wardrobe?wearer=u9");
    expect(await screen.findByRole("link", { name: "Old thing" })).toBeInTheDocument();
    expect(radio("Who wears it", "Someone not in this household's list")).toHaveAttribute("aria-checked", "true");
    expect(radio("Who wears it", "Everyone")).toHaveAttribute("aria-checked", "false");
  });
});

describe("SG-430 U8 card colour square and wearer text", () => {
  test("Navy · Sam with fill, White · Unassigned, Old thing no square no wearer text", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    const rain = await screen.findByRole("link", { name: "Rain coat" });
    const rainName = within(rain).getByText("Rain coat", { exact: true });
    expect((rainName as HTMLElement).style.fontWeight).toBe("600");
    const descId = rain.getAttribute("aria-describedby");
    expect(descId).toBeTruthy();
    expect(document.getElementById(descId as string)?.textContent).toContain("Navy · Sam");
    const squares = Array.from(rain.querySelectorAll("span")).filter((s) => (s as HTMLElement).style.width === "12px") as HTMLElement[];
    expect(squares.length).toBe(1);
    expect(squares[0].style.backgroundColor).toBe("rgb(31, 42, 68)");
    expect(squares[0].style.border).toContain("ink-muted");

    const tee = screen.getByRole("link", { name: "Tee" });
    const teeDesc = document.getElementById(tee.getAttribute("aria-describedby") ?? "");
    expect(teeDesc?.textContent).toContain("White · Unassigned");

    const oldLink = screen.getByRole("link", { name: "Old thing" });
    expect(oldLink.getAttribute("aria-describedby")).toBeFalsy();
    const oldSquares = Array.from(oldLink.querySelectorAll("span")).filter((s) => (s as HTMLElement).style.width === "12px");
    expect(oldSquares.length).toBe(0);
    expect(oldLink.textContent).not.toContain("Unassigned");
    expect(oldLink.textContent).not.toContain("u9");
  });
});

describe("SG-430 U9 whole framed garment, inner box + cropView image", () => {
  test("tall photo inner 75% x 100%; wide crop inner 100% x 37.5%; image equals cropView", async () => {
    stubFetch();
    const { container } = await renderAt("/wardrobe");
    await screen.findByRole("link", { name: "Rain coat" });
    const imgs = Array.from(container.querySelectorAll("img")) as HTMLImageElement[];
    expect(imgs.length).toBe(2);
    // Groups render in PARTS order: Tops (Tee) before Jackets (Rain coat).
    const teeImg = imgs[0];
    const rainImg = imgs[1];
    Object.defineProperty(rainImg, "naturalWidth", { value: 384, configurable: true });
    Object.defineProperty(rainImg, "naturalHeight", { value: 512, configurable: true });
    Object.defineProperty(teeImg, "naturalWidth", { value: 512, configurable: true });
    Object.defineProperty(teeImg, "naturalHeight", { value: 384, configurable: true });
    fireEvent.load(rainImg);
    fireEvent.load(teeImg);
    await waitFor(() => expect((rainImg as HTMLElement).style.visibility).not.toBe("hidden"));
    const expRain = cropView(null, 384, 512);
    expect((rainImg as HTMLElement).style.width).toBe(expRain.width);
    expect((rainImg as HTMLElement).style.height).toBe(expRain.height);
    expect((rainImg as HTMLElement).style.left).toBe(expRain.left);
    expect((rainImg as HTMLElement).style.top).toBe(expRain.top);
    const innerRain = rainImg.parentElement as HTMLElement;
    expect(parseFloat(innerRain.style.width)).toBeCloseTo(75, 4);
    expect(innerRain.style.height).toBe("100%");
    expect(innerRain.style.overflow).toBe("hidden");

    const wideCrop = { x: 0, y: 0.25, w: 1, h: 0.5 };
    const expTee = cropView(wideCrop, 512, 384);
    expect((teeImg as HTMLElement).style.width).toBe(expTee.width);
    expect((teeImg as HTMLElement).style.height).toBe(expTee.height);
    const innerTee = teeImg.parentElement as HTMLElement;
    expect(innerTee.style.width).toBe("100%");
    expect(parseFloat(innerTee.style.height)).toBeCloseTo(37.5, 4);
  });
});

describe("SG-430 U10 empty, error, no-match", () => {
  test("empty wardrobe: heading, Add garment, Nothing here yet., no filters, no count", async () => {
    stubFetch({ garments: [] });
    await renderAt("/wardrobe");
    expect(await screen.findByRole("link", { name: "Add garment" })).toBeInTheDocument();
    expect(await screen.findByText("Nothing here yet.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByText(/garments shown/)).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Part" })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Who wears it" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Colour/ })).toBeNull();
  });
  test("list error with Try again re-requests once unfiltered", async () => {
    const { calls } = stubFetch({ garmentsFailFirst: true, garments: [] });
    await renderAt("/wardrobe");
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add garment" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your clothes.");
    expect(screen.queryByRole("radiogroup", { name: "Part" })).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Nothing here yet.")).toBeInTheDocument();
    expect(garmentCalls(calls).length).toBe(2);
  });
  test("no match: dashed box, Clear filters clears all three and memory", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u1");
    stubFetch();
    await renderAt("/wardrobe?part=top&colour=navy&wearer=u1");
    expect(await screen.findByText("No clothes match these filters.")).toBeInTheDocument();
    const box = screen.getByText("No clothes match these filters.").parentElement as HTMLElement;
    expect(box.style.borderTopStyle || box.style.border).toContain("dashed");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(screen.getByTestId("loc-search").textContent).toBe(""));
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBeNull();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
  });
});

describe("SG-430 U11 ChoiceGroup control: no new prop, markup unchanged", () => {
  test("add page Part group outerHTML equals pre-change string", () => {
    const { container } = render(
      <ChoiceGroup
        label="Part"
        options={PARTS.map((p) => ({ value: p.slug, label: p.label }))}
        value={null}
        onChange={() => {}}
      />
    );
    expect(container.innerHTML).toBe(
      `<div role="radiogroup" aria-label="Part"><div style="margin-bottom: 8px; font-size: 13px;">Part</div><div style="display: flex; flex-wrap: wrap; gap: 8px;"><button type="button" role="radio" aria-checked="false" tabindex="0" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">Top</button><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">Jacket</button><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">Bottom</button><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">One-piece</button><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">Shoes</button><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">Accessory</button></div></div>`
    );
  });
});

describe("SG-431 grid rule: base gallery grid shrinks below content", () => {
  test("first .sg414-gallery-grid block holds repeat(2, minmax(0, 1fr))", () => {
    const css = readFileSync("src/theme/tokens.css", "utf8");
    const m = css.match(/\.sg414-gallery-grid\s*\{([\s\S]*?)\}/);
    expect(m).not.toBeNull();
    expect(m![0]).toContain("repeat(2, minmax(0, 1fr))");
  });
});

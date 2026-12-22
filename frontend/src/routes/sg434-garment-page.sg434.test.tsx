/**
 * SG-434 Look 3 tests-first: garment page in approved look + sharp photo.
 * lang/frontend.md binds (rendered UI, PG-SC-16); route /wardrobe/:id own page
 * and side panel. This repo has no DESIGN.md — values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Screenshots not part of this slice; component tests only. jsdom: no layout,
 * no picture loading — sizes/sharpness proved by Architect in a browser.
 */
import type { ReactNode } from "react";
import { act } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { WardrobeViewerPage } from "./WardrobeViewerPage";

const householdCtl = { mode: "ok" as "ok" | "error" | "empty" };
vi.mock("../hooks/HouseholdContext", () => ({
  useHouseholdContext: () => {
    if (householdCtl.mode === "error")
      return { households: undefined, isError: true, error: new Error("down"), householdId: "" };
    if (householdCtl.mode === "empty")
      return { households: [], isError: false, error: null, householdId: "" };
    return {
      households: [{ id: "h1", name: "Home", created_at: "2026-01-01T00:00:00Z" }],
      isError: false, error: null, householdId: "h1",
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
    useSaveSearch: () => ({ mutate: noop }), useDeleteSavedSearch: () => ({ mutate: noop }),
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
const GARMENT_A = {
  id: "A", display_name: "Rain coat", part: "jacket", colour: "navy", colour2: "white",
  size: "M", wearer_id: "u2",
  photo: { evidence_id: "evA", crop: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 } },
  sources: { colour: "user", colour2: "user", size: "user", wearer_id: "user", photo: "user", crop: "user" },
  version: 1,
};
const GARMENT_B = {
  id: "B", display_name: null, part: "jacket", colour: "navy", colour2: null, size: null, wearer_id: null,
  photo: { evidence_id: "evB", crop: null }, sources: { colour: "user" }, version: 1,
};
const GARMENT_C = {
  id: "C", display_name: null, part: "shoes", colour: "white", colour2: null, size: null, wearer_id: null,
  photo: null, sources: { colour: "user" }, version: 1,
};
const GARMENT_D = { ...GARMENT_A, id: "D", photo: { evidence_id: "evD", crop: { x: 0, y: 0.25, w: 1, h: 0.5 } } };
const BY_ID: Record<string, unknown> = { A: GARMENT_A, B: GARMENT_B, C: GARMENT_C, D: GARMENT_D };

class StubImage {
  static instances: StubImage[] = [];
  src = "";
  naturalWidth = 0;
  naturalHeight = 0;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { StubImage.instances.push(this); }
}

function stubFetch(garmentId = "A") {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    const u = String(url);
    if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy", "white"] });
    const m = u.match(/\/v1\/wardrobe\/garments\/([^/?]+)/);
    if (m) {
      void garmentId;
      const g = BY_ID[m[1]];
      return g ? okJson(g) : errJson(404, { detail: "Garment not found" });
    }
    if (u.includes("/users")) return okJson(USERS);
    return errJson(404, { detail: "Not Found" });
  }));
}
async function renderViewer(id: string) {
  return render(
    <MemoryRouter initialEntries={[`/wardrobe/${id}`]}>
      <Routes><Route path="/wardrobe/:id" element={<WardrobeViewerPage />} /></Routes>
    </MemoryRouter>
  );
}
function renderProp(id: string, panel = false, search = "") {
  return render(
    <MemoryRouter initialEntries={[`/wardrobe/${id}`]}>
      <WardrobeViewerPage garmentId={id} panel={panel} search={search} />
    </MemoryRouter>
  );
}
function loadCopy(img: HTMLElement, w = 384, h = 512) {
  Object.defineProperty(img, "naturalWidth", { value: w, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: h, configurable: true });
  fireEvent.load(img);
}
function innerOf(box: HTMLElement): HTMLElement {
  const el = box.querySelector("[data-aspect]");
  expect(el).not.toBeNull();
  return el as HTMLElement;
}
function num4(v: string): number { return Number(parseFloat(v).toFixed(4)); }

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
  StubImage.instances = [];
  vi.stubGlobal("Image", StubImage);
});
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("SG-434 V1 DOM order", () => {
  test("way out, photo, heading, Edit, toggle, dl; panel same with Close h2", async () => {
    stubFetch("A");
    const { container, unmount } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const seq = [
      screen.getByRole("link", { name: "Back to clothes" }),
      screen.getByRole("img", { name: "Rain coat" }),
      screen.getByRole("heading", { name: "Rain coat" }),
      screen.getByRole("link", { name: "Edit" }),
      screen.getByRole("button", { name: "Show original photo" }),
      container.querySelector("dl") as HTMLElement,
    ];
    for (let i = 0; i < seq.length - 1; i++)
      expect(seq[i].compareDocumentPosition(seq[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    stubFetch("A");
    const r2 = renderProp("A", true);
    await screen.findByRole("heading", { name: "Rain coat", level: 2 });
    const seq2 = [
      screen.getByRole("link", { name: "Close" }),
      screen.getByRole("img", { name: "Rain coat" }),
      screen.getByRole("heading", { name: "Rain coat", level: 2 }),
      screen.getByRole("link", { name: "Edit" }),
      screen.getByRole("button", { name: "Show original photo" }),
      r2.container.querySelector("dl") as HTMLElement,
    ];
    for (let i = 0; i < seq2.length - 1; i++)
      expect(seq2[i].compareDocumentPosition(seq2[i + 1]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe("SG-434 V2 square box and inner crop box", () => {
  test("outer square before/after; inner 75%x100% for A, 100%x66.6667% for crop 1x0.5", async () => {
    stubFetch("A");
    const { container, unmount } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const box = screen.getByRole("img", { name: "Rain coat" }) as HTMLElement;
    expect(box.style.aspectRatio).toBe("1");
    expect(box.style.maxWidth).toContain("480px");
    const inner0 = innerOf(box);
    expect(inner0).toHaveAttribute("data-aspect", "1.0000");
    expect(inner0.style.width).toBe("100%");
    expect(inner0.style.height).toBe("100%");
    const img = container.querySelector("img") as HTMLImageElement;
    loadCopy(img);
    await waitFor(() => expect(innerOf(box)).toHaveAttribute("data-aspect", "0.7500"));
    const inner = innerOf(box);
    expect(num4(inner.style.width)).toBe(75);
    expect(inner.style.height).toBe("100%");
    expect(inner.style.left).toBe("50%");
    expect(inner.style.top).toBe("50%");
    expect(box.style.aspectRatio).toBe("1");
    unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    stubFetch("D");
    const r2 = await renderViewer("D");
    await screen.findByRole("heading", { name: "Rain coat" });
    const box2 = screen.getByRole("img", { name: "Rain coat" }) as HTMLElement;
    const img2 = r2.container.querySelector("img") as HTMLImageElement;
    loadCopy(img2, 384, 512);
    await waitFor(() => expect(innerOf(box2)).toHaveAttribute("data-aspect", "1.5000"));
    expect(innerOf(box2).style.width).toBe("100%");
    expect(num4(innerOf(box2).style.height)).toBe(66.6667);
  });
});

describe("SG-434 V3 name 32px", () => {
  test("garment heading 32px weight600; not-there heading keeps class, no inline size", async () => {
    stubFetch("A");
    const r = await renderViewer("A");
    const h = await screen.findByRole("heading", { name: "Rain coat" });
    expect(h.style.fontSize).toBe("32px");
    expect(h.style.fontWeight).toBe("600");
    expect(h.style.marginTop).toBe("16px");
    expect(h.style.marginBottom).toBe("12px");
    r.unmount();
  });
  test("not-there heading unchanged", async () => {
    stubFetch("ZZZ");
    await renderViewer("ZZZ");
    const h = await screen.findByRole("heading", { name: "Page not found" });
    expect(h.className).toContain("page-header");
    expect(h.style.fontSize).toBe("");
  });
});

describe("SG-434 V4 buttons", () => {
  test("Edit filled with query; toggle outlined; both minHeight44; B,C no toggle", async () => {
    stubFetch("A");
    const { unmount } = renderProp("A", false, "household_id=h1");
    await screen.findByRole("heading", { name: "Rain coat" });
    const edit = screen.getByRole("link", { name: "Edit" }) as HTMLElement;
    expect(edit).toHaveClass("bg-primary");
    expect(edit).toHaveClass("text-primary-foreground");
    expect(edit).toHaveAttribute("href", "/wardrobe/A/edit?household_id=h1");
    expect(edit.style.minHeight).toBe("44px");
    expect(edit.style.border).not.toContain("solid");
    const tog = screen.getByRole("button", { name: "Show original photo" }) as HTMLElement;
    expect(tog).toHaveClass("sg-paper-control");
    expect(tog).toHaveClass("focus-ring");
    expect(tog.style.border).toContain("--ink-muted");
    expect(tog.style.minHeight).toBe("44px");
    unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    stubFetch("B");
    const rB = await renderViewer("B");
    await screen.findByRole("heading", { name: "Jacket · Navy" });
    expect(screen.queryByRole("button", { name: "Show original photo" })).toBeNull();
    rB.unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    stubFetch("C");
    await renderViewer("C");
    await screen.findByRole("heading", { name: "Shoes · White" });
    expect(screen.queryByRole("button", { name: "Show original photo" })).toBeNull();
  });
});

describe("SG-434 V5 toggle same box", () => {
  test("pressed: one img, whole geometry, box name Whole photo; again: crop restored", async () => {
    stubFetch("A");
    const { container } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const img = container.querySelector("img") as HTMLImageElement;
    loadCopy(img);
    await waitFor(() => expect((img as HTMLElement).style.visibility).not.toBe("hidden"));
    const btn = screen.getByRole("button", { name: "Show original photo" });
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelectorAll("img").length).toBe(1);
    expect(screen.getByRole("img", { name: "Whole photo: Rain coat" })).toBeInTheDocument();
    expect((img as HTMLElement).style.width).toBe("100%");
    expect((img as HTMLElement).style.height).toBe("100%");
    expect((img as HTMLElement).style.left).toBe("0%");
    expect((img as HTMLElement).style.top).toBe("0%");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("img", { name: "Rain coat" })).toBeInTheDocument();
    expect((img as HTMLElement).style.width).toBe("200%");
    expect((img as HTMLElement).style.height).toBe("200%");
    expect(btn).toHaveTextContent("Show original photo");
  });
});

describe("SG-434 V6 facts rows", () => {
  test("seven rows, top border, two minmax tracks; source inside dd", async () => {
    stubFetch("A");
    const { container } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const rows = Array.from(container.querySelectorAll("dl > div"));
    expect(rows.length).toBe(7);
    for (const row of rows) {
      expect((row as HTMLElement).style.borderTop).toContain("1px solid");
      expect((row as HTMLElement).style.display).toBe("grid");
      expect((row as HTMLElement).style.gridTemplateColumns).toContain("minmax(0, 112px)");
      expect((row as HTMLElement).style.gridTemplateColumns).toContain("minmax(0, 1fr)");
    }
    expect(rows[2].querySelector("dd")?.textContent).toContain("You entered");
    const dt = rows[0].querySelector("dt") as HTMLElement;
    expect(dt.style.fontSize).toBe("13px");
    expect(dt.style.color).toContain("--muted-foreground");
    const dd = rows[0].querySelector("dd") as HTMLElement;
    expect(dd.style.fontSize).toBe("15px");
    expect(dd.style.margin).toBe("0px");
  });
});

describe("SG-434 V7 link padding and colour square", () => {
  test("no horizontal padding in garment/not-there/not-found; square border --ink-muted", async () => {
    stubFetch("A");
    const { container, unmount } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const back = screen.getByRole("link", { name: "Back to clothes" }) as HTMLElement;
    expect(["0px", "0", ""]).toContain(back.style.paddingLeft);
    expect(["0px", "0", ""]).toContain(back.style.paddingRight);
    expect(back.style.minHeight).toBe("44px");
    const squares = Array.from(container.querySelectorAll('span[aria-hidden="true"]')) as HTMLElement[];
    const sq = squares.find((s) => s.style.border.includes("--ink-muted") || s.style.backgroundColor !== "");
    expect(sq).toBeDefined();
    expect(sq!.style.border).toContain("--ink-muted");
    unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    stubFetch("ZZZ");
    const r2 = await renderViewer("ZZZ");
    const back2 = await screen.findByRole("link", { name: "Back to clothes" }) as HTMLElement;
    expect(["0px", "0", ""]).toContain(back2.style.paddingLeft);
    r2.unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return errJson(404, { detail: "Not Found" });
      return errJson(404, { detail: "Not Found" });
    }));
    await renderViewer("A");
    const back3 = await screen.findByRole("link", { name: "Back to catalog" }) as HTMLElement;
    expect(["0px", "0", ""]).toContain(back3.style.paddingLeft);
    expect(["0px", "0", ""]).toContain(back3.style.paddingRight);
  });
});

describe("SG-434 V8 canReplace worked cases", () => {
  test("five cases", async () => {
    const spec: string = "../components/wardrobe/sharpPhoto";
    const m = (await import(/* @vite-ignore */ spec)) as { canReplace: (a: number, b: number, c: number, d: number) => boolean };
    expect(m.canReplace(4032, 3024, 512, 384)).toBe(true);
    expect(m.canReplace(1000, 333, 512, 170)).toBe(true);
    expect(m.canReplace(3024, 4032, 512, 384)).toBe(false);
    expect(m.canReplace(400, 300, 400, 300)).toBe(false);
    expect(m.canReplace(0, 3024, 512, 384)).toBe(false);
    expect(m.canReplace(4032, 0, 512, 384)).toBe(false);
    expect(m.canReplace(4032, 3024, 0, 384)).toBe(false);
    expect(m.canReplace(4032, 3024, 512, 0)).toBe(false);
  });
});

describe("SG-434 V9 swap to sharp original", () => {
  test("one request after copy load; swap keeps geometry; later load ignored", async () => {
    stubFetch("A");
    const { container } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    expect(StubImage.instances.length).toBe(0);
    const box = screen.getByRole("img", { name: "Rain coat" }) as HTMLElement;
    const img = container.querySelector("img") as HTMLImageElement;
    loadCopy(img, 384, 512);
    await waitFor(() => expect(StubImage.instances.length).toBe(1));
    expect(StubImage.instances[0].src).toContain("/v1/evidence/evA/file?household_id=h1");
    const before = [(img as HTMLElement).style.width, (img as HTMLElement).style.height, (img as HTMLElement).style.left, (img as HTMLElement).style.top];
    const innerBefore = { w: innerOf(box).style.width, h: innerOf(box).style.height };
    const stub = StubImage.instances[0];
    stub.naturalWidth = 3024; stub.naturalHeight = 4032;
    act(() => { stub.onload?.(); });
    await waitFor(() => expect(img.getAttribute("src") ?? "").toContain("/v1/evidence/evA/file?household_id=h1"));
    expect([(img as HTMLElement).style.width, (img as HTMLElement).style.height, (img as HTMLElement).style.left, (img as HTMLElement).style.top]).toEqual(before);
    expect({ w: innerOf(box).style.width, h: innerOf(box).style.height }).toEqual(innerBefore);
    Object.defineProperty(img, "naturalWidth", { value: 3024, configurable: true });
    Object.defineProperty(img, "naturalHeight", { value: 4032, configurable: true });
    fireEvent.load(img);
    expect([(img as HTMLElement).style.width, (img as HTMLElement).style.height, (img as HTMLElement).style.left, (img as HTMLElement).style.top]).toEqual(before);
    expect(StubImage.instances.length).toBe(1);
  });
});

describe("SG-434 V10 copy stays", () => {
  test("onerror; rotated size; same size; no alert", async () => {
    const alertSpy = vi.fn();
    vi.stubGlobal("alert", alertSpy);
    for (const mode of ["error", "rotated", "same"] as const) {
      StubImage.instances = [];
      stubFetch("A");
      const { container, unmount } = await renderViewer("A");
      await screen.findByRole("heading", { name: "Rain coat" });
      const img = container.querySelector("img") as HTMLImageElement;
      loadCopy(img, 384, 512);
      await waitFor(() => expect(StubImage.instances.length).toBe(1));
      const stub = StubImage.instances[0];
      if (mode === "error") act(() => { stub.onerror?.(); });
      else {
        stub.naturalWidth = mode === "rotated" ? 4032 : 384;
        stub.naturalHeight = mode === "rotated" ? 3024 : 512;
        act(() => { stub.onload?.(); });
      }
      expect(img.getAttribute("src") ?? "").toContain("/v1/evidence/evA/thumb/512");
      expect(screen.queryByRole("alert")).toBeNull();
      unmount(); vi.unstubAllGlobals(); StubImage.instances = []; vi.stubGlobal("Image", StubImage);
      vi.stubGlobal("alert", alertSpy);
    }
    expect(alertSpy).not.toHaveBeenCalled();
  });
});

describe("SG-434 V11 visible error after swap reverts", () => {
  test("returns to copy, part name not shown", async () => {
    stubFetch("A");
    const { container } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const img = container.querySelector("img") as HTMLImageElement;
    loadCopy(img, 384, 512);
    await waitFor(() => expect(StubImage.instances.length).toBe(1));
    const stub = StubImage.instances[0];
    stub.naturalWidth = 3024; stub.naturalHeight = 4032;
    act(() => { stub.onload?.(); });
    await waitFor(() => expect(img.getAttribute("src") ?? "").toContain("/v1/evidence/evA/file"));
    fireEvent.error(img);
    await waitFor(() => expect(img.getAttribute("src") ?? "").toContain("/v1/evidence/evA/thumb/512"));
    const box = screen.getByRole("img", { name: "Rain coat" });
    expect(box.textContent).not.toContain("Jacket");
    expect(container.querySelector("img")).not.toBeNull();
  });
});

describe("SG-434 V12 garment change and unmount drop pending load", () => {
  test("A late onload changes nothing for B; B gets own request; unmount safe", async () => {
    stubFetch("A");
    const r = renderProp("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const img = r.container.querySelector("img") as HTMLImageElement;
    loadCopy(img, 384, 512);
    await waitFor(() => expect(StubImage.instances.length).toBe(1));
    const stubA = StubImage.instances[0];
    const lateA = stubA.onload;
    r.rerender(
      <MemoryRouter initialEntries={["/wardrobe/B"]}><WardrobeViewerPage garmentId="B" /></MemoryRouter>
    );
    await screen.findByRole("heading", { name: "Jacket · Navy" });
    const imgB = r.container.querySelector("img") as HTMLImageElement;
    expect(imgB).not.toBeNull();
    stubA.naturalWidth = 3024; stubA.naturalHeight = 4032;
    act(() => { lateA?.(); });
    expect(imgB.getAttribute("src") ?? "").toContain("/v1/evidence/evB/thumb/512");
    loadCopy(imgB, 384, 512);
    await waitFor(() => expect(StubImage.instances.length).toBe(2));
    expect(StubImage.instances[1].src).toContain("/v1/evidence/evB/file?household_id=h1");
    const lateB = StubImage.instances[1].onload;
    r.unmount();
    expect(() => act(() => { lateB?.(); })).not.toThrow();
  });
});

describe("SG-434 V13 control no photo", () => {
  test("C shows part name, no img, no off-screen request", async () => {
    stubFetch("C");
    const { container } = await renderViewer("C");
    await screen.findByRole("heading", { name: "Shoes · White" });
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByRole("img", { name: "Shoes · White" }).textContent).toContain("Shoes");
    expect(StubImage.instances.length).toBe(0);
  });
});

describe("SG-435 V14 pressed toggle looks pressed", () => {
  test("pressed shows tile/link/box-shadow; pressed again reverts", async () => {
    stubFetch("A");
    await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const btn = screen.getByRole("button", { name: "Show original photo" }) as HTMLElement;
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("true");
    expect(btn.style.backgroundColor).toContain("var(--tile)");
    expect(btn.style.border).toContain("var(--link)");
    expect(btn.style.boxShadow).toContain("var(--link)");
    expect(btn.style.boxShadow).toContain("inset");
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    expect(btn.style.border).toContain("var(--ink-muted)");
    expect(btn.style.boxShadow).toBe("");
  });
});

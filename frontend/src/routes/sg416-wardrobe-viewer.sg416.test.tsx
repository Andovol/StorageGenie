/**
 * SG-416 G7 tests-first: hidden viewer /wardrobe/:id.
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Screenshots are not part of this slice (W-e photographs every Wardrobe screen).
 * Household mock, useAssets mock and okJson helper reuse
 * frontend/src/routes/sg414-wardrobe-gallery.sg414.test.tsx (household id h1).
 * jsdom does not load images: fire load on the <img> after defining
 * naturalWidth/naturalHeight; error for the fallback.
 * jsdom has no layout: box measured size, 480px/70vh bounds, 44x44 targets and
 * :focus-visible cannot be measured — assert only values are set; W-e shots prove them.
 * jsdom's CSS parser may drop aspect-ratio or nested min(calc()) from
 * element.style: numbers also ride on the box as data-aspect (asserted); style
 * assertions run only when jsdom keeps a non-empty value (named in the report).
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";
import { cropView } from "../components/wardrobe/cropView";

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

const GARMENT_A = {
  id: "A",
  display_name: "Rain coat",
  part: "jacket",
  colour: "navy",
  colour2: "white",
  size: "M",
  wearer_id: "u2",
  photo: { evidence_id: "evA", crop: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 } },
  sources: { colour: "user", colour2: "user", size: "user", wearer_id: "user", photo: "user", crop: "user" },
  version: 1,
};
const GARMENT_B = {
  id: "B",
  display_name: null,
  part: "jacket",
  colour: "navy",
  colour2: null,
  size: null,
  wearer_id: null,
  photo: { evidence_id: "evB", crop: null },
  sources: { colour: "user" },
  version: 1,
};
const GARMENT_C = {
  id: "C",
  display_name: null,
  part: "shoes",
  colour: "white",
  colour2: null,
  size: null,
  wearer_id: null,
  photo: null,
  sources: { colour: "user" },
  version: 1,
};

async function renderViewer(id: string) {
  const { WardrobeViewerPage } = await import("./WardrobeViewerPage");
  return render(
    <MemoryRouter initialEntries={[`/wardrobe/${id}`]}>
      <Routes>
        <Route path="/wardrobe/:id" element={<WardrobeViewerPage />} />
      </Routes>
    </MemoryRouter>
  );
}

function stubFetch(fn: (url: string) => Promise<Response>) {
  vi.stubGlobal("fetch", vi.fn(fn));
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-416 T4 probe 404 is the plain not-found page", () => {
  test("heading, Back to catalog, none of the six words, no garment request", async () => {
    const calls: string[] = [];
    stubFetch(async (url: string) => {
      const u = String(url);
      calls.push(u);
      if (u.includes("/v1/wardrobe/palette")) return errJson(404, { detail: "Not Found" });
      return errJson(404, { detail: "Not Found" });
    });
    await renderViewer("A");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to catalog" })).toHaveAttribute("href", "/");
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing", "clothes"]) expect(text).not.toContain(w);
    expect(calls.filter((u) => u.includes("/v1/wardrobe/garments")).length).toBe(0);
  });
});

describe("SG-416 T5 garment 404s", () => {
  test("Not Found -> plain page; Garment not found -> item page with Back to clothes", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return errJson(404, { detail: "Not Found" });
      if (u.includes("/users")) return okJson([]);
      return errJson(404, { detail: "Not Found" });
    });
    const { unmount } = await renderViewer("A");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to catalog" })).toHaveAttribute("href", "/");
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing", "clothes"]) expect(text).not.toContain(w);
    unmount();
    vi.unstubAllGlobals();

    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return errJson(404, { detail: "Garment not found" });
      if (u.includes("/users")) return okJson([]);
      return errJson(404, { detail: "Not Found" });
    });
    await renderViewer("ZZZ");
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(await screen.findByText("This item is not in your clothes.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to clothes" })).toHaveAttribute("href", "/wardrobe");
    expect(screen.queryByRole("link", { name: "Edit" })).toBeNull();
  });
});

describe("SG-416 T6 failures retry", () => {
  test("probe 500 alerts and re-probes; garment 500 alerts and re-requests", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) {
        const n = fetchMock.mock.calls.filter(([x]) => String(x).includes("/v1/wardrobe/palette")).length;
        if (n === 1) return errJson(500, { detail: "boom" });
        return okJson({ items: ["navy"] });
      }
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_A);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock);
    const { unmount } = await renderViewer("A");
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this page.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Rain coat" })).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes("/v1/wardrobe/palette")).length).toBe(2);
    unmount();
    vi.unstubAllGlobals();

    const fetchMock2 = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) {
        const n = fetchMock2.mock.calls.filter(([x]) => String(x).includes("/v1/wardrobe/garments/")).length;
        if (n === 1) return errJson(500, { detail: "boom" });
        return okJson(GARMENT_A);
      }
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock2);
    await renderViewer("A");
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this item.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Rain coat" })).toBeInTheDocument();
    expect(fetchMock2.mock.calls.filter(([u]) => String(u).includes("/v1/wardrobe/garments/")).length).toBe(2);
  });
});

describe("SG-416 T7 full garment A", () => {
  test("caption, src, hidden-until-load, crop geometry, fields, sources, actions", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy", "white"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_A);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    const { container } = await renderViewer("A");
    expect(await screen.findByRole("heading", { name: "Rain coat" })).toBeInTheDocument();
    const box = screen.getByRole("img", { name: "Rain coat" });
    expect((box as HTMLElement).style.overflow).toBe("hidden");
    const exp = cropView({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 384, 512);
    // square outer box; inner box fills it and reads 1.0000 until load (SG-434)
    expect((box as HTMLElement).style.aspectRatio).toBe("1");
    expect((box as HTMLElement).style.maxWidth).toContain("480px");
    const inner0 = box.querySelector("[data-aspect]") as HTMLElement;
    expect(inner0).not.toBeNull();
    expect(inner0).toHaveAttribute("data-aspect", "1.0000");
    expect(inner0.style.width).toBe("100%");
    expect(inner0.style.height).toBe("100%");
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.getAttribute("src") ?? "").toContain("/v1/evidence/evA/thumb/512?household_id=h1");
    const vis = (img as HTMLElement).style.visibility;
    const hiddenAttr = (img as HTMLElement).hasAttribute("hidden");
    const opacity = (img as HTMLElement).style.opacity;
    const display = (img as HTMLElement).style.display;
    expect(vis === "hidden" || hiddenAttr || opacity === "0" || display === "none").toBe(true);
    Object.defineProperty(img, "naturalWidth", { value: 384, configurable: true });
    Object.defineProperty(img, "naturalHeight", { value: 512, configurable: true });
    fireEvent.load(img);
    await waitFor(() => expect((img as HTMLElement).style.visibility).not.toBe("hidden"));
    expect(inner0).toHaveAttribute("data-aspect", exp.aspect.toFixed(4));
    expect(inner0.style.width).toBe("75%");
    expect(inner0.style.height).toBe("100%");
    expect((box as HTMLElement).style.aspectRatio).toBe("1");
    expect((box as HTMLElement).style.maxWidth).toContain("480px");
    expect((img as HTMLElement).style.width).toBe(exp.width);
    expect((img as HTMLElement).style.height).toBe(exp.height);
    expect((img as HTMLElement).style.left).toBe(exp.left);
    expect((img as HTMLElement).style.top).toBe(exp.top);
    const dts = Array.from(container.querySelectorAll("dt")).map((el) => el.textContent);
    expect(dts).toEqual(["Name", "Part", "Main colour", "Second colour", "Size", "Who wears it", "Photo"]);
    const ddText = Array.from(container.querySelectorAll("dd")).map((el) => el.textContent ?? "");
    expect(ddText[0]).toContain("Rain coat");
    expect(ddText[1]).toContain("Jacket");
    expect(ddText[2]).toContain("Navy");
    expect(ddText[3]).toContain("White");
    expect(ddText[4]).toContain("M");
    expect(ddText[5]).toContain("Bob");
    expect(ddText[6]).toContain("Yes");
    const entered = screen.getAllByText("You entered");
    expect(entered.length).toBe(5);
    expect(ddText[0]).not.toContain("You entered");
    expect(ddText[1]).not.toContain("You entered");
    expect(screen.getByRole("link", { name: "Edit" })).toHaveAttribute("href", "/wardrobe/A/edit");
    expect(screen.getByRole("link", { name: "Back to clothes" })).toHaveAttribute("href", "/wardrobe");
  });
});

describe("SG-416 T8 whole-photo toggle", () => {
  test("aria-pressed toggles in same box; one img; crop geometry back; B has no button", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_A);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    const { container, unmount } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const imgEl = container.querySelector("img") as HTMLImageElement;
    Object.defineProperty(imgEl, "naturalWidth", { value: 384, configurable: true });
    Object.defineProperty(imgEl, "naturalHeight", { value: 512, configurable: true });
    fireEvent.load(imgEl);
    const expT8 = cropView({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 384, 512);
    await waitFor(() => expect((imgEl as HTMLElement).style.width).toBe(expT8.width));
    const btn = screen.getByRole("button", { name: "Show original photo" });
    expect(btn).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(container.querySelectorAll("img").length).toBe(1);
    expect(screen.getByRole("img", { name: "Whole photo: Rain coat" })).toBeInTheDocument();
    expect((imgEl as HTMLElement).style.width).toBe("100%");
    expect((imgEl as HTMLElement).style.height).toBe("100%");
    expect((imgEl as HTMLElement).style.left).toBe("0%");
    expect((imgEl as HTMLElement).style.top).toBe("0%");
    fireEvent.click(btn);
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("img", { name: "Rain coat" })).toBeInTheDocument();
    expect((imgEl as HTMLElement).style.width).toBe(expT8.width);
    expect((imgEl as HTMLElement).style.height).toBe(expT8.height);
    expect((imgEl as HTMLElement).style.left).toBe(expT8.left);
    expect((imgEl as HTMLElement).style.top).toBe(expT8.top);
    unmount();
    vi.unstubAllGlobals();
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_B);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    await renderViewer("B");
    await screen.findByRole("heading", { name: "Jacket · Navy" });
    expect(screen.queryByRole("button", { name: "Show original photo" })).toBeNull();
  });
});

describe("SG-416 T9 garment C without photo", () => {
  test("caption, no img, part label, Not sets, single source, no toggle", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["white"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_C);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    const { container } = await renderViewer("C");
    expect(await screen.findByRole("heading", { name: "Shoes · White" })).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    const box = screen.getByRole("img", { name: "Shoes · White" });
    expect(box.textContent).toContain("Shoes");
    const ddText = Array.from(container.querySelectorAll("dd")).map((el) => el.textContent ?? "");
    expect(ddText[3]).toContain("Not set");
    expect(ddText[4]).toContain("Not set");
    expect(ddText[5]).toContain("Unassigned");
    expect(ddText[6]).toContain("No photo");
    expect(screen.getAllByText("You entered").length).toBe(1);
    expect(screen.queryByRole("button", { name: "Show original photo" })).toBeNull();
  });
});

describe("SG-416 T10 wearer + source variants", () => {
  test("unknown wearer text; users 500 renders without alert; import source", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/"))
        return okJson({ ...GARMENT_A, wearer_id: "u9", sources: { ...GARMENT_A.sources, colour: "import" } });
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    const { unmount } = await renderViewer("A");
    expect(await screen.findByText("Someone not in this household's list")).toBeInTheDocument();
    expect(screen.getByText("From: import")).toBeInTheDocument();
    unmount();
    vi.unstubAllGlobals();
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_A);
      if (u.includes("/users")) return errJson(500, { detail: "boom" });
      return errJson(404, { detail: "Not Found" });
    });
    await renderViewer("A");
    expect(await screen.findByRole("heading", { name: "Rain coat" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("Someone not in this household's list")).toBeInTheDocument();
  });
});

describe("SG-416 T11 image error fallback", () => {
  test("error shows part label with no visible img", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["navy"] });
      if (u.includes("/v1/wardrobe/garments/")) return okJson(GARMENT_A);
      if (u.includes("/users")) return okJson(USERS);
      return errJson(404, { detail: "Not Found" });
    });
    const { container } = await renderViewer("A");
    await screen.findByRole("heading", { name: "Rain coat" });
    const img = container.querySelector("img") as HTMLImageElement;
    expect(img).not.toBeNull();
    fireEvent.error(img);
    await waitFor(() => expect(container.querySelector("img")).toBeNull());
    expect(screen.getByRole("img", { name: "Rain coat" }).textContent).toContain("Jacket");
  });
});

describe("SG-416 T12 gallery I110 headings", () => {
  test("households error and no household both read Wardrobe", async () => {
    const { WardrobeGalleryPage } = await import("./WardrobeGalleryPage");
    stubFetch(async () => okJson({ items: [] }));
    householdCtl.mode = "error";
    const { unmount } = render(
      <MemoryRouter initialEntries={["/wardrobe"]}>
        <WardrobeGalleryPage />
      </MemoryRouter>
    );
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    unmount();
    householdCtl.mode = "empty";
    render(
      <MemoryRouter initialEntries={["/wardrobe"]}>
        <WardrobeGalleryPage />
      </MemoryRouter>
    );
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
  });
});

describe("SG-416 T13 no wardrobe link in App at /", () => {
  test("every a[href] avoids /wardrobe/ paths", async () => {
    stubFetch(async (url: string) => {
      const u = String(url);
      if (u.includes("/users")) return okJson([]);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["red"] });
      if (u.includes("/v1/plugins/expiry-tracker/status")) return okJson({ rows: [], summary: {} });
      return okJson({ items: [], next_cursor: null, total: 0 });
    });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ThemeProvider>
          <MemoryRouter initialEntries={["/"]}>
            <App />
          </MemoryRouter>
        </ThemeProvider>
      </QueryClientProvider>
    );
    expect(await screen.findByText("StorageGenie")).toBeInTheDocument();
    const hrefs = Array.from(document.querySelectorAll("a[href]")).map((a) => a.getAttribute("href") ?? "");
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.filter((h) => h.startsWith("/wardrobe/")).length).toBe(0);
  });
});

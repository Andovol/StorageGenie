/**
 * SG-414 G7 tests-first (FAIL before, PASS after).
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Household + fetch mock pattern reuses sg411-wardrobe-add-fields.sg411.test.tsx; route the mock by URL.
 * jsdom does not load images: fire load on the <img> after defining naturalWidth/naturalHeight.
 * jsdom has no layout: grid columns at 375/600px, aspect-ratio, 44x44 and :focus-visible
 * cannot be measured here — assert only the grid rule and box style are present; W-e shots prove them.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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

const GARMENT_A = {
  id: "g-a",
  display_name: "Rain coat",
  part: "top",
  colour: "black",
  colour2: null,
  size: null,
  wearer_id: null,
  photo: { evidence_id: "ev-a", crop: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 } },
  sources: {},
  version: 1,
};
const GARMENT_B = {
  id: "g-b",
  display_name: null,
  part: "jacket",
  colour: "light-blue",
  colour2: null,
  size: null,
  wearer_id: "u2",
  photo: { evidence_id: "ev-b", crop: null },
  sources: {},
  version: 1,
};
const GARMENT_C = {
  id: "g-c",
  display_name: null,
  part: "shoes",
  colour: "white",
  colour2: null,
  size: null,
  wearer_id: null,
  photo: null,
  sources: {},
  version: 1,
};

async function renderGallery() {
  const galleryPath = "./WardrobeGalleryPage";
  const { WardrobeGalleryPage } = await import(/* @vite-ignore */ galleryPath);
  return render(
    <MemoryRouter initialEntries={["/wardrobe"]}>
      <WardrobeGalleryPage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-414 T3 probe 404 is a plain not-found page", () => {
  test("heading plus Back to catalog; none of the six words; no garments request", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        calls.push(u);
        if (u.includes("/v1/wardrobe/palette")) return errJson(404, { detail: "Not Found" });
        return errJson(404, { detail: "Not Found" });
      })
    );
    await renderGallery();
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to catalog" })).toHaveAttribute("href", "/");
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing", "clothes"]) expect(text).not.toContain(w);
    expect(calls.filter((u) => u.includes("/v1/wardrobe/garments")).length).toBe(0);
  });
});

describe("SG-414 T4 probe failure retries", () => {
  test("500 -> alert plus Try again; clicking re-requests and OK shows Wardrobe", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) {
        const n = fetchMock.mock.calls.filter(([x]) => String(x).includes("/v1/wardrobe/palette")).length;
        if (n === 1) return errJson(500, { detail: "boom" });
        return okJson({ items: ["black"] });
      }
      if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [] });
      if (u.includes("/users")) return okJson([]);
      return errJson(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock);
    await renderGallery();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this page.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    const paletteCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes("/v1/wardrobe/palette"));
    expect(paletteCalls.length).toBe(2);
  });
});

describe("SG-414 T5 three garments render in API order with crops", () => {
  test("captions, links, srcs, hidden-until-load, cropView inner-box styles, null photo", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue", "white"] });
        if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [GARMENT_A, GARMENT_B, GARMENT_C] });
        if (u.includes("/users")) return okJson(USERS);
        return errJson(404, { detail: "Not Found" });
      })
    );
    const { container } = await renderGallery();
    expect(await screen.findByRole("heading", { name: "Wardrobe", level: 1 })).toBeInTheDocument();
    const items = await screen.findAllByRole("listitem");
    expect(items.length).toBe(3);
    const names = ["Rain coat", "Jacket · Light blue", "Shoes · White"];
    for (const n of names) expect(screen.getByText(n, { exact: false })).toBeInTheDocument();
    // Grouped by part in PARTS order, server order inside a group:
    // Tops (Rain coat), Jackets (Jacket · Light blue), Shoes (Shoes · White).
    const groupHeads = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent?.trim());
    expect(groupHeads).toEqual(["Tops 1", "Jackets 1", "Shoes 1"]);
    const bodyText = document.body.textContent ?? "";
    expect(bodyText.indexOf("Rain coat")).toBeLessThan(bodyText.indexOf("Jacket · Light blue"));
    expect(bodyText.indexOf("Jacket · Light blue")).toBeLessThan(bodyText.indexOf("Shoes · White"));
    const linkA = screen.getByRole("link", { name: "Rain coat" });
    const linkB = screen.getByRole("link", { name: "Jacket · Light blue" });
    const linkC = screen.getByRole("link", { name: "Shoes · White" });
    expect(linkA).toHaveAttribute("href", "/wardrobe/g-a");
    expect(linkB).toHaveAttribute("href", "/wardrobe/g-b");
    expect(linkC).toHaveAttribute("href", "/wardrobe/g-c");
    expect(within(linkB).getByText("Bob")).toBeInTheDocument();
    // grid rule present (class from tokens.css), one grid per part group
    const grids = container.querySelectorAll("ul.sg414-gallery-grid");
    expect(grids.length).toBe(3);
    // boxes
    const boxes = screen.getAllByRole("img");
    expect(boxes.length).toBe(3);
    for (const [box, name] of [[boxes[0], "Rain coat"], [boxes[1], "Jacket · Light blue"], [boxes[2], "Shoes · White"]] as const) {
      expect(box).toHaveAttribute("aria-label", name);
      expect((box as HTMLElement).style.overflow).toBe("hidden");
    }
    const imgs = container.querySelectorAll("img");
    expect(imgs.length).toBe(2);
    for (const img of Array.from(imgs)) {
      const vis = (img as HTMLElement).style.visibility;
      const hiddenAttr = (img as HTMLElement).hasAttribute("hidden");
      const opacity = (img as HTMLElement).style.opacity;
      const display = (img as HTMLElement).style.display;
      expect(vis === "hidden" || hiddenAttr || opacity === "0" || display === "none").toBe(true);
    }
    const srcs = Array.from(imgs).map((el) => el.getAttribute("src") ?? "");
    expect(srcs[0].endsWith("/v1/evidence/ev-a/thumb/512?household_id=h1")).toBe(true);
    expect(srcs[1].endsWith("/v1/evidence/ev-b/thumb/512?household_id=h1")).toBe(true);
    const cropPath = "../components/wardrobe/cropView";
    const { cropView } = await import(/* @vite-ignore */ cropPath);
    const expA = cropView({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, 384, 512);
    const expB = cropView(null, 384, 512);
    for (const img of Array.from(imgs)) {
      Object.defineProperty(img, "naturalWidth", { value: 384, configurable: true });
      Object.defineProperty(img, "naturalHeight", { value: 512, configurable: true });
    }
    fireEvent.load(imgs[0]);
    fireEvent.load(imgs[1]);
    await waitFor(() => expect((imgs[0] as HTMLElement).style.visibility).not.toBe("hidden"));
    expect((imgs[0] as HTMLElement).style.width).toBe(expA.width);
    expect((imgs[0] as HTMLElement).style.height).toBe(expA.height);
    expect((imgs[0] as HTMLElement).style.left).toBe(expA.left);
    expect((imgs[0] as HTMLElement).style.top).toBe(expA.top);
    expect((imgs[1] as HTMLElement).style.width).toBe(expB.width);
    expect((imgs[1] as HTMLElement).style.height).toBe(expB.height);
    expect((imgs[1] as HTMLElement).style.left).toBe(expB.left);
    expect((imgs[1] as HTMLElement).style.top).toBe(expB.top);
    // Whole framed garment: each image sits in a centred inner box of the
    // crop's own shape (aspect 0.75 for both) inside the square tile box.
    for (const img of Array.from(imgs)) {
      const inner = (img as HTMLElement).parentElement as HTMLElement;
      expect(inner.style.overflow).toBe("hidden");
      expect(parseFloat(inner.style.width)).toBeCloseTo(75, 4);
      expect(inner.style.height).toBe("100%");
    }
    // C renders no img and shows Shoes
    const tileC = linkC as HTMLElement;
    expect(tileC.querySelector("img")).toBeNull();
    expect(tileC.textContent).toContain("Shoes");
  });
});

describe("SG-414 T6 image error shows the fallback", () => {
  test("error hides the img and shows the part label", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/v1/wardrobe/garments"))
          return okJson({
            items: [{ id: "g-d", display_name: null, part: "top", colour: "black", colour2: null, size: null, wearer_id: null, photo: { evidence_id: "ev-d", crop: null }, sources: {}, version: 1 }],
          });
        if (u.includes("/users")) return okJson([]);
        return errJson(404, { detail: "Not Found" });
      })
    );
    const { container } = await renderGallery();
    await screen.findByRole("heading", { name: "Wardrobe", level: 1 });
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    await waitFor(() => expect(container.querySelector("img")).toBeNull());
    expect(screen.getByRole("link", { name: "Top · Black" }).textContent).toContain("Top");
  });
});

describe("SG-414 T7 empty list", () => {
  test("Nothing here yet plus Add garment to /wardrobe/add", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [] });
        if (u.includes("/users")) return okJson([]);
        return errJson(404, { detail: "Not Found" });
      })
    );
    await renderGallery();
    expect(await screen.findByText("Nothing here yet.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add garment" })).toHaveAttribute("href", "/wardrobe/add");
  });
});

describe("SG-414 T8 list and people failures", () => {
  test("garments 500 shows alert and Try again re-requests", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
      if (u.includes("/users")) return okJson([]);
      if (u.includes("/v1/wardrobe/garments")) {
        const n = fetchMock.mock.calls.filter(([x]) => String(x).includes("/v1/wardrobe/garments")).length;
        if (n === 1) return errJson(500, { detail: "boom" });
        return okJson({ items: [] });
      }
      return errJson(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock);
    await renderGallery();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your clothes.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await screen.findByText("Nothing here yet.");
    const gCalls = fetchMock.mock.calls.filter(([u]) => String(u).includes("/v1/wardrobe/garments"));
    expect(gCalls.length).toBe(2);
  });
  test("users 500 still renders tiles with no wearer name and no alert", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["light-blue"] });
        if (u.includes("/v1/wardrobe/garments")) return okJson({ items: [GARMENT_B] });
        if (u.includes("/users")) return errJson(500, { detail: "boom" });
        return errJson(404, { detail: "Not Found" });
      })
    );
    await renderGallery();
    expect(await screen.findByRole("link", { name: "Jacket · Light blue" })).toBeInTheDocument();
    expect(screen.queryByText("Bob")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("SG-414 T9 no link to /wardrobe in the App at /", () => {
  test("every a[href] avoids /wardrobe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["red"] });
        if (u.includes("/v1/plugins/expiry-tracker/status")) return okJson({ rows: [], summary: {} });
        return okJson({ items: [], next_cursor: null, total: 0 });
      })
    );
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
    expect(hrefs.filter((h) => h === "/wardrobe" || h.startsWith("/wardrobe/")).length).toBe(0);
  });
});

describe("SG-414 T10 add page Saved gains See your clothes", () => {
  test("link to /wardrobe after Add another; focus stays on Add another", async () => {
    const UPLOAD = { id: "ev-1", sha256: "abc", storage_key: "h1/ab/key.jpg", media_type: "image/jpeg", size_bytes: 12, original_filename: "photo.jpg" };
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments") && init?.method === "POST")
          return okJson({ id: "g-1", display_name: null, part: "top", colour: "black", colour2: null, size: null, wearer_id: null, photo: { evidence_id: "ev-1", crop: null }, sources: {}, version: 1 }, 201);
        return errJson(404, { detail: "Not Found" });
      })
    );
    render(
      <MemoryRouter>
        <WardrobeAddPage />
      </MemoryRouter>
    );
    const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] } });
    await screen.findByTestId("sg409-photo");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "See your clothes" });
    expect(link).toHaveAttribute("href", "/wardrobe");
    expect(document.activeElement?.textContent).toContain("Add another");
  });
});

/**
 * SG-420 G7 tests-first (FAIL before, PASS after).
 * Rendered UI, lang/frontend.md binds (PG-SC-16); this repo has no DESIGN.md —
 * values are frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Mocks reuse sg414-wardrobe-gallery.sg414.test.tsx (household h1, useAssets mock,
 * okJson, route-by-URL fetch). Screenshots are not part of this slice (W-e).
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from "react-router-dom";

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

const GARMENT = {
  id: "g1",
  display_name: "Rain coat",
  part: "jacket",
  colour: "black",
  colour2: null,
  size: null,
  wearer_id: "u2",
  photo: null,
  sources: {},
  version: 1,
};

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
};

function stubFetch(opts: FetchOpts = {}) {
  const calls: string[] = [];
  const fetchMock = vi.fn(async (url: string) => {
    const u = String(url);
    calls.push(u);
    if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "navy", "white"] });
    if (u.includes("/v1/wardrobe/garments")) return okJson({ items: opts.garments ?? [GARMENT] });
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
async function flush(ms = 30) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}
async function waitForPeople() {
  await waitFor(() => {
    const sel = screen.getByLabelText("Who wears it") as HTMLSelectElement;
    const texts = Array.from(sel.querySelectorAll("option")).map((o) => o.textContent);
    expect(texts).toContain("Sam");
  });
}
function getSelect(): HTMLSelectElement {
  return screen.getByLabelText("Who wears it") as HTMLSelectElement;
}
function radio(groupName: string, optionName: string) {
  return within(screen.getByRole("radiogroup", { name: groupName })).getByRole("radio", { name: optionName });
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-420 T1 filter row", () => {
  test("Part and Colour radiogroups plus Who wears it select", async () => {
    stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    const partGroup = screen.getByRole("radiogroup", { name: "Part" });
    const partRadios = within(partGroup).getAllByRole("radio");
    expect(partRadios.map((r) => r.textContent)).toEqual([
      "All parts",
      "Top",
      "Jacket",
      "Bottom",
      "One-piece",
      "Shoes",
      "Accessory",
    ]);
    const colourGroup = screen.getByRole("radiogroup", { name: "Colour" });
    const colourRadios = within(colourGroup).getAllByRole("radio");
    expect(colourRadios.map((r) => r.textContent)).toEqual(["All colours", "Black", "Navy", "White"]);
    const sel = getSelect();
    const opts = Array.from(sel.querySelectorAll("option"));
    expect(opts.map((o) => o.textContent)).toEqual(["Everyone", "Unassigned", "Alice", "Sam"]);
    expect(opts.map((o) => o.value)).toEqual(["", "unassigned", "u1", "u2"]);
  });
});

describe("SG-420 T2 part filter in URL and request, replace navigation", () => {
  test("first request unfiltered; Jacket sends part=jacket and REPLACE; All parts clears", async () => {
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    await flush();
    let g = garmentCalls(calls);
    expect(g.length).toBeGreaterThanOrEqual(1);
    expect(paramsOf(g[0]).get("part")).toBeNull();
    expect(paramsOf(g[0]).get("colour")).toBeNull();
    expect(paramsOf(g[0]).get("wearer")).toBeNull();
    expect(paramsOf(g[0]).get("household_id")).toBe("h1");

    fireEvent.click(radio("Part", "Jacket"));
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("part")).toBe("jacket");
    });
    expect(screen.getByTestId("loc-search").textContent).toContain("part=jacket");
    expect(screen.getByTestId("loc-navtype").textContent).toBe("REPLACE");

    fireEvent.click(radio("Part", "All parts"));
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("part")).toBeNull();
    });
    expect(screen.getByTestId("loc-search").textContent).not.toContain("part=");
    g = garmentCalls(calls);
    expect(g.length).toBeGreaterThanOrEqual(3);
  });
});

describe("SG-420 T3 filters from URL, exactly one request", () => {
  test("at ?part=shoes&colour=white&wearer=u2 one request carries all three", async () => {
    const { calls } = stubFetch();
    await renderAt("/wardrobe?part=shoes&colour=white&wearer=u2");
    await waitForPeople();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    await flush(50);
    const g = garmentCalls(calls);
    expect(g.length).toBe(1);
    expect(paramsOf(g[0]).get("part")).toBe("shoes");
    expect(paramsOf(g[0]).get("colour")).toBe("white");
    expect(paramsOf(g[0]).get("wearer")).toBe("u2");
    expect(radio("Part", "Shoes")).toHaveAttribute("aria-checked", "true");
    expect(radio("Colour", "White")).toHaveAttribute("aria-checked", "true");
    expect(getSelect().value).toBe("u2");
  });
});

describe("SG-420 T4 wearer memory choices", () => {
  test("Sam stores u2; Unassigned stores unassigned; Everyone removes key", async () => {
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();

    fireEvent.change(getSelect(), { target: { value: "u2" } });
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBe("u2");
    });
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("u2");

    fireEvent.change(getSelect(), { target: { value: "unassigned" } });
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBe("unassigned");
    });
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("unassigned");

    fireEvent.change(getSelect(), { target: { value: "" } });
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBeNull();
    });
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBeNull();
  });
});

describe("SG-420 T5 stored wearer applied on load, one request", () => {
  test("stored u2 at /wardrobe: first request carries wearer=u2, one total, URL gains it", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u2");
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    await flush(50);
    const g = garmentCalls(calls);
    expect(g.length).toBe(1);
    expect(paramsOf(g[0]).get("wearer")).toBe("u2");
    expect(screen.getByTestId("loc-search").textContent).toContain("wearer=u2");
  });
});

describe("SG-420 T6 stale stored wearer dropped when people load OK", () => {
  test("stored u9, users OK: request without wearer, key removed, URL without wearer", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBeNull();
    });
    await flush(50);
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBeNull();
    expect(screen.getByTestId("loc-search").textContent).not.toContain("wearer=");
    for (const u of garmentCalls(calls)) expect(paramsOf(u).get("wearer")).toBeNull();
  });
});

describe("SG-420 T7 stored wearer kept when people fail", () => {
  test("stored u9, users 500: key kept, request with wearer=u9 stands, no request without", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    const { calls } = stubFetch({ usersStatus: 500 });
    await renderAt("/wardrobe");
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBe("u9");
    });
    await flush(50);
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("u9");
    for (const u of garmentCalls(calls)) expect(paramsOf(u).get("wearer")).toBe("u9");
  });
});

describe("SG-420 T7b no flash while people pending", () => {
  test("stored u9, users deferred: no garments request and no filtered-empty while pending; then one without wearer", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    let resolveUsers!: (r: Response) => void;
    const usersPromise = new Promise<Response>((res) => {
      resolveUsers = res;
    });
    const { calls } = stubFetch({ usersPromise });
    await renderAt("/wardrobe");
    await flush(50);
    expect(garmentCalls(calls).length).toBe(0);
    expect(screen.queryByText("No clothes match these filters.")).toBeNull();
    await act(async () => {
      resolveUsers(okJson(USERS));
    });
    await waitForPeople();
    await waitFor(() => expect(garmentCalls(calls).length).toBe(1));
    await flush(50);
    expect(garmentCalls(calls).length).toBe(1);
    expect(paramsOf(garmentCalls(calls)[0]).get("wearer")).toBeNull();
  });
});

describe("SG-420 T7c no clobber by late people answer", () => {
  test("stored u2, users deferred; user picks Unassigned; late users without u2 changes nothing", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u2");
    let resolveUsers!: (r: Response) => void;
    const usersPromise = new Promise<Response>((res) => {
      resolveUsers = res;
    });
    const { calls } = stubFetch({ usersPromise });
    await renderAt("/wardrobe");
    await flush(50);
    fireEvent.change(getSelect(), { target: { value: "unassigned" } });
    await act(async () => {
      resolveUsers(okJson([USERS[0]]));
    });
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBe("unassigned");
    });
    await flush(50);
    const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
    expect(paramsOf(last).get("wearer")).toBe("unassigned");
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBe("unassigned");
  });
});

describe("SG-420 T8 URL wearer kept and filtered-empty with Clear filters", () => {
  test("at ?wearer=u9 garments [] shows filtered-empty; Clear filters removes all", async () => {
    window.localStorage.setItem("sg.wardrobe.wearer", "u9");
    const { calls } = stubFetch({ garments: [] });
    await renderAt("/wardrobe?wearer=u9");
    await waitForPeople();
    expect(await screen.findByText("No clothes match these filters.")).toBeInTheDocument();
    expect(screen.queryByText("Nothing here yet.")).toBeNull();
    expect(screen.getByTestId("loc-search").textContent).toContain("wearer=u9");
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("wearer")).toBeNull();
      expect(paramsOf(last).get("part")).toBeNull();
      expect(paramsOf(last).get("colour")).toBeNull();
    });
    expect(screen.getByTestId("loc-search").textContent).toBe("");
    expect(window.localStorage.getItem("sg.wardrobe.wearer")).toBeNull();
  });
});

describe("SG-420 T9 unfiltered empty state unchanged", () => {
  test("at /wardrobe garments [] shows Nothing here yet. only", async () => {
    stubFetch({ garments: [] });
    await renderAt("/wardrobe");
    expect(await screen.findByText("Nothing here yet.")).toBeInTheDocument();
    expect(screen.queryByText("No clothes match these filters.")).toBeNull();
    expect(screen.queryByRole("button", { name: "Clear filters" })).toBeNull();
  });
});

describe("SG-420 T10 keyboard in Colour group", () => {
  test("exactly one tabIndex 0; ArrowRight checks Black and requests colour=black", async () => {
    const { calls } = stubFetch();
    await renderAt("/wardrobe");
    await waitForPeople();
    expect(await screen.findByRole("link", { name: "Rain coat" })).toBeInTheDocument();
    const colourGroup = screen.getByRole("radiogroup", { name: "Colour" });
    const radios = within(colourGroup).getAllByRole("radio");
    const tabbable = radios.filter((r) => (r as HTMLElement).tabIndex === 0);
    expect(tabbable.length).toBe(1);
    fireEvent.keyDown(tabbable[0], { key: "ArrowRight" });
    await waitFor(() => expect(radio("Colour", "Black")).toHaveAttribute("aria-checked", "true"));
    await waitFor(() => {
      const last = garmentCalls(calls)[garmentCalls(calls).length - 1];
      expect(paramsOf(last).get("colour")).toBe("black");
    });
  });
});

/**
 * SG-409 G7 tests-first (FAIL before, PASS after).
 *
 * Fed the shapes the API really sends: palette `{"items": [...]}` (
 * backend/app/api/v1/wardrobe.py:52), 404 body `{"detail": "Not Found"}`,
 * upload body as backend/app/api/v1/evidence.py:105-112 returns, 413/422
 * bodies with a `detail` string. Rendered UI, lang/frontend.md binds
 * (PG-SC-16); values are frontend/src/theme/tokens.css (Midnight),
 * Instrument Sans, square corners. No PointerEvent stub is needed here: this
 * file never fires pointer events (the CropBox file owns that stub).
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "../theme/ThemeProvider";
import App from "../App";
import { WardrobeAddPage } from "../routes/WardrobeAddPage";
import { uploadEvidence } from "../api/client";

const householdCtl = { mode: "ok" as "ok" | "error" | "empty" };

vi.mock("../hooks/HouseholdContext", () => ({
  useHouseholdContext: () => {
    if (householdCtl.mode === "error") {
      return { households: undefined, isError: true, error: new Error("households down"), householdId: "" };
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

// The T3 App render needs the catalog's data hooks to resolve without the
// network; the page under test uses the real client through stubbed fetch.
// The mock payloads are module-stable constants: fresh literals per render
// would retrigger the catalog's data effect forever.
vi.mock("../hooks/useAssets", () => {
  const EMPTY_LIST = { items: [], next_cursor: null, total: 0 };
  const EMPTY_FACETS = { asset_type: {}, kind: {}, status: {}, has_evidence: {} };
  const EMPTY_SAVED = { items: [] };
  const EMPTY_TAXONOMY = { plugins: [] };
  const noop = () => {};
  return {
    useAssets: () => ({
      data: EMPTY_LIST,
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
    }),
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

const PALETTE = { items: ["red", "blue"] };
const UPLOAD = {
  id: "ev-1",
  sha256: "abc",
  storage_key: "h1/ab/key.jpg",
  media_type: "image/jpeg",
  size_bytes: 12,
  original_filename: "photo.jpg",
};

function okJson(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: "OK",
    json: async () => body,
  } as unknown as Response;
}

function errJson(status: number, body: unknown): Response {
  return { ok: false, status, statusText: "", json: async () => body } as unknown as Response;
}

function renderPage() {
  return render(
    <MemoryRouter>
      <WardrobeAddPage />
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

describe("SG-409 T1 probe 404 shows a plain not-found page", () => {
  test("heading plus Back to catalog; no Wardrobe/garment/photo/crop words; no file input", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => errJson(404, { detail: "Not Found" }))
    );
    renderPage();
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to catalog" })).toHaveAttribute("href", "/");
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const word of ["wardrobe", "garment", "photo", "crop"]) {
      expect(text).not.toContain(word);
    }
    expect(document.querySelector("input[type=file]")).toBeNull();
  });
});

describe("SG-409 T2 probe failure shows an alert and retries", () => {
  test("500 -> alert plus Try again; clicking re-requests and OK shows Add clothing", async () => {
    let calls = 0;
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/users")) return okJson([]);
      calls += 1;
      if (calls === 1) return errJson(500, { detail: "boom" });
      expect(url).toContain("/v1/wardrobe/palette");
      return okJson(PALETTE);
    });
    vi.stubGlobal("fetch", fetchMock);
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load this page.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "Add clothing" })).toBeInTheDocument();
    const paletteCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).includes("/v1/wardrobe/palette")
    );
    expect(paletteCalls.length).toBe(2);
  });
});

describe("SG-409 T3 probe OK and the hidden route", () => {
  test("Add clothing with accept/capture input; App at / links nowhere to /wardrobe/add", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/wardrobe/palette")) return okJson(PALETTE);
        if (u.includes("/v1/plugins/expiry-tracker/status")) return okJson({ rows: [], summary: {} });
        return okJson({ items: [], next_cursor: null, total: 0 });
      })
    );
    const first = renderPage();
    expect(await screen.findByRole("heading", { name: "Add clothing" })).toBeInTheDocument();
    const input = screen.getByLabelText("Take or choose a photo") as HTMLInputElement;
    expect(input.getAttribute("accept")).toBe("image/*");
    expect(input.getAttribute("capture")).toBe("environment");
    first.unmount();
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
    const hrefs = Array.from(document.querySelectorAll("a[href]")).map((a) =>
      a.getAttribute("href")
    );
    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs).not.toContain("/wardrobe/add");
  });
});

describe("SG-409 T4 picking a photo uploads once and shows the server thumbnail", () => {
  test("exactly one POST with FormData file; Uploading plus disabled input; img from thumb URL; no blob", async () => {
    let resolveUpload!: (v: Response) => void;
    const pending = new Promise<Response>((res) => {
      resolveUpload = res;
    });
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (String(url).includes("/users")) return okJson([]);
      if (url.includes("/v1/wardrobe/palette")) return okJson(PALETTE);
      if (url.includes("/v1/evidence")) {
        expect(init?.method).toBe("POST");
        return pending;
      }
      return errJson(404, { detail: "Not Found" });
    });
    vi.stubGlobal("fetch", fetchMock);
    renderPage();
    const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["bytes"], "photo.jpg", { type: "image/jpeg" })] },
    });
    expect(await screen.findByRole("status")).toHaveTextContent("Uploading…");
    expect(input.disabled).toBe(true);
    resolveUpload(okJson(UPLOAD, 201));
    const img = (await screen.findByTestId("sg409-photo")) as HTMLImageElement;
    expect(img.getAttribute("src")?.endsWith("/v1/evidence/ev-1/thumb/512?household_id=h1")).toBe(
      true
    );
    const evidencePosts = fetchMock.mock.calls.filter(
      ([u, init]) => u.includes("/v1/evidence") && init?.method === "POST"
    );
    expect(evidencePosts.length).toBe(1);
    expect(evidencePosts[0][0]).toContain("household_id=h1");
    const rawBody: unknown = evidencePosts[0][1]?.body;
    expect(rawBody).toBeInstanceOf(FormData);
    expect((rawBody as FormData).get("file")).toBeInstanceOf(File);
    const sources = Array.from(document.querySelectorAll("img")).map(
      (el) => el.getAttribute("src") ?? ""
    );
    expect(sources.length).toBeGreaterThan(0);
    for (const src of sources) expect(src).not.toMatch(/^blob:/);
    expect(document.body.innerHTML).not.toContain("blob:");
  });
});

describe("SG-409 T5 upload failures keep their exact sentences", () => {
  test.each([
    [413, "This photo is too large to upload. Choose a smaller one."],
    [422, "This file could not be read as a photo. Choose another."],
    [500, "Upload failed. Try again."],
  ])("status %i shows its sentence, enables the picker, shows no photo", async (status, sentence) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        if (String(url).includes("/users")) return okJson([]);
        if (String(url).includes("/v1/wardrobe/palette")) return okJson(PALETTE);
        return errJson(status, { detail: "server detail text" });
      })
    );
    renderPage();
    const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(["bytes"], "photo.jpg", { type: "image/jpeg" })] },
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(sentence);
    await waitFor(() => expect((screen.getByLabelText("Take or choose a photo") as HTMLInputElement).disabled).toBe(false));
    expect(screen.queryByTestId("sg409-photo")).toBeNull();
  });
});

describe("SG-409 T6 a thumbnail that fails to load shows the photo error", () => {
  test("img error event shows the sentence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        if (String(url).includes("/users")) return okJson([]);
        if (String(url).includes("/v1/wardrobe/palette")) return okJson(PALETTE);
        return okJson(UPLOAD, 201);
      })
    );
    renderPage();
    await screen.findByLabelText("Take or choose a photo");
    fireEvent.change(screen.getByLabelText("Take or choose a photo"), {
      target: { files: [new File(["bytes"], "photo.jpg", { type: "image/jpeg" })] },
    });
    const img = await screen.findByTestId("sg409-photo");
    fireEvent.error(img);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "This photo could not be shown. Choose another."
    );
  });
});

describe("SG-409 T14 a new photo resets the crop", () => {
  test("Add crop after the first photo; a second photo brings Add crop back", async () => {
    let uploads = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/wardrobe/palette")) return okJson(PALETTE);
        uploads += 1;
        return okJson({ ...UPLOAD, id: uploads === 1 ? "ev-1" : "ev-2" }, 201);
      })
    );
    renderPage();
    await screen.findByLabelText("Take or choose a photo");
    fireEvent.change(screen.getByLabelText("Take or choose a photo"), {
      target: { files: [new File(["one"], "one.jpg", { type: "image/jpeg" })] },
    });
    await screen.findByTestId("sg409-photo");
    fireEvent.click(await screen.findByRole("button", { name: "Add crop" }));
    expect(await screen.findByRole("button", { name: "Use whole photo" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Take or choose a photo"), {
      target: { files: [new File(["two"], "two.jpg", { type: "image/jpeg" })] },
    });
    expect(await screen.findByRole("button", { name: "Add crop" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use whole photo" })).toBeNull();
  });
});

describe("SG-409 T15 the 413 message for old callers is unchanged and carries status", () => {
  test("same string as client.ts builds today, plus status 413", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => errJson(413, { detail: "too large: limit 32" })));
    const file = new File(["x"], "big.jpg", { type: "image/jpeg" });
    const err = await uploadEvidence("h1", file).then(
      () => null,
      (e: unknown) => e as Error
    );
    expect(err).toBeInstanceOf(Error);
    expect(err?.message).toBe("too large: limit 32");
    expect((err as unknown as { status?: number }).status).toBe(413);
  });
});

describe("SG-409 G1 household states match the capture page pattern", () => {
  test("household error shows an alert", async () => {
    householdCtl.mode = "error";
    vi.stubGlobal("fetch", vi.fn(async () => okJson(PALETTE)));
    renderPage();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load households:");
  });
  test("no household shows the same seed text as the capture page", async () => {
    householdCtl.mode = "empty";
    vi.stubGlobal("fetch", vi.fn(async () => okJson(PALETTE)));
    renderPage();
    expect(
      await screen.findByText("No household available — seed the database first.")
    ).toBeInTheDocument();
  });
});

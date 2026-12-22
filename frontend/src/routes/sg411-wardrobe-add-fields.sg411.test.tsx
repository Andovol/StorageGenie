/**
 * SG-411 G7 tests-first (FAIL before, PASS after).
 * Rendered UI, lang/frontend.md binds (PG-SC-16); values are
 * frontend/src/theme/tokens.css (Midnight), Instrument Sans, square corners.
 * Household + fetch mock pattern reuses sg409 file; route the mock by URL.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WardrobeAddPage } from "./WardrobeAddPage";
import { createGarment, WardrobeSaveError } from "../api/client";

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

function okJson(body: unknown, status = 200): Response {
  return { ok: status >= 200 && status < 300, status, statusText: "OK", json: async () => body } as unknown as Response;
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

const UPLOAD = {
  id: "ev-1",
  sha256: "abc",
  storage_key: "h1/ab/key.jpg",
  media_type: "image/jpeg",
  size_bytes: 12,
  original_filename: "photo.jpg",
};
const USERS = [
  { id: "u1", household_id: "h1", display_name: "Alice", email: null, created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z" },
  { id: "u2", household_id: "h1", display_name: "Bob", email: null, created_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-02T00:00:00Z" },
];
function garmentOk(over: Record<string, unknown> = {}) {
  return {
    id: "g-xyz-123-unique",
    display_name: null,
    part: "jacket",
    colour: "light-blue",
    colour2: null,
    size: null,
    wearer_id: null,
    photo: { evidence_id: "ev-1", crop: null },
    sources: {},
    version: 1,
    ...over,
  };
}
async function uploadOnePhoto(photoId = "ev-1") {
  const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] } });
  const img = await screen.findByTestId("sg409-photo");
  expect(img.getAttribute("src")).toContain(photoId);
  return img;
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("SG-411 T1 fields from the API", () => {
  test("parts, colours, size, wearer order; unknown slug renders", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue", "cream"] });
        if (u.includes("/users")) return okJson(USERS);
        if (u.includes("/v1/evidence")) return okJson(UPLOAD, 201);
        return errJson(404, { detail: "Not Found" });
      })
    );
    const first = renderPage();
    const partGroup = await screen.findByRole("radiogroup", { name: "Part" });
    const partNames = within(partGroup).getAllByRole("radio").map((el) => el.textContent?.trim());
    expect(partNames).toEqual(["Top", "Jacket", "Bottom", "One-piece", "Shoes", "Accessory"]);
    const mainGroup = await screen.findByRole("radiogroup", { name: "Main colour" });
    const mainNames = within(mainGroup).getAllByRole("radio").map((el) => el.getAttribute("aria-label"));
    expect(mainNames).toEqual(["Black", "Light blue", "Cream"]);
    expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const secondGroup = await screen.findByRole("radiogroup", { name: "Second colour" });
    const secondNames = within(secondGroup).getAllByRole("radio").map((el) => el.getAttribute("aria-label"));
    expect(secondNames).toEqual(["Black", "Light blue", "Cream"]);
    for (const r of within(secondGroup).getAllByRole("radio")) expect(r).toHaveAttribute("aria-checked", "false");
    const size = screen.getByLabelText(/Label size/i) as HTMLInputElement;
    expect(size.getAttribute("maxlength")).toBe("12");
    const sel = screen.getByLabelText(/Whose/i) as HTMLSelectElement;
    const opts = Array.from(sel.querySelectorAll("option")).map((o) => o.textContent?.trim());
    expect(opts).toEqual(["Unassigned", "Alice", "Bob"]);
    first.unmount();
    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["teal"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence")) return okJson(UPLOAD, 201);
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    const main2 = await screen.findByRole("radiogroup", { name: "Main colour" });
    expect(within(main2).getByRole("radio", { name: "Teal" })).toBeInTheDocument();
  });
});

describe("SG-411 T2 save gating", () => {
  test("hint before photo; needs part+colour; thumb error disables again", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: unknown) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue"] });
        if (u.includes("/users")) return okJson(USERS);
        if (u.includes("/v1/evidence")) return okJson(UPLOAD, 201);
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    const save = (await screen.findByRole("button", { name: "Save garment" })) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    expect(screen.getByText("Choose a photo, a part and a main colour to save.")).toBeInTheDocument();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    expect((await screen.findByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    await waitFor(() => expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(false));
    const img = screen.getByTestId("sg409-photo");
    fireEvent.error(img);
    await waitFor(() => expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(true));
  });
});

describe("SG-411 T3 full body", () => {
  test("one POST with trimmed minimal-absent keys", async () => {
    const seen: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue", "cream"] });
        if (u.includes("/users")) return okJson(USERS);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) {
          seen.push({ url: u, init });
          return okJson(garmentOk(), 201);
        }
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(await screen.findByRole("button", { name: "Add crop" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Jacket" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Light blue" }));
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Second colour" })).getByRole("radio", { name: "Cream" }));
    fireEvent.change(screen.getByLabelText(/Label size/i), { target: { value: "  M  " } });
    fireEvent.change(screen.getByLabelText(/Whose/i), { target: { value: "u2" } });
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "  Rain coat  " } });
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(seen.length).toBe(1));
    const [call] = seen;
    expect(call.url).toContain("/v1/wardrobe/garments?household_id=h1");
    expect(call.init?.method).toBe("POST");
    expect(call.init?.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(JSON.parse(String(call.init?.body))).toEqual({
      part: "jacket",
      colour: "light-blue",
      colour2: "cream",
      size: "M",
      wearer_id: "u2",
      display_name: "Rain coat",
      evidence_id: "ev-1",
      crop: { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
    });
  });
});

describe("SG-411 T4 minimal body", () => {
  test("only part, colour and evidence; spaces omitted, no nulls", async () => {
    const seen: { init?: RequestInit }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue"] });
        if (u.includes("/users")) return okJson(USERS);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) {
          seen.push({ init });
          return okJson(garmentOk({ part: "top", colour: "black" }), 201);
        }
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.change(screen.getByLabelText(/Label size/i), { target: { value: "   " } });
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "   " } });
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(seen.length).toBe(1));
    expect(JSON.parse(String(seen[0].init?.body))).toEqual({ part: "top", colour: "black", evidence_id: "ev-1" });
  });
});

describe("SG-411 T5 double submit", () => {
  test("two clicks send one POST; Saving shown; Save disabled", async () => {
    let release!: (v: Response) => void;
    const pending = new Promise<Response>((res) => {
      release = res;
    });
    const seen: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) {
          seen.push(u);
          return pending;
        }
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    const save = (await screen.findByRole("button", { name: "Save garment" })) as HTMLButtonElement;
    fireEvent.click(save);
    fireEvent.click(save);
    await screen.findByText("Saving…");
    expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(true);
    expect(seen.length).toBe(1);
    release(okJson(garmentOk(), 201));
    await screen.findByText("Saved.");
  });
});

describe("SG-411 T6 saved and add another", () => {
  test("summary, focus, reset without refetch, second save", async () => {
    let paletteCalls = 0;
    let usersCalls = 0;
    const garmentPosts: { body: unknown }[] = [];
    let uploadN = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) {
          paletteCalls += 1;
          return okJson({ items: ["black", "light-blue"] });
        }
        if (u.includes("/users")) {
          usersCalls += 1;
          return okJson(USERS);
        }
        if (u.includes("/v1/evidence") && init?.method === "POST") {
          uploadN += 1;
          return okJson({ ...UPLOAD, id: uploadN === 1 ? "ev-1" : "ev-2" }, 201);
        }
        if (u.includes("/v1/wardrobe/garments") && init?.method === "POST") {
          garmentPosts.push({ body: JSON.parse(String(init?.body)) });
          return okJson(garmentOk(), 201);
        }
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Jacket" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Light blue" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    expect(screen.getByText("Jacket · Light blue")).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("g-xyz-123-unique");
    expect(document.body.textContent).not.toContain("0.1");
    expect(document.activeElement?.textContent).toContain("Add another");
    const beforePalette = paletteCalls;
    const beforeUsers = usersCalls;
    fireEvent.click(screen.getByRole("button", { name: "Add another" }));
    await waitFor(() => expect(screen.queryByTestId("sg409-photo")).toBeNull());
    expect(screen.queryByRole("button", { name: "Use whole photo" })).toBeNull();
    const partGroup = screen.getByRole("radiogroup", { name: "Part" });
    for (const r of within(partGroup).getAllByRole("radio")) expect(r).toHaveAttribute("aria-checked", "false");
    const mainGroup = screen.getByRole("radiogroup", { name: "Main colour" });
    for (const r of within(mainGroup).getAllByRole("radio")) expect(r).toHaveAttribute("aria-checked", "false");
    expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByText("None")).toBeInTheDocument();
    expect((screen.getByLabelText(/Label size/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/^Name/i) as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText(/Whose/i) as HTMLSelectElement).value).toBe("");
    expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(true);
    expect(paletteCalls).toBe(beforePalette);
    expect(usersCalls).toBe(beforeUsers);
    await uploadOnePhoto("ev-2");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "  Tee  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(garmentPosts.length).toBe(2));
    expect(garmentPosts[1].body).toMatchObject({ evidence_id: "ev-2" });
    expect(await screen.findByText("Tee")).toBeInTheDocument();
  });
});

describe("SG-411 T7 save 422s", () => {
  test.each([
    ["size too long", "The label size is too long. Use 12 characters at most."],
    ["unknown wearer", "That person is not in this household any more. Choose another or Unassigned."],
    ["unknown evidence", "The photo was not accepted. Choose another photo."],
    ["evidence is not an image", "The photo was not accepted. Choose another photo."],
    ["invalid crop", "The crop was not accepted. Use the whole photo or draw it again."],
    ["something else", "Some details were not accepted. Check them and try again."],
  ])("detail %s shows its sentence and keeps values", async (detail, sentence) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black", "light-blue"] });
        if (u.includes("/users")) return okJson(USERS);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) return errJson(422, { detail });
        return errJson(404, { detail: "Not Found" });
      })
    );
    const pg = renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.change(screen.getByLabelText(/Label size/i), { target: { value: "ABC" } });
    fireEvent.change(screen.getByLabelText(/^Name/i), { target: { value: "Tee" } });
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(sentence);
    expect(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" })).toHaveAttribute("aria-checked", "true");
    expect(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" })).toHaveAttribute("aria-checked", "true");
    expect((screen.getByLabelText(/Label size/i) as HTMLInputElement).value).toBe("ABC");
    expect((screen.getByLabelText(/^Name/i) as HTMLInputElement).value).toBe("Tee");
    expect(screen.getByTestId("sg409-photo")).toBeInTheDocument();
    expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(false);
    pg.unmount();
  });
  test("list detail shows the generic sentence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments"))
          return errJson(422, { detail: [{ loc: ["body", "part"], msg: "bad", type: "value_error" }] });
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Some details were not accepted. Check them and try again.");
  });
});

describe("SG-411 T8 save 413, 500, household 404, network; switch-off 404", () => {
  test.each([
    [413, { detail: "too large" }, "This item is too large to save."],
    [500, { detail: "boom" }, "Could not save. Try again."],
    [404, { detail: "Household not found" }, "Could not save. Try again."],
  ])("status %i shows its sentence and keeps values", async (status, body, sentence) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) return errJson(status, body);
        return errJson(404, { detail: "Not Found" });
      })
    );
    const pg = renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.change(screen.getByLabelText(/Label size/i), { target: { value: "M" } });
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(sentence);
    expect(screen.getByTestId("sg409-photo")).toBeInTheDocument();
    expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(false);
    pg.unmount();
  });
  test("network failure shows the generic sentence", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) throw new TypeError("down");
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save. Try again.");
  });
  test("switch-off 404 goes to Page not found with no Wardrobe words", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return okJson([]);
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments")) return errJson(404, { detail: "Not Found" });
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to catalog" })).toHaveAttribute("href", "/");
    const text = (document.body.textContent ?? "").toLowerCase();
    for (const w of ["wardrobe", "garment", "photo", "crop", "clothing"]) expect(text).not.toContain(w);
    expect(document.querySelector("input[type=file]")).toBeNull();
  });
});

describe("SG-411 T9 users failure", () => {
  test("select keeps Unassigned only; muted line; save omits wearer", async () => {
    const seen: { body?: unknown }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const u = String(url);
        if (u.includes("/v1/wardrobe/palette")) return okJson({ items: ["black"] });
        if (u.includes("/users")) return errJson(500, { detail: "boom" });
        if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
        if (u.includes("/v1/wardrobe/garments") && init?.method === "POST") {
          seen.push({ body: JSON.parse(String(init?.body)) });
          return okJson(garmentOk({ part: "top", colour: "black" }), 201);
        }
        return errJson(404, { detail: "Not Found" });
      })
    );
    renderPage();
    const sel = (await screen.findByLabelText(/Whose/i)) as HTMLSelectElement;
    await waitFor(() => expect(sel.querySelectorAll("option").length).toBe(1));
    expect(sel.querySelector("option")?.textContent).toBe("Unassigned");
    expect(screen.getByText("Could not load people. The item will be saved as Unassigned.")).toBeInTheDocument();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: "Black" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(seen.length).toBe(1));
    expect(seen[0].body).not.toHaveProperty("wearer_id");
  });
});

describe("SG-411 T10 WardrobeSaveError carries status and detail", () => {
  test("string detail kept; list detail becomes null", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => errJson(422, { detail: "size too long" })));
    const err1 = await createGarment("h1", { part: "top", colour: "black", evidence_id: "ev-1" }).then(
      () => null,
      (e: unknown) => e
    );
    expect(err1).toBeInstanceOf(WardrobeSaveError);
    expect((err1 as WardrobeSaveError).status).toBe(422);
    expect((err1 as WardrobeSaveError).detail).toBe("size too long");
    vi.unstubAllGlobals();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => errJson(422, { detail: [{ loc: ["x"], msg: "bad", type: "t" }] }))
    );
    const err2 = await createGarment("h1", { part: "top", colour: "black", evidence_id: "ev-1" }).then(
      () => null,
      (e: unknown) => e
    );
    expect((err2 as WardrobeSaveError).detail).toBeNull();
  });
});

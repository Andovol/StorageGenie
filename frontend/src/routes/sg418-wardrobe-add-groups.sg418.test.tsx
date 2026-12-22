/**
 * SG-418: add page on shared ChoiceGroup. Household/fetch mock reused
 * from sg411 test pattern. lang/frontend.md binds; tokens.css (Midnight),
 * Instrument Sans, square corners; no DESIGN.md in this repo.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WardrobeAddPage } from "./WardrobeAddPage";
import { paletteFill } from "../components/wardrobe/palette";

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
];
function garmentOk() {
  return {
    id: "g-1",
    display_name: null,
    part: "top",
    colour: "cream",
    colour2: null,
    size: null,
    wearer_id: null,
    photo: { evidence_id: "ev-1", crop: null },
    sources: {},
    version: 1,
  };
}
async function uploadOnePhoto(photoId = "ev-1") {
  const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] } });
  const img = await screen.findByTestId("sg409-photo");
  expect(img.getAttribute("src")).toContain(photoId);
  return img;
}
function stubFetch(seen: { init?: RequestInit }[], palette = ["black", "light-blue", "cream"]) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: palette });
      if (u.includes("/users")) return okJson(USERS);
      if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
      if (u.includes("/v1/wardrobe/garments")) {
        seen.push({ init });
        return okJson(garmentOk(), 201);
      }
      return errJson(404, { detail: "Not Found" });
    })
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

describe("SG-418 T6 one Tab stop per group on add page", () => {
  test("each radiogroup has exactly one radio with tabIndex 0", async () => {
    stubFetch([]);
    renderPage();
    await screen.findByRole("radiogroup", { name: "Part" });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    for (const name of ["Part", "Main colour", "Second colour"]) {
      const group = await screen.findByRole("radiogroup", { name });
      const radios = within(group).getAllByRole("radio") as HTMLElement[];
      expect(radios.filter((r) => r.tabIndex === 0)).toHaveLength(1);
    }
  });
});

describe("SG-418 T7 keyboard save", () => {
  test("ArrowRight twice from Main colour Tab stop selects third colour; POST body colour is that slug", async () => {
    const seen: { init?: RequestInit }[] = [];
    stubFetch(seen);
    renderPage();
    await uploadOnePhoto("ev-1");
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: "Top" }));
    const mainGroup = screen.getByRole("radiogroup", { name: "Main colour" });
    const tabStop = (within(mainGroup).getAllByRole("radio") as HTMLElement[]).find((r) => r.tabIndex === 0) as HTMLElement;
    tabStop.focus();
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    expect(within(mainGroup).getByRole("radio", { name: "Cream" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(await screen.findByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(seen.length).toBe(1));
    expect(JSON.parse(String(seen[0].init?.body))).toMatchObject({ part: "top", colour: "cream" });
  });
});

describe("SG-418 T8 swatch-only button on page (SG-436)", () => {
  test("main radios: the button carries the fill itself, the name in aria-label and title", async () => {
    const palette = ["black", "light-blue", "cream"];
    stubFetch([], palette);
    renderPage();
    const mainGroup = await screen.findByRole("radiogroup", { name: "Main colour" });
    const radios = within(mainGroup).getAllByRole("radio") as HTMLElement[];
    expect(radios).toHaveLength(3);
    radios.forEach((radio, i) => {
      const slug = palette[i];
      const control = document.createElement("span");
      control.style.backgroundColor = paletteFill(slug);
      document.body.appendChild(control);
      const expected = control.style.backgroundColor;
      expect(expected).not.toBe("");
      expect(radio.style.backgroundColor).toBe(expected);
      expect(radio.getAttribute("title")).toBe(radio.getAttribute("aria-label"));
      expect(radio.getAttribute("aria-label")).toBeTruthy();
      expect(radio.style.minHeight).toBe("36px");
      control.remove();
    });
  });
});

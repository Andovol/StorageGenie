/**
 * SG-436 Look 4: the add page in the approved look. Rendered UI,
 * lang/frontend.md binds (PG-SC-16); route /wardrobe/add. This repo has no
 * DESIGN.md — values are frontend/src/theme/tokens.css (Midnight),
 * Instrument Sans, square corners. Mocks as sg411; jsdom does no layout:
 * heights, the shade's place, the marks' place and page length are measured
 * by the Architect in a browser.
 */
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WardrobeAddPage } from "./WardrobeAddPage";
import { CropBox } from "../components/wardrobe/CropBox";
import { ChoiceGroup } from "../components/wardrobe/ChoiceGroup";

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

const PALETTE16 = [
  "black", "white", "grey", "navy", "blue", "light-blue", "green", "olive",
  "yellow", "orange", "red", "pink", "purple", "brown", "beige", "cream",
];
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
function garmentOk(over: Record<string, unknown> = {}) {
  return {
    id: "g-436",
    display_name: null,
    part: "top",
    colour: "black",
    colour2: null,
    size: null,
    wearer_id: null,
    photo: { evidence_id: "ev-1", crop: null },
    sources: {},
    version: 1,
    ...over,
  };
}
type Post = { url: string; init?: RequestInit };
function stubFetch(posts: Post[], opts: { usersFail?: boolean; holdSave?: () => Promise<Response> } = {}) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = String(url);
      if (u.includes("/v1/wardrobe/palette")) return okJson({ items: PALETTE16 });
      if (u.includes("/users")) return opts.usersFail ? errJson(500, { detail: "boom" }) : okJson(USERS);
      if (u.includes("/v1/evidence") && init?.method === "POST") return okJson(UPLOAD, 201);
      if (u.includes("/v1/wardrobe/garments") && init?.method === "POST") {
        posts.push({ url: u, init });
        if (opts.holdSave) return opts.holdSave();
        return okJson(garmentOk(), 201);
      }
      return errJson(404, { detail: "Not Found" });
    })
  );
}
async function uploadOnePhoto() {
  const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [new File(["bytes"], "p.jpg", { type: "image/jpeg" })] } });
  return (await screen.findByTestId("sg409-photo")) as HTMLImageElement;
}
function pickPart(label = "Top") {
  fireEvent.click(within(screen.getByRole("radiogroup", { name: "Part" })).getByRole("radio", { name: label }));
}
function pickMain(label = "Black") {
  fireEvent.click(within(screen.getByRole("radiogroup", { name: "Main colour" })).getByRole("radio", { name: label }));
}
function gridDiv(group: HTMLElement): HTMLElement {
  const div = Array.from(group.querySelectorAll("div")).find((d) => (d as HTMLElement).style.display === "grid") as HTMLElement | undefined;
  expect(div, "grid container").toBeDefined();
  return div as HTMLElement;
}
function shadeEl(container: HTMLElement): HTMLElement | null {
  return (
    Array.from(container.querySelectorAll("*")).find((el) =>
      (el as HTMLElement).style.boxShadow?.includes("9999px")
    ) as HTMLElement | undefined
  ) ?? null;
}

beforeEach(() => {
  householdCtl.mode = "ok";
  window.localStorage.clear();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const SENTENCE =
  "Drag the corners. Cropping changes only what the gallery shows; the original photo is kept unchanged.";

describe("SG-436 X1 the slim bar", () => {
  test("Cancel to /wardrobe, one h1 Add garment at 18px, counts 3 to go down to Ready", async () => {
    stubFetch([]);
    renderPage();
    const heading = await screen.findByRole("heading", { name: "Add garment" });
    expect(heading.tagName).toBe("H1");
    expect(heading.style.fontSize).toBe("18px");
    expect(heading.style.fontWeight).toBe("600");
    expect(heading.style.margin).toBe("0px");
    expect(screen.getAllByRole("heading")).toHaveLength(1);
    const cancel = screen.getByRole("link", { name: "Cancel" });
    expect(cancel).toHaveAttribute("href", "/wardrobe");
    const bar = heading.parentElement as HTMLElement;
    expect(bar.style.display).toBe("grid");
    expect(bar.getAttribute("style") ?? "").toContain("minmax(0, 1fr) auto minmax(0, 1fr)");
    expect(bar.style.minHeight).toBe("44px");
    expect(screen.getByText("3 to go")).toBeInTheDocument();
    await uploadOnePhoto();
    expect(await screen.findByText("2 to go")).toBeInTheDocument();
    pickPart("Top");
    expect(await screen.findByText("1 to go")).toBeInTheDocument();
    pickMain("Black");
    expect(await screen.findByText("Ready")).toBeInTheDocument();
    expect(screen.queryByText("1 to go")).toBeNull();
  });
});

describe("SG-436 X2 choosing a photo", () => {
  test("input inside Take-or-choose label, not display:none, not hidden, focusable; one input with a photo", async () => {
    stubFetch([]);
    renderPage();
    const input = (await screen.findByLabelText("Take or choose a photo")) as HTMLInputElement;
    const label = input.closest("label") as HTMLElement;
    expect(label).not.toBeNull();
    expect(label.className).toContain("file-pick");
    expect(label.textContent).toContain("Take or choose a photo");
    expect(input.style.display).not.toBe("none");
    expect(input.hasAttribute("hidden")).toBe(false);
    input.focus();
    expect(document.activeElement).toBe(input);
    await uploadOnePhoto();
    const input2 = (await screen.findByLabelText("Choose another photo")) as HTMLInputElement;
    expect(input2.closest("label")?.textContent).toContain("Choose another photo");
    expect(document.querySelectorAll('input[type="file"]')).toHaveLength(1);
    expect(screen.getByText("Choose another photo")).toBeInTheDocument();
  });
});

describe("SG-436 X3 the sentence", () => {
  test("verbatim sentence only with a photo", async () => {
    stubFetch([]);
    renderPage();
    await screen.findByRole("radiogroup", { name: "Part" });
    expect(screen.queryByText(SENTENCE)).toBeNull();
    await uploadOnePhoto();
    expect(await screen.findByText(SENTENCE)).toBeInTheDocument();
  });
});

describe("SG-436 X4 framed crop shade and marks", () => {
  test("Add crop: shade layer pointer-events none over crop percentages, four marks inside handles; Use whole photo removes; no crop none", async () => {
    stubFetch([]);
    const { container } = renderPage();
    const img = await uploadOnePhoto();
    fireEvent.load(img);
    expect(shadeEl(container)).toBeNull();
    fireEvent.click(await screen.findByRole("button", { name: "Add crop" }));
    await waitFor(() => expect(shadeEl(container)).not.toBeNull());
    const shade = shadeEl(container) as HTMLElement;
    const layer = shade.parentElement as HTMLElement;
    expect(layer.style.pointerEvents).toBe("none");
    expect(layer.style.position).toBe("absolute");
    expect(layer.style.overflow).toBe("hidden");
    expect(shade.style.left).toBe("10%");
    expect(shade.style.top).toBe("10%");
    expect(shade.style.width).toBe("80%");
    expect(shade.style.height).toBe("80%");
    expect(shade.style.boxShadow).toContain("rgb(0 0 0 / 0.55)");
    for (const name of ["Top left corner", "Top right corner", "Bottom left corner", "Bottom right corner"]) {
      const handle = screen.getByRole("button", { name });
      const mark = handle.querySelector('span[aria-hidden="true"]') as HTMLElement | null;
      expect(mark, `${name} mark`).not.toBeNull();
      expect((mark as HTMLElement).style.width).toBe("18px");
      expect((mark as HTMLElement).style.height).toBe("18px");
    }
    fireEvent.click(screen.getByRole("button", { name: "Use whole photo" }));
    await waitFor(() => expect(shadeEl(container)).toBeNull());
    expect(screen.queryByRole("button", { name: /corner/i })).toBeNull();
  });
});

describe("SG-436 X5 part three columns filled", () => {
  test("three-column grid, six options, chosen filled and aria-checked", async () => {
    stubFetch([]);
    renderPage();
    const group = await screen.findByRole("radiogroup", { name: "Part" });
    const grid = gridDiv(group);
    expect(grid.getAttribute("style") ?? "").toContain("repeat(3, minmax(0, 1fr))");
    const radios = within(group).getAllByRole("radio") as HTMLElement[];
    expect(radios).toHaveLength(6);
    pickPart("Jacket");
    const chosen = within(group).getByRole("radio", { name: "Jacket" }) as HTMLElement;
    expect(chosen).toHaveAttribute("aria-checked", "true");
    expect(chosen.style.backgroundColor).toContain("--primary");
    const other = within(group).getByRole("radio", { name: "Top" }) as HTMLElement;
    expect(other).toHaveAttribute("aria-checked", "false");
  });
});

describe("SG-436 X6 main colour swatches", () => {
  test("eight columns, sixteen 36px swatches with name and title, Not chosen then the name; ArrowRight chooses next", async () => {
    stubFetch([]);
    renderPage();
    const group = await screen.findByRole("radiogroup", { name: "Main colour" });
    const grid = gridDiv(group);
    expect(grid.getAttribute("style") ?? "").toContain("repeat(8, minmax(0, 1fr))");
    const radios = within(group).getAllByRole("radio") as HTMLElement[];
    expect(radios).toHaveLength(16);
    for (const r of radios) {
      expect(r.style.minHeight).toBe("36px");
      expect(r.style.minWidth).toBe("0");
      expect(r.getAttribute("title")).toBe(r.getAttribute("aria-label"));
      expect(r.getAttribute("aria-label")).toBeTruthy();
    }
    expect(screen.getByText(/Not chosen/)).toBeInTheDocument();
    pickMain("Black");
    const nameEl = await screen.findByText("Black");
    expect(nameEl.style.fontWeight).toBe("600");
    expect(screen.queryByText(/Not chosen/)).toBeNull();
    const black = within(group).getByRole("radio", { name: "Black" }) as HTMLElement;
    black.focus();
    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    expect(within(group).getByRole("radio", { name: "White" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("SG-436 X7 second colour", () => {
  test("closed with None and no radiogroup; Add opens sixteen, Remove keeps focus; Cream saves as colour2", async () => {
    const posts: Post[] = [];
    stubFetch(posts);
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    pickMain("Black");
    expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull();
    expect(screen.getByText("None")).toBeInTheDocument();
    const addBtn = screen.getByRole("button", { name: "Add" }) as HTMLButtonElement;
    expect(addBtn).toHaveAttribute("aria-expanded", "false");
    addBtn.focus();
    fireEvent.click(addBtn);
    const second = await screen.findByRole("radiogroup", { name: "Second colour" });
    expect(within(second).getAllByRole("radio")).toHaveLength(16);
    const removeBtn = screen.getByRole("button", { name: "Remove" });
    expect(removeBtn).toBe(addBtn);
    expect(removeBtn).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(removeBtn);
    fireEvent.click(within(second).getByRole("radio", { name: "Cream" }));
    expect(await screen.findByText("Cream")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(posts.length).toBe(1));
    expect(JSON.parse(String(posts[0].init?.body))).toMatchObject({ colour2: "cream" });
  });

  test("Remove closes, clears to None, and a save then sends no colour2", async () => {
    const posts: Post[] = [];
    stubFetch(posts);
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    pickMain("Black");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    const second = await screen.findByRole("radiogroup", { name: "Second colour" });
    fireEvent.click(within(second).getByRole("radio", { name: "Cream" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull());
    expect(screen.getByText("None")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add" })).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    await waitFor(() => expect(posts.length).toBe(1));
    expect(JSON.parse(String(posts[0].init?.body))).not.toHaveProperty("colour2");
  });
});

describe("SG-436 X8 label size and whose side by side", () => {
  test("both fields share a two-column grid", async () => {
    stubFetch([]);
    renderPage();
    const size = (await screen.findByLabelText(/Label size/i)) as HTMLInputElement;
    const whose = screen.getByLabelText(/Whose/i) as HTMLSelectElement;
    const grid = Array.from(document.querySelectorAll("div")).find((d) =>
      (d as HTMLElement).style.display === "grid" && (d as HTMLElement).contains(size) && (d as HTMLElement).contains(whose)
    ) as HTMLElement | undefined;
    expect(grid, "two-column grid holding both fields").toBeDefined();
    expect((grid as HTMLElement).getAttribute("style") ?? "").toContain("minmax(0, 1fr) minmax(0, 1fr)");
  });

  test("failed people line sits outside that grid", async () => {
    stubFetch([], { usersFail: true });
    renderPage();
    const size = await screen.findByLabelText(/Label size/i);
    const whose = screen.getByLabelText(/Whose/i);
    const line = await screen.findByText("Could not load people. The item will be saved as Unassigned.");
    const grid = Array.from(document.querySelectorAll("div")).find((d) =>
      (d as HTMLElement).style.display === "grid" && (d as HTMLElement).contains(size) && (d as HTMLElement).contains(whose)
    ) as HTMLElement;
    expect(grid.contains(line)).toBe(false);
  });
});

describe("SG-436 X9 save garment", () => {
  test("nothing chosen: disabled look and all-missing line", async () => {
    stubFetch([]);
    renderPage();
    const btn = (await screen.findByRole("button", { name: "Save garment" })) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.style.backgroundColor).toContain("--tile");
    expect(btn.style.cursor).toBe("not-allowed");
    expect(screen.getByText("Choose a photo, a part and a main colour to save.")).toBeInTheDocument();
  });

  test("photo only: part and main colour missing line", async () => {
    stubFetch([]);
    renderPage();
    await uploadOnePhoto();
    expect(await screen.findByText("Choose a part and a main colour to save.")).toBeInTheDocument();
    expect((screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("photo and part: main colour missing line", async () => {
    stubFetch([]);
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    expect(await screen.findByText("Choose a main colour to save.")).toBeInTheDocument();
  });

  test("part and colour without a photo: photo missing line", async () => {
    stubFetch([]);
    renderPage();
    await screen.findByRole("radiogroup", { name: "Part" });
    pickPart("Top");
    pickMain("Black");
    expect(await screen.findByText("Choose a photo to save.")).toBeInTheDocument();
  });

  test("ready: enabled look, 48px, no missing line", async () => {
    stubFetch([]);
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    pickMain("Black");
    const btn = (await screen.findByRole("button", { name: "Save garment" })) as HTMLButtonElement;
    await waitFor(() => expect(btn.disabled).toBe(false));
    expect(btn.style.backgroundColor).toContain("--primary");
    expect(btn.style.minHeight).toBe("48px");
    expect(btn.style.width).toBe("100%");
    expect(btn.style.fontWeight).toBe("600");
    expect(screen.queryByText(/to save\.$/)).toBeNull();
  });

  test("while held: disabled look, words stay Save garment, Saving… exactly once", async () => {
    let release!: (v: Response) => void;
    const held = new Promise<Response>((res) => {
      release = res;
    });
    const posts: Post[] = [];
    stubFetch(posts, { holdSave: () => held });
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    pickMain("Black");
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("Saving…")).toBeInTheDocument();
    expect(screen.getAllByText("Saving…")).toHaveLength(1);
    const btn = screen.getByRole("button", { name: "Save garment" }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    expect(btn.style.backgroundColor).toContain("--tile");
    release(okJson(garmentOk(), 201));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
  });
});

describe("SG-436 X10 add another resets", () => {
  test("everything empty, second colour closed, 3 to go", async () => {
    const posts: Post[] = [];
    stubFetch(posts);
    renderPage();
    await uploadOnePhoto();
    pickPart("Top");
    pickMain("Black");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    fireEvent.click(within(screen.getByRole("radiogroup", { name: "Second colour" })).getByRole("radio", { name: "Cream" }));
    fireEvent.click(screen.getByRole("button", { name: "Save garment" }));
    expect(await screen.findByText("Saved.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Add another" }));
    expect(await screen.findByText("3 to go")).toBeInTheDocument();
    expect(screen.queryByTestId("sg409-photo")).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: "Second colour" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add" })).toHaveAttribute("aria-expanded", "false");
    for (const r of within(screen.getByRole("radiogroup", { name: "Part" })).getAllByRole("radio")) {
      expect(r).toHaveAttribute("aria-checked", "false");
    }
    for (const r of within(screen.getByRole("radiogroup", { name: "Main colour" })).getAllByRole("radio")) {
      expect(r).toHaveAttribute("aria-checked", "false");
    }
    expect(screen.getByText("None")).toBeInTheDocument();
  });
});

describe("SG-436 X11 control: shared components without new props match BASE HTML", () => {
  test("CropBox without framed/extra gives the BASE HTML", () => {
    const onChange = vi.fn();
    const { container } = render(
      <CropBox src="http://example/photo.jpg" value={{ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }} onChange={onChange} />
    );
    fireEvent.load(screen.getByTestId("sg409-photo"));
    expect(container.innerHTML).toBe(
      `<div data-testid="sg409-cropbox" style="display: inline-block; max-width: 100%;"><div data-testid="sg426-photo-frame" style="position: relative; display: block; width: fit-content; max-width: 100%;"><img data-testid="sg409-photo" src="http://example/photo.jpg" alt="Uploaded clothing photo" draggable="false" style="display: block; max-width: 100%; height: auto;"><div tabindex="0" aria-label="Crop area" class="focus-ring" style="position: absolute; left: 25%; top: 25%; width: 50%; height: 50%; border: 2px solid hsl(var(--link)); border-radius: 0; box-sizing: border-box;"><button type="button" aria-label="Top left corner" class="sg409-crop-handle focus-ring" style="position: absolute; left: 0px; top: 0px; transform: translate(-50%, -50%); margin-left: 0px; background-color: hsl(var(--paper)); border: 2px solid hsl(var(--ink)); border-radius: 0; padding: 0px; cursor: pointer;"></button><button type="button" aria-label="Top right corner" class="sg409-crop-handle focus-ring" style="position: absolute; right: 0px; top: 0px; transform: translate(50%, -50%); background-color: hsl(var(--paper)); border: 2px solid hsl(var(--ink)); border-radius: 0; padding: 0px; cursor: pointer;"></button><button type="button" aria-label="Bottom left corner" class="sg409-crop-handle focus-ring" style="position: absolute; left: 0px; bottom: 0px; transform: translate(-50%, 50%); margin-left: 0px; background-color: hsl(var(--paper)); border: 2px solid hsl(var(--ink)); border-radius: 0; padding: 0px; cursor: pointer;"></button><button type="button" aria-label="Bottom right corner" class="sg409-crop-handle focus-ring" style="position: absolute; right: 0px; bottom: 0px; transform: translate(50%, 50%); background-color: hsl(var(--paper)); border: 2px solid hsl(var(--ink)); border-radius: 0; padding: 0px; cursor: pointer;"></button></div></div><div style="margin-top: 12px;"><button type="button" class="sg-paper-control focus-ring" style="padding: 4px 10px; border-radius: 0; border-style: solid; border-width: 1px; font-size: 13px; cursor: pointer; min-height: 44px;">Use whole photo</button></div></div>`
    );
  });

  test("ChoiceGroup without columns/swatchOnly gives the BASE HTML", () => {
    const { container } = render(
      <ChoiceGroup
        label="Group"
        options={[
          { value: "a", label: "A" },
          { value: "navy", label: "Navy", swatch: "navy" },
        ]}
        value="navy"
        onChange={() => {}}
      />
    );
    expect(container.innerHTML).toBe(
      `<div role="radiogroup" aria-label="Group"><div style="margin-bottom: 8px; font-size: 13px;">Group</div><div style="display: flex; flex-wrap: wrap; gap: 8px;"><button type="button" role="radio" aria-checked="false" tabindex="-1" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 400; display: inline-flex; align-items: center;">A</button><button type="button" role="radio" aria-checked="true" tabindex="0" class="sg-paper-control focus-ring" style="padding: 6px 12px; min-width: 44px; min-height: 44px; cursor: pointer; font-size: 13px; border-radius: 0; font-weight: 700; box-shadow: inset 0 0 0 2px hsl(var(--link)); display: inline-flex; align-items: center;"><span aria-hidden="true" style="width: 16px; height: 16px; background-color: rgb(31, 42, 68); border: 1px solid hsl(var(--ink)); display: inline-block; margin-right: 6px; flex-shrink: 0;"></span>Navy</button></div></div>`
    );
  });
});

describe("SG-437 X12 photo tile above its sentence and buttons", () => {
  test("tile holds only the photo frame, outer display empty, wrapper has no margin-top", async () => {
    stubFetch([]);
    renderPage();
    await uploadOnePhoto();
    const tile = await screen.findByTestId("sg436-photo-tile");
    expect(tile).toBeInTheDocument();
    expect(tile.childElementCount).toBe(1);
    const frame = within(tile).getByTestId("sg426-photo-frame");
    expect(frame).toBeInTheDocument();
    expect(within(tile).queryByText(SENTENCE)).toBeNull();
    expect(within(tile).queryByRole("button", { name: "Add crop" })).toBeNull();
    expect(within(tile).queryByText("Choose another photo")).toBeNull();
    expect(tile.style.width).toBe("100%");
    expect(tile.style.backgroundColor).toContain("--tile");
    expect(tile.style.display).toBe("flex");
    expect(tile.style.justifyContent).toBe("center");
    expect(tile.style.alignItems).toBe("flex-start");
    const outer = screen.getByTestId("sg409-cropbox") as HTMLElement;
    expect(outer.style.display).toBe("");
    const wrapper = outer.parentElement as HTMLElement;
    expect(wrapper.style.marginTop).toBe("");
  });
});

describe("SG-437 X13 a photo chosen after a broken one is not lost", () => {
  test("clicking Choose another photo keeps the same input and the error; a change on it uploads again", async () => {
    stubFetch([]);
    renderPage();
    const img = await uploadOnePhoto();
    fireEvent.error(img);
    expect(await screen.findByText("This photo could not be shown. Choose another.")).toBeInTheDocument();
    const input = (await screen.findByLabelText("Choose another photo")) as HTMLInputElement;
    const uploadCount = () =>
      vi
        .mocked(fetch)
        .mock.calls.filter(([url, init]) => String(url).includes("/v1/evidence") && (init as RequestInit | undefined)?.method === "POST")
        .length;
    expect(uploadCount()).toBe(1);
    fireEvent.click(screen.getByText("Choose another photo"));
    expect(document.contains(input)).toBe(true);
    expect(screen.getByLabelText("Choose another photo")).toBe(input);
    expect(screen.getByText("This photo could not be shown. Choose another.")).toBeInTheDocument();
    fireEvent.change(input, { target: { files: [new File(["bytes2"], "p2.jpg", { type: "image/jpeg" })] } });
    await waitFor(() => expect(uploadCount()).toBe(2));
    expect(await screen.findByTestId("sg409-photo")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("This photo could not be shown. Choose another.")).toBeNull());
  });
});

import { useState } from "react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ChoiceGroup } from "./ChoiceGroup";
import { paletteFill } from "./palette";

type Opt = { value: string | null; label: string; swatch?: string };

function Harness({
  options,
  initial,
  onChangeSpy,
}: {
  options: Opt[];
  initial: string | null;
  onChangeSpy?: (v: string | null) => void;
}) {
  const [value, setValue] = useState<string | null>(initial);
  return (
    <ChoiceGroup
      label="Group"
      options={options}
      value={value}
      onChange={(v) => {
        onChangeSpy?.(v);
        setValue(v);
      }}
    />
  );
}

const ABC: Opt[] = [
  { value: "a", label: "A" },
  { value: "b", label: "B" },
  { value: "c", label: "C" },
];

function radios() {
  return screen.getAllByRole("radio") as HTMLElement[];
}
function byLabel(label: string) {
  return radios().find((r) => r.textContent?.trim() === label) as HTMLElement;
}
function tabStops() {
  return radios().filter((r) => r.tabIndex === 0);
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-418 ChoiceGroup T1 roving tabIndex", () => {
  test("none checked: first is 0, others -1; after selecting B, B is 0", () => {
    render(<Harness options={ABC} initial={null} />);
    expect(byLabel("A").tabIndex).toBe(0);
    expect(byLabel("B").tabIndex).toBe(-1);
    expect(byLabel("C").tabIndex).toBe(-1);
    expect(tabStops()).toHaveLength(1);
    fireEvent.click(byLabel("B"));
    expect(byLabel("B")).toHaveAttribute("aria-checked", "true");
    expect(byLabel("B").tabIndex).toBe(0);
    expect(byLabel("A").tabIndex).toBe(-1);
    expect(byLabel("C").tabIndex).toBe(-1);
    expect(tabStops()).toHaveLength(1);
  });
});

describe("SG-418 ChoiceGroup T2 arrow/Home/End keys", () => {
  test("arrows move focus and select with wrap; Home/End jump", () => {
    const spy = vi.fn<(v: string | null) => void>();
    render(<Harness options={ABC} initial={null} onChangeSpy={spy} />);
    fireEvent.click(byLabel("B"));
    spy.mockClear();
    byLabel("B").focus();
    expect(document.activeElement).toBe(byLabel("B"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    expect(byLabel("C")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("C"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowRight" });
    expect(byLabel("A")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("A"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowLeft" });
    expect(byLabel("C")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("C"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowDown" });
    expect(byLabel("A")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("A"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "ArrowUp" });
    expect(byLabel("C")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("C"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "Home" });
    expect(byLabel("A")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("A"));

    fireEvent.keyDown(document.activeElement as HTMLElement, { key: "End" });
    expect(byLabel("C")).toHaveAttribute("aria-checked", "true");
    expect(document.activeElement).toBe(byLabel("C"));

    expect(spy.mock.calls.map((c) => c[0])).toEqual(["c", "a", "c", "a", "c", "a", "c"]);
  });
});

describe("SG-418 ChoiceGroup T3 Space/Enter select focused", () => {
  test("Space selects focused when none checked; Enter selects programmatically focused", () => {
    const spy = vi.fn<(v: string | null) => void>();
    render(<Harness options={ABC} initial={null} onChangeSpy={spy} />);
    byLabel("A").focus();
    fireEvent.keyDown(byLabel("A"), { key: " " });
    expect(byLabel("A")).toHaveAttribute("aria-checked", "true");
    expect(spy).toHaveBeenCalledWith("a");

    byLabel("B").focus();
    expect(byLabel("B")).toHaveAttribute("aria-checked", "false");
    fireEvent.keyDown(byLabel("B"), { key: "Enter" });
    expect(byLabel("B")).toHaveAttribute("aria-checked", "true");
    expect(spy).toHaveBeenCalledWith("b");
  });
});

describe("SG-418 ChoiceGroup T4 null option", () => {
  test("None first is checked when value is null; choosing it by key fires onChange(null)", () => {
    const spy = vi.fn<(v: string | null) => void>();
    const opts: Opt[] = [
      { value: null, label: "None" },
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ];
    const { unmount } = render(<Harness options={opts} initial={null} onChangeSpy={spy} />);
    expect(byLabel("None")).toHaveAttribute("aria-checked", "true");
    unmount();
    spy.mockClear();
    render(<Harness options={opts} initial="a" onChangeSpy={spy} />);
    byLabel("A").focus();
    fireEvent.keyDown(byLabel("A"), { key: "ArrowLeft" });
    expect(byLabel("None")).toHaveAttribute("aria-checked", "true");
    expect(spy.mock.calls.map((c) => c[0])).toEqual([null]);
  });
});

describe("SG-418 ChoiceGroup T5 swatch beside label (I109)", () => {
  test("swatch span carries fill; button background is not the fill; text is label; selected uses boxShadow not outline", () => {
    const slug = "navy";
    const opts: Opt[] = [{ value: slug, label: "Navy", swatch: slug }];
    render(
      <>
        <span data-testid="control" style={{ backgroundColor: paletteFill(slug) }} />
        <Harness options={opts} initial={slug} />
      </>
    );
    const control = screen.getByTestId("control") as HTMLElement;
    const expected = control.style.backgroundColor;
    expect(expected).not.toBe("");
    const btn = byLabel("Navy");
    const span = btn.querySelector('span[aria-hidden="true"]') as HTMLElement | null;
    expect(span).not.toBeNull();
    expect((span as HTMLElement).style.backgroundColor).toBe(expected);
    expect(btn.style.backgroundColor).not.toBe(expected);
    expect(btn.textContent?.trim()).toBe("Navy");
    expect(btn.style.boxShadow).not.toBe("");
    expect(btn.style.boxShadow).toContain("inset");
    expect(btn.style.outline).toBe("");
  });
});

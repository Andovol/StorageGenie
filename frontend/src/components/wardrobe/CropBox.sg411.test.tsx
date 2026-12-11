import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CropBox, type Crop } from "./CropBox";

// jsdom has no PointerEvent and no setPointerCapture: install the smallest
// stubs here (never in test-setup.ts). The component itself guards every
// setPointerCapture call, so these are belt and braces for pointer dispatch.
if (typeof Element !== "undefined" && !("setPointerCapture" in Element.prototype)) {
  (Element.prototype as unknown as Record<string, unknown>).setPointerCapture = () => {};
  (Element.prototype as unknown as Record<string, unknown>).releasePointerCapture = () => {};
}
if (typeof window !== "undefined" && !("PointerEvent" in window)) {
  // A plain `Event` alias would drop clientX/clientY from the init, so stub
  // with a MouseEvent subclass that keeps them (and pointerId).
  (window as unknown as Record<string, unknown>).PointerEvent = class extends MouseEvent {
    pointerId: number;
    constructor(type: string, init?: MouseEventInit & { pointerId?: number }) {
      super(type, init);
      this.pointerId = init?.pointerId ?? 0;
    }
  };
}

let liveRect = { left: 10, top: 20, width: 400, height: 300 };

function rectDom(): DOMRect {
  return {
    left: liveRect.left,
    top: liveRect.top,
    width: liveRect.width,
    height: liveRect.height,
    right: liveRect.left + liveRect.width,
    bottom: liveRect.top + liveRect.height,
    x: liveRect.left,
    y: liveRect.top,
    toJSON: () => ({}),
  } as unknown as DOMRect;
}

function attachRect(img: HTMLElement) {
  (img as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = vi.fn(
    () => rectDom()
  );
}

function renderStatic(initial: Crop | null) {
  const onChange = vi.fn();
  render(<CropBox src="http://example/photo.jpg" value={initial} onChange={onChange} />);
  const img = screen.getByTestId("sg409-photo");
  attachRect(img);
  fireEvent.load(img);
  return { onChange, img };
}

function renderStateful(initial: Crop | null) {
  const onChange = vi.fn();
  function Harness() {
    const [value, setValue] = useState<Crop | null>(initial);
    return (
      <CropBox
        src="http://example/photo.jpg"
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  render(<Harness />);
  const img = screen.getByTestId("sg409-photo");
  attachRect(img);
  fireEvent.load(img);
  return { onChange };
}

function checkInvariant(calls: unknown[][]) {
  expect(calls.length).toBeGreaterThan(0);
  for (const [v] of calls) {
    const c = v as Crop;
    expect(c.x).toBeGreaterThanOrEqual(0);
    expect(c.y).toBeGreaterThanOrEqual(0);
    expect(c.w).toBeGreaterThanOrEqual(0.05 - 1e-9);
    expect(c.h).toBeGreaterThanOrEqual(0.05 - 1e-9);
    expect(c.x + c.w).toBeLessThanOrEqual(1 + 1e-9);
    expect(c.y + c.h).toBeLessThanOrEqual(1 + 1e-9);
  }
}

beforeEach(() => {
  liveRect = { left: 10, top: 20, width: 400, height: 300 };
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-411 T11 draw at the right and bottom edges moves the origin back", () => {
  test("tiny drag from x=0.98 gives x=0.95 w=0.05; same at the bottom", () => {
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 10 + 0.98 * 400, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 10 + 0.98 * 400 + 2, clientY: 96, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    checkInvariant(onChange.mock.calls);
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(last.x).toBeCloseTo(0.95, 9);
    expect(last.w).toBeCloseTo(0.05, 9);
    onChange.mockClear();
    fireEvent.pointerDown(img, { clientX: 110, clientY: 20 + 0.98 * 300, pointerId: 2 });
    fireEvent.pointerMove(img, { clientX: 111, clientY: 20 + 0.98 * 300 + 2, pointerId: 2 });
    fireEvent.pointerUp(img, { pointerId: 2 });
    checkInvariant(onChange.mock.calls);
    const last2 = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(last2.y).toBeCloseTo(0.95, 9);
    expect(last2.h).toBeCloseTo(0.05, 9);
  });
});

describe("SG-411 T12 drag past both far edges clamps to 1", () => {
  test("x+w and y+h equal 1 within 1e-9, w and h at least 0.05", () => {
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 402, clientY: 314, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 500, clientY: 400, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    checkInvariant(onChange.mock.calls);
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(Math.abs(last.x + last.w - 1)).toBeLessThan(1e-9);
    expect(Math.abs(last.y + last.h - 1)).toBeLessThan(1e-9);
    expect(last.w).toBeGreaterThanOrEqual(0.05 - 1e-9);
    expect(last.h).toBeGreaterThanOrEqual(0.05 - 1e-9);
  });
});

describe("SG-411 T13 resize from the corners keeps the fixed edges", () => {
  test("top-left past the far corner; bottom-right to the origin", () => {
    const start = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 };
    const first = renderStatic(start);
    const tl = screen.getByRole("button", { name: /top.*left/i });
    fireEvent.pointerDown(tl, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(first.img, { clientX: 500, clientY: 400, pointerId: 1 });
    fireEvent.pointerUp(first.img, { pointerId: 1 });
    checkInvariant(first.onChange.mock.calls);
    const last = first.onChange.mock.calls[first.onChange.mock.calls.length - 1][0] as Crop;
    expect(Math.abs(last.w - 0.05)).toBeLessThan(1e-9);
    expect(Math.abs(last.h - 0.05)).toBeLessThan(1e-9);
    expect(Math.abs(last.x + last.w - 0.75)).toBeLessThan(1e-9);
    expect(Math.abs(last.y + last.h - 0.75)).toBeLessThan(1e-9);
  });
  test("bottom-right to the origin keeps x and y", () => {
    document.body.innerHTML = "";
    const start = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 };
    const second = renderStatic(start);
    const br = screen.getByRole("button", { name: /bottom.*right/i });
    fireEvent.pointerDown(br, { clientX: 310, clientY: 245, pointerId: 2 });
    fireEvent.pointerMove(second.img, { clientX: 0, clientY: 0, pointerId: 2 });
    fireEvent.pointerUp(second.img, { pointerId: 2 });
    checkInvariant(second.onChange.mock.calls);
    const last = second.onChange.mock.calls[second.onChange.mock.calls.length - 1][0] as Crop;
    expect(Math.abs(last.w - 0.05)).toBeLessThan(1e-9);
    expect(Math.abs(last.h - 0.05)).toBeLessThan(1e-9);
    expect(last.x).toBeCloseTo(0.25, 9);
    expect(last.y).toBeCloseTo(0.25, 9);
  });
});

describe("SG-411 T14 keyboard at the edges never leaves the picture", () => {
  test("area and handle arrows hold the invariant", () => {
    const { onChange } = renderStateful({ x: 0.95, y: 0.95, w: 0.05, h: 0.05 });
    const area = screen.getByLabelText("Crop area");
    fireEvent.keyDown(area, { key: "ArrowRight" });
    fireEvent.keyDown(area, { key: "ArrowDown", shiftKey: true });
    const tl = screen.getByRole("button", { name: /top.*left/i });
    for (let i = 0; i < 10; i++) fireEvent.keyDown(tl, { key: "ArrowLeft", shiftKey: true });
    for (let i = 0; i < 10; i++) fireEvent.keyDown(tl, { key: "ArrowUp", shiftKey: true });
    const br = screen.getByRole("button", { name: /bottom.*right/i });
    for (let i = 0; i < 10; i++) fireEvent.keyDown(br, { key: "ArrowLeft" });
    checkInvariant(onChange.mock.calls);
  });
});

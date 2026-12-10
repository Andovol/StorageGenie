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

beforeEach(() => {
  liveRect = { left: 10, top: 20, width: 400, height: 300 };
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-409 T7 drawing converts client pixels with the live rect", () => {
  test("down (110,95) to (310,245) on a 400x300 rect gives {0.25,0.25,0.5,0.5}", () => {
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 310, clientY: 245, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
  });
});

describe("SG-409 T8 clamping keeps every value inside the picture", () => {
  test("edge drag ends at x+w and y+h equal to 1; tiny drag gives 0.05; nothing out of range", () => {
    const { onChange, img } = renderStatic(null);
    const checkCalls = (calls: unknown[][]) => {
      expect(calls.length).toBeGreaterThan(0);
      for (const [v] of calls) {
        const c = v as Crop;
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.w).toBeGreaterThanOrEqual(0.05);
        expect(c.h).toBeGreaterThanOrEqual(0.05);
        expect(c.x + c.w).toBeLessThanOrEqual(1 + 1e-9);
        expect(c.y + c.h).toBeLessThanOrEqual(1 + 1e-9);
      }
    };
    // Past the right/bottom edge from (110,95).
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 2000, clientY: 2000, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    checkCalls(onChange.mock.calls);
    const edge = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(Math.abs(edge.x + edge.w - 1)).toBeLessThan(1e-9);
    expect(Math.abs(edge.y + edge.h - 1)).toBeLessThan(1e-9);
    // A start whose fraction does not terminate (y: 100/300).
    onChange.mockClear();
    fireEvent.pointerDown(img, { clientX: 110, clientY: 120, pointerId: 2 });
    fireEvent.pointerMove(img, { clientX: 2000, clientY: 2000, pointerId: 2 });
    fireEvent.pointerUp(img, { pointerId: 2 });
    checkCalls(onChange.mock.calls);
    const edge2 = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(edge2.y).toBe(0.3333);
    expect(Math.abs(edge2.y + edge2.h - 1)).toBeLessThan(1e-9);
    // A tiny drag still gives the minimum size.
    onChange.mockClear();
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 3 });
    fireEvent.pointerMove(img, { clientX: 111, clientY: 96, pointerId: 3 });
    fireEvent.pointerUp(img, { pointerId: 3 });
    checkCalls(onChange.mock.calls);
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ w: 0.05, h: 0.05 }));
  });
});

describe("SG-409 T9 move shifts the rectangle; the bottom-right handle resizes it", () => {
  test("drag inside by (+40,+30)px moves; dragging the handle grows", () => {
    const start = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 };
    const { onChange, img } = renderStatic(start);
    const area = screen.getByLabelText("Crop area");
    fireEvent.pointerDown(area, { clientX: 170, clientY: 140, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 210, clientY: 170, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.35, y: 0.35, w: 0.5, h: 0.5 });
    onChange.mockClear();
    const br = screen.getByRole("button", { name: /bottom.*right/i });
    fireEvent.pointerDown(br, { clientX: 310, clientY: 245, pointerId: 2 });
    fireEvent.pointerMove(img, { clientX: 350, clientY: 275, pointerId: 2 });
    fireEvent.pointerUp(img, { pointerId: 2 });
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25, w: 0.6, h: 0.6 });
  });
});

describe("SG-409 T10 the rect is read live at every move, never cached", () => {
  test("changing the mocked rect between down and move changes the result", () => {
    liveRect = { left: 10, top: 20, width: 400, height: 300 };
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    // The window resizes mid-drag: the end uses the new rect.
    liveRect = { left: 10, top: 20, width: 800, height: 600 };
    fireEvent.pointerMove(img, { clientX: 610, clientY: 470, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    // A rect cached at pointer down would give end 1.5 -> clamped w = h = 0.75.
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
  });
  test("the same drag on the 800x600 rect from the start gives the same fractions", () => {
    liveRect = { left: 10, top: 20, width: 800, height: 600 };
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 210, clientY: 170, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 610, clientY: 470, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
  });
});

describe("SG-409 T11 keyboard: real buttons and arrow keys", () => {
  test("Add crop, move the area, move a corner, back to the whole photo", () => {
    const { onChange } = renderStateful(null);
    fireEvent.click(screen.getByRole("button", { name: "Add crop" }));
    expect(onChange).toHaveBeenLastCalledWith({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
    const area = screen.getByLabelText("Crop area");
    fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ x: 0.11 }));
    fireEvent.keyDown(area, { key: "ArrowDown", shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ y: 0.2 }));
    const handles = screen.getAllByRole("button", { name: /corner/i });
    expect(handles).toHaveLength(4);
    const before = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    const right = before.x + before.w;
    const topLeft = screen.getByRole("button", { name: /top.*left/i });
    fireEvent.keyDown(topLeft, { key: "ArrowLeft" });
    const moved = onChange.mock.calls[onChange.mock.calls.length - 1][0] as Crop;
    expect(moved.x).toBeLessThan(before.x);
    expect(moved.w).toBeGreaterThan(before.w);
    expect(Math.abs(moved.x + moved.w - right)).toBeLessThan(1e-9);
    fireEvent.click(screen.getByRole("button", { name: "Use whole photo" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe("SG-409 T12 no drag before the picture loads", () => {
  test("pointer events before load produce no onChange", () => {
    const onChange = vi.fn();
    render(<CropBox src="http://example/photo.jpg" value={null} onChange={onChange} />);
    const img = screen.getByTestId("sg409-photo");
    attachRect(img);
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 310, clientY: 245, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("SG-409 T13 pointercancel ends the drag", () => {
  test("a move after cancel produces no onChange", () => {
    const { onChange, img } = renderStatic(null);
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 200, clientY: 160, pointerId: 1 });
    const count = onChange.mock.calls.length;
    expect(count).toBeGreaterThan(0);
    fireEvent.pointerCancel(img, { pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 300, clientY: 240, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange.mock.calls.length).toBe(count);
  });
});

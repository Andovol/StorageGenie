import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CropBox, type Crop } from "./CropBox";

// Pointer stubs and rect mock copied from CropBox.sg409.test.tsx:10-60.
if (typeof Element !== "undefined" && !("setPointerCapture" in Element.prototype)) {
  (Element.prototype as unknown as Record<string, unknown>).setPointerCapture = () => {};
  (Element.prototype as unknown as Record<string, unknown>).releasePointerCapture = () => {};
}
if (typeof window !== "undefined" && !("PointerEvent" in window)) {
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

function renderStatic(initial: Crop | null, disabled = false) {
  const onChange = vi.fn();
  render(
    <CropBox src="http://example/photo.jpg" value={initial} onChange={onChange} disabled={disabled} />
  );
  const img = screen.getByTestId("sg409-photo");
  attachRect(img);
  fireEvent.load(img);
  return { onChange, img };
}

beforeEach(() => {
  liveRect = { left: 10, top: 20, width: 400, height: 300 };
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("SG-426 T1 frame is exactly the photo", () => {
  test("frame holds photo and Crop area, not the button; nearest positioned ancestor is the frame", () => {
    renderStatic({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
    const frame = screen.queryByTestId("sg426-photo-frame");
    expect(frame).not.toBeNull();
    const img = screen.getByTestId("sg409-photo");
    const area = screen.getByLabelText("Crop area");
    const button = screen.getByRole("button", { name: "Use whole photo" });
    const outer = screen.getByTestId("sg409-cropbox");
    expect(frame!.contains(img)).toBe(true);
    expect(frame!.contains(area)).toBe(true);
    expect(frame!.contains(button)).toBe(false);
    expect(outer.contains(button)).toBe(true);
    expect((frame as HTMLElement).style.position).toBe("relative");
    expect((frame as HTMLElement).style.display).toBe("block");
    expect((frame as HTMLElement).style.width).toBe("fit-content");
    expect((frame as HTMLElement).style.maxWidth).toBe("100%");
    let node: HTMLElement | null = area.parentElement;
    let nearest: HTMLElement | null = null;
    while (node) {
      if (node.style.position) {
        nearest = node;
        break;
      }
      node = node.parentElement;
    }
    expect(nearest).toBe(frame);
  });
});

describe("SG-426 T2 handles centred on their corners", () => {
  test("each transform matches its corner anchor", () => {
    renderStatic({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
    const tl = screen.getByLabelText("Top left corner") as HTMLElement;
    const tr = screen.getByLabelText("Top right corner") as HTMLElement;
    const bl = screen.getByLabelText("Bottom left corner") as HTMLElement;
    const br = screen.getByLabelText("Bottom right corner") as HTMLElement;
    expect(tl.style.transform).toBe("translate(-50%, -50%)");
    expect(tr.style.transform).toBe("translate(50%, -50%)");
    expect(bl.style.transform).toBe("translate(-50%, 50%)");
    expect(br.style.transform).toBe("translate(50%, 50%)");
    expect(tl.style.left).toBe("0px");
    expect(tl.style.top).toBe("0px");
    expect(tr.style.right).toBe("0px");
    expect(tr.style.top).toBe("0px");
    expect(bl.style.left).toBe("0px");
    expect(bl.style.bottom).toBe("0px");
    expect(br.style.right).toBe("0px");
    expect(br.style.bottom).toBe("0px");
  });
});

describe("SG-426 T3 disabled blocks gestures, keys and buttons", () => {
  test("with a crop: no press/move/key changes anything; buttons and handles disabled", () => {
    const { onChange, img } = renderStatic({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, true);
    const area = screen.getByLabelText("Crop area");
    const handle = screen.getByLabelText("Bottom right corner");
    expect(screen.getByRole("button", { name: "Use whole photo" })).toBeDisabled();
    for (const h of screen.getAllByRole("button", { name: /corner/i })) expect(h).toBeDisabled();
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 310, clientY: 245, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    fireEvent.pointerDown(area, { clientX: 170, clientY: 140, pointerId: 2 });
    fireEvent.pointerMove(img, { clientX: 210, clientY: 170, pointerId: 2 });
    fireEvent.pointerUp(img, { pointerId: 2 });
    fireEvent.pointerDown(handle, { clientX: 310, clientY: 245, pointerId: 3 });
    fireEvent.pointerMove(img, { clientX: 350, clientY: 275, pointerId: 3 });
    fireEvent.pointerUp(img, { pointerId: 3 });
    fireEvent.keyDown(area, { key: "ArrowRight" });
    fireEvent.keyDown(handle, { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });

  test("without a crop: Add crop button disabled", () => {
    renderStatic(null, true);
    expect(screen.getByRole("button", { name: "Add crop" })).toBeDisabled();
  });

  test("a drag started before disabled turns true changes nothing after it", () => {
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState<Crop | null>(null);
      const [disabled, setDisabled] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setDisabled(true)}>
            Lock crop
          </button>
          <CropBox
            src="http://example/photo.jpg"
            value={value}
            disabled={disabled}
            onChange={(next) => {
              onChange(next);
              setValue(next);
            }}
          />
        </>
      );
    }
    render(<Harness />);
    const img = screen.getByTestId("sg409-photo");
    attachRect(img);
    fireEvent.load(img);
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 210, clientY: 170, pointerId: 1 });
    const count = onChange.mock.calls.length;
    expect(count).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: "Lock crop" }));
    fireEvent.pointerMove(img, { clientX: 310, clientY: 245, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange.mock.calls.length).toBe(count);
  });
});

describe("SG-426 T4 control: same gestures without disabled do call onChange", () => {
  test("photo drag, area key and handle key all call onChange", () => {
    const { onChange, img } = renderStatic({ x: 0.25, y: 0.25, w: 0.5, h: 0.5 });
    fireEvent.pointerDown(img, { clientX: 110, clientY: 95, pointerId: 1 });
    fireEvent.pointerMove(img, { clientX: 310, clientY: 245, pointerId: 1 });
    fireEvent.pointerUp(img, { pointerId: 1 });
    expect(onChange).toHaveBeenCalled();
    onChange.mockClear();
    const area = screen.getByLabelText("Crop area");
    fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ x: 0.26 }));
    onChange.mockClear();
    const handle = screen.getByLabelText("Bottom right corner");
    fireEvent.pointerDown(handle, { clientX: 310, clientY: 245, pointerId: 2 });
    fireEvent.pointerMove(img, { clientX: 350, clientY: 275, pointerId: 2 });
    fireEvent.pointerUp(img, { pointerId: 2 });
    expect(onChange).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Use whole photo" })).not.toBeDisabled();
  });
});

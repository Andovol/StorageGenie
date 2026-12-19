/**
 * SG-422 G6: garmentChanges(initial, form) -> GarmentPatchBody, as a table.
 * This file fails before the change on its import (garmentChanges.ts does
 * not exist yet); that import failure is the only pre-change failure here.
 */
import { describe, expect, test } from "vitest";
import { garmentChanges, type GarmentFormValues } from "./garmentChanges";
import type { WardrobeGarment } from "../../api/client";

const CROP = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 };
const NEW_CROP = { x: 0.1, y: 0.1, w: 0.8, h: 0.8 };

const INITIAL: WardrobeGarment = {
  id: "A",
  display_name: "Rain coat",
  part: "jacket",
  colour: "navy",
  colour2: "white",
  size: "M",
  wearer_id: "u2",
  photo: { evidence_id: "evA", crop: CROP },
  version: 3,
};

function form(over: Partial<GarmentFormValues> = {}): GarmentFormValues {
  return {
    part: "jacket",
    colour: "navy",
    colour2: "white",
    size: "M",
    wearer_id: "u2",
    display_name: "Rain coat",
    evidence_id: "evA",
    crop: CROP,
    ...over,
  };
}

describe("SG-422 garmentChanges", () => {
  test("unchanged form sends an empty body", () => {
    expect(garmentChanges(INITIAL, form())).toEqual({});
  });

  test("name changed sends the trimmed value; surrounding spaces alone change nothing", () => {
    expect(garmentChanges(INITIAL, form({ display_name: "Parka" }))).toEqual({ display_name: "Parka" });
    expect(garmentChanges(INITIAL, form({ display_name: "  Parka  " }))).toEqual({ display_name: "Parka" });
    expect(garmentChanges(INITIAL, form({ display_name: "  Rain coat  " }))).toEqual({});
  });

  test("name cleared sends null; stored null counts as empty", () => {
    expect(garmentChanges(INITIAL, form({ display_name: "" }))).toEqual({ display_name: null });
    expect(garmentChanges(INITIAL, form({ display_name: "   " }))).toEqual({ display_name: null });
    const unnamed: WardrobeGarment = { ...INITIAL, display_name: null };
    expect(garmentChanges(unnamed, form({ display_name: "" }))).toEqual({
      // garmentChanges compares against the nameless initial, but the rest of
      // `form()` matches INITIAL, so only an empty name stays empty here.
    });
    expect(garmentChanges(unnamed, form({ display_name: "Coat" }))).toEqual({ display_name: "Coat" });
  });

  test("size changed sends trimmed; cleared sends null; stored null counts as empty", () => {
    expect(garmentChanges(INITIAL, form({ size: " L " }))).toEqual({ size: "L" });
    expect(garmentChanges(INITIAL, form({ size: "" }))).toEqual({ size: null });
    expect(garmentChanges(INITIAL, form({ size: " M " }))).toEqual({});
    const unsized: WardrobeGarment = { ...INITIAL, size: null };
    expect(garmentChanges(unsized, form({ size: "" }))).toEqual({});
    expect(garmentChanges(unsized, form({ size: "S" }))).toEqual({ size: "S" });
  });

  test("part and main colour send only when changed and non-null", () => {
    expect(garmentChanges(INITIAL, form({ part: "top" }))).toEqual({ part: "top" });
    expect(garmentChanges(INITIAL, form({ colour: "black" }))).toEqual({ colour: "black" });
    expect(garmentChanges(INITIAL, form({ part: null, colour: null }))).toEqual({});
    const noColour: WardrobeGarment = { ...INITIAL, colour: null };
    expect(garmentChanges(noColour, form({ colour: null }))).toEqual({});
    expect(garmentChanges(noColour, form({ colour: "navy" }))).toEqual({ colour: "navy" });
    const offPalette: WardrobeGarment = { ...INITIAL, colour: "teal" };
    expect(garmentChanges(offPalette, form({ colour: "teal" }))).toEqual({});
  });

  test("second colour changed sends the value; None sends null", () => {
    expect(garmentChanges(INITIAL, form({ colour2: "black" }))).toEqual({ colour2: "black" });
    expect(garmentChanges(INITIAL, form({ colour2: null }))).toEqual({ colour2: null });
    const plain: WardrobeGarment = { ...INITIAL, colour2: null };
    expect(garmentChanges(plain, form({ colour2: null }))).toEqual({});
    expect(garmentChanges(plain, form({ colour2: "white" }))).toEqual({ colour2: "white" });
  });

  test("wearer changed sends the id; Unassigned sends null", () => {
    expect(garmentChanges(INITIAL, form({ wearer_id: "u1" }))).toEqual({ wearer_id: "u1" });
    expect(garmentChanges(INITIAL, form({ wearer_id: "" }))).toEqual({ wearer_id: null });
    expect(garmentChanges(INITIAL, form({ wearer_id: null }))).toEqual({ wearer_id: null });
    const unassigned: WardrobeGarment = { ...INITIAL, wearer_id: null };
    expect(garmentChanges(unassigned, form({ wearer_id: "" }))).toEqual({});
    expect(garmentChanges(unassigned, form({ wearer_id: "u1" }))).toEqual({ wearer_id: "u1" });
  });

  test("crop with the same photo: set, cleared, equal-within-1e-9, different by 0.0001", () => {
    expect(garmentChanges(INITIAL, form({ crop: null }))).toEqual({ crop: null });
    expect(garmentChanges(INITIAL, form({ crop: NEW_CROP }))).toEqual({ crop: NEW_CROP });
    expect(garmentChanges(INITIAL, form({ crop: { ...CROP, x: CROP.x + 1e-10 } }))).toEqual({});
    expect(garmentChanges(INITIAL, form({ crop: { ...CROP, x: CROP.x + 0.0001 } }))).toEqual({
      crop: { ...CROP, x: CROP.x + 0.0001 },
    });
    expect(garmentChanges(INITIAL, form({ crop: { ...CROP, h: CROP.h - 0.0001 } }))).toEqual({
      crop: { ...CROP, h: CROP.h - 0.0001 },
    });
    const whole: WardrobeGarment = { ...INITIAL, photo: { evidence_id: "evA", crop: null } };
    expect(garmentChanges(whole, form({ crop: null }))).toEqual({});
    expect(garmentChanges(whole, form({ crop: NEW_CROP }))).toEqual({ crop: NEW_CROP });
  });

  test("new photo: evidence_id only, plus crop only when set", () => {
    expect(garmentChanges(INITIAL, form({ evidence_id: "ev-9", crop: null }))).toEqual({
      evidence_id: "ev-9",
    });
    expect(garmentChanges(INITIAL, form({ evidence_id: "ev-9", crop: NEW_CROP }))).toEqual({
      evidence_id: "ev-9",
      crop: NEW_CROP,
    });
    const noPhoto: WardrobeGarment = { ...INITIAL, photo: null };
    expect(garmentChanges(noPhoto, form({ evidence_id: "ev-9", crop: null }))).toEqual({
      evidence_id: "ev-9",
    });
    expect(garmentChanges(noPhoto, form({ evidence_id: "ev-9", crop: NEW_CROP }))).toEqual({
      evidence_id: "ev-9",
      crop: NEW_CROP,
    });
  });

  test("no photo at all never sends a crop", () => {
    const noPhoto: WardrobeGarment = { ...INITIAL, photo: null };
    expect(garmentChanges(noPhoto, form({ evidence_id: null, crop: NEW_CROP }))).toEqual({});
    expect(garmentChanges(INITIAL, form({ evidence_id: null, crop: null }))).toEqual({});
  });

  test("a combined edit sends exactly the changed keys", () => {
    expect(
      garmentChanges(
        INITIAL,
        form({ display_name: "", size: "", colour2: null, wearer_id: "", crop: null })
      )
    ).toEqual({ display_name: null, size: null, colour2: null, wearer_id: null, crop: null });
  });
});

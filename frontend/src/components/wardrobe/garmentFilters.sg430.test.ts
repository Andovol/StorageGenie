/**
 * SG-430 G7: pure client-side garment filtering + counts (G1).
 * Server rule is backend/app/services/wardrobe.py:496-517 (_matches_filters):
 * part equal; colour matches main OR second; wearer "unassigned" = no wearer,
 * otherwise wearer_id equal. A null filter passes everything.
 */
import { describe, expect, test } from "vitest";
import {
  colourCount,
  coloursOf,
  countMatching,
  matches,
  partCount,
} from "./garmentFilters";

const rain = { id: "g1", part: "jacket", colour: "navy", colour2: "white", wearer_id: "u2" };
const tee = { id: "g2", part: "top", colour: "white", colour2: null, wearer_id: null };
const shirt = { id: "g3", part: "top", colour: "black", colour2: undefined, wearer_id: "u1" };
const jeans = { id: "g4", part: "bottom", colour: "navy", colour2: null, wearer_id: "u2" };
const dress = { id: "g5", part: "one-piece", colour: "black", colour2: null, wearer_id: "u1" };
const boots = { id: "g6", part: "shoes", colour: "black", colour2: null, wearer_id: "u2" };
const old = { id: "g7", part: "cape", colour: null, colour2: null, wearer_id: "u9" };
const ALL = [rain, tee, shirt, jeans, dress, boots, old];

describe("SG-430 F1 matches: each filter alone and together", () => {
  const none = { part: null, colour: null, wearer: null };
  test("no filter passes all, colourless included", () => {
    for (const g of ALL) expect(matches(g, none)).toBe(true);
    expect(matches(old, {})).toBe(true);
  });
  test("part alone", () => {
    expect(matches(tee, { part: "top" })).toBe(true);
    expect(matches(rain, { part: "top" })).toBe(false);
    expect(matches(old, { part: "cape" })).toBe(true);
    expect(matches(old, { part: "top" })).toBe(false);
  });
  test("colour alone: main and second both match", () => {
    expect(matches(rain, { colour: "navy" })).toBe(true);
    expect(matches(rain, { colour: "white" })).toBe(true);
    expect(matches(rain, { colour: "black" })).toBe(false);
    expect(matches(tee, { colour: "white" })).toBe(true);
    expect(matches(old, { colour: "navy" })).toBe(false);
    expect(matches(shirt, { colour: "black" })).toBe(true);
  });
  test("wearer alone: specific, unassigned, colourless garment", () => {
    expect(matches(rain, { wearer: "u2" })).toBe(true);
    expect(matches(rain, { wearer: "u1" })).toBe(false);
    expect(matches(tee, { wearer: "unassigned" })).toBe(true);
    expect(matches(rain, { wearer: "unassigned" })).toBe(false);
    expect(matches(old, { wearer: "unassigned" })).toBe(false);
    expect(matches(old, { wearer: "u9" })).toBe(true);
  });
  test("all three together (server rule)", () => {
    expect(matches(rain, { part: "jacket", colour: "white", wearer: "u2" })).toBe(true);
    expect(matches(rain, { part: "jacket", colour: "white", wearer: "u1" })).toBe(false);
    expect(matches(tee, { part: "top", colour: "white", wearer: "unassigned" })).toBe(true);
    expect(matches(tee, { part: "top", colour: "white", wearer: "u2" })).toBe(false);
  });
  test("coloursOf dedupes and drops nulls", () => {
    expect(coloursOf(rain)).toEqual(["navy", "white"]);
    expect(coloursOf({ part: "top", colour: "black", colour2: "black", wearer_id: null })).toEqual(["black"]);
    expect(coloursOf(old)).toEqual([]);
  });
});

describe("SG-430 F2 counts use the other two filters, never their own", () => {
  // Hand-worked on ALL with part=top, colour=navy, wearer=u2 (Sam):
  // part counts = matching colour+wearer (navy, Sam): rain(jacket), jeans(bottom) -> all 2, jacket 1, bottom 1, every other part 0.
  // colour counts = matching part+wearer (top, Sam): tee is unassigned, shirt is Alice -> all 0, every colour 0.
  // With part=top, wearer=null: colour counts = tee+shirt -> all 2, white 1, black 1, navy 0.
  // Matching all three (top, navy, Sam): 0. Matching (top, white, unassigned): tee only = 1.
  test("part and colour counts hand-worked", () => {
    const f = { part: "top", colour: "navy", wearer: "u2" };
    expect(partCount(ALL, null, f)).toBe(2);
    expect(partCount(ALL, "jacket", f)).toBe(1);
    expect(partCount(ALL, "bottom", f)).toBe(1);
    expect(partCount(ALL, "top", f)).toBe(0);
    expect(partCount(ALL, "one-piece", f)).toBe(0);
    expect(partCount(ALL, "shoes", f)).toBe(0);
    expect(partCount(ALL, "accessory", f)).toBe(0);
    expect(partCount(ALL, "cape", f)).toBe(0);
    // a garment in a part outside PARTS counts in All parts only (D-b):
    expect(partCount(ALL, null, { colour: null, wearer: "u9" })).toBe(1);
    expect(partCount(ALL, "cape", { colour: null, wearer: "u9" })).toBe(1);

    expect(colourCount(ALL, null, f)).toBe(0);
    expect(colourCount(ALL, "navy", f)).toBe(0);
    expect(colourCount(ALL, "black", f)).toBe(0);
    expect(colourCount(ALL, "white", f)).toBe(0);

    const topOnly = { part: "top", colour: null, wearer: null };
    expect(colourCount(ALL, null, topOnly)).toBe(2);
    expect(colourCount(ALL, "white", topOnly)).toBe(1);
    expect(colourCount(ALL, "black", topOnly)).toBe(1);
    expect(colourCount(ALL, "navy", topOnly)).toBe(0);
    // All colours counts each matching garment once, colourless included (D-b):
    expect(colourCount(ALL, null, { part: "cape", wearer: null })).toBe(1);
    expect(colourCount(ALL, "navy", { part: "cape", wearer: null })).toBe(0);

    expect(countMatching(ALL, f)).toBe(0);
    expect(countMatching(ALL, { part: "top", colour: "white", wearer: "unassigned" })).toBe(1);
    expect(countMatching(ALL, { part: null, colour: null, wearer: null })).toBe(7);
  });
});

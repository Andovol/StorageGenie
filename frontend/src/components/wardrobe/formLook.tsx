import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChoiceGroup } from "./ChoiceGroup";
import { paletteLabel } from "./palette";

/**
 * SG-438 Look 5 G1: the add/editor shared look — slim bar, colour fields
 * and save-button style, moved out of WardrobeAddPage (markup identical
 * except the second-colour label id and the Add/Remove button's
 * aria-describedby naming it).
 */
export function FormBar({
  cancelTo,
  title,
  hint,
}: {
  cancelTo: string;
  title: ReactNode;
  hint: ReactNode;
}) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)",
        minHeight: 44,
        alignItems: "center",
        marginBottom: 12,
      }}
    >
      <Link
        to={cancelTo}
        className="text-link focus-ring"
        style={{ fontSize: 13, height: 44, display: "inline-flex", alignItems: "center", padding: 0, justifySelf: "start" }}
      >
        Cancel
      </Link>
      <h1 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>{title}</h1>
      <div style={{ justifySelf: "end", fontSize: 13, color: "hsl(var(--ink-muted))" }}>{hint}</div>
    </div>
  );
}

export function ColourFields({
  paletteItems,
  colour,
  onColour,
  colour2,
  onColour2,
  secondOpen,
  onSecondOpen,
}: {
  paletteItems: string[];
  colour: string | null;
  onColour: (v: string | null) => void;
  colour2: string | null;
  onColour2: (v: string | null) => void;
  secondOpen: boolean;
  onSecondOpen: (open: boolean) => void;
}) {
  return (
    <>
      <div style={{ marginTop: 16 }}>
        <div style={{ marginBottom: 8, fontSize: 13 }}>
          Main colour{" "}
          {colour ? (
            <span style={{ fontWeight: 600 }}>{paletteLabel(colour)}</span>
          ) : (
            <span style={{ color: "hsl(var(--ink-muted))" }}>Not chosen</span>
          )}
        </div>
        <ChoiceGroup
          hideLabel
          label="Main colour"
          columns={8}
          swatchOnly
          options={(paletteItems ?? []).map((slug) => ({
            value: slug,
            label: paletteLabel(slug),
            swatch: slug,
          }))}
          value={colour}
          onChange={(v) => onColour(v)}
        />
      </div>

      <div style={{ marginTop: 16 }}>
        <div style={{ display: "flex", alignItems: "center", minHeight: 44, fontSize: 13 }}>
          <span id="sg438-second-colour">Second colour</span>
          <span
            style={{
              marginLeft: 8,
              fontWeight: colour2 ? 600 : 400,
              color: colour2 ? undefined : "hsl(var(--ink-muted))",
            }}
          >
            {colour2 ? paletteLabel(colour2) : "None"}
          </span>
          <button
            type="button"
            aria-expanded={secondOpen}
            aria-describedby="sg438-second-colour"
            onClick={() => {
              if (secondOpen) {
                onSecondOpen(false);
                onColour2(null);
              } else {
                onSecondOpen(true);
              }
            }}
            className="sg-paper-control focus-ring"
            style={{ marginLeft: "auto", minHeight: 44, padding: "0 12px", cursor: "pointer" }}
          >
            {secondOpen ? "Remove" : "Add"}
          </button>
        </div>
        {secondOpen ? (
          <ChoiceGroup
            hideLabel
            label="Second colour"
            style={{ marginTop: 8 }}
            columns={8}
            swatchOnly
            options={(paletteItems ?? []).map((slug) => ({
              value: slug,
              label: paletteLabel(slug),
              swatch: slug,
            }))}
            value={colour2}
            onChange={(v) => onColour2(v)}
          />
        ) : null}
      </div>
    </>
  );
}

export function saveButtonStyle(disabled: boolean): CSSProperties {
  return disabled
    ? {
        width: "100%",
        minHeight: 48,
        height: 48,
        fontSize: 15,
        fontWeight: 600,
        border: "none",
        borderRadius: 0,
        cursor: "not-allowed",
        backgroundColor: "hsl(var(--tile))",
        color: "hsl(var(--muted-foreground))",
      }
    : {
        width: "100%",
        minHeight: 48,
        height: 48,
        fontSize: 15,
        fontWeight: 600,
        border: "none",
        borderRadius: 0,
        cursor: "pointer",
        backgroundColor: "hsl(var(--primary))",
        color: "hsl(var(--primary-foreground))",
      };
}

import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import { paletteFill } from "./palette";

export type ChoiceGroupOption = {
  value: string | null;
  label: string;
  swatch?: string;
  count?: number;
};

export type ChoiceGroupProps = {
  label: string;
  options: ReadonlyArray<ChoiceGroupOption>;
  value: string | null;
  onChange: (value: string | null) => void;
  style?: CSSProperties;
  tone?: "ring" | "filled";
  joined?: boolean;
  hideLabel?: boolean;
  columns?: number;
  swatchOnly?: boolean;
};

export function ChoiceGroup({
  label,
  options,
  value,
  onChange,
  style,
  tone,
  joined,
  hideLabel,
  columns,
  swatchOnly,
}: ChoiceGroupProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const checkedIndex = options.findIndex((o) => o.value === value);
  const tabStopIndex = checkedIndex >= 0 ? checkedIndex : 0;

  const selectAndFocus = (index: number) => {
    if (options.length === 0) return;
    const wrapped = ((index % options.length) + options.length) % options.length;
    onChange(options[wrapped].value);
    refs.current[wrapped]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (e.key) {
      case "ArrowRight":
      case "ArrowDown":
        e.preventDefault();
        selectAndFocus(index + 1);
        break;
      case "ArrowLeft":
      case "ArrowUp":
        e.preventDefault();
        selectAndFocus(index - 1);
        break;
      case "Home":
        e.preventDefault();
        selectAndFocus(0);
        break;
      case "End":
        e.preventDefault();
        selectAndFocus(options.length - 1);
        break;
      case " ":
      case "Spacebar":
      case "Enter":
        e.preventDefault();
        onChange(options[index].value);
        break;
      default:
        break;
    }
  };

  const filled = tone === "filled";
  const useGrid = columns !== undefined;

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={joined ? "sg430-joined" : undefined}
      style={style}
    >
      {hideLabel ? null : <div style={{ marginBottom: 8, fontSize: 13 }}>{label}</div>}
      <div
        style={
          useGrid
            ? {
                display: "grid",
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                gap: swatchOnly ? 6 : 8,
              }
            : { display: "flex", flexWrap: "wrap", gap: joined ? 0 : 8 }
        }
      >
        {options.map((option, index) => {
          const selected = option.value === value;
          const isFilledSelected = filled && selected;
          if (swatchOnly) {
            return (
              <button
                key={`${String(option.value)}-${option.label}`}
                ref={(el) => {
                  refs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={selected ? "true" : "false"}
                aria-label={
                  option.count !== undefined ? `${option.label}, ${option.count}` : option.label
                }
                title={option.label}
                tabIndex={index === tabStopIndex ? 0 : -1}
                onClick={() => onChange(option.value)}
                onKeyDown={(e) => onKeyDown(e, index)}
                className="sg-paper-control focus-ring"
                style={{
                  padding: 0,
                  minWidth: 0,
                  minHeight: 36,
                  cursor: "pointer",
                  borderRadius: 0,
                  backgroundColor: paletteFill(option.swatch ?? String(option.value ?? "")),
                  border: "1px solid hsl(var(--ink-muted))",
                  boxShadow: selected
                    ? "inset 0 0 0 2px hsl(var(--paper)), 0 0 0 2px hsl(var(--link))"
                    : undefined,
                  display: "block",
                }}
              />
            );
          }
          return (
            <button
              key={`${String(option.value)}-${option.label}`}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected ? "true" : "false"}
              aria-label={
                option.count !== undefined ? `${option.label}, ${option.count}` : undefined
              }
              tabIndex={index === tabStopIndex ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className="sg-paper-control focus-ring"
              style={
                useGrid
                  ? {
                      padding: "0 4px",
                      minWidth: 0,
                      minHeight: 44,
                      cursor: "pointer",
                      fontSize: 13,
                      borderRadius: 0,
                      fontWeight: selected ? 700 : 400,
                      ...(isFilledSelected
                        ? {
                            backgroundColor: "hsl(var(--primary))",
                            color: "hsl(var(--primary-foreground))",
                            borderColor: "hsl(var(--primary))",
                          }
                        : filled
                          ? {}
                          : { boxShadow: selected ? "inset 0 0 0 2px hsl(var(--link))" : undefined }),
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                    }
                  : {
                      padding: joined ? "0 16px" : filled ? "0 14px" : "6px 12px",
                      minWidth: 44,
                      minHeight: 44,
                      cursor: "pointer",
                      fontSize: 13,
                      borderRadius: 0,
                      fontWeight: selected ? 700 : 400,
                      ...(isFilledSelected
                        ? {
                            backgroundColor: "hsl(var(--primary))",
                            color: "hsl(var(--primary-foreground))",
                            borderColor: "hsl(var(--primary))",
                          }
                        : filled
                          ? {}
                          : { boxShadow: selected ? "inset 0 0 0 2px hsl(var(--link))" : undefined }),
                      ...(joined ? { margin: "0 -1px -1px 0" } : {}),
                      display: "inline-flex",
                      alignItems: "center",
                    }
              }
            >
              {option.swatch ? (
                <span
                  aria-hidden="true"
                  style={{
                    width: 16,
                    height: 16,
                    backgroundColor: paletteFill(option.swatch),
                    border: "1px solid hsl(var(--ink))",
                    display: "inline-block",
                    marginRight: 6,
                    flexShrink: 0,
                  }}
                />
              ) : null}
              {option.label}
              {option.count !== undefined ? (
                <span
                  aria-hidden="true"
                  style={{
                    marginLeft: 6,
                    color: isFilledSelected
                      ? "hsl(var(--primary-foreground))"
                      : "hsl(var(--ink-muted))",
                    opacity: isFilledSelected ? 0.75 : undefined,
                  }}
                >
                  {" "}
                  {option.count}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

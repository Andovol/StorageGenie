import { useRef, type CSSProperties, type KeyboardEvent } from "react";
import { paletteFill } from "./palette";

export type ChoiceGroupOption = {
  value: string | null;
  label: string;
  swatch?: string;
};

export type ChoiceGroupProps = {
  label: string;
  options: ReadonlyArray<ChoiceGroupOption>;
  value: string | null;
  onChange: (value: string | null) => void;
  style?: CSSProperties;
};

export function ChoiceGroup({ label, options, value, onChange, style }: ChoiceGroupProps) {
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

  return (
    <div role="radiogroup" aria-label={label} style={style}>
      <div style={{ marginBottom: 8, fontSize: 13 }}>{label}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {options.map((option, index) => {
          const selected = option.value === value;
          return (
            <button
              key={`${String(option.value)}-${option.label}`}
              ref={(el) => {
                refs.current[index] = el;
              }}
              type="button"
              role="radio"
              aria-checked={selected ? "true" : "false"}
              tabIndex={index === tabStopIndex ? 0 : -1}
              onClick={() => onChange(option.value)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className="sg-paper-control focus-ring"
              style={{
                padding: "6px 12px",
                minWidth: 44,
                minHeight: 44,
                cursor: "pointer",
                fontSize: 13,
                borderRadius: 0,
                fontWeight: selected ? 700 : 400,
                boxShadow: selected ? "inset 0 0 0 2px hsl(var(--link))" : undefined,
                display: "inline-flex",
                alignItems: "center",
              }}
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
            </button>
          );
        })}
      </div>
    </div>
  );
}

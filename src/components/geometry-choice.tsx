import { CircleCheck } from "lucide-react";
import {
  FootingShape,
  WallSupportShape,
  type WallSupport,
} from "./geometry-shapes";
export type GeometryType =
  "gravity" | "t" | "l" | "counterfort" | "isolee" | "filante" | WallSupport;
function Shape({ type }: { type: GeometryType }) {
  if (type === "isolee" || type === "filante")
    return <FootingShape strip={type === "filante"} />;
  if (
    type === "cantilever" ||
    type === "two" ||
    type === "three" ||
    type === "four"
  )
    return <WallSupportShape type={type} />;
  const l = type === "l",
    gravity = type === "gravity";
  return (
    <svg viewBox="0 0 160 92" aria-hidden="true">
      <path
        d="M10 85H150 M68 22H148"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        opacity=".4"
      />
      <path
        d={
          l
            ? "M45 80H140V68H64V12H45Z"
            : gravity
              ? "M20 80H140V68H85V12H66L45 68H20Z"
              : "M20 80H140V68H64V12H50V68H20Z"
        }
        fill="var(--muted)"
        stroke="currentColor"
        strokeWidth="2"
      />
      {type === "counterfort" && (
        <>
          <path
            d="M64 18L132 68H64Z"
            fill="var(--accent)"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M89 20L151 67"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        </>
      )}
    </svg>
  );
}
export function GeometryChoice<T extends GeometryType>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, string>;
  onChange: (value: T) => void;
}) {
  const keys = Object.keys(options) as T[];
  return (
    <fieldset className="geometry-choices">
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label}>
        {keys.map((type, index) => (
          <button
            key={type}
            type="button"
            role="radio"
            aria-checked={value === type}
            tabIndex={value === type ? 0 : -1}
            onKeyDown={(ev) => {
              const step =
                ev.key === "ArrowRight" || ev.key === "ArrowDown"
                  ? 1
                  : ev.key === "ArrowLeft" || ev.key === "ArrowUp"
                    ? -1
                    : 0;
              if (step) {
                ev.preventDefault();
                const next = keys[(index + step + keys.length) % keys.length];
                onChange(next);
                (
                  ev.currentTarget.parentElement?.children[
                    (index + step + keys.length) % keys.length
                  ] as HTMLElement
                )?.focus();
              }
            }}
            onClick={() => onChange(type)}
          >
            <Shape type={type} />
            <span>{options[type]}</span>
            {value === type && (
              <CircleCheck size={16} className="geometry-selected" />
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

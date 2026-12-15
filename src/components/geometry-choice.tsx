import { CircleCheck } from "lucide-react";
export type GeometryType =
  "gravity" | "t" | "l" | "counterfort" | "isolee" | "filante";
function Shape({ type }: { type: GeometryType }) {
  if (type === "isolee" || type === "filante")
    return (
      <svg viewBox="0 0 160 92" aria-hidden="true">
        <path
          d="M22 72V84H138V72Z"
          fill="var(--muted)"
          stroke="currentColor"
          strokeWidth="2"
        />
        {type === "isolee" ? (
          <>
            <path
              d="M28 62L62 42H134L100 62Z M28 62V72H100L134 52V42 M100 62V72"
              fill="var(--muted)"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M69 48V15H88V48Z M88 15L99 9V42L88 48 M69 15L80 9H99"
              fill="var(--accent)"
              stroke="currentColor"
              strokeWidth="2"
            />
          </>
        ) : (
          <>
            <path
              d="M22 62L60 36H138V52L100 78H22Z M22 62H100L138 36 M100 62V78"
              fill="var(--muted)"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M58 58V25L101 5H117V38L74 64Z M58 25H74L117 5 M74 25V64"
              fill="var(--accent)"
              stroke="currentColor"
              strokeWidth="2"
            />
          </>
        )}
      </svg>
    );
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

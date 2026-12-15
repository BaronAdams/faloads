import type { ReactNode } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fmt } from "@/lib/utils";

export function ResultStatus({ ok, label }: { ok: boolean; label?: string }) {
  return (
    <span className={`rc-result-status ${ok ? "pass" : "fail"}`}>
      {ok ? (
        <CircleCheck size={15} aria-hidden="true" />
      ) : (
        <CircleX size={15} aria-hidden="true" />
      )}
      {label ?? (ok ? "Vérifié" : "Non vérifié")}
    </span>
  );
}
export function ResultTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <nav className="rc-result-categories" aria-label="Catégories des résultats">
      {(Object.keys(tabs) as T[]).map((id) => (
        <Button
          key={id}
          type="button"
          size="sm"
          variant={value === id ? "secondary" : "ghost"}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {tabs[id]}
        </Button>
      ))}
    </nav>
  );
}
export function ResultSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rc-result-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
export function ResultTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: ReactNode[][];
}) {
  function cell(value: ReactNode) {
    if (typeof value === "number") return fmt(value, 2);
    if (
      typeof value === "string" &&
      /^(Vérifié[e]?|Satisfait[e]?)$/.test(value)
    )
      return <ResultStatus ok />;
    if (
      typeof value === "string" &&
      /^(Non vérifié[e]?|À corriger)$/.test(value)
    )
      return <ResultStatus ok={false} />;
    return value;
  }
  return (
    <div className="rc-table-wrap">
      <table
        className={
          headers.length === 2 ? "rc-table rc-values-table" : "rc-table"
        }
      >
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => (
                <td key={j}>{cell(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

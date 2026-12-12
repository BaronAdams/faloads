import type { RCBeamModel } from "@/domain/rc/model";
import { fmt } from "@/lib/utils";

export function TorsionActions({
  model: m,
  index,
  x1,
  x2,
  y,
  u,
  annotations,
}: {
  model: RCBeamModel;
  index: number;
  x1: number;
  x2: number;
  y: number;
  u: number;
  annotations: boolean;
}) {
  if (!m.torsion?.enabled) return null;
  const span = m.spans[index],
    w = x2 - x1,
    h = m.section.h_cm / 100;
  const a = Math.min(m.supports[index].width_m / 2, h / 2),
    b = Math.min(m.supports[index + 1].width_m / 2, h / 2),
    L = span.ln_m + a + b;
  const circle = (x: number, sign = 1) => (
    <g transform={`translate(${x} ${y}) scale(${sign} 1)`}>
      <path
        d={`M0,${-17 * u}C${-18 * u},${-17 * u} ${-18 * u},${17 * u} 0,${17 * u}C${12 * u},${17 * u} ${14 * u},0 ${8 * u},${-9 * u}m${-5 * u},${4 * u}l${5 * u},${-4 * u}l${3 * u},${6 * u}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5 * u}
      />
    </g>
  );
  const loads = m.torsion.loads.filter((l) => l.spanId === span.id);
  return (
    <g color="#bb8de8" fontSize={11 * u} data-testid="rc-torsion-actions">
      {loads.map((load, j) => {
        const x = x1 + (w * (a + load.x_m)) / L,
          sign = (load.g || load.q) < 0 ? -1 : 1;
        return (
          <g key={load.id} data-testid="rc-applied-torque">
            {load.type === "point"
              ? circle(x, sign)
              : [0.2, 0.5, 0.8].map((t, k) => (
                  <g key={k}>{circle(x1 + w * t, sign)}</g>
                ))}
            <title>{`${load.type === "point" ? "Couple ponctuel" : "Couple réparti"} G=${load.g}, Q=${load.q} ${load.type === "point" ? "kN·m" : "kN·m/m"}`}</title>
            {annotations && (
              <text
                x={(x1 + x2) / 2}
                y={y + (95 + j * 18) * u}
                fill="currentColor"
                fontSize={11 * u}
                textAnchor="middle"
              >
                {loads.length > 1 ? `${j + 1} · ` : ""}
                {fmt(load.g, 1)} G + {fmt(load.q, 1)} Q{" "}
                {load.type === "point" ? "kN·m" : "kN·m/m"}
              </text>
            )}
          </g>
        );
      })}
      {!!span.eccentricity_m && (
        <>
          {circle((x1 + x2) / 2)}
          {annotations && (
            <text
              x={(x1 + x2) / 2}
              y={y + 48 * u}
              fill="currentColor"
              fontSize={11 * u}
              textAnchor="middle"
            >
              e = {fmt(span.eccentricity_m, 2)} m
            </text>
          )}
        </>
      )}
      {[index, index + 1].map(
        (j) =>
          m.supports[j].torsionBlocked && (
            <g
              key={j}
              transform={`translate(${j === index ? x1 : x2} ${y + 22 * u})`}
            >
              <rect
                x={-5 * u}
                width={10 * u}
                height={8 * u}
                rx={u}
                stroke="currentColor"
                fill="none"
              />
              <path
                d={`M${-3 * u},0v${-3 * u}a${3 * u},${3 * u} 0 0 1 ${6 * u},0v${3 * u}`}
                fill="none"
                stroke="currentColor"
              />
              <title>Appui {j + 1} bloqué en torsion</title>
            </g>
          ),
      )}
    </g>
  );
}

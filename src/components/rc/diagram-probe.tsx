import type { RCModel } from "@/domain/rc/model";
import type { RCResult } from "@/lib/rc-engine";
import { useCanvasGeometry } from "@/components/playground";
import { useCompactViewport } from "@/lib/runtime";
import { StructureProbe } from "@/components/structure-probe";
import { rcBeamReading } from "@/domain/rc/diagram-reading";
import type { RCView } from "./scene";
import type { ReadingMember } from "@/domain/analysis-reading";
export function columnDiagram(
  m: RCModel,
  r: RCResult,
  view: RCView,
  H: number,
  u: number,
  combo: number,
) {
  if (m.kind !== "rc-column") return;
  const data = r.diagrams?.[Math.min(combo, (r.diagrams?.length ?? 1) - 1)];
  if (!data) return;
  const field = view === "N" ? "N" : "M",
    points = view === "N" ? data.y : view === "My" ? data.y : data.z;
  const top = 170 * u,
    bottom = H - 95 * u,
    x = 500,
    L = m.geometry.l_m;
  const value = (p: any) => (field === "N" ? data.N_design_kN : p.M_kNm);
  const max = Math.max(1, ...points.map((p: any) => Math.abs(value(p)))),
    amp = Math.min(240, 170 * u) / max;
  const member: ReadingMember = {
    id: `rc-column-${combo}-${view}`,
    label: "Poteau",
    valueLabel: view === "N" ? "N de calcul" : `${view} (1er ordre)`,
    a: { x, y: bottom },
    b: { x, y: top },
    length: L,
    points: points.map((p: any) => ({
      station: p.z_m,
      value: value(p),
      x: x - value(p) * amp,
      y: bottom - ((bottom - top) * p.z_m) / L,
    })),
  };
  return { member, top, bottom, x, field, name: data.name };
}
export function RCForceProbe({
  model: m,
  result: r,
  view,
  combo = 0,
}: {
  model: RCModel;
  result: RCResult;
  view: RCView;
  combo?: number;
}) {
  const { height: H, units: u } = useCanvasGeometry(),
    compact = useCompactViewport();
  const column = columnDiagram(m, r, view, H, u, combo);
  const members =
    m.kind === "rc-beam"
      ? rcBeamReading(m, r, view, H, u, compact)
      : column
        ? [column.member]
        : [];
  return (
    <>
      <g
        data-testid="rc-diagram-axes"
        pointerEvents="none"
        stroke="white"
        strokeOpacity={0.85}
        strokeWidth={0.8}
      >
        {members.map((v) => (
          <line
            key={v.id}
            x1={v.a.x}
            y1={v.a.y}
            x2={v.b.x}
            y2={v.b.y}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </g>
      <StructureProbe
        members={members}
        field={view === "V" ? "V" : view === "N" ? "N" : "M"}
        coordinate={m.kind === "rc-column" ? "z" : "x"}
      />
    </>
  );
}
export function RCColumnDiagram({
  model,
  result,
  view,
  combo = 0,
}: {
  model: RCModel;
  result: RCResult;
  view: RCView;
  combo?: number;
}) {
  const { height: H, units: u } = useCanvasGeometry();
  const g = columnDiagram(model, result, view, H, u, combo);
  if (!g) return null;
  const p = g.member.points!;
  return (
    <g fontSize={12 * u}>
      <path
        d={`M${g.x},${g.bottom} ${p.map((v) => `L${v.x},${v.y}`).join(" ")}L${g.x},${g.top}Z`}
        fill={view === "N" ? "#df843e" : "#638deb"}
        fillOpacity={0.12}
        stroke="none"
      />
      <polyline
        points={p.map((v) => `${v.x},${v.y}`).join(" ")}
        fill="none"
        stroke={view === "N" ? "#df843e" : "#638deb"}
        strokeWidth={1.8 * u}
      />
      <path
        d={`M${g.x - 20 * u},${g.bottom + 4 * u}h${40 * u}`}
        stroke="var(--foreground)"
        strokeWidth={2 * u}
      />
      <text
        x={500}
        y={120 * u}
        textAnchor="middle"
        fill="var(--foreground)"
        fontSize={12 * u}
      >
        {view === "N"
          ? "Effort normal N · valeur constante au pied"
          : `${view} — moments du premier ordre`}
      </text>
      <g fontSize={11 * u}>
        <text
          x={500}
          y={142 * u}
          textAnchor="middle"
          fill="var(--muted-foreground)"
          fontSize={10 * u}
        >
          {g.name}
        </text>
      </g>
    </g>
  );
}

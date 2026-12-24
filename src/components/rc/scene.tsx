import { columnTiePaths } from "@/domain/rc/column-ties";
import type { RCModel } from "@/domain/rc/model";
import type { RCResult } from "@/lib/rc-engine";
import { useCanvasGeometry } from "@/components/playground";
import { useCompactViewport } from "@/lib/runtime";
import { fmt } from "@/lib/utils";
import { columnStirrups } from "@/domain/rc/visual-data";
import { SpacingProbe } from "./spacing-probe";
import { TorsionActions } from "./torsion-actions";
import { rcBeamGeometry } from "@/domain/rc/diagram-reading";
import { RCColumnDiagram } from "./diagram-probe";
import { beamBarSegments, linkPaths } from "@/domain/rc/bending";
import { beamReinforcementGeometry } from "@/domain/rc/beam-geometry";
import {
  steelName,
  columnSteelName,
  steelBars,
} from "@/domain/rc/presentation";
export type RCView =
  | "structure"
  | "steel"
  | "M"
  | "V"
  | "T"
  | "redistributed"
  | "cutoff"
  | "N"
  | "My"
  | "Mz";
const blue = "#638deb",
  orange = "#df843e",
  green = "#65b69b";
export function ReinforcedSection({
  model: m,
  result: r,
  design,
  x,
  y,
  scale = 1,
  labels = true,
  labelScale = scale,
  compactLabels = false,
}: {
  model: RCModel;
  result?: RCResult;
  design?: any;
  x: number;
  y: number;
  scale?: number;
  labelScale?: number;
  labels?: boolean;
  compactLabels?: boolean;
}) {
  const column = m.kind === "rc-column",
    circ = column && m.section.type === "circ";
  const labelOffset = (value: number) =>
    value * labelScale * (compactLabels ? 0.78 : 1);
  const b = column
      ? (circ ? m.section.a_cm : m.section.b_cm) * 10
      : m.section.bw_cm * 10,
    h = column
      ? (circ ? m.section.a_cm : m.section.h_cm) * 10
      : m.section.h_cm * 10;
  const table = !column && m.section.type === "t",
    bf = table ? m.section.beff_cm * 10 : b,
    hf = table ? m.section.hf_cm * 10 : 0;
  const k = Math.min(210 / bf, 230 / h) * scale,
    w = bf * k,
    H = h * k,
    left = x - w / 2,
    top = y - H / 2,
    webx = x - (b * k) / 2;
  const det = m.detailing,
    cover = det.cnom_mm * k,
    phit = det.phi_t_mm * k;
  const lay = r?.reinforcement?.layout,
    e = column
      ? (lay?.e_mm ?? det.cnom_mm + det.phi_t_mm + 8)
      : det.cnom_mm + det.phi_t_mm + 8;
  const rods: { x: number; y: number; phi: number }[] = [];
  if (column && r) {
    if (circ) {
      for (let i = 0; i < lay.n; i++) {
        const t = (2 * Math.PI * i) / lay.n;
        rods.push({
          x: x + (b / 2 - e) * k * Math.cos(t),
          y: y + (h / 2 - e) * k * Math.sin(t),
          phi: lay.phi,
        });
      }
    } else {
      const xb = lay.k ?? 2,
        side = lay.m ?? 0;
      for (let i = 0; i < xb; i++)
        for (const yy of [top + e * k, top + H - e * k])
          rods.push({
            x: webx + e * k + ((b - 2 * e) * k * i) / (xb - 1),
            y: yy,
            phi: i === 0 || i === xb - 1 ? lay.phi : lay.phi_i,
          });
      for (let i = 1; i <= side; i++)
        for (const xx of [webx + e * k, webx + (b - e) * k])
          rods.push({
            x: xx,
            y: top + e * k + ((h - 2 * e) * k * i) / (side + 1),
            phi: lay.phi_i,
          });
    }
  } else if (!column && design) {
    for (const [which, bottom] of [
      [design.tension, !design.negative],
      [design.compression, design.negative],
    ] as const)
      for (const bar of steelBars(which))
        rods.push({
          x: webx + bar.x_mm * k,
          y: bottom ? top + H - bar.offset_mm * k : top + bar.offset_mm * k,
          phi: bar.phi_mm,
        });
  }
  const path = table
    ? `M${left},${top}h${w}v${hf * k}H${webx + b * k}v${H - hf * k}h${-b * k}V${top + hf * k}H${left}Z`
    : `M${left},${top}h${w}v${H}h${-w}Z`;
  return (
    <g className="rc-section-drawing">
      {circ ? (
        <circle
          cx={x}
          cy={y}
          r={w / 2}
          fill="var(--muted)"
          fillOpacity=".55"
          stroke="var(--foreground)"
          strokeWidth={1.5 * scale}
        />
      ) : (
        <path
          d={path}
          fill="var(--muted)"
          fillOpacity=".55"
          stroke="var(--foreground)"
          strokeWidth={1.5 * scale}
        />
      )}
      {r &&
        (circ ? (
          <circle
            cx={x}
            cy={y}
            r={w / 2 - cover - phit / 2}
            fill="none"
            stroke={green}
            strokeWidth={1.25 * scale}
          />
        ) : column ? (
          <g
            data-testid="column-tie-hooks"
            fill="none"
            stroke={green}
            strokeWidth={1.25 * scale}
          >
            {[
              ...columnTiePaths(b, h, det.cnom_mm, det.phi_t_mm, lay).outer,
              ...columnTiePaths(b, h, det.cnom_mm, det.phi_t_mm, lay)
                .supplementary,
            ].map((points, j) => (
              <polyline
                key={j}
                points={points
                  .map(([xx, yy]) => `${webx + xx * k},${top + yy * k}`)
                  .join(" ")}
              />
            ))}
            <title>
              Cadre général et épingles nécessaires, crochets à 135° vers le
              cœur du béton
            </title>
          </g>
        ) : !column && r.stirrup_detail ? (
          <g
            data-testid="rc-link-hooks"
            fill="none"
            stroke={green}
            strokeWidth={1.25 * scale}
          >
            {linkPaths(
              b,
              h,
              det.cnom_mm,
              det.phi_t_mm,
              r.stirrup_detail.mandrel_mm,
              r.stirrup_detail.tail_mm,
              r.stirrup_detail.angle_deg,
            ).map((path, j) => (
              <polyline
                key={j}
                points={path
                  .map(([xx, yy]) => `${webx + xx * k},${top + yy * k}`)
                  .join(" ")}
              />
            ))}
            <title>{`Crochets ${r.stirrup_detail.angle_deg}° · retours ${fmt(r.stirrup_detail.tail_mm / 10, 1)} cm · mandrin ${r.stirrup_detail.mandrel_mm} mm`}</title>
          </g>
        ) : (
          <rect
            x={webx + cover + phit / 2}
            y={top + cover + phit / 2}
            width={b * k - 2 * cover - phit}
            height={H - 2 * cover - phit}
            rx={5 * scale}
            fill="none"
            stroke={green}
            strokeWidth={1.25 * scale}
          />
        ))}
      {rods.map((v, i) => (
        <circle
          key={i}
          cx={v.x}
          cy={v.y}
          r={Math.max(2.6 * scale, (v.phi * k) / 2)}
          fill={orange}
        />
      ))}
      {labels && (
        <g
          fill="var(--foreground)"
          fontSize={12 * labelScale}
          textAnchor="middle"
        >
          <path
            d={`M${left},${top + H + labelOffset(8)}v${labelOffset(18)}m${w},${-labelOffset(18)}v${labelOffset(18)}M${left},${top + H + labelOffset(22)}h${w}`}
            fill="none"
            stroke="var(--muted-foreground)"
          />
          <text x={x} y={top + H + labelOffset(42)}>
            {circ ? "Ø " : table ? "beff = " : "b = "}
            {fmt(bf / 10, 0)} cm
          </text>
          <text
            x={left + w + 28 * labelScale}
            y={y}
            transform={`rotate(-90 ${left + w + 28 * labelScale} ${y})`}
          >
            {circ ? "" : "h = " + fmt(h / 10, 0) + " cm"}
          </text>
          {r && (
            <>
              <text x={x} y={top - (compactLabels ? 10 : 18) * labelScale}>
                {column
                  ? columnSteelName(lay)
                  : design
                    ? `${steelName(design.negative ? design.tension : design.compression)} · haut`
                    : ""}
              </text>
              {!column && design && (
                <text x={x} y={top + H + labelOffset(62)} fill={orange}>
                  {steelName(
                    design.negative ? design.compression : design.tension,
                  )}{" "}
                  · bas
                </text>
              )}
              <text
                x={x}
                y={top + H + labelOffset(column ? 65 : 85)}
                fill={green}
              >
                Cadre HA{det.phi_t_mm} · cnom {det.cnom_mm} mm
              </text>
            </>
          )}
        </g>
      )}
    </g>
  );
}
export function RCScene({
  model: m,
  result: r,
  view,
  selection,
  annotations = true,
  combo = 0,
  loadPlane = "y",
}: {
  model: RCModel;
  result?: RCResult;
  view: RCView;
  selection: string | null;
  annotations?: boolean;
  combo?: number;
  loadPlane?: "y" | "z";
}) {
  const { height: H, units: u } = useCanvasGeometry(),
    compact = useCompactViewport();
  const text = 12 * u;
  if (m.kind === "rc-column") {
    if (r && ["N", "My", "Mz"].includes(view))
      return <RCColumnDiagram model={m} result={r} view={view} combo={combo} />;
    const lay = r?.reinforcement?.layout,
      t = r?.reinforcement?.transverse,
      lap = r?.reinforcement?.lap;
    const mid = compact ? 330 : 280,
      cy = compact ? 300 * u : H / 2 - 15;
    const ex = compact ? 750 : 680,
      et = compact ? 200 * u : Math.max(170, H * 0.23),
      eh = compact
        ? Math.min(H - et - 110 * u, 350 * u)
        : Math.min(350, H - et - 80),
      ew = (compact ? 40 : 80) * u;
    const s = t?.s_current_cm ?? 20,
      snode = t?.s_node_cm ?? 10,
      scaleY = eh / m.geometry.l_m;
    const positions = r ? columnStirrups(m, r) : [];
    return (
      <g>
        <ReinforcedSection
          model={m}
          result={view === "steel" ? r : undefined}
          x={mid}
          y={cy}
          scale={compact ? u * 0.65 : 1}
          labelScale={u}
          labels={annotations}
        />
        <g
          data-element="column"
          tabIndex={0}
          role="button"
          aria-label="Sélectionner le poteau"
        >
          <rect
            data-selection-bounds
            x={ex - ew / 2}
            y={et}
            width={ew}
            height={eh}
            fill="var(--muted)"
            fillOpacity=".4"
            stroke="var(--foreground)"
            strokeWidth={1.5 * u}
          />
          {r && view === "steel" && (
            <>
              <g stroke={orange} strokeWidth={1.4 * u}>
                {[ex - ew * 0.31, ex + ew * 0.31].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    x2={x}
                    y1={et + 5 * u}
                    y2={et + eh - 5 * u}
                  />
                ))}
              </g>
              <g stroke={green} strokeWidth={1 * u}>
                {positions.map((z, i) => (
                  <line
                    key={i}
                    x1={ex - ew * 0.4}
                    x2={ex + ew * 0.4}
                    y1={et + eh - z * scaleY}
                    y2={et + eh - z * scaleY}
                  />
                ))}
              </g>
              <SpacingProbe
                positions={positions}
                origin={et + eh}
                scale={-scaleY}
                cross={ex - ew * 0.4}
                extent={ew * 0.8}
                vertical
                phi={m.detailing.phi_t_mm}
                units={u}
              />
              {lap && (
                <rect
                  x={ex - ew * 0.45}
                  y={
                    et + eh - Math.min(lap.l0_cm / 100, m.geometry.l_m) * scaleY
                  }
                  width={ew * 0.9}
                  height={Math.min(lap.l0_cm / 100, m.geometry.l_m) * scaleY}
                  fill={orange}
                  fillOpacity=".09"
                  pointerEvents="none"
                  stroke={orange}
                  strokeDasharray="5 5"
                />
              )}
            </>
          )}
          <path
            d={`M${ex},${et - 60 * u}v${48 * u}m${-5 * u},${-8 * u}l${5 * u},${8 * u}l${5 * u},${-8 * u}`}
            fill="none"
            stroke={orange}
            strokeWidth={2 * u}
          />
          {view === "structure" && (
            <g
              data-testid="rc-horizontal-load-drawing"
              fontSize={11 * u}
              strokeWidth={1.6 * u}
              fill="none"
            >
              {m.loads.mode === "actions" &&
                m.loads.actions.flatMap((a, ai) =>
                  a.transverse
                    .filter((l) => l.plane === loadPlane)
                    .map((load, li) => {
                      const amount =
                        load.type === "point" ? load.F_kN : load.q_kN_m;
                      if (!amount) return null;
                      const color = loadPlane === "y" ? blue : "#bb8de8";
                      const tip = amount > 0 ? ex - ew / 2 : ex + ew / 2;
                      const start = tip + (amount > 0 ? -65 : 65) * u;
                      const yy = et + eh - load.z_m * scaleY;
                      const upper =
                        et + eh - (load.z_end_m ?? m.geometry.l_m) * scaleY;
                      const lower = et + eh - (load.z_start_m ?? 0) * scaleY;
                      const arrow = (y: number) => (
                        <path
                          d={`M${start},${y}H${tip}m${(amount > 0 ? -7 : 7) * u},${-4 * u}l${(amount > 0 ? 7 : -7) * u},${4 * u}l${(amount > 0 ? -7 : 7) * u},${4 * u}`}
                        />
                      );
                      return (
                        <g
                          key={load.id}
                          stroke={color}
                          data-testid="rc-horizontal-force"
                        >
                          {load.type === "point"
                            ? arrow(yy)
                            : Array.from({ length: 7 }, (_, j) => (
                                <g key={j}>
                                  {arrow(upper + ((lower - upper) * j) / 6)}
                                </g>
                              ))}
                          {annotations && (
                            <text
                              x={start + (amount > 0 ? -8 : 8) * u}
                              y={
                                (load.type === "point"
                                  ? yy
                                  : (upper + lower) / 2) +
                                (ai * 18 + li * 16) * u
                              }
                              fill={color}
                              stroke="none"
                              fontSize={11 * u}
                              textAnchor={amount > 0 ? "end" : "start"}
                            >
                              {a.category} · {fmt(amount, 1)}{" "}
                              {load.type === "point" ? "kN" : "kN/m"}
                            </text>
                          )}
                          <title>{`${a.name} · ${amount} ${load.type === "point" ? "kN" : "kN/m"} · ${load.type === "point" ? `hauteur ${load.z_m} m` : `hauteurs ${load.z_start_m ?? 0} à ${load.z_end_m ?? m.geometry.l_m} m`} · plan M${loadPlane}`}</title>
                        </g>
                      );
                    }),
                )}
              <path
                stroke="var(--foreground)"
                d={
                  m.geometry.static_scheme === "console"
                    ? `M${ex - 45 * u},${et + eh}h${90 * u}m${-80 * u},0l${-8 * u},${8 * u}m${25 * u},${-8 * u}l${-8 * u},${8 * u}m${25 * u},${-8 * u}l${-8 * u},${8 * u}`
                    : `M${ex + ew / 2},${et}l${12 * u},${-8 * u}v${16 * u}zM${ex + ew / 2},${et + eh}l${12 * u},${-8 * u}v${16 * u}z`
                }
              />
            </g>
          )}
        </g>
        {annotations && (
          <g fontSize={text} fill="var(--foreground)">
            <text
              x={ex + ew / 2 + 14 * u}
              y={et + eh / 2}
              textAnchor={compact ? "middle" : "start"}
              transform={
                compact
                  ? `rotate(-90 ${ex + ew / 2 + 14 * u} ${et + eh / 2})`
                  : undefined
              }
            >
              l = {fmt(m.geometry.l_m, 2)} m
            </text>
            <text x={ex} y={et - 75 * u} textAnchor="middle">
              {r
                ? `NEd = ${fmt(Math.max(...r.combinations.map((c: any) => c.N_base_kN)), 1)} kN`
                : "Effort normal N"}
            </text>
            {t && (
              <>
                <text
                  x={ex}
                  y={et + eh + 30 * u}
                  textAnchor="middle"
                  fill={green}
                >
                  {compact
                    ? `Courant ${s} cm`
                    : `Courant ${s} cm · nœuds ${snode} cm`}
                  {compact && (
                    <tspan x={ex} dy={20 * u}>
                      Nœuds {snode} cm
                    </tspan>
                  )}
                </text>
                {lap && (
                  <text
                    x={ex}
                    y={et + eh + (compact ? 74 : 52) * u}
                    textAnchor="middle"
                    fill={orange}
                  >
                    Recouvrement {fmt(lap.l0_cm, 0)} cm
                  </text>
                )}
              </>
            )}
          </g>
        )}
      </g>
    );
  }
  const geometry = rcBeamGeometry(m, r, view, H, u, compact);
  const physical =
    view === "steel" ? beamReinforcementGeometry(m, 120 * u) : undefined;
  const { isDiagram, traces, amp } = geometry,
    y = physical ? Math.min(geometry.y, H * 0.35) : geometry.y,
    xs = physical?.xs ?? geometry.xs,
    depth = physical?.depth ?? geometry.depth,
    supportStub = Math.max(24 * u, depth * 0.45),
    supportBottom = y + depth / 2 + supportStub;
  const detailScale = Math.max(
    0.2 * u,
    Math.min(0.85, (H - y - 217 * u) / 230),
  );
  // Reserve space for section labels and the mobile calculation controls.
  const sectionGap = Math.max(100 * u, depth / 2 + supportStub + 45 * u),
    physicalSectionScale = Math.max(
      0.12 * u,
      Math.min(
        compact ? u * 0.55 : 0.85,
        (H - y - sectionGap - (compact ? 195 : 105) * u) / 230,
      ),
    );
  const selected = selection?.startsWith("support:")
    ? r?.supports?.[Number(selection.split(":")[1])]
    : r?.spans?.[Number(selection?.split(":")[1] ?? 0)];
  return (
    <g>
      {physical && (
        <rect
          x={physical.left}
          y={y - depth / 2}
          width={physical.right - physical.left}
          height={depth}
          fill="var(--muted)"
          fillOpacity=".6"
          stroke="var(--foreground)"
          strokeWidth={1.5 * u}
        />
      )}
      {isDiagram && (
        <g fontSize={text} fill="var(--foreground)" textAnchor="middle">
          <text x={500} y={(compact ? 125 : 105) * u}>
            {view === "T"
              ? "T · enveloppe de torsion · ELU · kN·m"
              : compact
                ? view === "cutoff"
                  ? "Épure d’arrêt des barres"
                  : view === "redistributed"
                    ? "M · après redistribution · ELU"
                    : view === "M"
                      ? "M · avant redistribution · ELU"
                      : "V · enveloppe retenue · ELU"
                : view === "cutoff"
                  ? "Épure d’arrêt · enveloppe décalée (pointillés) / résistance ancrée (orange)"
                  : view === "redistributed"
                    ? "Enveloppe M après redistribution · ELU"
                    : view === "M"
                      ? "Enveloppe M élastique avant redistribution · ELU"
                      : "Enveloppe V retenue · ELU"}
            {compact && view === "cutoff" && (
              <tspan x={500} dy={18 * u}>
                Bleu : MEd décalé · orange : MRd
              </tspan>
            )}
          </text>
        </g>
      )}
      {annotations && view === "structure" && m.spans.length > 1 && (
        <text
          x={80}
          y={y - 116 * u}
          fontSize={11 * u}
          fill="var(--muted-foreground)"
          pointerEvents="none"
        >
          Charges réparties · kN/m
        </text>
      )}
      {m.spans.map((s, i) => {
        const x1 = physical?.spans[i].start ?? xs[i],
          x2 = physical?.spans[i].end ?? xs[i + 1],
          w = x2 - x1;
        const design = r?.spans[i];
        const plottedPeak = traces[i]
          ? Math.max(
              ...traces[i].map((p) =>
                view === "V"
                  ? Math.max(Math.abs(p.Vmax_kN), Math.abs(p.Vmin_kN))
                  : view === "T"
                    ? Math.max(Math.abs(p.Mmax_kNm), Math.abs(p.Mmin_kNm))
                    : p.Mmax_kNm,
              ),
            )
          : 0;
        return (
          <g
            key={s.id}
            data-element={`span:${i}`}
            tabIndex={0}
            role="button"
            aria-label={`Sélectionner ${s.name}`}
          >
            <rect
              data-selection-bounds
              x={physical ? physical.spans[i].clearStart : x1 + 2}
              y={isDiagram ? y : y - depth / 2}
              width={
                physical
                  ? physical.spans[i].clearEnd - physical.spans[i].clearStart
                  : w - 4
              }
              height={isDiagram ? 0.8 * u : depth}
              fill={isDiagram ? "transparent" : "var(--muted)"}
              fillOpacity=".6"
              stroke={physical ? "transparent" : "var(--foreground)"}
              strokeWidth={isDiagram ? 1 : 1.5 * u}
            />
            {!isDiagram && view === "structure" && (
              <g stroke={orange} strokeWidth={1.5 * u} fill="none">
                <line x1={x1 + 4} y1={y - 60 * u} x2={x2 - 4} y2={y - 60 * u} />
                {Array.from({
                  length: Math.max(3, Math.round(w / (28 * u))),
                }).map((_, j, a) => {
                  const x = x1 + 8 + (j * (w - 16)) / (a.length - 1);
                  return (
                    <path
                      key={j}
                      d={`M${x},${y - 60 * u}v${40 * u}m${-4 * u},${-7 * u}l${4 * u},${7 * u}l${4 * u},${-7 * u}`}
                    />
                  );
                })}
              </g>
            )}
            {view === "structure" && (
              <TorsionActions
                model={m}
                index={i}
                x1={x1}
                x2={x2}
                y={y}
                u={u}
                annotations={annotations}
              />
            )}
            {r && view === "steel" && (
              <>
                <g stroke={green} strokeWidth={1.2 * u}>
                  {r.shear[i].positions_m.map((x: number, j: number) => (
                    <line
                      key={j}
                      x1={x1 + (w * x) / r.effective_lengths_m[i]}
                      x2={x1 + (w * x) / r.effective_lengths_m[i]}
                      y1={y - depth * 0.35}
                      y2={y + depth * 0.35}
                    />
                  ))}
                </g>
                <g
                  strokeWidth={1.4 * u}
                  fill="none"
                  data-testid="rc-longitudinal-anchors"
                >
                  {(["bottom", "top"] as const).flatMap((nappe) =>
                    r.bars[i][nappe].groups.flatMap((g: any, j: number) =>
                      beamBarSegments(
                        r,
                        i,
                        nappe,
                        g,
                        m.section.h_cm * 10,
                        m.detailing.cnom_mm +
                          m.detailing.phi_t_mm +
                          g.phi_mm / 2,
                      ).map((seg, k) => (
                        <polyline
                          key={`${nappe}-${j}-${k}`}
                          stroke={seg.layer === "TENSION" ? orange : blue}
                          points={seg.points
                            .map(
                              ([xx, yy]) =>
                                `${x1 + (w * xx) / r.effective_lengths_m[i]},${y - depth / 2 + (depth * yy) / (m.section.h_cm * 10)}`,
                            )
                            .join(" ")}
                        >
                          <title>{`${g.count} HA${g.phi_mm} · longueur développée ${fmt(g.length_m, 3)} m`}</title>
                        </polyline>
                      )),
                    ),
                  )}
                </g>
                <SpacingProbe
                  positions={r.shear[i].positions_m}
                  origin={x1}
                  scale={w / r.effective_lengths_m[i]}
                  cross={y - depth * 0.35}
                  extent={depth * 0.7}
                  phi={m.detailing.phi_t_mm}
                  units={u}
                />
              </>
            )}
            {r &&
              isDiagram &&
              view !== "cutoff" &&
              [true, false].map((upper) => {
                const points = traces[i].map((p: any) => [
                  x1 + (w * p.x_m) / r.effective_lengths_m[i],
                  y -
                    (view !== "V"
                      ? upper
                        ? p.Mmax_kNm
                        : p.Mmin_kNm
                      : upper
                        ? p.Vmax_kN
                        : p.Vmin_kN) *
                      amp,
                ]);
                const line = points.map((p: number[]) => p.join(",")).join(" ");
                return (
                  <g key={String(upper)}>
                    <polygon
                      points={`${x1},${y} ${line} ${x2},${y}`}
                      fill={
                        view === "T" ? "#bb8de8" : view !== "V" ? blue : green
                      }
                      fillOpacity=".10"
                    />
                    <polyline
                      points={line}
                      fill="none"
                      stroke={
                        view === "T" ? "#bb8de8" : view !== "V" ? blue : green
                      }
                      strokeWidth={1.8 * u}
                    />
                  </g>
                );
              })}
            {r &&
              view === "cutoff" &&
              (["bottom", "top"] as const).map((nappe) => {
                const sign = nappe === "bottom" ? 1 : -1;
                const data = r.bars[i][nappe].epure;
                return (
                  <g key={nappe}>
                    {(["demand_kNm", "capacity_kNm"] as const).map((key) => (
                      <polyline
                        key={key}
                        points={data
                          .map(
                            (p: any) =>
                              `${x1 + (w * p.x_m) / r.effective_lengths_m[i]},${y - sign * p[key] * amp}`,
                          )
                          .join(" ")}
                        fill="none"
                        stroke={key === "demand_kNm" ? blue : orange}
                        strokeDasharray={
                          key === "demand_kNm" ? `${4 * u} ${3 * u}` : undefined
                        }
                        strokeWidth={1.4 * u}
                      />
                    ))}
                    {r.bars[i][nappe].groups.map((b: any, j: number) => (
                      <g
                        key={j}
                        stroke={orange}
                        strokeWidth={u}
                        fontSize={10 * u}
                      >
                        <line
                          x1={
                            x1 +
                            (w * Math.max(0, b.start_m)) /
                              r.effective_lengths_m[i]
                          }
                          x2={
                            x1 +
                            (w * Math.min(r.effective_lengths_m[i], b.end_m)) /
                              r.effective_lengths_m[i]
                          }
                          y1={y + sign * (150 + j * 20) * u}
                          y2={y + sign * (150 + j * 20) * u}
                        />
                        <text
                          stroke="none"
                          fill={orange}
                          fontSize={10 * u}
                          textAnchor="middle"
                          x={(x1 + x2) / 2}
                          y={y + sign * (150 + j * 20) * u - 4 * u}
                        >
                          {b.count} HA{b.phi_mm} · {fmt(b.length_m, 2)} m
                        </text>
                      </g>
                    ))}
                  </g>
                );
              })}
            {annotations && (
              <g fontSize={text} fill="var(--foreground)" textAnchor="middle">
                <text
                  x={(x1 + x2) / 2}
                  y={
                    y +
                    (isDiagram
                      ? (view === "cutoff"
                          ? Math.max(
                              185,
                              170 +
                                ((r?.bars[i].bottom.groups.length ?? 1) - 1) *
                                  20,
                            )
                          : 145) * u
                      : physical
                        ? depth / 2 + 42 * u
                        : 70 * u)
                  }
                >
                  {compact ? `T${i + 1}` : s.name} · {fmt(s.ln_m, 2)} m
                </text>
                {!isDiagram && view === "structure" && (
                  <g data-testid="rc-beam-load-labels" data-span={i}>
                    {(["G", "Q"] as const).map((family, row) => {
                      const label = `${family} = ${fmt(family === "G" ? s.g_kN_m : s.q_kN_m, 1)}${m.spans.length === 1 ? " kN/m" : ""}`;
                      const available = Math.max(1, w - 18),
                        naturalWidth = label.length * text * 0.62;
                      return (
                        <text
                          key={family}
                          data-load-family={family}
                          x={(x1 + x2) / 2}
                          y={y - (90 - row * 18) * u}
                          fontSize={text}
                          textLength={
                            naturalWidth > available ? available : undefined
                          }
                          lengthAdjust={
                            naturalWidth > available
                              ? "spacingAndGlyphs"
                              : undefined
                          }
                        >
                          {label}
                        </text>
                      );
                    })}
                  </g>
                )}
                {view === "steel" && design && (
                  <>
                    <text
                      x={(x1 + x2) / 2}
                      y={y - depth / 2 - 12 * u}
                      fill={orange}
                    >
                      {r.bars[i].top.groups
                        .map((b: any) => `${b.count} HA${b.phi_mm}`)
                        .join(" + ")}{" "}
                      · haut
                    </text>
                    <text
                      x={(x1 + x2) / 2}
                      y={y + depth / 2 + 21 * u}
                      fill={orange}
                    >
                      {r.bars[i].bottom.groups
                        .map((b: any) => `${b.count} HA${b.phi_mm}`)
                        .join(" + ")}{" "}
                      · bas
                    </text>
                  </>
                )}
                {isDiagram && view !== "cutoff" && design && (
                  <text
                    x={(x1 + x2) / 2}
                    y={Math.max(
                      (compact ? 153 : 133) * u,
                      y - plottedPeak * amp - 16 * u,
                    )}
                    fill={
                      view === "T" ? "#bb8de8" : view !== "V" ? blue : green
                    }
                  >
                    {fmt(plottedPeak, 1)} {view !== "V" ? "kN·m" : "kN"}
                  </text>
                )}
              </g>
            )}
          </g>
        );
      })}
      {xs.map((x, j) => (
        <g
          key={j}
          data-element={`support:${j}`}
          tabIndex={0}
          role="button"
          aria-label={`Sélectionner l’appui ${j + 1}`}
        >
          {physical ? (
            <g
              data-testid={`rc-physical-support-${j}`}
              data-width-m={m.supports[j].width_m}
            >
              <title>{`Poteau d’appui ${j + 1} · largeur ${fmt(m.supports[j].width_m * 100, 1)} cm`}</title>
              <rect
                data-selection-bounds
                x={x - (m.supports[j].width_m * physical.scale) / 2}
                y={y - depth / 2 - supportStub / 2}
                width={m.supports[j].width_m * physical.scale}
                height={depth + 1.5 * supportStub}
                fill="transparent"
                stroke="var(--foreground)"
                strokeWidth={1.5 * u}
              />
              {annotations && (
                <g fill="var(--foreground)" fontSize={9 * u}>
                  <line
                    x1={x - (m.supports[j].width_m * physical.scale) / 2}
                    x2={x + (m.supports[j].width_m * physical.scale) / 2}
                    y1={supportBottom + 7 * u}
                    y2={supportBottom + 7 * u}
                    stroke="var(--muted-foreground)"
                    strokeWidth={u}
                  />
                  <text
                    x={x}
                    y={supportBottom + (21 + (j % 2) * 14) * u}
                    textAnchor="middle"
                  >{`b${j + 1} = ${fmt(m.supports[j].width_m * 100, 1)} cm`}</text>
                </g>
              )}
            </g>
          ) : (
            <>
              <rect
                data-selection-bounds
                x={x - 16 * u}
                y={y + depth / 2}
                width={32 * u}
                height={28 * u}
                fill="transparent"
              />
              <path
                data-testid="rc-rdm-support"
                d={`M${x},${y + depth / 2}l${-11 * u},${18 * u}h${22 * u}Z`}
                fill="var(--card)"
                stroke="var(--foreground)"
                strokeWidth={1.5 * u}
              />
              {m.supports[j].condition === "fixed" && (
                <line
                  x1={x}
                  x2={x}
                  y1={y - 25 * u}
                  y2={y + 25 * u}
                  stroke="var(--foreground)"
                  strokeWidth={4 * u}
                />
              )}
            </>
          )}
        </g>
      ))}
      {!isDiagram && (
        <ReinforcedSection
          model={m}
          result={r}
          design={selected ?? r?.spans?.[0]}
          x={500}
          y={
            physical
              ? y + sectionGap + 115 * physicalSectionScale
              : compact
                ? y + 165 * u
                : y + 112 * u + 115 * detailScale
          }
          scale={
            physical ? physicalSectionScale : compact ? u * 0.55 : detailScale
          }
          labelScale={u}
          compactLabels={compact}
          labels={annotations}
        />
      )}
    </g>
  );
}

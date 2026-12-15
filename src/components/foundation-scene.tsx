import { useCanvasGeometry } from "./playground";
import {
  foundationBarPositions,
  foundationBarSection,
} from "@/domain/foundation-drawing";
import { num, type Foundation, type foundationRows } from "@/domain/foundation";
import { soilIntervals } from "@/domain/foundation-soil";

export type FoundationView = "structure" | "terrain" | "steel";
type Calculation = ReturnType<typeof foundationRows>["calculation"];
const steelInk = ["#dd565c", "#5394e7"];
const loadInk = "var(--primary)";

/** Same section and bar geometry as the plan, on the shared BA canvas. */
export function FoundationScene({
  f,
  strip,
  calculation,
  view,
  combination,
  cut,
}: {
  f: Foundation;
  strip: boolean;
  calculation?: Calculation;
  view: FoundationView;
  combination: number;
  cut: 0 | 1;
}) {
  const { height, units } = useCanvasGeometry();
  const stacked = units > 1.55;
  const font = 12 * units;
  if (view === "terrain") return <Terrain f={f} />;

  const L = strip ? 1 : f.L;
  const planX = stacked ? 500 : 270;
  const sectionX = stacked ? 500 : 735;
  const planTop = (view === "steel" ? 198 : 246) * units;
  const sectionGap = 8.25 * font;
  const drawingSpace = Math.max(
    64 * units,
    height - planTop - sectionGap - 130 * units,
  );
  const planScale = Math.min(
    (stacked ? 620 : 340) / f.B,
    (stacked ? drawingSpace * 0.68 : height * 0.43) / L,
  );
  const pw = f.B * planScale,
    pl = L * planScale;
  const planY = stacked ? planTop + pl / 2 : height * 0.49;
  const left = planX - pw / 2,
    top = planY - pl / 2;
  const b = Math.min(f.b, f.B) * planScale;
  const l = (strip ? L : Math.min(f.l, L)) * planScale;
  const span = cut === 0 ? f.B : L;
  const support = Math.min(cut === 0 ? f.b : f.l, span);
  const sectionScale = Math.min(
    (stacked ? 670 : 375) / span,
    (stacked ? drawingSpace * 0.32 : height * 0.22) / f.h,
  );
  const sw = span * sectionScale,
    sh = f.h * sectionScale,
    cw = support * sectionScale;
  const sectionLeft = sectionX - sw / 2;
  const surface = stacked ? top + pl + sectionGap : height * 0.49 - sh / 2;
  const base = surface + sh;
  const row = calculation?.geo.rows[combination];
  const eccentricity = row?.signedE;
  const markerX =
    planX +
    Math.max(-f.B / 2, Math.min(f.B / 2, eccentricity ?? 0)) * planScale;
  const effectiveWidth = row ? (row.effective * planScale) / L : 0;
  const axes = view === "steel" ? (calculation?.rc?.axes ?? []) : [];
  const axis = axes[cut],
    other = axes[1 - cut];
  const barDepth = (i: number) =>
    ((f.cover + f.phi * (0.5 + i)) / 1000) * sectionScale;
  const label = cut === 0 ? "A" : "B";

  return (
    <g fontSize={font} fill="currentColor" strokeLinejoin="round">
      <text
        x={planX}
        y={top - (stacked ? 1.2 : 2.2) * font}
        textAnchor="middle"
      >
        {strip ? "Plan · bande de 1 m" : "Vue en plan"}
      </text>
      <rect
        x={left}
        y={top}
        width={pw}
        height={pl}
        className="footing-concrete"
      />
      {view === "structure" && effectiveWidth > 0 && effectiveWidth < pw && (
        <rect
          x={markerX - effectiveWidth / 2}
          y={top}
          width={effectiveWidth}
          height={pl}
          className="footing-effective"
        />
      )}
      <rect
        x={planX - b / 2}
        y={planY - l / 2}
        width={b}
        height={l}
        className="footing-support"
      />
      <path
        d={
          cut === 0
            ? `M${left - font} ${planY}h${pw + 2 * font}`
            : `M${planX} ${top - font}v${pl + 2 * font}`
        }
        className="footing-section-line"
      />
      {[0, 1].map((end) => (
        <text
          key={end}
          x={
            cut === 0
              ? left + end * pw + (end ? font : -font)
              : planX + 0.7 * font
          }
          y={
            cut === 0
              ? planY - 0.5 * font
              : top + end * pl + (end ? 1.1 * font : -0.5 * font)
          }
          textAnchor="middle"
        >
          {label}
        </text>
      ))}
      {axes.map((a, i) => {
        const horizontal = i === 0;
        const offset = ((a.hook?.endOffset ?? f.cover) * planScale) / 1000;
        return foundationBarPositions(
          a,
          strip,
          horizontal ? planY : planX,
          horizontal ? pl : pw,
          (f.cover * planScale) / 1000,
          (f.phi * planScale) / 2000,
          planScale,
        ).map((pos, j) => (
          <g key={a.label + j} stroke={steelInk[i]}>
            <line
              x1={horizontal ? left + offset : pos}
              y1={horizontal ? pos : top + offset}
              x2={horizontal ? left + pw - offset : pos}
              y2={horizontal ? pos : top + pl - offset}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ));
      })}
      {view === "structure" && (
        <circle cx={planX} cy={planY} r={0.22 * font} fill="currentColor" />
      )}
      {view === "structure" && eccentricity != null && (
        <circle
          cx={markerX}
          cy={planY}
          r={0.43 * font}
          fill="none"
          stroke={loadInk}
          strokeWidth={1.6}
          vectorEffect="non-scaling-stroke"
        />
      )}
      <text
        x={planX}
        y={top + pl + (stacked ? 1.65 : 2.35) * font}
        textAnchor="middle"
      >
        B {num(f.B)} m{strip ? "" : ` · L ${num(L)} m`}
      </text>
      {view === "structure" && eccentricity != null && (
        <text
          x={planX}
          y={top + pl + (stacked ? 2.75 : 3.85) * font}
          textAnchor="middle"
          fill={loadInk}
        >
          eB = {num(eccentricity)} m
          {Math.abs(eccentricity) > f.B / 2 ? " · hors emprise" : ""}
        </text>
      )}
      <text
        x={sectionX}
        y={surface - (stacked ? 4.45 : 5.1) * font}
        textAnchor="middle"
      >
        Coupe {label}–{label}
      </text>
      <rect
        x={sectionLeft}
        y={surface}
        width={sw}
        height={sh}
        className="footing-concrete"
      />
      <rect
        x={sectionX - cw / 2}
        y={surface - 2 * font}
        width={cw}
        height={2 * font}
        className="footing-support"
      />
      {view === "structure" && (
        <g fill={loadInk}>
          <path
            d={`M${sectionX} ${surface - 3.9 * font}v${1.5 * font}m${-0.45 * font} ${-0.5 * font}l${0.45 * font} ${0.5 * font}l${0.45 * font} ${-0.5 * font}`}
            stroke={loadInk}
            fill="none"
            strokeWidth="1.4"
            vectorEffect="non-scaling-stroke"
          />
          <title>Effort vertical du porteur</title>
        </g>
      )}
      {axis && (
        <polyline
          fill="none"
          stroke={steelInk[cut]}
          strokeWidth="1.7"
          vectorEffect="non-scaling-stroke"
          points={foundationBarSection(
            axis.hook,
            sectionLeft,
            sectionLeft + sw,
            base - barDepth(cut),
            (f.cover * sectionScale) / 1000,
            sectionScale / 1000,
          )
            .map((p) => p.join(","))
            .join(" ")}
        />
      )}
      {other &&
        foundationBarPositions(
          other,
          strip,
          sectionX,
          sw,
          (f.cover * sectionScale) / 1000,
          (f.phi * sectionScale) / 2000,
          sectionScale,
        ).map((pos, i) => (
          <circle
            key={i}
            cx={pos}
            cy={base - barDepth(1 - cut)}
            r={Math.max((f.phi * sectionScale) / 2000, 1.4 * units)}
            fill={steelInk[1 - cut]}
          />
        ))}
      <text x={sectionX} y={base + 1.8 * font} textAnchor="middle">
        {cut === 0 ? "B" : "L"} {num(span)} m · h {num(f.h)} m
      </text>
      {axis && (
        <text
          x={sectionX}
          y={base + 3.3 * font}
          textAnchor="middle"
          fill="currentColor"
        >
          {axis.count} HA{f.phi}
          {strip ? "/m" : ""} ·{" "}
          {axis.hook ? "2 crochets à 90°" : "barres droites"}
        </text>
      )}
      {view === "structure" && (
        <text
          x={sectionX}
          y={base + 3.3 * font}
          textAnchor="middle"
          fill={loadInk}
        >
          N ={" "}
          {num(
            calculation?.geo.rows[combination]?.N ??
              [f.ultimate, f.service, f.sustained][combination],
          )}{" "}
          {strip ? "kN/m" : "kN"}
        </text>
      )}
    </g>
  );
}

function Terrain({ f }: { f: Foundation }) {
  const { height, units } = useCanvasGeometry();
  const rows = soilIntervals(f.soilLayers);
  const font = 12 * units;
  const y = Math.max((units > 1.55 ? 177 : 130) * units, height * 0.25);
  if (!rows.length)
    return (
      <text
        x="500"
        y={height / 2}
        fontSize={font}
        textAnchor="middle"
        fill="currentColor"
      >
        Aucune couche de terrain renseignée
      </text>
    );
  const x = units > 1.55 ? 90 : 250;
  const width = units > 1.55 ? 225 : 190;
  const profileHeight = height * 0.44;
  const depth = Math.max(rows.at(-1)!.bottom, f.embedment);
  const at = (d: number) => y + (d / depth) * profileHeight;
  const spacing = Math.min(2.2 * font, profileHeight / rows.length);
  return (
    <g fontSize={font} fill="currentColor">
      <text x={x} y={y - 1.4 * font}>
        Coupe stratigraphique
      </text>
      {rows.map((layer, i) => {
        const name = layer.name || `Couche ${layer.number}`;
        const nameLength = units > 1.55 ? 26 : 35;
        const label =
          name.length > nameLength ? name.slice(0, nameLength - 1) + "…" : name;
        const legendY = y + (i + 0.7) * spacing;
        return (
          <g key={layer.number}>
            <title>
              {name} · {num(layer.top)}–{num(layer.bottom)} m
            </title>
            <rect
              x={x}
              width={width}
              y={at(layer.top)}
              height={at(layer.bottom) - at(layer.top)}
              fill={layer.color}
              stroke="var(--border)"
              vectorEffect="non-scaling-stroke"
            />
            <rect
              x={x + width + font}
              y={legendY - 0.6 * font}
              width={0.55 * font}
              height={0.55 * font}
              fill={layer.color}
            />
            <text
              x={x + width + 2 * font}
              y={legendY}
              style={{ fontSize: Math.min(font, 0.9 * spacing) }}
            >
              {label}
            </text>
          </g>
        );
      })}
      <path
        d={`M${x - 8} ${at(f.embedment)}h${width + 16}`}
        className="footing-section-line"
      />
      <text x={x} y={y + profileHeight + 1.8 * font}>
        Base de la semelle D = {num(f.embedment)} m
      </text>
    </g>
  );
}

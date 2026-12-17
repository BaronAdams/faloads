import { calculatedSpacingCm } from "@/domain/rc/reinforcement-spacing";
import type { RCWallModel, WallStudyModel } from "@/domain/rc/wall-model";
import type { RCResult } from "@/lib/rc-engine";
import { useCanvasGeometry } from "./playground";
import { fmt } from "@/lib/utils";
import { wallStiffeningSvg } from "@/domain/rc/wall-stiffening-drawing";
/** Reinforcement views; section proportions follow the entered geometry. */
export function WallStudyDrawing({
  model: m,
  result: r,
  view = "geometry",
}: {
  model: WallStudyModel;
  result?: RCResult;
  view?: "geometry" | "steel";
}) {
  const { height, units } = useCanvasGeometry(),
    wall = m.kind === "rc-wall",
    s = r?.reinforcement,
    phone = units > 1.8,
    font = Math.min(30, 12 * units),
    ink = "currentColor";
  if (
    m.kind === "rc-wall" &&
    m.geometry.stiffeners?.length &&
    view === "geometry"
  ) {
    const width = Math.min(
      840,
      Math.max(300, ((height - 180 * units) * 480) / 300),
    );
    const high = (width * 300) / 480;
    return (
      <g fill={ink}>
        <g
          transform={`translate(${(1000 - width) / 2} ${Math.max(50 * units, (height - high) / 2 - 25 * units)}) scale(${width / 480})`}
          dangerouslySetInnerHTML={{
            __html: wallStiffeningSvg(
              m.geometry,
              false,
              true,
              (font * 480) / width,
            ),
          }}
        />
        {s && (
          <text
            x="500"
            y={height - 45 * units}
            textAnchor="middle"
            fontSize={font}
          >
            Disposition uniforme : HA{s.phi_mm} /{" "}
            {calculatedSpacingCm(s.spacing_cm)} cm par face
          </text>
        )}
      </g>
    );
  }
  const L = m.geometry.length_m,
    Hm = wall ? m.geometry.height_m : m.geometry.h_m,
    scale = Math.min(560 / L, (height - 330) / Hm),
    W = L * scale,
    H = wall ? Hm * scale : Math.max(50, Hm * scale),
    left = (1000 - W) / 2,
    right = left + W,
    top = Math.max(130, (height - H) / 2 - (wall ? (phone ? 100 : 40) : 150)),
    bottom = top + H;
  const sectionScale = wall
      ? 1
      : 150 / Math.max(m.geometry.b_m, m.geometry.h_m),
    sectionW = wall ? 0 : m.geometry.b_m * sectionScale,
    sectionH = wall ? 0 : m.geometry.h_m * sectionScale,
    sectionX = 500 - sectionW / 2,
    sectionY = bottom + font * 5.5,
    linkOffset =
      ((m.detailing.cnom_mm + m.detailing.linkPhi_mm / 2) / 1000) *
      sectionScale,
    barOffset =
      ((m.detailing.cnom_mm + m.detailing.linkPhi_mm + (s?.phi_mm ?? 8) / 2) /
        1000) *
      sectionScale;
  const sv = s?.spacing_cm ?? 20,
    sh = s?.horizontalSpacing_cm ?? 20,
    nv = Math.min(50, Math.max(2, Math.ceil((L * 100) / sv))),
    nh = Math.min(40, Math.max(2, Math.ceil((Hm * 100) / sh)));
  return (
    <g className="wall-study-drawing" fontSize={font} fill={ink}>
      <text x="500" y={top - 120} textAnchor="middle" fontSize={font * 1.2}>
        {wall
          ? m.geometry.stiffeners?.length
            ? "Voile principal · élévation et nappes"
            : "Voile · élévation et nappes"
          : "Chaînage · cage et continuité"}
      </text>
      <rect
        x={left}
        y={top}
        width={W}
        height={H}
        fill="var(--muted)"
        stroke={ink}
        strokeWidth="1.5"
      />
      {wall ? (
        <>
          {(m.geometry.stiffeners ?? []).map((st, i) => (
            <g key={i}>
              <rect
                x={left + st.position_m * scale}
                y={top}
                width={st.thickness_m * scale}
                height={H}
                fill="var(--accent)"
                stroke="var(--primary)"
              />
              <text
                x={left + (st.position_m + st.thickness_m / 2) * scale}
                y={top - 12 * units}
                textAnchor="middle"
                fontSize={font}
              >
                R{i + 1}
              </text>
            </g>
          ))}
          {Array.from({ length: nv + 1 }, (_, i) => (
            <line
              key={`v${i}`}
              x1={left + 12 + ((W - 24) * i) / nv}
              x2={left + 12 + ((W - 24) * i) / nv}
              y1={top + 12}
              y2={bottom - 12}
              stroke="#dd565c"
              strokeWidth="1.3"
              vectorEffect="non-scaling-stroke"
            >
              <title>
                {s
                  ? `Verticales : HA${s.phi_mm} / ${fmt(sv)} cm par face`
                  : "Armatures indicatives — calcul à lancer"}
              </title>
            </line>
          ))}
          {Array.from({ length: nh + 1 }, (_, i) => (
            <line
              key={`h${i}`}
              x1={left + 12}
              x2={right - 12}
              y1={top + 12 + ((H - 24) * i) / nh}
              y2={top + 12 + ((H - 24) * i) / nh}
              stroke="#5394e7"
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            >
              <title>
                {s
                  ? `Horizontales : HA${s.horizontalPhi_mm} / ${fmt(sh)} cm par face`
                  : "Armatures indicatives — calcul à lancer"}
              </title>
            </line>
          ))}
          <path
            d={`M${left - 8},${bottom + 8}h${W + 16}`}
            fill="none"
            stroke={ink}
            strokeWidth="3"
          />
          <path
            d={`M500,${top - 60}v45m-9,-12l9,12l9,-12`}
            fill="none"
            stroke="#edb44b"
            strokeWidth="2"
          />
          <text x="500" y={top - 72} textAnchor="middle">
            N = {fmt(m.loads.NEd_kN)} kN
          </text>
          <text x="500" y={bottom + font * 4} textAnchor="middle">
            H = {fmt(m.geometry.height_m)} m · t = {fmt(m.geometry.thickness_m)}{" "}
            m
          </text>
          <text x="500" y={bottom + font * 5.5} textAnchor="middle">
            M∥ {fmt(m.loads.MEd_in_kNm)} · M⊥ {fmt(m.loads.MEd_out_kNm)} kN·m
          </text>
        </>
      ) : (
        <>
          <path
            d={`M${left + 10},${top + 10}h${W - 20}M${left + 10},${bottom - 10}h${W - 20}`}
            fill="none"
            stroke="#dd565c"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
          {Array.from({ length: 14 }, (_, i) => (
            <line
              key={i}
              x1={left + 20 + ((W - 40) * i) / 13}
              x2={left + 20 + ((W - 40) * i) / 13}
              y1={top + 6}
              y2={bottom - 6}
              stroke={ink}
              strokeWidth="1.1"
              vectorEffect="non-scaling-stroke"
            >
              <title>
                Cadres de maintien schématiques — implantation à détailler
              </title>
            </line>
          ))}
          <text x="500" y={top - 40} textAnchor="middle">
            Traction N = {fmt(m.loads.NEd_kN)} kN
          </text>
          <text x="500" y={sectionY - font * 1.1} textAnchor="middle">
            Coupe transversale
          </text>
          <g
            data-testid="tie-section"
            transform={`translate(${sectionX} ${sectionY})`}
          >
            <rect
              data-testid="tie-section-outline"
              width={sectionW}
              height={sectionH}
              fill="var(--muted)"
              stroke={ink}
            />
            <rect
              x={linkOffset}
              y={linkOffset}
              width={Math.max(1, sectionW - 2 * linkOffset)}
              height={Math.max(1, sectionH - 2 * linkOffset)}
              fill="none"
              stroke={ink}
            />
            {Array.from({ length: s?.n ?? 4 }, (_, i) => {
              const n = s?.n ?? 4,
                per = n / 2;
              return (
                <circle
                  key={i}
                  cx={
                    per === 1
                      ? sectionW / 2
                      : barOffset +
                        ((sectionW - 2 * barOffset) * (i % per)) / (per - 1)
                  }
                  cy={i < per ? barOffset : sectionH - barOffset}
                  r={Math.max(
                    2,
                    2 * units,
                    ((s?.phi_mm ?? 8) / 2000) * sectionScale,
                  )}
                  fill="#dd565c"
                />
              );
            })}
          </g>
          <text
            x="500"
            y={sectionY + sectionH + font * 1.8}
            textAnchor="middle"
          >
            {fmt(m.geometry.b_m)} × {fmt(m.geometry.h_m)} m
          </text>
        </>
      )}
      <path
        d={`M${left},${bottom + font * 1.5}h${W}m-${W},-6v12m${W},-12v12`}
        fill="none"
        stroke={ink}
      />
      <text x="500" y={bottom + font * 3} textAnchor="middle">
        L = {fmt(L)} m
      </text>
      <text
        x="500"
        y={wall ? bottom + font * 7.5 : sectionY + sectionH + font * 3.5}
        textAnchor="middle"
        fontSize={phone ? font * 0.85 : font}
      >
        {r
          ? wall
            ? `Verticales HA${s.phi_mm} / ${calculatedSpacingCm(s.spacing_cm)} cm par face`
            : `${s.n} HA${s.phi_mm} · As = ${fmt(s.As_real_cm2)} cm²`
          : "Schéma indicatif · calcul à lancer"}
      </text>
      {wall && (
        <>
          <text
            x="500"
            y={bottom + font * 9.2}
            textAnchor="middle"
            fontSize={phone ? font * 0.85 : font}
            fill="#5394e7"
          >
            {s
              ? `Horizontales HA${s.horizontalPhi_mm} / ${calculatedSpacingCm(s.horizontalSpacing_cm)} cm par face`
              : "Horizontales · armatures à calculer"}
          </text>
          <WallFaceCut
            model={m}
            result={r}
            x={phone ? 360 : 810}
            y={phone ? bottom + font * 14 : top + H / 2}
            availableWidth={phone ? 280 : 150}
            maxHeight={phone ? 140 : 110}
            font={phone ? font * 0.8 : font}
            units={units}
          />
        </>
      )}
    </g>
  );
}
function WallFaceCut({
  model: m,
  result: r,
  x,
  y,
  availableWidth,
  maxHeight,
  font,
  units,
}: {
  model: RCWallModel;
  result?: RCResult;
  x: number;
  y: number;
  availableWidth: number;
  maxHeight: number;
  font: number;
  units: number;
}) {
  const s = r?.reinforcement,
    t = m.geometry.thickness_m,
    scale = Math.min(availableWidth / 0.5, maxHeight / t),
    w = 0.5 * scale,
    h = t * scale,
    phi = s?.phi_mm ?? 8,
    ph = s?.horizontalPhi_mm ?? m.detailing.horizontalPhi_mm,
    axis = ((m.detailing.cnom_mm + phi / 2) / 1000) * scale,
    ah = ((m.detailing.cnom_mm + phi + ph / 2) / 1000) * scale;
  return (
    <g
      data-testid="wall-face-cut"
      transform={`translate(${x} ${y})`}
      fontSize={font}
    >
      <text x={w / 2} y={-font * 2.6} textAnchor="middle">
        Deux nappes identiques
      </text>
      <text x={w / 2} y={-font * 1.1} textAnchor="middle">
        Coupe · extrait de 0,50 m
      </text>
      <rect width={w} height={h} fill="var(--muted)" stroke="currentColor" />
      {[ah, h - ah].map((v, i) => (
        <line
          key={i}
          x1="0"
          x2={w}
          y1={v}
          y2={v}
          stroke="#5394e7"
          strokeWidth="1.1"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {[axis, h - axis].map((v, row) => (
        <g key={row}>
          {[0.15, 0.5, 0.85].map((p, i) => (
            <circle
              key={i}
              cx={w * p}
              cy={v}
              r={Math.max(1.2 * units, (phi / 2000) * scale)}
              fill="#dd565c"
            />
          ))}
          <text x={-font} y={v + font * 0.3} textAnchor="end">
            Face {row === 0 ? "A" : "B"}
          </text>
        </g>
      ))}
    </g>
  );
}

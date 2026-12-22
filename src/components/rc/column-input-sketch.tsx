import { useId } from "react";
import type { RCColumnModel, RCAction } from "@/domain/rc/model";
const f = (v: number) => Number(v.toFixed(3)).toLocaleString("fr-FR");
export function ColumnLengthSketch({ model: m }: { model: RCColumnModel }) {
  const g = m.geometry,
    id = useId(),
    explicit = g.effective === "lengths",
    frame = g.effective === "frame";
  const fixedBottom =
    !explicit && !frame && g.end_conditions !== "articule_articule";
  const fixedTop =
    !explicit && !frame && g.end_conditions === "encastre_encastre";
  const freeTop = !explicit && !frame && g.end_conditions === "encastre_libre";
  const support = (y: number, fixed: boolean, top = false) =>
    frame ? (
      <path d={`M160 ${y}h-15l-4 -5l-6 10l-6 -10l-6 10l-4 -5h-16`} />
    ) : explicit ? (
      <circle cx="160" cy={y} r="5" strokeDasharray="3 3" />
    ) : fixed ? (
      <g>
        <path d={`M140 ${y}h40`} />
        {[-16, -8, 0, 8, 16].map((x) => (
          <path key={x} d={`M${160 + x} ${y}l-6 ${top ? -8 : 8}`} />
        ))}
      </g>
    ) : top && freeTop ? null : (
      <g>
        <circle cx="160" cy={y} r="4" />
        <path d={`M160 ${y}l-11 ${top ? -12 : 12}h22Z`} />
      </g>
    );
  const factor = {
    articule_articule: 1,
    encastre_articule: 0.7,
    encastre_encastre: 0.5,
    encastre_libre: 2,
    encastre_guide: 1,
  }[g.end_conditions];
  const description = explicit
    ? "Appuis réels à préciser"
    : frame
      ? "Souplesses du portique"
      : freeTop
        ? "Encastrement en pied, tête libre"
        : "Liaisons classiques";
  return (
    <figure className="rc-input-figure">
      <div className="rc-length-sketch">
        <div className="rc-length-diagram">
          <svg viewBox="90 10 110 155" role="img" aria-labelledby={id}>
            <title id={id}>
              Schéma mécanique du poteau et définition des longueurs de
              flambement
            </title>
            <desc>{description}</desc>
            <g stroke="currentColor" fill="none" strokeWidth="1.6">
              <path d="M160 36v112" strokeWidth="4" />
              {support(148, fixedBottom)}
              {g.end_conditions === "encastre_guide" && !explicit && !frame ? (
                <g>
                  <rect x="154" y="28" width="12" height="16" />
                  <path d="M146 22v27m28-27v27" />
                </g>
              ) : (
                support(36, fixedTop, true)
              )}
              <path d="M110 36v112m-4-106l4-6l4 6m-8 100l4 6l4-6" />
            </g>
          </svg>
          <span>l = {f(g.l_m)} m</span>
        </div>
        <div className="rc-length-values">
          <p>
            {explicit
              ? `l₀,y = ${f(g.l0y_m)} m`
              : frame
                ? `k₁ = ${f(g.k1)}`
                : `l₀ = ${f(factor * g.l_m)} m`}
          </p>
          <p>
            {explicit
              ? `l₀,z = ${f(g.l0z_m)} m`
              : frame
                ? `k₂ = ${f(g.k2)}`
                : `l₀ / l = ${f(factor)}`}
          </p>
          <p>{description}</p>
        </div>
      </div>
      <figcaption>
        {explicit
          ? "Les longueurs imposées ne définissent pas les appuis réels."
          : frame
            ? "Les ressorts représentent les souplesses d’extrémité du portique."
            : "Schéma de principe des liaisons choisies."}
      </figcaption>
    </figure>
  );
}
export function ColumnActionSketch({
  model: m,
  action: a,
  verticalLabel,
}: {
  model: RCColumnModel;
  action: RCAction;
  verticalLabel?: string;
}) {
  const id = useId(),
    ey = a.eccentricity_m.y,
    ez = a.eccentricity_m.z,
    b = (m.section.type === "circ" ? m.section.a_cm : m.section.b_cm) / 100,
    h = (m.section.type === "circ" ? m.section.a_cm : m.section.h_cm) / 100;
  const k = Math.min(
      90 / b,
      80 / h,
      65 / Math.max(Math.abs(ey), 0.01),
      65 / Math.max(Math.abs(ez), 0.01),
    ),
    cx = 120,
    cy = 108,
    px = cx + ez * k,
    py = cy - ey * k;
  return (
    <figure className="rc-input-figure">
      <div className="rc-action-views">
        <svg viewBox="0 0 240 195" role="img" aria-labelledby={id}>
          <title id={id}>
            Charge {verticalLabel ?? a.category} et forces horizontales du
            poteau
          </title>
          <defs>
            <marker
              id={id + "arrow"}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5L0 10Z" fill="currentColor" />
            </marker>
          </defs>
          <g stroke="currentColor" fill="none" strokeWidth="1.4">
            <rect x="82" y="65" width="22" height="105" />
            <path d="M75 170h36m-31 0l-7 8m17-8l-7 8m17-8l-7 8m17-8l-7 8" />
            <path
              d={a.N_kN < 0 ? "M93 52V21" : "M93 21V58"}
              markerEnd={`url(#${id}arrow)`}
            />
            {a.transverse.length ? (
              a.transverse.flatMap((v, i) => {
                const value = v.type === "point" ? v.F_kN : v.q_kN_m;
                return Array.from(
                  { length: v.type === "uniform" ? 7 : 1 },
                  (_, j) => (
                    <path
                      key={`${i}-${j}`}
                      d={`M${value < 0 ? 150 : 40} ${v.type === "uniform" ? 72 + j * 15 : 170 - (105 * v.z_m) / m.geometry.l_m}h${value < 0 ? -42 : 40}`}
                      opacity={value === 0 ? 0.35 : 1}
                      markerEnd={`url(#${id}arrow)`}
                    />
                  ),
                );
              })
            ) : (
              <path
                d="M40 110h40"
                strokeDasharray="4 3"
                markerEnd={`url(#${id}arrow)`}
              />
            )}
          </g>
          <g fill="currentColor" fontSize="14">
            <text x="22" y="15">
              Élévation
            </text>
            <text x="111" y="40">
              {verticalLabel ?? a.category} = {f(a.N_kN)} kN
            </text>
            <text x="100" y="188">
              H
              {a.transverse.length
                ? ` : ${a.transverse.length} charge(s)`
                : verticalLabel
                  ? " : mode actions"
                  : " : à ajouter"}
            </text>
          </g>
        </svg>
        <svg viewBox="0 0 240 210" role="img" aria-labelledby={id + "plan"}>
          <title id={id + "plan"}>
            Vue en plan et excentricités ey ez du poteau
          </title>
          <g stroke="currentColor" fill="none" strokeWidth="1.4">
            {m.section.type === "circ" ? (
              <ellipse cx={cx} cy={cy} rx={(b * k) / 2} ry={(h * k) / 2} />
            ) : (
              <rect
                x={cx - (b * k) / 2}
                y={cy - (h * k) / 2}
                width={b * k}
                height={h * k}
              />
            )}
            <path
              d={`M${cx - 60} ${cy}h120m-60-60v120`}
              strokeDasharray="3 3"
            />
            <path d={`M${cx} ${cy}H${px}V${py}`} stroke="var(--primary)" />
            <circle cx={px} cy={py} r="4" fill="var(--primary)" />
          </g>
          <g fill="currentColor" fontSize="14">
            <text x="55" y="15">
              Vue en plan · charge N
            </text>
            <text x="173" y="112">
              Plan z
            </text>
            <text x="125" y="47">
              Plan y
            </text>
          </g>
        </svg>
      </div>
      <p className="rc-input-values">
        e_y = {f(ey)} m · e_z = {f(ez)} m
      </p>
      <figcaption>
        Le point bleu situe la charge verticale par rapport au centre. Les
        moments dus aux excentricités sont calculés avec N × e ; les charges
        horizontales sont traitées séparément. Le plan y correspond à h, le plan
        z à b.
      </figcaption>
    </figure>
  );
}

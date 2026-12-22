import { useId } from "react";
import { columnMath } from "./column-sketch-math";
import type { RCColumnModel } from "@/domain/rc/model";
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
      <g>
        <rect x="104" y={y - 6} width="92" height="12" fill="var(--muted)" />
        <path
          d={`M104 ${y + 6}l12 -12m8 12l12 -12m8 12l12 -12m8 12l12 -12m8 12l12 -12`}
        />
        <path d={`M160 ${top ? y - 18 : y + 6}v12`} strokeWidth="4" />
      </g>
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
      ? "Deux planchers ; bâtiment contreventé par ailleurs"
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
                ? g.braced
                  ? `l₀ = ${f(0.5 * g.l_m * Math.sqrt((1 + g.k1 / (0.45 + g.k1)) * (1 + g.k2 / (0.45 + g.k2))))} m`
                  : "l₀ à définir"
                : `l₀ = ${f(factor * g.l_m)} m`}
          </p>
          <p>
            {explicit
              ? `l₀,z = ${f(g.l0z_m)} m`
              : frame
                ? `k₁ = ${f(g.k1)} ; k₂ = ${f(g.k2)}`
                : `l₀ / l = ${f(factor)}`}
          </p>
          <p>{description}</p>
        </div>
      </div>
      <figcaption>
        {explicit
          ? "Les longueurs imposées ne définissent pas les appuis réels."
          : frame
            ? "Les planchers limitent la rotation selon leurs raideurs relatives k₁ et k₂. Leur présence ne justifie pas à elle seule le contreventement du bâtiment."
            : "Schéma de principe des liaisons choisies."}
      </figcaption>
    </figure>
  );
}
function MathLabel({
  name,
  x,
  y,
  width = 24,
  height = 20,
}: {
  name: keyof typeof columnMath;
  x: number;
  y: number;
  width?: number;
  height?: number;
}) {
  const math = columnMath[name];
  return (
    <svg
      x={x}
      y={y}
      width={width}
      height={height}
      viewBox={math.viewBox}
      data-latex={math.tex}
      aria-label={math.tex}
      dangerouslySetInnerHTML={{ __html: math.body }}
    />
  );
}
/** A fixed reference: the entered values never move its point or load arrows. */
export function ColumnActionSketch() {
  const id = useId();
  return (
    <figure className="rc-input-figure" data-testid="column-load-reference">
      <div className="rc-action-views">
        <svg
          viewBox="0 0 240 240"
          role="img"
          aria-labelledby={id + "elevation"}
        >
          <title id={id + "elevation"}>
            G et Q appliquées au même poteau ; forces ponctuelles et réparties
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
          <g stroke="currentColor" fill="none" strokeWidth="1.5">
            <rect x="93" y="68" width="32" height="142" />
            <path d="M86 210h46m-40 0l-7 8m17-8l-7 8m17-8l-7 8m17-8l-7 8" />
            <path d="M100 28v34m18-34v34" markerEnd={`url(#${id}arrow)`} />
            <path d="M35 150h52" markerEnd={`url(#${id}arrow)`} />
            {[90, 112, 134, 156, 178].map((y) => (
              <path
                key={y}
                d={`M178 ${y}h-47`}
                markerEnd={`url(#${id}arrow)`}
              />
            ))}
            <path d="M203 68v142m-4-136l4-6l4 6m-8 130l4 6l4-6" />
          </g>
          <g fill="currentColor" fontSize="14">
            <text x="16" y="16">
              Élévation · principe
            </text>
            <text x="211" y="144">
              h
            </text>
          </g>
          <MathLabel name="G" x={67} y={28} />
          <MathLabel name="Q" x={124} y={28} />
          <MathLabel name="F" x={37} y={121} />
          <MathLabel name="q" x={155} y={63} />
        </svg>
        <svg viewBox="0 0 240 240" role="img" aria-labelledby={id + "plan"}>
          <title id={id + "plan"}>
            Repère au centre O de la section et point P de coordonnées ez, ey
          </title>
          <g stroke="currentColor" fill="none" strokeWidth="1.5">
            <rect x="48" y="55" width="132" height="132" />
            <path d="M28 135h178m-8-4l8 4l-8 4M108 207V30m-4 8l4-8l4 8" />
            <path d="M148 85v50m-40-50h40" strokeDasharray="4 3" />
            <circle
              cx="148"
              cy="85"
              r="4"
              fill="var(--primary)"
              stroke="var(--primary)"
            />
          </g>
          <g fill="currentColor" fontSize="14">
            <text x="20" y="16">
              Section · principe
            </text>
          </g>
          <MathLabel name="O" x={83} y={137} width={18} />
          <MathLabel name="z" x={211} y={126} width={16} />
          <MathLabel name="y" x={116} y={25} width={16} />
          <MathLabel name="point" x={148} y={58} width={88} height={21} />
          <MathLabel name="ez" x={117} y={141} width={26} />
          <MathLabel name="ey" x={77} y={99} width={26} />
        </svg>
      </div>
      <figcaption>
        Schémas fixes de principe. G et Q partagent le même point d’application
        P, repéré depuis le centre O par e<sub>z</sub> et e<sub>y</sub>.
        Renseignez les valeurs ci-dessous.
      </figcaption>
    </figure>
  );
}

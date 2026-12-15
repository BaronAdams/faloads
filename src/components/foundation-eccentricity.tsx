import type { Foundation } from "@/domain/foundation";
import { resolveFoundationActions } from "@/domain/foundation-actions";
import { fmt } from "@/lib/utils";
export function FoundationEccentricity({
  foundation,
  strip,
}: {
  foundation: Foundation;
  strip: boolean;
}) {
  const f = resolveFoundationActions(foundation, strip),
    A = f.B * (strip ? 1 : f.L),
    V = f.ultimate + 1.35 * (25 * f.h + f.fill) * A;
  const e = V > 0 ? f.mu / V : 0,
    x = 180 + Math.max(-0.55, Math.min(0.55, e / f.B)) * 260;
  return (
    <figure className="foundation-eccentricity">
      <svg
        viewBox="0 0 440 150"
        role="img"
        aria-label={`Excentricité à l’ELU : ${fmt(e, 3)} m, e = M / V`}
      >
        <rect
          x="50"
          y="38"
          width="260"
          height="83"
          fill="var(--muted)"
          stroke="currentColor"
        />
        <rect
          x="165"
          y="62"
          width="30"
          height="35"
          fill="var(--accent)"
          stroke="currentColor"
        />
        <path
          d="M180 30V130 M40 80H322"
          stroke="currentColor"
          strokeDasharray="4 4"
          opacity=".5"
        />
        <circle cx={x} cy="80" r="5" fill="var(--primary)" />
        <path
          d={`M${x} 8V66m-5-8l5 8 5-8`}
          stroke="var(--primary)"
          fill="none"
          strokeWidth="2"
        />
        <text
          x={Math.max(20, Math.min(360, x + 8))}
          y="21"
          fill="currentColor"
          fontSize="12"
        >
          VEd
        </text>
        {Math.abs(e) > 0.00001 && (
          <path
            d={`M180 106H${x} M180 102V110 M${x} 102V110`}
            fill="none"
            stroke="var(--primary)"
          />
        )}
        <text x="330" y="82" fontSize="12" fill="currentColor">
          +B →
        </text>
        <text x="50" y="144" fontSize="12" fill="currentColor">
          e = M / V = {fmt(e, 3)} m ·{" "}
          {e === 0 ? "charge centrée" : e > 0 ? "vers +B" : "vers −B"}
        </text>
      </svg>
      <figcaption>
        Vue en plan · {f.actions ? "ELU 1,35 G + 1,5 Q" : "ELU fondamental"} ·
        poids propres inclus. Le calcul Béton Armé exige une charge centrée.
      </figcaption>
    </figure>
  );
}

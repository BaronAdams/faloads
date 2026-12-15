import type { RCPlan } from "@/domain/rc/plans";
import { PLAN_COLORS } from "@/domain/rc/plan-data";
import { useCanvasGeometry } from "./playground";

/** Same millimetre primitives as the PDF; the workspace supplies zoom and pan. */
export function WallPlanDrawing({ plan }: { plan: RCPlan }) {
  const { height, units } = useCanvasGeometry();
  const w = Math.min(
    940,
    Math.max(300, ((height - 80 * units) * plan.width) / plan.height),
  );
  const h = (w * plan.height) / plan.width;
  return (
    <svg
      x={(1000 - w) / 2}
      y={Math.max(20 * units, (height - h) / 2)}
      width={w}
      height={h}
      viewBox={`0 0 ${plan.width} ${plan.height}`}
      role="img"
      aria-label={`Plan de ferraillage ${plan.number}`}
    >
      <rect width={plan.width} height={plan.height} fill="#fff" />
      {plan.items.map((p, i) => {
        const color = PLAN_COLORS[p.layer] ?? "#111111";
        if (p.kind === "text")
          return (
            <text
              key={i}
              x={p.x}
              y={p.y}
              dominantBaseline="middle"
              style={{
                fontFamily: "var(--font-sans)",
                fontSize: `${p.size}px`,
              }}
              fontWeight={p.bold ? 600 : 400}
              textAnchor={
                p.anchor === "center"
                  ? "middle"
                  : p.anchor === "right"
                    ? "end"
                    : "start"
              }
              fill="#111"
            >
              {p.text}
            </text>
          );
        if (p.kind === "circle")
          return (
            <circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={p.r}
              stroke={color}
              strokeWidth={0.2}
              fill={["STEEL", "COMPRESSION"].includes(p.layer) ? color : "none"}
            />
          );
        return p.kind === "polygon" ? (
          <polygon
            key={i}
            points={p.points.map((v) => v.join(",")).join(" ")}
            fill={color}
          />
        ) : (
          <polyline
            key={i}
            points={p.points.map((v) => v.join(",")).join(" ")}
            fill="none"
            stroke={color}
            strokeWidth={
              p.layer === "FRAME"
                ? 0.25
                : p.layer === "DIMENSIONS"
                  ? 0.13
                  : 0.22
            }
            strokeDasharray={p.dash ? "1.5 1" : undefined}
          />
        );
      })}
    </svg>
  );
}

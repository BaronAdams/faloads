import type { ProjectType } from "@/domain/projects";

// Material colors only. Applied loads, exposed steel and the approved drawings
// retain their original colors and geometry. The two analysis types stay blue.
const materialPalette = {
  "column-load": ["#95763e", "#cfb16d"],
  "wall-load": ["#8464a4", "#b69bd6"],
  building: ["#647c80", "#9eb9bf"],
  column: ["#4e8166", "#85b69a"],
  "beam-size": ["#ac6e55", "#d99b7c"],
  wall: ["#9369ac", "#c29cd9"],
  stairs: ["#a85e72", "#db96a8"],
  slab: ["#408686", "#7ebdbd"],
  retaining: ["#81733d", "#b9ac70"],
  footing: ["#438572", "#7ebca9"],
} as const;
type RecoloredType = keyof typeof materialPalette;
type RGB = readonly [number, number, number];
const rgb = (hex: string): RGB => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];
const dot = (a: RGB, b: RGB) => a.reduce((sum, v, i) => sum + v * b[i], 0);

/** Affine palette map: blue → material, surface → itself, orange → itself.
 *  Face shading and antialiasing are affine blends of those same three inks.
 *  sRGB interpolation preserves the Flutter palette; alpha passes unchanged.
 */
function materialMatrix(target: string, theme: "light" | "dark") {
  const blue = rgb("#5b8def"),
    orange = rgb("#f2a052"),
    surface = rgb(theme === "light" ? "#ffffff" : "#191b20"),
    color = rgb(target),
    b = blue.map((v, i) => v - surface[i]) as unknown as RGB,
    o = orange.map((v, i) => v - surface[i]) as unknown as RGB,
    projection = dot(b, o) / dot(o, o),
    normal = b.map((v, i) => v - projection * o[i]) as unknown as RGB,
    scale = dot(normal, b),
    weights = normal.map((v) => v / scale) as unknown as RGB,
    offset = -dot(weights, surface);
  return color
    .flatMap((value, row) => {
      const delta = value - blue[row];
      return [
        ...weights.map((weight, col) => (row === col ? 1 : 0) + delta * weight),
        0,
        delta * offset,
      ];
    })
    .concat([0, 0, 0, 1, 0])
    .join(" ");
}

export function projectMaterialFilter(
  type: ProjectType,
  theme: "light" | "dark",
) {
  return type in materialPalette
    ? `url(#project-material-${type}-${theme})`
    : undefined;
}

/** One shared definition set; original PNGs stay unmodified and cached. */
export function ProjectIconPalette() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      focusable="false"
      style={{ position: "absolute", pointerEvents: "none" }}
    >
      <defs>
        {(Object.keys(materialPalette) as RecoloredType[]).flatMap((type) =>
          (["light", "dark"] as const).map((theme, i) => (
            <filter
              key={`${type}-${theme}`}
              id={`project-material-${type}-${theme}`}
              colorInterpolationFilters="sRGB"
              x="0"
              y="0"
              width="100%"
              height="100%"
            >
              <feColorMatrix
                type="matrix"
                values={materialMatrix(materialPalette[type][i], theme)}
              />
            </filter>
          )),
        )}
      </defs>
    </svg>
  );
}

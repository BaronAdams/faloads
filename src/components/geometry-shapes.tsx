type Point3 = readonly [number, number, number];
export type WallSupport = "cantilever" | "two" | "three" | "four";

/** One parallel projection for every face; the supports sit on the slab's top plane. */
export function FootingShape({ strip }: { strip: boolean }) {
  const project = ([x, y, z]: Point3) =>
    `${(strip ? 52 : 78) + 18 * (x - y)},${31 + 8.5 * (x + y) - 21 * z}`;
  function block(from: Point3, to: Point3, support = false) {
    const [x, y, z] = from,
      [X, Y, Z] = to;
    const face = (points: Point3[], fill: string) => (
      <polygon points={points.map(project).join(" ")} fill={fill} />
    );
    return (
      <g stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        {face(
          [
            [x, y, Z],
            [X, y, Z],
            [X, Y, Z],
            [x, Y, Z],
          ],
          support ? "var(--accent)" : "var(--card)",
        )}
        {face(
          [
            [X, y, z],
            [X, Y, z],
            [X, Y, Z],
            [X, y, Z],
          ],
          "var(--muted)",
        )}
        {face(
          [
            [x, Y, z],
            [X, Y, z],
            [X, Y, Z],
            [x, Y, Z],
          ],
          support ? "var(--accent)" : "var(--muted)",
        )}
      </g>
    );
  }
  return (
    <svg viewBox="0 0 160 92" aria-hidden="true">
      {strip ? (
        <>
          {block([0, 0, 0], [4.6, 1.65, 0.32])}
          {block([0.18, 0.68, 0.32], [4.42, 0.97, 1.7], true)}
        </>
      ) : (
        <>
          {block([0, 0, 0], [3.4, 2.8, 0.32])}
          {block([1.35, 1.05, 0.32], [2.05, 1.75, 2.25], true)}
        </>
      )}
    </svg>
  );
}

export function WallSupportShape({ type }: { type: WallSupport }) {
  return (
    <svg viewBox="0 0 160 92" aria-hidden="true">
      <rect
        x="42"
        y="14"
        width="76"
        height="60"
        fill="var(--muted)"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <g fill="none" stroke="var(--primary)" strokeWidth="3">
        <path d="M42 74H118" />
        {type !== "cantilever" && <path d="M42 14H118" />}
        {(type === "three" || type === "four") && <path d="M42 14V74" />}
        {type === "four" && <path d="M118 14V74" />}
      </g>
      {type === "cantilever" && (
        <path
          d="M46 77l-7 7m18-7-7 7m18-7-7 7m18-7-7 7m18-7-7 7m18-7-7 7m18-7-7 7"
          stroke="var(--primary)"
          strokeWidth="1.2"
        />
      )}
    </svg>
  );
}

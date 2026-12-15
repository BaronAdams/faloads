import type { RCWallModel, WallStiffener } from "./wall-model";

type Geometry = RCWallModel["geometry"];
type Point = [number, number, number];
export function newWallStiffener(g: Geometry, position = 0): WallStiffener {
  return {
    position_m: position,
    length_m: Math.max(0.5, g.thickness_m + 0.1, g.height_m / 5),
    thickness_m: g.thickness_m,
    height_m: g.height_m,
    side: "both",
    openings: false,
    connectionConfirmed: false,
    restraintConfirmed: false,
  };
}

/** The same solid geometry serves the parameter illustrations, workspace and PDF. */
export function wallStiffeningSvg(
  g: Geometry,
  illustration = false,
  ui = false,
  font = 11,
) {
  const f = (n: number) => Number(n.toFixed(3)).toString().replace(".", ",");
  const L = Math.max(0.1, g.length_m),
    t = Math.max(0.01, g.thickness_m),
    H = Math.max(0.1, g.height_m);
  const raidi = (g.stiffeners ?? []).map((r, i) => ({
    ...r,
    name: `R${i + 1}`,
  }));
  const bodies: { from: Point; to: Point; name: string }[] = [];
  let cursor = 0;
  for (const r of [...raidi].sort((a, b) => a.position_m - b.position_m)) {
    const x = Math.min(L, Math.max(0, r.position_m)),
      end = Math.min(L, x + r.thickness_m);
    if (x > cursor)
      bodies.push({
        from: [cursor, -t / 2, 0],
        to: [x, t / 2, H],
        name: "Voile",
      });
    const y =
      r.side === "both"
        ? -r.length_m / 2
        : r.side === "A"
          ? -t / 2
          : t / 2 - r.length_m;
    bodies.push({
      from: [x, y, 0],
      to: [end, y + r.length_m, Math.max(0.1, r.height_m)],
      name: r.name,
    });
    cursor = Math.max(cursor, end);
  }
  if (cursor < L)
    bodies.push({
      from: [cursor, -t / 2, 0],
      to: [L, t / 2, H],
      name: "Voile",
    });
  const raw = ([x, y, z]: Point): [number, number] => [
    0.88 * (x - y),
    0.32 * (x + y) - z,
  ];
  const corners = bodies.flatMap((b) =>
    [b.from[0], b.to[0]].flatMap((x) =>
      [b.from[1], b.to[1]].flatMap((y) =>
        [b.from[2], b.to[2]].map((z) => raw([x, y, z])),
      ),
    ),
  );
  const minX = Math.min(...corners.map((p) => p[0])),
    maxX = Math.max(...corners.map((p) => p[0]));
  const minY = Math.min(...corners.map((p) => p[1])),
    maxY = Math.max(...corners.map((p) => p[1]));
  const W = illustration ? 160 : 480,
    HH = illustration ? 92 : 300;
  const margin = illustration ? 7 : 45;
  const scale = Math.min(
    (W - 2 * margin) / Math.max(0.01, maxX - minX),
    (HH - 2 * margin) / Math.max(0.01, maxY - minY),
  );
  const point = (p: Point) => {
    const [x, y] = raw(p);
    return [
      (W - (maxX - minX) * scale) / 2 + (x - minX) * scale,
      margin + (y - minY) * scale,
    ];
  };
  const ink = ui ? "currentColor" : "#172033",
    muted = ui ? "var(--muted)" : "#e3e8ef";
  const top = ui ? "var(--card)" : "#f4f6fa",
    side = ui ? "var(--accent)" : "#d7e1f3";
  const poly = (p: Point[], fill: string) =>
    `<polygon points="${p.map((v) => point(v).join(",")).join(" ")}" fill="${fill}" stroke="${ink}" stroke-width="${illustration ? 1.1 : 0.8}" stroke-linejoin="round"/>`;
  const text = (x: number, y: number, label: string, anchor = "middle") =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${ink}" font-size="${font}">${label}</text>`;
  let body = "";
  for (const b of bodies.sort(
    (a, b) =>
      a.from[0] +
      a.to[0] +
      a.from[1] +
      a.to[1] -
      (b.from[0] + b.to[0] + b.from[1] + b.to[1]),
  )) {
    const [x, y, z] = b.from,
      [X, Y, Z] = b.to;
    body +=
      `<g><title>${b.name}</title>` +
      poly(
        [
          [x, y, Z],
          [X, y, Z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        top,
      ) +
      poly(
        [
          [X, y, z],
          [X, Y, z],
          [X, Y, Z],
          [X, y, Z],
        ],
        muted,
      ) +
      poly(
        [
          [x, Y, z],
          [X, Y, z],
          [X, Y, Z],
          [x, Y, Z],
        ],
        b.name === "Voile" ? muted : side,
      ) +
      "</g>";
  }
  if (!illustration) {
    body += text(
      W / 2,
      20,
      `Voile avec ${raidi.length} raidisseur${raidi.length > 1 ? "s" : ""}`,
    );
    for (const r of raidi) {
      const [x, y] = point([r.position_m + r.thickness_m / 2, 0, r.height_m]);
      body += text(x, y - 8, r.name);
    }
    const [x, y] = point([0, t / 2, 0]);
    body += `<path d="M${x} ${y}l-22 14" stroke="${ink}" fill="none" stroke-width="0.7"/>`;
    body += text(x - 24, y + 18 + font / 2, "x = 0", "end");
    body +=
      text(
        W / 2,
        HH - 26,
        `L = ${f(g.length_m)} m · H = ${f(g.height_m)} m · t = ${f(g.thickness_m)} m`,
      ) +
      text(
        W / 2,
        HH - 9,
        "Raidisseurs repérés depuis l’extrémité x = 0 du voile",
      );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${HH}" viewBox="0 0 ${W} ${HH}" font-family="${ui ? "var(--font-mono)" : "Arial"}" role="img" aria-label="Voile avec ${raidi.length} raidisseurs">${body}</svg>`;
}

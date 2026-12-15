import { Numeric, Choice, Disclosure, FormGrid } from "./common";
import { GeometryChoice } from "./geometry-choice";
import { Button } from "./ui/button";
import type { RCWallModel, WallStiffener } from "@/domain/rc/wall-model";
import {
  newWallStiffener,
  wallStiffeningSvg,
} from "@/domain/rc/wall-stiffening-drawing";

export function WallStiffenersEditor({
  geometry: g,
  onChange,
}: {
  geometry: RCWallModel["geometry"];
  onChange: (change: Partial<RCWallModel["geometry"]>) => void;
}) {
  const rows = g.stiffeners ?? [];
  function save(stiffeners: WallStiffener[], physical = true) {
    onChange({
      stiffeners,
      ...(physical ? { stiffenerLoadsConfirmed: false } : {}),
      ...(stiffeners.length && ["three", "four"].includes(g.support)
        ? { support: "two" as const, returnsConfirmed: false }
        : {}),
    });
  }
  function change(i: number, p: Partial<WallStiffener>) {
    const physical = [
      "position_m",
      "length_m",
      "thickness_m",
      "height_m",
      "side",
      "openings",
    ].some((k) => k in p);
    save(
      rows.map((r, j) =>
        j === i
          ? {
              ...r,
              ...(physical
                ? { connectionConfirmed: false, restraintConfirmed: false }
                : {}),
              ...p,
            }
          : r,
      ),
      physical,
    );
  }
  function choose(count: number) {
    if (count === rows.length) return;
    if (!count) return save([]);
    const next = rows.slice(0, count);
    while (next.length < count)
      next.push(
        newWallStiffener(g, next.length ? g.length_m - g.thickness_m : 0),
      );
    save(next);
  }
  function add() {
    const occupied = [...rows].sort((a, b) => a.position_m - b.position_m);
    const gaps: [number, number][] = [];
    let start = 0;
    for (const r of occupied) {
      gaps.push([start, r.position_m]);
      start = r.position_m + r.thickness_m;
    }
    gaps.push([start, g.length_m]);
    const gap = gaps.reduce((a, b) => (a[1] - a[0] > b[1] - b[0] ? a : b));
    save([
      ...rows,
      newWallStiffener(g, Math.max(0, (gap[0] + gap[1] - g.thickness_m) / 2)),
    ]);
  }
  return (
    <>
      <GeometryChoice
        label="Géométrie du voile"
        value={
          rows.length === 0
            ? "wall-plain"
            : rows.length === 1
              ? "wall-one"
              : "wall-many"
        }
        options={{
          "wall-plain": "Section rectangulaire",
          "wall-one": "Un raidisseur",
          "wall-many": "Plusieurs raidisseurs",
        }}
        onChange={(v) =>
          choose(
            v === "wall-plain"
              ? 0
              : v === "wall-one"
                ? 1
                : Math.max(2, rows.length),
          )
        }
      />
      {!!rows.length && (
        <>
          <p className="hint">
            Raidisseurs pleins et transversaux. Leur section participe à la
            répartition des efforts ; leur maintien latéral est contrôlé
            séparément.
          </p>
          <Disclosure title="Voir la géométrie avec les raidisseurs">
            <div
              className="wall-stiffener-preview"
              dangerouslySetInnerHTML={{
                __html: wallStiffeningSvg(g, false, true),
              }}
            />
          </Disclosure>
          {rows.map((r, i) => {
            const name = `R${i + 1}`,
              eligible =
                r.thickness_m >= g.thickness_m / 2 &&
                r.length_m >= g.height_m / 5 &&
                Math.abs(r.height_m - g.height_m) < 1e-8 &&
                !r.openings;
            const field = (
              key: "position_m" | "length_m" | "thickness_m" | "height_m",
              label: string,
              min: number,
              max: number,
            ) => (
              <Numeric
                label={`${name} · ${label}`}
                unit="m"
                min={min}
                max={max}
                step={0.05}
                value={r[key]}
                onChange={(v) => change(i, { [key]: v })}
              />
            );
            return (
              <fieldset key={i} className="wall-stiffener-fields">
                <legend>Raidisseur {name}</legend>
                <FormGrid>
                  {field(
                    "position_m",
                    "Début x le long du voile",
                    0,
                    Math.max(0, g.length_m - r.thickness_m),
                  )}
                  {field(
                    "length_m",
                    "Longueur participante perpendiculaire",
                    0.1,
                    30,
                  )}
                  {field("thickness_m", "Épaisseur", 0.1, 2)}
                  {field("height_m", "Hauteur", 0.1, 30)}
                </FormGrid>
                <p className="hint">
                  Longueur participante justifiée, au plus égale à la longueur
                  physique ; elle inclut l’épaisseur du voile principal.
                </p>
                <Choice
                  label={`${name} · Développement`}
                  value={r.side}
                  options={[
                    { value: "both", label: "Centré sur les deux faces" },
                    { value: "A", label: "Vers la face A (+y)" },
                    { value: "B", label: "Vers la face B (−y)" },
                  ]}
                  onChange={(side) =>
                    change(i, { side: side as WallStiffener["side"] })
                  }
                />
                <label className="wall-stiffener-check">
                  <input
                    type="checkbox"
                    checked={r.openings}
                    onChange={(ev) =>
                      change(i, { openings: ev.target.checked })
                    }
                  />
                  {name} comporte des ouvertures
                </label>
                <label className="wall-stiffener-check">
                  <input
                    type="checkbox"
                    checked={r.connectionConfirmed}
                    onChange={(ev) =>
                      change(i, { connectionConfirmed: ev.target.checked })
                    }
                  />
                  Longueur participante et solidarité de {name} justifiées
                </label>
                <label className="wall-stiffener-check">
                  <input
                    type="checkbox"
                    disabled={!eligible || g.support !== "two"}
                    checked={r.restraintConfirmed}
                    onChange={(ev) =>
                      change(i, { restraintConfirmed: ev.target.checked })
                    }
                  />
                  Capacité de maintien latéral de {name} justifiée
                </label>
                <p className="hint">
                  Maintien : même hauteur, épaisseur ≥ t/2, longueur ≥ H/5, sans
                  ouverture et tête/pied maintenus.{" "}
                  {eligible
                    ? "Conditions géométriques satisfaites."
                    : "Les conditions géométriques ne sont pas toutes satisfaites."}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  type="button"
                  onClick={() => save(rows.filter((_, j) => j !== i))}
                >
                  Supprimer {name}
                </Button>
              </fieldset>
            );
          })}
          <Button
            variant="outline"
            type="button"
            disabled={rows.length >= 12}
            onClick={add}
          >
            Ajouter un raidisseur
          </Button>
        </>
      )}
    </>
  );
}

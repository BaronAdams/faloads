import type { Floor, BuildingModel } from "@/domain/building";
import { Panel, Choice } from "./common";
import { concreteClasses } from "@/domain/engineering";
import { buildingPreliminaryRows } from "@/domain/preliminary-recommendations";
export function BuildingPreliminary({
  floor,
  model,
  edges,
  onChange,
}: {
  floor: Floor;
  model: BuildingModel;
  edges: {
    key: string;
    kind: string;
    label: string;
    length: number;
    g: number;
    q: number;
  }[];
  onChange: (concrete: string) => void;
}) {
  const concrete = model.preliminaryConcrete ?? "C25/30";
  const rows = buildingPreliminaryRows(model, floor, edges);
  return (
    <Panel title={`Sections de départ · ${floor.name}`}>
      <Choice
        label="Béton des recommandations EC2"
        value={concrete}
        options={concreteClasses}
        onChange={onChange}
      />
      <p className="hint">
        Les recommandations conservent les sections saisies pour la descente.
        Poutres et dalles : hypothèse isostatique ; confirmez les liaisons dans
        le projet Béton Armé. Les poteaux recommandés figurent dans le tableau
        de cumul.
      </p>
      {rows.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Élément</th>
                <th>Section proposée</th>
                <th>Hypothèse de départ</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <th>{r.label}</th>
                  <td>{r.value}</td>
                  <td>{r.method}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="hint">
          Aucune poutre, aucun voile ou panneau de dalle pleine rectangulaire à
          proposer à ce niveau.
        </p>
      )}
    </Panel>
  );
}

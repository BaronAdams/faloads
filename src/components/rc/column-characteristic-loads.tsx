import type { RCAction, RCColumnModel } from "@/domain/rc/model";
import {
  Numeric,
  Choice,
  FormGrid,
  Disclosure,
  IconButton,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";
import { ColumnActionSketch } from "./column-input-sketch";

export { commonColumnActions } from "@/domain/rc/column-actions";
import { commonColumnActions } from "@/domain/rc/column-actions";
export function ColumnCharacteristicLoads({
  model,
  onChange,
}: {
  model: RCColumnModel;
  onChange: (actions: RCAction[]) => void;
}) {
  const pair = commonColumnActions(model.loads.actions)!;
  const { g, q } = pair,
    height = model.geometry.l_m,
    circular = model.section.type === "circ";
  const update = (id: string, patch: Partial<RCAction>) =>
    onChange(
      model.loads.actions.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    );
  const updateLoad = (
    owner: RCAction,
    id: string,
    patch: Partial<RCAction["transverse"][number]>,
  ) =>
    update(owner.id, {
      transverse: owner.transverse.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      ),
    });
  const horizontal = model.loads.actions.flatMap((a) =>
    a.transverse.map((load) => ({ owner: a, load })),
  );
  return (
    <>
      <ColumnActionSketch />
      <FormGrid>
        <Numeric
          label="Charge permanente G"
          value={g.N_kN}
          min={0}
          max={1e6}
          unit="kN"
          onChange={(N_kN) => update(g.id, { N_kN })}
        />
        <Numeric
          label="Charge d’exploitation Q"
          value={q.N_kN}
          min={0}
          max={1e6}
          unit="kN"
          onChange={(N_kN) => update(q.id, { N_kN })}
        />
        {(["z", "y"] as const).map((p) => (
          <Numeric
            key={p}
            label={`Excentricité e${p} de G et Q`}
            value={g.eccentricity_m[p]}
            unit="m"
            min={-10}
            max={10}
            onChange={(v) =>
              onChange(
                model.loads.actions.map((a) => ({
                  ...a,
                  eccentricity_m: { ...a.eccentricity_m, [p]: v },
                })),
              )
            }
          />
        ))}
      </FormGrid>
      <Disclosure title="Combinaison quasi permanente">
        <Numeric
          label="Coefficient ψ₂ de Q"
          min={0}
          max={1}
          value={q.psi2}
          onChange={(psi2) => update(q.id, { psi2 })}
        />
        <p className="hint">
          Le coefficient dépend de l’usage du bâtiment. Les efforts ELU sont
          combinés automatiquement ; ψ₂ intervient dans le fluage.
        </p>
      </Disclosure>
      <section
        className="rc-horizontal-loads"
        aria-label="Charges horizontales du poteau"
      >
        <h4>Charges horizontales</h4>
        <p className="hint">
          Hauteurs mesurées depuis le pied. Chaque charge conserve sa nature
          permanente G ou variable Q dans les combinaisons.
        </p>
        {!horizontal.length && (
          <p className="hint">Aucune charge horizontale.</p>
        )}
        {horizontal.map(({ owner, load }, i) => (
          <div key={load.id} className="rc-edit-row">
            <div className="rc-row-heading">
              <h4>Charge horizontale {i + 1}</h4>
              <IconButton
                type="button"
                label={`Supprimer la charge horizontale ${i + 1}`}
                onClick={() =>
                  update(owner.id, {
                    transverse: owner.transverse.filter(
                      (l) => l.id !== load.id,
                    ),
                  })
                }
              >
                <Trash2 />
              </IconButton>
            </div>
            <FormGrid>
              <Choice
                label={`Nature de la charge horizontale ${i + 1}`}
                value={owner.category}
                options={[
                  { value: "G", label: "Permanente G" },
                  { value: "Q", label: "Variable Q" },
                ]}
                onChange={(category) =>
                  onChange(
                    model.loads.actions.map((a) => ({
                      ...a,
                      transverse: a.transverse
                        .filter((l) => l.id !== load.id)
                        .concat(a.category === category ? [load] : []),
                    })),
                  )
                }
              />
              <Choice
                label={`Type de force ${i + 1}`}
                value={load.type}
                options={[
                  { value: "point", label: "Ponctuelle" },
                  { value: "uniform", label: "Répartie uniforme" },
                ]}
                onChange={(type) =>
                  updateLoad(owner, load.id, { type: type as typeof load.type })
                }
              />
              <Choice
                label={`Plan de flexion ${i + 1}`}
                value={load.plane}
                options={[
                  { value: "y", label: "Plan My" },
                  { value: "z", label: "Plan Mz" },
                ]}
                onChange={(plane) =>
                  updateLoad(owner, load.id, { plane: plane as "y" | "z" })
                }
              />
              <Numeric
                label={`Intensité horizontale ${i + 1}`}
                value={load.type === "point" ? load.F_kN : load.q_kN_m}
                unit={load.type === "point" ? "kN" : "kN/m"}
                min={-1e5}
                max={1e5}
                onChange={(v) =>
                  updateLoad(owner, load.id, {
                    [load.type === "point" ? "F_kN" : "q_kN_m"]: v,
                  })
                }
              />
              {load.type === "point" ? (
                <Numeric
                  label={`Hauteur de la force ${i + 1} depuis le pied`}
                  value={load.z_m}
                  min={0}
                  max={height}
                  unit="m"
                  onChange={(z_m) => updateLoad(owner, load.id, { z_m })}
                />
              ) : (
                <>
                  <Numeric
                    label={`Début de la charge répartie ${i + 1}`}
                    value={load.z_start_m ?? 0}
                    min={0}
                    max={(load.z_end_m ?? height) - 0.000001}
                    unit="m"
                    onChange={(z_start_m) =>
                      updateLoad(owner, load.id, { z_start_m })
                    }
                  />
                  <Numeric
                    label={`Fin de la charge répartie ${i + 1}`}
                    value={load.z_end_m ?? height}
                    min={(load.z_start_m ?? 0) + 0.000001}
                    max={height}
                    unit="m"
                    onChange={(z_end_m) =>
                      updateLoad(owner, load.id, { z_end_m })
                    }
                  />
                </>
              )}
            </FormGrid>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={circular}
          onClick={() =>
            update(q.id, {
              transverse: [
                ...q.transverse,
                {
                  id: uid(),
                  type: "point",
                  plane: "y",
                  z_m: height,
                  F_kN: 0,
                  q_kN_m: 0,
                },
              ],
            })
          }
        >
          Ajouter une force horizontale
        </Button>
        {circular && (
          <p className="hint">
            La section circulaire reste limitée à la compression centrée ;
            utilisez une section rectangulaire pour la flexion.
          </p>
        )}
      </section>
    </>
  );
}

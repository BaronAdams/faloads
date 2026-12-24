import type { RCBeamModel } from "@/domain/rc/model";
import {
  Numeric,
  Choice,
  FormGrid,
  Disclosure,
  IconButton,
} from "@/components/common";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";

export function TorsionParameters({
  model: m,
  onChange,
}: {
  model: RCBeamModel;
  onChange: (m: RCBeamModel) => void;
}) {
  const t = m.torsion ?? {
    enabled: false,
    nature: "equilibrium",
    justification: "",
    loads: [],
  };
  const update = (edit: (n: RCBeamModel) => void) => {
    const n = structuredClone(m);
    n.torsion ??= structuredClone(t);
    edit(n);
    onChange(n);
  };
  const add = (type: "point" | "uniform") =>
    update((n) => {
      n.torsion!.loads.push({
        id: uid(),
        spanId: n.spans[0].id,
        type,
        x_m: n.spans[0].ln_m / 2,
        g: 0,
        q: 0,
      });
    });
  return (
    <div className="form-stack" data-testid="rc-torsion-parameters">
      <section className="rc-form-group">
        <h3>Torsion de la poutre</h3>
        <p className="hint">
          Utilisez la torsion lorsqu’une action fait tourner la poutre autour de
          son axe : charge excentrée, dalle ou console portée sur un côté,
          couple transmis par un élément adjacent.
        </p>
        <Disclosure title="Quand utiliser la torsion ?">
          <ul className="rc-help-list">
            <li>
              <strong>Équilibre :</strong> sans reprise du couple, la structure
              ne tient plus en équilibre. Le couple doit être dimensionné, par
              exemple pour un auvent porté sur le côté d’une poutre.
            </li>
            <li>
              <strong>Compatibilité :</strong> une redistribution après
              fissuration est possible. Elle nécessite une analyse globale
              justifiée ; ne supprimez pas simplement T.
            </li>
            <li>
              Un moment de flexion M et un couple de torsion T ont des axes
              différents. Une analyse plane de flexion ne fournit pas
              automatiquement T.
            </li>
          </ul>
        </Disclosure>
        <label className="rc-toggle">
          <input
            type="checkbox"
            checked={t.enabled}
            onChange={(e) =>
              update((n) => {
                n.torsion!.enabled = e.target.checked;
                if (e.target.checked) {
                  n.shear.method = "standard";
                  n.detailing.alpha_deg = 90;
                }
              })
            }
          />
          <span>Prendre en compte la torsion</span>
        </label>
      </section>
      {t.enabled && (
        <>
          <section className="rc-form-group">
            <h3>Charges G/Q excentrées</h3>
            <p className="hint">
              Distance signée entre la ligne d’action et l’axe de référence de
              la poutre. Le poids propre de la poutre reste centré. Laissez e =
              0 pour une charge centrée.
            </p>
            {m.spans.map((s, i) => (
              <Numeric
                key={s.id}
                label={`Excentricité G/Q — ${s.name}`}
                value={s.eccentricity_m ?? 0}
                unit="m"
                min={-10}
                max={10}
                onChange={(v) =>
                  update((n) => {
                    n.spans[i].eccentricity_m = v;
                  })
                }
              />
            ))}
          </section>
          <section className="rc-form-group">
            <h3>Couples appliqués</h3>
            <p className="hint">
              Ajoutez uniquement les couples externes qui ne sont pas déjà
              représentés par l’excentricité ci-dessus. G et Q sont des valeurs
              caractéristiques, avant combinaison.
            </p>
            {!t.loads.length && (
              <p className="hint">
                Aucun couple supplémentaire. Une excentricité suffit si elle
                décrit votre chargement.
              </p>
            )}
            {t.loads.map((load, i) => {
              const span = m.spans.find((s) => s.id === load.spanId);
              const set = (patch: Partial<typeof load>) =>
                update((n) => {
                  Object.assign(n.torsion!.loads[i], patch);
                });
              return (
                <div className="rc-edit-row" key={load.id}>
                  <div className="rc-row-heading">
                    <h4>
                      {load.type === "point"
                        ? "Couple ponctuel"
                        : "Couple réparti"}{" "}
                      {i + 1}
                    </h4>
                    <IconButton
                      type="button"
                      label={`Supprimer le couple ${i + 1}`}
                      onClick={() =>
                        update((n) => {
                          n.torsion!.loads.splice(i, 1);
                        })
                      }
                    >
                      <Trash2 />
                    </IconButton>
                  </div>
                  <FormGrid>
                    <Choice
                      label={`Travée du couple ${i + 1}`}
                      value={load.spanId}
                      options={m.spans.map((s) => ({
                        value: s.id,
                        label: s.name,
                      }))}
                      onChange={(spanId) => {
                        const s = m.spans.find((v) => v.id === spanId)!;
                        set({ spanId, x_m: Math.min(load.x_m, s.ln_m) });
                      }}
                    />
                    {load.type === "point" && (
                      <Numeric
                        label={`Position du couple ${i + 1} depuis le nu gauche`}
                        value={load.x_m}
                        unit="m"
                        min={0}
                        max={span?.ln_m ?? 0}
                        onChange={(x_m) => set({ x_m })}
                      />
                    )}
                    <Numeric
                      label={`Couple G — torsion ${i + 1}`}
                      value={load.g}
                      unit={load.type === "point" ? "kN·m" : "kN·m/m"}
                      min={-100000}
                      max={100000}
                      onChange={(g) => set({ g })}
                    />
                    <Numeric
                      label={`Couple Q — torsion ${i + 1}`}
                      value={load.q}
                      unit={load.type === "point" ? "kN·m" : "kN·m/m"}
                      min={-100000}
                      max={100000}
                      onChange={(q) => set({ q })}
                    />
                  </FormGrid>
                </div>
              );
            })}
            <div className="rc-load-actions">
              <Button
                type="button"
                variant="outline"
                disabled={t.loads.length >= 30}
                onClick={() => add("point")}
              >
                <ProjectToolIcon name="torsion" />
                Couple ponctuel
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={t.loads.length >= 30}
                onClick={() => add("uniform")}
              >
                <ProjectToolIcon name="torsion" />
                Couple réparti
              </Button>
            </div>
            <p className="hint">
              Les couples répartis agissent entre les nus d’appui. Le signe
              positif suit l’axe de gauche à droite. Un TEd déjà calculé dans
              une analyse spatiale n’est pas un couple externe à appliquer une
              seconde fois.
            </p>
          </section>
          <section className="rc-form-group">
            <h3>Reprise des couples aux appuis</h3>
            <p className="hint">
              Ces blocages concernent la rotation autour de l’axe de la poutre.
              Ils sont indépendants des appuis de flexion. Confirmez la reprise
              réelle dans la structure.
            </p>
            <div className="rc-restraint-options">
              {m.supports.map((s, i) => (
                <label className="rc-toggle" key={s.id}>
                  <input
                    type="checkbox"
                    checked={!!s.torsionBlocked}
                    onChange={(e) =>
                      update((n) => {
                        n.supports[i].torsionBlocked = e.target.checked;
                      })
                    }
                  />
                  <span>Appui {i + 1} bloqué en torsion</span>
                </label>
              ))}
            </div>
            <Choice
              label="Nature de la torsion"
              value={t.nature}
              options={[
                { value: "equilibrium", label: "Torsion d’équilibre" },
                {
                  value: "compatibility",
                  label: "Torsion de compatibilité justifiée",
                },
              ]}
              onChange={(nature) =>
                update((n) => {
                  n.torsion!.nature = nature as typeof t.nature;
                })
              }
            />
            {t.nature === "compatibility" && (
              <label className="field">
                Référence de l’analyse globale
                <Input
                  aria-label="Référence de l’analyse globale"
                  value={t.justification}
                  maxLength={1000}
                  required
                  errorMessage={
                    t.justification.trim()
                      ? undefined
                      : "Renseignez la référence de l’analyse globale justifiant cette torsion."
                  }
                  onChange={(e) =>
                    update((n) => {
                      n.torsion!.justification = e.target.value;
                    })
                  }
                />
                <span className="hint">
                  L’application ne calcule pas de redistribution après
                  fissuration. Les efforts transférés aux autres éléments
                  restent à justifier.
                </span>
              </label>
            )}
          </section>
          <section className="rc-form-group">
            <h3>Vérifications disponibles</h3>
            <p className="hint">
              Angle de 45° commun à V/T, cadres perpendiculaires à 90°. Calcul
              des bielles et des besoins d’aciers de torsion selon le skill EC2.
              La disposition des compléments longitudinaux, la reprise du plan
              des cadres et l’ELS de torsion restent à vérifier ; ils ne sont
              pas ajoutés au plan de flexion automatiquement.
            </p>
          </section>
        </>
      )}
    </div>
  );
}

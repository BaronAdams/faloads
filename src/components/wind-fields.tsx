import { useState } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Switch } from "./ui/switch";
import { Panel, FormGrid, Numeric, Choice, Notice } from "./common";
import {
  windDefaults,
  windBuilding,
  type WindModel,
  type WindResult,
} from "@/domain/wind";
import { fmt } from "@/lib/utils";
export function WindFields({
  value,
  onChange,
  wall = false,
  heights,
  x_m,
  y_m,
}: {
  value: { wind?: WindModel };
  onChange: (v: { wind: WindModel }) => void;
  wall?: boolean;
  heights: number[];
  x_m?: number;
  y_m?: number;
}) {
  const [draft, setDraft] = useState<WindModel>(() =>
      structuredClone(value.wind ?? windDefaults()),
    ),
    [error, setError] = useState("");
  const patch = (p: Partial<WindModel>) => setDraft({ ...draft, ...p });
  function apply() {
    try {
      windBuilding(draft, x_m ?? draft.x_m, y_m ?? draft.y_m, heights);
      onChange({ wind: structuredClone(draft) });
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const options =
    draft.profile === "en"
      ? ["0", "I", "II", "III", "IV"]
      : ["0", "II", "IIIa", "IIIb", "IV"];
  const pending =
    JSON.stringify(draft) !== JSON.stringify(value.wind ?? windDefaults());
  return (
    <div data-wind-pending={pending}>
      <Panel
        title="Vent · Eurocode 1"
        description="Vitesse du site, exposition et action horizontale du bâtiment."
      >
        {!value.wind && (
          <Notice>
            Cette étude utilise encore le vent historique simplifié. Renseignez
            et appliquez les données EC1 pour le remplacer.
          </Notice>
        )}
        <Label className="switch-field">
          <Switch
            checked={draft.enabled}
            onCheckedChange={(enabled) => patch({ enabled })}
          />
          Prendre en compte le vent EC1
        </Label>
        {draft.enabled && (
          <>
            <FormGrid>
              <label className="field">
                <Label>Pays du projet</Label>
                <Input
                  value={draft.country}
                  onChange={(e) => patch({ country: e.target.value })}
                  placeholder="Pays du site"
                />
              </label>
              <Choice
                label="Profil normatif"
                value={draft.profile}
                options={[
                  { value: "en", label: "EN · valeurs recommandées" },
                  { value: "fr-2014", label: "France · article de 2014" },
                ]}
                onChange={(profile) =>
                  patch({
                    profile: profile as WindModel["profile"],
                    terrain: "II",
                    rho: profile === "en" ? 1.25 : 1.225,
                  })
                }
              />
              <Numeric
                label="Vitesse de référence vb,0"
                unit="m/s"
                value={draft.vb0 ?? 0}
                min={0}
                max={100}
                onChange={(vb0) => patch({ vb0: vb0 > 0 ? vb0 : null })}
              />
              <Choice
                label="Terrain"
                value={draft.terrain}
                options={options}
                onChange={(terrain) =>
                  patch({ terrain: terrain as WindModel["terrain"] })
                }
              />
            </FormGrid>
            <label className="field">
              <Label>Source de vb,0 et annexe nationale</Label>
              <Input
                value={draft.reference}
                onChange={(e) => patch({ reference: e.target.value })}
                placeholder="Carte/règlement, localisation, période de retour"
              />
            </label>
            <FormGrid>
              <Choice
                label="Directions étudiées"
                value={draft.axis}
                options={[
                  { value: "both", label: "±X et ±Y" },
                  { value: "x", label: "±X" },
                  { value: "y", label: "±Y" },
                ]}
                onChange={(axis) => patch({ axis: axis as WindModel["axis"] })}
              />
              <Numeric
                label="Direction cdir"
                value={draft.cdir}
                min={0.1}
                max={1}
                step={0.05}
                onChange={(cdir) => patch({ cdir })}
              />
              <Numeric
                label="Saison cseason"
                value={draft.cseason}
                min={0.1}
                max={1}
                step={0.05}
                onChange={(cseason) => patch({ cseason })}
              />
              <Numeric
                label="Orographie co"
                value={draft.co}
                min={1}
                max={5}
                step={0.05}
                onChange={(co) => patch({ co })}
              />
              <Numeric
                label="Masse volumique de l’air"
                unit="kg/m³"
                value={draft.rho}
                min={0.8}
                max={1.6}
                step={0.025}
                onChange={(rho) => patch({ rho })}
              />
              <Numeric
                label="Frottement cfr"
                value={draft.friction}
                min={0}
                max={0.1}
                step={0.01}
                onChange={(friction) => patch({ friction })}
              />
            </FormGrid>
            {wall && (
              <>
                <h3>Bâtiment dont le voile reprend le vent</h3>
                <FormGrid>
                  <Numeric
                    label="Dimension suivant X"
                    unit="m"
                    value={draft.x_m}
                    min={0.1}
                    onChange={(x_m) => patch({ x_m })}
                  />
                  <Numeric
                    label="Dimension suivant Y"
                    unit="m"
                    value={draft.y_m}
                    min={0.1}
                    onChange={(y_m) => patch({ y_m })}
                  />
                  <Numeric
                    label="Part du vent transmise au voile"
                    unit="%"
                    value={draft.wallShare * 100}
                    min={0.1}
                    max={100}
                    onChange={(v) => patch({ wallShare: v / 100 })}
                  />
                </FormGrid>
                <p className="hint">
                  À fixer d’après le contreventement. Cette part ne se déduit
                  pas de l’aire tributaire des planchers.
                </p>
              </>
            )}
            <h3>Dynamique et ouvertures</h3>
            <FormGrid>
              <Choice
                label="Coefficient structural cs·cd"
                value={draft.structural}
                options={[
                  { value: "eligible", label: "1 · domaine simplifié" },
                  { value: "manual", label: "Valeur justifiée" },
                ]}
                onChange={(structural) =>
                  patch({ structural: structural as WindModel["structural"] })
                }
              />
              {draft.structural === "manual" && (
                <Numeric
                  label="cs·cd"
                  value={draft.cscd}
                  min={0.1}
                  max={5}
                  onChange={(cscd) => patch({ cscd })}
                />
              )}
            </FormGrid>
            {draft.structural === "eligible" ? (
              <>
                <Label className="switch-field">
                  <Switch
                    checked={draft.framedWithPartitions}
                    onCheckedChange={(framedWithPartitions) =>
                      patch({ framedWithPartitions })
                    }
                  />
                  Charpente avec cloisons
                </Label>
                <p className="hint">
                  cs·cd = 1 : h &lt; 15 m, ou charpente avec cloisons h &lt; 100
                  m et h &lt; 4b. Le domaine est contrôlé pour chaque direction.
                </p>
              </>
            ) : (
              <label className="field">
                <Label>Référence de l’étude dynamique</Label>
                <Input
                  value={draft.structuralReference}
                  onChange={(e) =>
                    patch({ structuralReference: e.target.value })
                  }
                />
              </label>
            )}
            <Choice
              label="Pression intérieure"
              value={draft.internal}
              options={[
                { value: "closed", label: "Fermé · enveloppe +0,2 / −0,3" },
                { value: "manual", label: "Coefficient justifié" },
              ]}
              onChange={(internal) =>
                patch({ internal: internal as WindModel["internal"] })
              }
            />
            {draft.internal === "manual" && (
              <>
                <Numeric
                  label="Coefficient cpi"
                  value={draft.cpi}
                  min={-2}
                  max={2}
                  onChange={(cpi) => patch({ cpi })}
                />
                <label className="field">
                  <Label>Justification des ouvertures</Label>
                  <Input
                    value={draft.internalReference}
                    onChange={(e) =>
                      patch({ internalReference: e.target.value })
                    }
                  />
                </label>
              </>
            )}
            <p className="hint">
              Bâtiment fermé rectangulaire, h ≤ 200 m. Toiture, voisinage,
              torsion d’ensemble et répartition par rigidités à étudier
              séparément. Toute réduction directionnelle ou saisonnière doit
              être justifiée par le site.
            </p>
          </>
        )}
        {error && <Notice danger>{error}</Notice>}
        {pending && (
          <p role="status" className="hint">
            Saisie en attente : appliquez le vent avant de continuer.
          </p>
        )}
        <div className="row-actions">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDraft(structuredClone(value.wind ?? windDefaults()));
              setError("");
            }}
          >
            Réinitialiser la saisie
          </Button>
          <Button type="button" data-wind-apply onClick={apply}>
            Appliquer le vent
          </Button>
        </div>
      </Panel>
    </div>
  );
}
export function WindResults({
  result,
  share = 1,
}: {
  result: WindResult | null;
  share?: number;
}) {
  if (!result)
    return (
      <Notice>
        Vent EC1 désactivé. Aucune action horizontale de vent n’est ajoutée.
      </Notice>
    );
  return (
    <section className="wind-results">
      <h3>Vent horizontal · EC1</h3>
      <p className="hint">
        vb = {fmt(result.peak.vb_mps)} m/s · qp(h) ={" "}
        {fmt(result.peak.qp_kPa, 3)} kPa · part reprise {fmt(share * 100)} %. V
        et M ci-dessous sont caractéristiques ; facteur ELU du vent : 1,5.
      </p>
      {result.directions.map((d) => (
        <div key={d.axis}>
          <h4>
            Vent ±{d.axis.toUpperCase()} · cs·cd {fmt(d.cscd)} · corrélation{" "}
            {fmt(d.coefficients.correlation, 3)}
          </h4>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Altitude</th>
                  <th>F niveau · kN</th>
                  <th>V cumulé · kN</th>
                  <th>M en pied · kN·m</th>
                </tr>
              </thead>
              <tbody>
                {[...d.storeys].reverse().map((s) => (
                  <tr key={s.index}>
                    <td>
                      {fmt(s.bottom_m)}–{fmt(s.top_m)} m
                    </td>
                    <td>{fmt(s.force_kN * share)}</td>
                    <td>{fmt(s.shear_kN * share)}</td>
                    <td>{fmt(s.moment_kNm * share)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <details>
            <summary>Pressions locales des façades · aire ≥ 10 m²</summary>
            <p className="hint">
              we − wi, avant coefficient ELU ; sans réduction de corrélation. À
              multiplier par l’aire réelle concernée, pas par celle du bâtiment
              entier.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th>cpe,10</th>
                    <th>Pressions nettes · kPa</th>
                  </tr>
                </thead>
                <tbody>
                  {d.local.map((l) => (
                    <tr key={l.zone}>
                      <td>{l.zone}</td>
                      <td>{fmt(l.cpe)}</td>
                      <td>{l.net_kPa.map((v) => fmt(v, 3)).join(" / ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </div>
      ))}
      <p className="hint">{result.limits.join(" ")}</p>
    </section>
  );
}

export function guardWindChanges() {
  const pending = document.querySelector<HTMLElement>(
    '[data-wind-pending="true"]',
  );
  if (!pending) return true;
  pending.querySelector<HTMLButtonElement>("[data-wind-apply]")?.focus();
  pending.scrollIntoView({ block: "center", behavior: "smooth" });
  toast.error("Appliquez les paramètres de vent saisis avant de continuer.");
  return false;
}

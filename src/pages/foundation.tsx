import { useState, useRef } from "react";
import { Panel, Numeric, Choice, FormGrid, Notice } from "@/components/common";
import { Button } from "@/components/ui/button";
import { concreteClasses } from "@/domain/engineering";
import type { PredimModel } from "@/domain/predim";
import {
  foundationRows,
  scope,
  num,
  type Foundation,
} from "@/domain/foundation";

function Rows({ rows }: { rows: string[][] }) {
  return (
    <dl className="divide-y text-sm">
      {rows.map(([key, value], i) => (
        <div
          key={i}
          className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2"
        >
          <dt>{key}</dt>
          <dd className="mono font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function FoundationStudy({
  model,
  patch,
}: {
  model: PredimModel;
  patch: (v: Partial<PredimModel>) => void;
}) {
  const f = model.foundation!,
    strip = model.footing === "filante",
    unit = strip ? "kN/m" : "kN",
    moment = strip ? "kN·m/m" : "kN·m";
  const [calculated, setCalculated] = useState<PredimModel>(),
    target = useRef<HTMLDivElement>(null);
  const r =
    calculated === model ? foundationRows(f, strip, model.concrete) : undefined;
  const edit = (change: Partial<Foundation>) =>
    patch({ foundation: { ...f, ...change } });
  function field(
    key: Exclude<keyof Foundation, "soilMode" | "settlement" | "casting">,
    label: string,
    u: string,
    min = 0,
    max = 1e7,
  ) {
    return (
      <Numeric
        key={key}
        label={label}
        value={f[key]}
        unit={u}
        min={min}
        max={max}
        onChange={(v) => edit({ [key]: v })}
      />
    );
  }
  const w = 340,
    scale = Math.min(w / f.B, 110 / f.h),
    height = f.h * scale,
    support = Math.min(f.b, f.B) * scale;
  return (
    <div className="two-columns">
      <Panel
        title="Semelle superficielle"
        description="Valeurs initiales d’exemple. Saisir les données du site avant calcul."
      >
        <form
          data-tour="predim-inputs"
          className="form-stack"
          onInput={() => setCalculated(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            setCalculated(model);
            requestAnimationFrame(() =>
              target.current?.scrollIntoView({ block: "start" }),
            );
          }}
        >
          <Choice
            label="Type de fondation"
            value={model.footing}
            options={[
              { value: "isolee", label: "Isolée sous poteau" },
              { value: "filante", label: "Filante sous mur · par mètre" },
            ]}
            onChange={(v) => {
              if (v !== model.footing)
                patch({
                  footing: v as PredimModel["footing"],
                  foundation: {
                    ...f,
                    ultimate: 0,
                    service: 0,
                    sustained: 0,
                    H: 0,
                    favorable: 0,
                    mu: 0,
                    ms: 0,
                    mq: 0,
                    net: 0,
                    equivalent: 0,
                    factor: 0,
                  },
                });
            }}
          />
          <FormGrid>
            {field("B", "Largeur B", "m", 0.1, 50)}
            {!strip && field("L", "Longueur L", "m", 0.1, 50)}
            {field(
              "b",
              strip ? "Épaisseur du mur" : "Poteau b suivant B",
              "m",
              0.1,
              50,
            )}
            {!strip && field("l", "Poteau ℓ suivant L", "m", 0.1, 50)}
            {field("h", "Hauteur h", "m", 0.1, 50)}
          </FormGrid>
          <h3 className="font-semibold">Actions du porteur</h3>
          <p className="text-sm">
            Efforts combinés hors semelle et remblai. Le calcul ajoute le poids
            propre de 25 kN/m³ et le remblai uniforme, avec un facteur de 1,35 à
            l’ELU.
          </p>
          <FormGrid>
            {field("ultimate", "N ELU fondamental", unit)}
            {field("service", "N ELS caractéristique", unit)}
            {field("sustained", "N ELS quasi-permanent", unit)}
            {field("fill", "Remblai permanent", "kPa")}
          </FormGrid>
          <details open={!!(f.mu || f.ms || f.mq || f.H) || undefined}>
            <summary className="cursor-pointer py-2 font-medium">
              Moments et glissement · géotechnique seule
            </summary>
            <p className="text-sm">
              Moments absolus à la base autour de L, transfert de H inclus. Pour
              le glissement drainé, saisir V total favorable concomitant à H.
            </p>
            <FormGrid>
              {field("mu", "M ELU", moment)}
              {field("ms", "M ELS caractéristique", moment)}
              {field("mq", "M ELS quasi-permanent", moment)}
              {field("H", "H ELU", unit)}
              {field("favorable", "V favorable ELU", unit)}
              {field("delta", "Frottement δ", "°", 0, 55)}
            </FormGrid>
          </details>
          <h3 className="font-semibold">1 · Géotechnique</h3>
          <Choice
            label="Données du rapport de sol"
            value={f.soilMode}
            options={[
              { value: "net", label: "Résistance nette fournie" },
              { value: "pmt", label: "Pressiomètre" },
              { value: "cpt", label: "Pénétromètre statique" },
            ]}
            onChange={(v) => {
              if (v !== f.soilMode)
                edit({
                  soilMode: v as Foundation["soilMode"],
                  equivalent: 0,
                  factor: 0,
                  net: 0,
                });
            }}
          />
          <p className="text-sm">
            {f.soilMode === "net"
              ? "qnet avant facteurs partiels, réductions incluses. Retenir la valeur la plus faible des cas étudiés. Une contrainte admissible ne convient pas."
              : "Terrain plat et charge verticale centrée. Reprendre les paramètres équivalents de l’étude de sol."}
          </p>
          <FormGrid>
            {f.soilMode === "net" ? (
              field("net", "Résistance nette qnet", "kPa")
            ) : (
              <>
                {field(
                  "equivalent",
                  f.soilMode === "pmt"
                    ? "Pression limite p*le"
                    : "Résistance qce",
                  "kPa",
                )}
                {field(
                  "factor",
                  f.soilMode === "pmt" ? "Facteur kp" : "Facteur kc",
                  "",
                  0,
                  10,
                )}
              </>
            )}
            {field("q0", "q₀ après travaux sans semelle", "kPa")}
          </FormGrid>
          <Choice
            label="Tassement à l’ELS quasi-permanent"
            value={f.settlement ? "yes" : "no"}
            options={[
              { value: "no", label: "À vérifier séparément" },
              { value: "yes", label: "Méthode pressiométrique Ménard" },
            ]}
            onChange={(v) => edit({ settlement: v === "yes" })}
          />
          {f.settlement && (
            <>
              <p className="text-sm">
                Fondation rigide sans interaction, surcharge significative.
                Saisir les modules équivalents du sol et le seuil propre au
                projet.
              </p>
              <FormGrid>
                {strip && field("run", "Longueur réelle", "m", 0.1, 10000)}
                {field("initial", "Contrainte effective avant travaux", "kPa")}
                {field("Ec", "Module Ec", "MPa")}
                {field("Ed", "Module Ed", "MPa")}
                {field("alpha", "Coefficient α", "", 0, 1)}
                {field("allowable", "Tassement admissible", "mm")}
              </FormGrid>
            </>
          )}
          <h3 className="font-semibold">2 · Béton armé EC2 · B500</h3>
          <Choice
            label="Support de coulage"
            value={f.casting}
            options={[
              { value: "blinding", label: "Béton de propreté · minimum 40 mm" },
              { value: "soil", label: "Directement sur sol · minimum 75 mm" },
            ]}
            onChange={(v) =>
              edit({
                casting: v as Foundation["casting"],
                cover: Math.max(f.cover, v === "soil" ? 75 : 40),
              })
            }
          />
          <FormGrid>
            <Choice
              label="Béton"
              value={model.concrete}
              options={concreteClasses}
              onChange={(v) =>
                patch({ concrete: v as PredimModel["concrete"] })
              }
            />
            <Choice
              label="Diamètre HA (mm)"
              value={String(f.phi)}
              options={["8", "10", "12", "14", "16", "20", "25", "32"]}
              onChange={(v) => edit({ phi: Number(v) })}
            />
            {field("cover", "Enrobage nominal", "mm", 10, 200)}
            {field("aggregate", "Granulat maximal", "mm", 4, 63)}
          </FormGrid>
          <Button type="submit">Calculer la semelle</Button>
        </form>
      </Panel>
      <div className="result-stack" ref={target} aria-live="polite">
        <Panel
          title="Coupe suivant B"
          description={
            strip ? "Bande de 1 m" : "Poteau centré · nappe B inférieure"
          }
        >
          <svg
            viewBox="0 0 400 220"
            role="img"
            aria-label="Coupe cotée de la semelle"
            className="w-full mono text-xs"
          >
            <g stroke="currentColor" fill="currentColor" fillOpacity=".05">
              <rect
                x={200 - (f.B * scale) / 2}
                y={170 - height}
                width={f.B * scale}
                height={height}
              />
              <rect
                x={200 - support / 2}
                y={25}
                height={145 - height}
                width={support}
              />
              <path d="M15 170H385 M200 0V180" strokeDasharray="5 5" />
            </g>
            {r?.bars.length ? (
              <path
                stroke="#638deb"
                strokeWidth="3"
                d={`M${200 - (f.B * scale) / 2 + (f.cover * scale) / 1000} ${170 - ((f.cover + f.phi / 2) * scale) / 1000} h${(f.B - (2 * f.cover) / 1000) * scale}`}
              />
            ) : null}
            <g fill="currentColor" textAnchor="middle">
              <text x="200" y="16">
                b = {num(f.b)} m
              </text>
              <text x="200" y="194">
                B = {num(f.B)} m · h = {num(f.h)} m
              </text>
            </g>
          </svg>
          {!r && (
            <p className="text-sm">
              Validez les données par « Calculer la semelle » pour actualiser
              les résultats.
            </p>
          )}
        </Panel>
        {r && (
          <>
            {r.issues.length > 0 && (
              <Notice danger>
                {r.issues.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </Notice>
            )}
            <Panel
              title="1 · Portance et glissement"
              description="NF P94-261 · Cerema 2015"
            >
              <Rows rows={r.ground} />
              {r.width !== null && r.width !== f.B && (
                <p className="text-sm mb-3">
                  Après modification de B, confirmer les paramètres du sol pour
                  la nouvelle géométrie avant de recalculer.
                </p>
              )}
              {r.width !== null &&
                r.width !== f.B &&
                r.width > f.b &&
                r.width <= 50 && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      edit({ B: r.width! });
                      document
                        .querySelector<HTMLInputElement>(
                          '[aria-label="Largeur B"]',
                        )
                        ?.focus();
                    }}
                  >
                    Adopter B = {num(r.width)} m
                  </Button>
                )}
            </Panel>
            <Panel
              title="2 · Armatures inférieures"
              description="EC2 · réaction uniforme · Paillé §14.4"
            >
              {r.bars.length ? (
                <>
                  <Rows rows={r.bars} />
                  <Rows rows={r.checks} />
                </>
              ) : (
                <p>Calcul BA suspendu.</p>
              )}
            </Panel>
            <Notice>{scope}</Notice>
          </>
        )}
      </div>
    </div>
  );
}

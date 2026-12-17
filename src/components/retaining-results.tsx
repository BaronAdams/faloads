import { calculatedSpacingCm } from "@/domain/rc/reinforcement-spacing";
import { professionalReportText } from "@/domain/report-language";
import { useEffect, useRef, useState } from "react";
import type { RCResult } from "@/lib/rc-engine";
import { Choice, Disclosure, Notice } from "./common";
import {
  ResultStatus,
  ResultSection,
  ResultTable,
  ResultTabs,
} from "./rc/result-parts";
import { mechanicalForces } from "@/domain/retaining/mechanical";
import { fmt } from "@/lib/utils";
const tabs = {
  summary: "Synthèse",
  geo: "Géotechnique",
  steel: "Ferraillage BA",
  checks: "Contrôles BA",
} as const;
type Tab = keyof typeof tabs;
function Checks({ checks }: { checks: any[] }) {
  return (
    <ResultTable
      headers={["Critère", "Application numérique", "État"]}
      rows={checks.map((c) => [
        <span>
          {c.name}
          {c.element && <small className="rc-result-case">{c.element}</small>}
        </span>,
        `${fmt(c.value, 3)} ${c.relation === ">=" ? "≥" : "≤"} ${fmt(c.limit, 3)} ${c.unit ?? ""}`,
        <ResultStatus ok={c.ok} />,
      ])}
    />
  );
}
function criticalChecks(checks: any[]) {
  const critical = new Map<string, any>();
  const score = (c: any) =>
    c.relation === ">="
      ? c.value > 0
        ? c.limit / c.value
        : Infinity
      : c.limit > 0
        ? c.value / c.limit
        : Infinity;
  for (const c of checks) {
    const previous = critical.get(c.name);
    if (
      !previous ||
      (!c.ok && previous.ok) ||
      (c.ok === previous.ok && score(c) > score(previous))
    )
      critical.set(c.name, c);
  }
  return [...critical.values()];
}
export function RetainingResults({
  result: r,
  loadCase,
}: {
  result: RCResult;
  loadCase: string;
}) {
  const [tab, setTab] = useState<Tab>("summary"),
    [section, setSection] = useState("0");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setTab("summary");
    setSection("0");
  }, [r]);
  useEffect(() => {
    const body = root.current?.closest(".rc-result-body");
    if (body) body.scrollTop = 0;
  }, [tab]);
  const sections = r.reinforcement?.sections ?? [],
    selected = sections[Number(section)] ?? sections[0];
  const failed = sections.filter((s: any) => !s.ok).length;
  const unit = (s: any) => (s.width === 1 ? "/m" : "");
  const name = (a: any, s: any) => `${a.count} HA${a.phi}${unit(s)}`;
  const sectionChoice = sections.length > 1 && (
    <Choice
      label="Section étudiée"
      value={section}
      options={sections.map((s: any, i: number) => ({
        value: String(i),
        label: s.label,
      }))}
      onChange={setSection}
    />
  );
  return (
    <div className="rc-results" ref={root}>
      <ResultTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "summary" && (
        <>
          <ResultSection title="État du calcul">
            <ResultTable
              headers={["Étape", "Résultat"]}
              rows={[
                [
                  "Contrôles géotechniques calculés",
                  <ResultStatus ok={r.geo.ok} />,
                ],
                [
                  "Dimensionnement Béton Armé",
                  r.geo.ok ? (
                    <ResultStatus
                      ok={!failed}
                      label={
                        failed
                          ? `${failed} section(s) à corriger`
                          : "Sections calculées vérifiées"
                      }
                    />
                  ) : (
                    "Suspendu : compléter la géotechnique"
                  ),
                ],
                [
                  "Bêche · glissement",
                  r.geo.key.sliding_ok
                    ? "Non nécessaire pour ces actions"
                    : "Résistance complémentaire nécessaire",
                ],
                ...(r.geo.settlement
                  ? [
                      [
                        "Tassement final",
                        `${fmt(r.geo.settlement.total, 3)} mm`,
                      ],
                    ]
                  : []),
              ]}
            />
            <p className="hint">
              La décision inclut les justifications externes déclarées pour le
              site. Les études complémentaires restent indiquées dans chaque
              catégorie.
            </p>
            {!!r.geo.pending.length && (
              <Notice danger>{r.geo.pending.join(" ")}</Notice>
            )}
          </ResultSection>
          {!!sections.length && (
            <ResultSection title="Armatures principales retenues">
              <ResultTable
                headers={["Section", "Disposition", "État"]}
                rows={sections.map((s: any) => [
                  s.label,
                  name(s.main, s),
                  <ResultStatus ok={s.ok} />,
                ])}
              />
            </ResultSection>
          )}
        </>
      )}
      {tab === "geo" && (
        <>
          <ResultSection title="Contrôles géotechniques déterminants">
            <p className="hint">
              Cas le plus défavorable pour chaque critère, parmi{" "}
              {r.geo.rows.length} combinaisons.
            </p>
            <Checks checks={criticalChecks(r.geo.checks)} />
            {!!r.geo.pending.length && (
              <Notice danger>{r.geo.pending.join(" ")}</Notice>
            )}
          </ResultSection>
          <ResultSection title="Besoin d’une bêche">
            <ResultTable
              headers={["Contrôle", "Résultat"]}
              rows={[
                ...(r.geo.key.additional > 0
                  ? [["Cas déterminant", r.geo.key.case]]
                  : []),
                [
                  "Glissement · enveloppe ELU",
                  <ResultStatus ok={r.geo.key.sliding_ok} />,
                ],
                [
                  "Résistance complémentaire maximale requise",
                  `${fmt(r.geo.key.additional, 3)} kN/m`,
                ],
              ]}
            />
            <p>{r.geo.key.conclusion}</p>
            {!r.geo.key.sliding_ok && (
              <p className="hint">
                Étudier une bêche ou modifier la fondation. Aucune résistance de
                butée n’est créditée automatiquement.
              </p>
            )}
          </ResultSection>
          {r.geo.settlement && (
            <ResultSection title="Tassement final">
              <p className="mono">{fmt(r.geo.settlement.total, 3)} mm</p>
            </ResultSection>
          )}
          <Disclosure title="Détail des actions et combinaisons">
            <ResultTable
              headers={["Combinaison", "V · kN/m", "H · kN/m", "e · m"]}
              rows={r.geo.rows.map((row: any) => [
                row.label,
                row.V,
                row.H,
                fmt(row.e, 3),
              ])}
            />
          </Disclosure>
          <Disclosure title={`Détail des charges · ${loadCase}`}>
            <ResultTable
              headers={["Action", "V · kN/m", "H · kN/m", "x · m", "z · m"]}
              rows={mechanicalForces(r, loadCase).map((a) => [
                `${a.id} · ${a.name}`,
                a.V,
                a.H,
                a.x,
                a.z,
              ])}
            />
          </Disclosure>
        </>
      )}
      {(tab === "steel" || tab === "checks") &&
        (!r.geo.ok ? (
          <Notice danger>
            Complétez les contrôles et justifications du sol avant le
            dimensionnement Béton Armé.
          </Notice>
        ) : (
          <>
            {sectionChoice}
            {selected && (
              <ResultSection title={selected.label}>
                {tab === "steel" ? (
                  <>
                    <ResultTable
                      headers={["Paramètre", "Valeur"]}
                      rows={[
                        ["Face tendue", selected.face],
                        [
                          "Moment de calcul",
                          `${fmt(selected.M)} kN·m${unit(selected)}`,
                        ],
                        [
                          "Armatures principales",
                          name(selected.main, selected),
                        ],
                        [
                          "Section d’acier réelle",
                          `${fmt(selected.main.area_mm2 / 100)} cm²${unit(selected)}`,
                        ],
                        [
                          "Espacement",
                          `${calculatedSpacingCm(selected.main.spacing / 10)} cm`,
                        ],
                      ]}
                    />
                    <Disclosure title="Détail des dispositions et de l’ancrage">
                      <ResultTable
                        headers={["Disposition", "Valeur"]}
                        rows={[
                          ["Face opposée", name(selected.opposite, selected)],
                          ["Répartition", name(selected.secondary, selected)],
                          [
                            "Longueur d’ancrage requise",
                            `${fmt(selected.anchorage / 1000, 3)} m`,
                          ],
                        ]}
                      />
                      <p className="hint">
                        La place disponible, les formes d’ancrage et les
                        recouvrements restent à justifier pour l’exécution.
                      </p>
                    </Disclosure>
                  </>
                ) : (
                  <Checks checks={selected.checks} />
                )}
              </ResultSection>
            )}
          </>
        ))}
      <Disclosure title="Domaine et vérifications complémentaires">
        <ul className="rc-warning-list">
          {r.limits.map((text: string) => (
            <li key={text}>{professionalReportText(text)}</li>
          ))}
        </ul>
      </Disclosure>
    </div>
  );
}

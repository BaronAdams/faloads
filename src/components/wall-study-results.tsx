import { calculatedSpacingCm } from "@/domain/rc/reinforcement-spacing";
import { professionalReportText } from "@/domain/report-language";
import { useEffect, useRef, useState } from "react";
import type { RCResult } from "@/lib/rc-engine";
import { Disclosure } from "./common";
import {
  ResultTable,
  ResultSection,
  ResultTabs,
  ResultStatus,
} from "./rc/result-parts";
import { visibleCheck } from "@/domain/rc/presentation";
import { fmt } from "@/lib/utils";
export function WallStudyResults({ result: r }: { result: RCResult }) {
  const [tab, setTab] = useState<"summary" | "steel" | "analysis" | "checks">(
    "summary",
  );
  const root = useRef<HTMLDivElement>(null),
    wall = r.kind === "rc-wall",
    s = r.reinforcement;
  useEffect(() => {
    const body = root.current?.closest(".rc-result-body");
    if (body) body.scrollTop = 0;
  }, [tab]);
  const tabs = {
    summary: "Synthèse",
    steel: "Ferraillage BA",
    analysis: wall ? "Stabilité" : "Ancrage",
    checks: "Contrôles BA",
  };
  const nomenclature = wall
    ? `HA${s.phi_mm} / ${calculatedSpacingCm(s.spacing_cm)} cm par face`
    : `${s.n} HA${s.phi_mm}`;
  const required = wall ? s.As_required_cm2_m : s.As_required_cm2,
    actual = wall ? s.As_total_cm2_m : s.As_real_cm2,
    u = wall ? "cm²/m" : "cm²";
  return (
    <div className="rc-results" ref={root}>
      <ResultTabs tabs={tabs} value={tab} onChange={setTab} />
      {tab === "summary" && (
        <ResultSection title="État du calcul">
          <ResultTable
            headers={["Résultat", "Valeur"]}
            rows={[
              [
                "Contrôles calculés",
                <ResultStatus ok={r.checks.every((c) => c.ok)} />,
              ],
              ["Armatures requises", `${fmt(required)} ${u}`],
              ["Armatures réelles", `${fmt(actual)} ${u}`],
              ["Disposition", nomenclature],
            ]}
          />
          <p className="hint">
            Les vérifications complémentaires restent à traiter dans le domaine
            indiqué ci-dessous.
          </p>
        </ResultSection>
      )}
      {tab === "steel" && (
        <>
          <ResultSection
            title={`Armatures ${wall ? "verticales" : "longitudinales"}`}
          >
            <ResultTable
              headers={["Paramètre", "Valeur"]}
              rows={[
                [
                  "Section calculée",
                  `${fmt(wall ? s.As_calculated_cm2_m : s.As_calculated_cm2)} ${u}`,
                ],
                ["Section requise avec minimum", `${fmt(required)} ${u}`],
                ["Section réelle", `${fmt(actual)} ${u}`],
                ["Nomenclature", nomenclature],
              ]}
            />
          </ResultSection>
          {wall && (
            <ResultSection title="Armatures horizontales">
              <p>
                HA{s.horizontalPhi_mm} /{" "}
                {calculatedSpacingCm(s.horizontalSpacing_cm)} cm par face
              </p>
              <p className="mono">{fmt(s.Ash_face_cm2_m)} cm²/m par face</p>
            </ResultSection>
          )}
        </>
      )}
      {tab === "analysis" &&
        (wall ? (
          <>
            <ResultSection title="Stabilité et bandes">
              {r.geometry.section && (
                <p className="hint">
                  Les valeurs ci-dessous concernent le voile principal. Les
                  raidisseurs et l’enveloppe uniforme de ferraillage sont
                  détaillés par élément.
                </p>
              )}
              <ResultTable
                headers={["Paramètre", "Valeur"]}
                rows={[
                  ["Longueur de flambement l₀", `${fmt(r.geometry.l0_m, 3)} m`],
                  ["Élancement λ", r.geometry.lambda_],
                  ["Bandes calculées", r.strips.length],
                  [
                    "Comparaison en béton non armé",
                    r.plain_ok
                      ? "Résistance suffisante dans ce domaine"
                      : "Armatures nécessaires",
                  ],
                ]}
              />
              {r.geometry.section && (
                <Disclosure title="Section composée et raidisseurs">
                  <ResultTable
                    headers={["Paramètre", "Valeur"]}
                    rows={[
                      [
                        "Aire de béton",
                        `${fmt(r.geometry.section.area_m2, 4)} m²`,
                      ],
                      ["Centre G · x", `${fmt(r.geometry.section.gx_m, 3)} m`],
                      ["Centre G · y", `${fmt(r.geometry.section.gy_m, 3)} m`],
                      [
                        "Inertie Iyy",
                        `${fmt(r.geometry.section.Iyy_m4, 5)} m⁴`,
                      ],
                      [
                        "Inertie Ixx",
                        `${fmt(r.geometry.section.Ixx_m4, 5)} m⁴`,
                      ],
                    ]}
                  />
                  <ResultTable
                    headers={["Élément", "N · kN", "l₀ · m", "λ"]}
                    rows={r.geometry.section.parts.map((p: any) => [
                      p.name,
                      p.NEd_kN,
                      p.l0_m,
                      p.lambda_,
                    ])}
                  />
                  <ResultTable
                    headers={["Raidisseur", "Maintien latéral"]}
                    rows={r.geometry.section.stiffeners.map((s: any) => [
                      s.name,
                      s.restraint_used ? "Retenu" : "Non retenu",
                    ])}
                  />
                </Disclosure>
              )}
              <Disclosure title="Détail des efforts et résistances par bande">
                <ResultTable
                  headers={["Bande", "N · kN", "MEd · kN·m", "MRd · kN·m"]}
                  rows={r.strips.map((v: any) => [
                    v.element ? `${v.index} · ${v.element}` : v.index,
                    v.NEd_kN,
                    v.MEd_kNm,
                    v.capacity.MRd_kNm,
                  ])}
                />
              </Disclosure>
            </ResultSection>
            <ResultSection title="Effort tranchant">
              <ResultTable
                headers={["Sollicitation", "Résistance"]}
                rows={[
                  [`${fmt(r.shear.VEd_kN)} kN`, `${fmt(r.shear.VRdc_kN)} kN`],
                ]}
              />
            </ResultSection>
          </>
        ) : (
          <ResultSection title="Ancrage droit indicatif">
            <ResultTable
              headers={["Paramètre", "Valeur"]}
              rows={[
                ["Longueur requise lbd", `${fmt(r.anchorage.lbd_m, 3)} m`],
                ["Mandrin minimal", `${fmt(r.anchorage.mandrel_mm)} mm`],
              ]}
            />
            <p className="hint">
              La place disponible dans les nœuds et les recouvrements restent à
              vérifier.
            </p>
          </ResultSection>
        ))}
      {tab === "checks" && (
        <ResultSection title="Contrôles du béton armé">
          <ResultTable
            headers={["Critère", "Valeur / référence", "État"]}
            rows={r.checks
              .map(visibleCheck)
              .map((c) => [
                c.name,
                `${c.value == null ? "—" : fmt(c.value)}${c.limit == null ? "" : ` / ${fmt(c.limit)}`} ${c.unit ?? ""}`,
                <ResultStatus ok={c.ok} />,
              ])}
          />
        </ResultSection>
      )}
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

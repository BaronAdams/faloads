import { useEffect, useState } from "react";
import { Settings, Play, PanelRightOpen } from "lucide-react";
import {
  retainingSchema,
  retainingDefaults,
  retainingTypes,
  type RetainingModel,
} from "@/domain/retaining/model";
import { useWorkspace } from "@/lib/workspace";
import type { Project } from "@/lib/storage";
import { useRCCalculation } from "@/lib/use-rc-calculation";
import { useDesktopCommands } from "@/lib/desktop-commands";
import {
  ProjectHeader,
  IconButton,
  Numeric,
  Choice,
  FormGrid,
  Notice,
} from "@/components/common";
import { RibbonGroup } from "@/components/project-ribbon";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { EditorSheet, EditorFooter } from "@/components/editor-sheet";
import { RCParameterEditor } from "@/components/rc/parameter-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Playground } from "@/components/playground";
import { RetainingDrawing } from "@/components/retaining-drawing";
import {
  CalculationOverlay,
  CalculationStatus,
} from "@/components/calculation-state";
import { FoundationSoilEditor } from "./foundation-soil-editor";
import { studyAction } from "@/lib/study-events";
import { fmt } from "@/lib/utils";
import { mechanicalForces } from "@/domain/retaining/mechanical";
import type { RCResult } from "@/lib/rc-engine";
import "@/styles/wall-study.css";
import "@/styles/retaining.css";
type Tab = "geometry" | "soil" | "loads" | "materials" | "detailing";
const tabs: Record<Tab, string> = {
  geometry: "Géométrie",
  soil: "Terrain",
  loads: "Actions",
  materials: "Matériaux",
  detailing: "Armatures",
};
const referenceFields = {
  soilReference: "Référence de qnet corrigé pour les combinaisons et le site",
  stabilityReference:
    "Stabilité générale · référence de la justification en approche 3",
  displacementReference:
    "Rotations et déplacements différentiels · justification",
  settlementReference: "Tassement total · référence de la justification",
} as const;
export function RetainingPage({ project }: { project?: Project }) {
  const { drafts } = useWorkspace(),
    key = project?.id ?? "retaining";
  const [model, setModel] = useState<RetainingModel>(() => {
    const p = retainingSchema.safeParse(drafts.get(key) ?? project?.data);
    return p.success ? p.data : retainingDefaults();
  });
  const [name, setName] = useState(project?.name ?? "Mur de soutènement BA"),
    [tab, setTab] = useState<Tab>("geometry"),
    [edit, setEdit] = useState<RetainingModel | null>(null),
    [results, setResults] = useState(false),
    [error, setError] = useState(""),
    [mechanical, setMechanical] = useState(false),
    [loadCase, setLoadCase] = useState("ELS caractéristique");
  useEffect(() => {
    drafts.set(key, model);
  }, [model, key, drafts]);
  const calc = useRCCalculation(model),
    result = calc.fresh ? calc.result : undefined;
  const selectedCase = result?.geo.rows.some(
    (row: any) => row.label === loadCase,
  )
    ? loadCase
    : "ELS caractéristique";
  function open(t: Tab = "geometry") {
    setTab(t);
    setError("");
    setEdit(structuredClone(model));
    studyAction("parameters:open");
  }
  function close() {
    setEdit(null);
    studyAction("parameters:close");
  }
  function showResults() {
    setResults(true);
    studyAction("results:open");
  }
  async function run() {
    if (await calc.run()) showResults();
  }
  useDesktopCommands({
    "view:parameters": () => open(),
    "view:results": showResults,
    "study:calculate": () => void run(),
  });
  function patch(section: Tab, p: Record<string, unknown>) {
    setEdit((old) => {
      if (!old) return old;
      const next = {
        ...old,
        [section]: { ...old[section], ...p },
      } as RetainingModel;
      if (
        section === "geometry" ||
        section === "loads" ||
        (section === "soil" &&
          Object.keys(p).some((k) =>
            ["gamma", "phi", "slope", "delta", "net", "bearingMethod"].includes(
              k,
            ),
          ))
      )
        next.soil = {
          ...next.soil,
          soilReference: "",
          stabilityReference: "",
          displacementReference: "",
          settlementReference: "",
        };
      if (section === "geometry" && next.geometry.type !== "gravity")
        next.geometry.top = next.geometry.stem;
      return next;
    });
  }
  const e = edit;
  const number = (
    section: Tab,
    k: string,
    label: string,
    unit: string,
    min = 0,
    max = 1000,
  ) =>
    e && (
      <Numeric
        key={k}
        label={label}
        unit={unit}
        value={Number((e[section] as Record<string, unknown>)[k])}
        min={min}
        max={max}
        step={unit === "m" ? 0.05 : 1}
        onChange={(v) => patch(section, { [k]: v })}
      />
    );
  return (
    <div
      className="project-page analysis-page focused-analysis-page rc-page wall-study-page"
      data-testid="retaining-study"
    >
      <ProjectHeader
        type="retaining"
        project={project}
        name={name}
        setName={setName}
        data={model}
        workbench
        hideBack
        flowActions
        tools={
          <IconButton
            label="Ouvrir les paramètres"
            data-tour="parameters"
            onClick={() => open()}
          >
            <Settings />
          </IconButton>
        }
        toolbar={
          <>
            <RibbonGroup label="Géométrie">
              <span className="wall-ribbon-value">
                H {fmt(model.geometry.height)} m
              </span>
              <span className="wall-ribbon-value">
                B{" "}
                {fmt(
                  model.geometry.toe +
                    model.geometry.stem +
                    model.geometry.heel,
                )}{" "}
                m
              </span>
            </RibbonGroup>
            <RibbonGroup label="Paramètres">
              {(Object.keys(tabs) as Tab[]).map((t) => (
                <IconButton key={t} label={tabs[t]} onClick={() => open(t)}>
                  <ProjectToolIcon
                    name={
                      t === "loads"
                        ? "loads"
                        : t === "materials" || t === "soil"
                          ? "materials"
                          : t === "detailing"
                            ? "reinforcement"
                            : "catalogue"
                    }
                  />
                </IconButton>
              ))}
            </RibbonGroup>
            <RibbonGroup label="Calcul">
              <IconButton
                label="Lancer le calcul"
                data-tour="calculate"
                disabled={calc.busy}
                onClick={() => void run()}
              >
                <Play />
              </IconButton>
              <IconButton
                label="Ouvrir les résultats"
                data-tour="results"
                onClick={showResults}
              >
                <ProjectToolIcon name="results" />
              </IconButton>
            </RibbonGroup>
          </>
        }
      />
      <div className="analysis-canvas-workspace rc-workspace wall-study-workspace">
        <div className="wall-study-status">
          <CalculationStatus fresh={calc.fresh} hasResult={!!calc.result} />
          <span>NF P94-281 · géotechnique puis EC2</span>
        </div>
        <Playground
          immersive
          height={650}
          label="Coupe du mur, terrain en pente et surcharges"
          controls={
            <div className="row-actions retaining-view-toolbar">
              <div
                className="retaining-view-switch"
                role="group"
                aria-label="Vues du mur"
              >
                <Button
                  variant={mechanical ? "ghost" : "secondary"}
                  aria-pressed={!mechanical}
                  onClick={() => setMechanical(false)}
                >
                  Géométrie du mur
                </Button>
                <Button
                  variant={mechanical ? "secondary" : "ghost"}
                  aria-pressed={mechanical}
                  onClick={() => setMechanical(true)}
                >
                  Modèle mécanique
                </Button>
              </div>
              {mechanical && result && (
                <div className="retaining-load-case">
                  <Choice
                    label="Combinaison affichée"
                    value={selectedCase}
                    options={result.geo.rows.map((row: any) => row.label)}
                    onChange={setLoadCase}
                  />
                </div>
              )}
              <Button variant="secondary" onClick={() => open()}>
                <Settings size={16} />
                Paramètres
              </Button>
              <Button variant="secondary" onClick={showResults}>
                <PanelRightOpen size={16} />
                Résultats
              </Button>
            </div>
          }
        >
          <RetainingDrawing
            model={model}
            result={result}
            mechanical={mechanical}
            loadCase={selectedCase}
          />
          {mechanical && !result && (
            <text x="500" y="90" textAnchor="middle" fontSize="18">
              Lancez le calcul pour afficher les actions chiffrées.
            </text>
          )}
        </Playground>
        {calc.error && (
          <div className="wall-study-error">
            <Notice danger>{calc.error}</Notice>
            <Button onClick={() => open()}>Corriger les paramètres</Button>
          </div>
        )}
        <CalculationOverlay busy={calc.busy} description={calc.phase} />
      </div>
      <RCParameterEditor
        open={!!e}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        title="Paramètres · mur de soutènement BA"
      >
        {e && (
          <form
            className="wall-study-form"
            data-tour="parameters-inputs"
            onSubmit={(ev) => {
              ev.preventDefault();
              const p = retainingSchema.safeParse(e);
              if (!p.success) {
                setError(
                  p.error.issues[0]?.message ?? "Vérifiez les paramètres.",
                );
                return;
              }
              setModel(p.data);
              close();
            }}
          >
            <nav
              className="wall-study-tabs retaining-tabs"
              aria-label="Catégories des paramètres"
            >
              {(Object.keys(tabs) as Tab[]).map((t) => (
                <Button
                  type="button"
                  key={t}
                  variant={tab === t ? "secondary" : "ghost"}
                  aria-pressed={tab === t}
                  onClick={() => setTab(t)}
                >
                  {tabs[t]}
                </Button>
              ))}
            </nav>
            <div className="wall-study-form-body">
              {tab === "geometry" && (
                <>
                  <h3>Section transversale et longueur</h3>
                  <Choice
                    label="Type de mur"
                    value={e.geometry.type}
                    options={Object.entries(retainingTypes).map(
                      ([value, label]) => ({ value, label }),
                    )}
                    onChange={(type) =>
                      patch("geometry", {
                        type,
                        toe: type === "l" ? 0 : e.geometry.toe || 0.8,
                      })
                    }
                  />
                  <FormGrid>
                    {number(
                      "geometry",
                      "height",
                      "Hauteur retenue H · au-dessus de la semelle",
                      "m",
                      0.1,
                      30,
                    )}
                    {number(
                      "geometry",
                      "stem",
                      "Épaisseur du voile en pied",
                      "m",
                      0.1,
                      30,
                    )}
                    {e.geometry.type === "gravity" &&
                      number(
                        "geometry",
                        "top",
                        "Épaisseur du voile en tête",
                        "m",
                        0.1,
                        30,
                      )}
                    {e.geometry.type !== "l" &&
                      number(
                        "geometry",
                        "toe",
                        "Patin · côté aval",
                        "m",
                        0,
                        20,
                      )}
                    {number(
                      "geometry",
                      "heel",
                      "Talon · côté remblai",
                      "m",
                      0,
                      20,
                    )}
                    {number(
                      "geometry",
                      "base",
                      "Épaisseur de la semelle",
                      "m",
                      0.1,
                      30,
                    )}
                    {number(
                      "geometry",
                      "depth",
                      "Encastrement depuis le terrain aval",
                      "m",
                      0,
                      20,
                    )}
                    {number(
                      "geometry",
                      "length",
                      "Longueur totale du mur",
                      "m",
                      1,
                      1000,
                    )}
                    {e.geometry.type === "counterfort" && (
                      <>
                        {number(
                          "geometry",
                          "spacing",
                          "Entraxe des contreforts",
                          "m",
                          0.5,
                          10,
                        )}
                        {number(
                          "geometry",
                          "rib",
                          "Épaisseur des contreforts",
                          "m",
                          0.1,
                          30,
                        )}
                      </>
                    )}
                  </FormGrid>
                  <p className="hint">
                    Dos vertical, semelle horizontale. Le mur en L comporte un
                    talon côté remblai et aucun patin. Les valeurs sont en
                    mètres.
                  </p>
                  {e.geometry.type === "counterfort" && (
                    <Notice>
                      Contreforts : calcul par enveloppes de consoles et bandes.
                      Les bielles-tirants et nœuds demandent une justification
                      complémentaire avant exécution.
                    </Notice>
                  )}
                </>
              )}
              {tab === "soil" && (
                <>
                  <h3>Remblai et sol de fondation</h3>
                  <p className="hint">
                    Le remblai est homogène et drainé, avec poussée active
                    mobilisée. Les couches et essais ci-dessous documentent
                    l’étude ; ils ne remplacent pas l’interprétation
                    géotechnique.
                  </p>
                  <FormGrid>
                    {number(
                      "soil",
                      "gamma",
                      "Poids volumique du remblai γ",
                      "kN/m³",
                      10,
                      30,
                    )}
                    {number(
                      "soil",
                      "phi",
                      "Angle de frottement du remblai φ′",
                      "°",
                      15,
                      45,
                    )}
                    {number("soil", "slope", "Pente arrière β", "°", 0, 40)}
                    {number(
                      "soil",
                      "delta",
                      "Frottement de base δa",
                      "°",
                      0,
                      45,
                    )}
                    {number(
                      "soil",
                      "net",
                      "Résistance nette caractéristique qnet corrigée",
                      "kPa",
                      0,
                      1e5,
                    )}
                    {number(
                      "soil",
                      "q0",
                      "Contrainte initiale au niveau de la base q0",
                      "kPa",
                      0,
                      1e5,
                    )}
                  </FormGrid>
                  <Choice
                    label="Origine de qnet"
                    value={e.soil.bearingMethod}
                    options={[
                      {
                        value: "insitu",
                        label: "Essais in situ · γR,d,v = 1,0",
                      },
                      {
                        value: "drained",
                        label:
                          "Résistance au cisaillement drainée · γR,d,v = 1,7",
                      },
                    ]}
                    onChange={(bearingMethod) =>
                      patch("soil", { bearingMethod })
                    }
                  />
                  <Notice>
                    qnet doit intégrer l’inclinaison de la charge et le site.
                    Saisir une borne inférieure valable pour toutes les
                    combinaisons. La stabilité générale et les déplacements
                    nécessitent des justifications externes.
                  </Notice>
                  <Label className="switch-field">
                    <Switch
                      checked={e.soil.water}
                      onCheckedChange={(water) => patch("soil", { water })}
                    />
                    Nappe ou écoulement présent
                  </Label>
                  {e.soil.water && (
                    <Notice danger>
                      Les pressions d’eau, sous-pressions et HYD/UPL ne sont pas
                      calculées ici. Le dimensionnement BA sera suspendu.
                    </Notice>
                  )}
                  <FoundationSoilEditor
                    layers={e.soil.layers}
                    depth={e.geometry.depth}
                    onChange={(layers) => patch("soil", { layers })}
                  />
                  <h3 className="retaining-form-heading">
                    Justifications du site
                  </h3>
                  {Object.entries(referenceFields)
                    .filter(
                      ([k]) =>
                        k !== "settlementReference" || !e.soil.settlement,
                    )
                    .map(([k, label]) => (
                      <label className="field" key={k}>
                        {label}
                        <Input
                          aria-label={label}
                          maxLength={1000}
                          value={String(
                            e.soil[k as keyof typeof referenceFields],
                          )}
                          onChange={(ev) =>
                            patch("soil", { [k]: ev.target.value })
                          }
                        />
                      </label>
                    ))}
                  <p className="hint">
                    Toute modification de géométrie, d’actions ou de résistance
                    efface les références précédentes pour imposer leur
                    réexamen.
                  </p>
                  <Label className="switch-field">
                    <Switch
                      checked={e.soil.settlement}
                      onCheckedChange={(settlement) =>
                        patch("soil", { settlement })
                      }
                    />
                    Calculer le tassement Ménard
                  </Label>
                  {e.soil.settlement && (
                    <FormGrid>
                      {number(
                        "soil",
                        "Ec",
                        "Module équivalent Ec",
                        "MPa",
                        0.01,
                        1e5,
                      )}
                      {number(
                        "soil",
                        "Ed",
                        "Module équivalent Ed",
                        "MPa",
                        0.01,
                        1e5,
                      )}
                      {number(
                        "soil",
                        "alpha",
                        "Coefficient rhéologique α",
                        "",
                        0.01,
                        1,
                      )}
                      {number(
                        "soil",
                        "initial",
                        "Contrainte initiale au sondage",
                        "kPa",
                        0,
                        1e5,
                      )}
                      {number(
                        "soil",
                        "allowable",
                        "Tassement admissible",
                        "mm",
                        0.01,
                        1000,
                      )}
                    </FormGrid>
                  )}
                </>
              )}
              {tab === "loads" && (
                <>
                  <h3>Surcharges verticales uniformes</h3>
                  <p className="hint">
                    Surcharges infinies sur le remblai arrière, en kN/m². Le
                    poids du béton (25 kN/m³) et des terres est calculé. Les
                    charges localisées, la sismique et les chocs demandent un
                    autre modèle.
                  </p>
                  <FormGrid>
                    {number(
                      "loads",
                      "permanent",
                      "Surcharge permanente g",
                      "kPa",
                      0,
                      1e5,
                    )}
                    {number(
                      "loads",
                      "variable",
                      "Surcharge variable q",
                      "kPa",
                      0,
                      1e5,
                    )}
                    {number(
                      "loads",
                      "psi2",
                      "Coefficient quasi-permanent ψ2",
                      "",
                      0,
                      1,
                    )}
                  </FormGrid>
                  <Notice>
                    Les actions issues d’une même source sont pondérées
                    ensemble. L’enveloppe ELU comprend aussi l’absence de la
                    surcharge variable.
                  </Notice>
                </>
              )}
              {tab === "materials" && (
                <>
                  <h3>Résistances caractéristiques</h3>
                  <Choice
                    label="Béton fck · MPa"
                    value={String(e.materials.fck)}
                    options={[20, 25, 30, 35].map(String)}
                    onChange={(v) => patch("materials", { fck: Number(v) })}
                  />
                  <p>Acier B500 · fyk = 500 MPa.</p>
                  <p className="hint">
                    Flexion selon NF EN 1992-1-1 : αcc = 1, γC = 1,50 et γS =
                    1,15. Diagramme d’acier à palier horizontal.
                  </p>
                </>
              )}
              {tab === "detailing" && (
                <>
                  <h3>Nappes et disposition des barres</h3>
                  <Choice
                    label="Diamètre des armatures · mm"
                    value={String(e.detailing.phi)}
                    options={[8, 10, 12, 14, 16, 20, 25, 32].map(String)}
                    onChange={(v) => patch("detailing", { phi: Number(v) })}
                  />
                  <FormGrid>
                    {number(
                      "detailing",
                      "cover",
                      "Enrobage nominal",
                      "mm",
                      40,
                      150,
                    )}
                    {number(
                      "detailing",
                      "aggregate",
                      "Granulat dg",
                      "mm",
                      4,
                      63,
                    )}
                  </FormGrid>
                  <p className="hint">
                    Aciers par mètre pour les bandes ; section totale pour un
                    contrefort. Les longueurs d’ancrage sont calculées, les
                    formes et les nœuds restent à justifier.
                  </p>
                </>
              )}
              {error && <Notice danger>{error}</Notice>}
            </div>
            <EditorFooter>
              <Button type="button" variant="outline" onClick={close}>
                Annuler
              </Button>
              <Button type="submit" data-tour="parameters-done">
                Appliquer les paramètres
              </Button>
            </EditorFooter>
          </form>
        )}
      </RCParameterEditor>
      <EditorSheet
        open={results}
        onOpenChange={(v) => {
          setResults(v);
          if (!v) studyAction("results:close");
        }}
        title="Résultats · mur de soutènement BA"
        desktopSide="right"
        description="Vérification géotechnique avant le dimensionnement des sections BA."
      >
        <div className="wall-results-body">
          {result ? (
            <RetainingResults result={result} loadCase={selectedCase} />
          ) : (
            <>
              <Notice danger={!!calc.result}>
                {calc.result
                  ? "Calcul non actualisé. Relancez après modification."
                  : "Renseignez le terrain et lancez le calcul."}
              </Notice>
              <Button
                disabled={calc.busy}
                onClick={() => {
                  setResults(false);
                  void run();
                }}
              >
                Lancer le calcul
              </Button>
            </>
          )}
        </div>
        <EditorFooter>
          <Button
            data-tour="results-done"
            onClick={() => {
              setResults(false);
              studyAction("results:close");
            }}
          >
            Fermer les résultats
          </Button>
        </EditorFooter>
      </EditorSheet>
    </div>
  );
}
function RetainingResults({
  result: r,
  loadCase,
}: {
  result: RCResult;
  loadCase: string;
}) {
  const checks = (rows: any[]) => (
    <ul className="retaining-checks">
      {rows.map((c, i) => (
        <li key={i} className={c.ok ? "pass" : "fail"}>
          <strong>{c.ok ? "Vérifié" : "Non vérifié"}</strong>
          <span>
            {c.element ? `${c.element} · ` : ""}
            {c.name}
          </span>
          <span className="retaining-comparison">
            {fmt(c.value, 3)} {c.relation ?? "≤"} {fmt(c.limit, 3)} {c.unit}
          </span>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <section>
        <h3>Vérification géotechnique</h3>
        <Notice danger={!r.geo.ok}>
          {r.geo.ok
            ? "Contrôles calculés vérifiés ; justifications externes déclarées."
            : "Vérification géotechnique incomplète ou défavorable. Le calcul BA est suspendu."}
        </Notice>
        {r.geo.pending.map((p: string) => (
          <p key={p}>{p}</p>
        ))}
        <details>
          <summary>Actions et combinaisons ({r.geo.rows.length})</summary>
          {r.geo.rows.map((row: any) => (
            <p key={row.label}>
              {row.label} · V {fmt(row.V)} kN/m · H {fmt(row.H)} kN/m · e{" "}
              {fmt(row.e, 3)} m
            </p>
          ))}
        </details>
        <details>
          <summary>Inégalités et verdicts géotechniques</summary>
          {checks(r.geo.checks)}
        </details>
        <details>
          <summary>Besoin d’une bêche</summary>
          <p>
            {r.geo.key.case} · {fmt(r.geo.key.demand, 3)}{" "}
            {r.geo.key.sliding_ok ? "≤" : ">"} {fmt(r.geo.key.resistance, 3)}{" "}
            kN/m · {r.geo.key.sliding_ok ? "Vérifié" : "Non vérifié"}
          </p>
          <p>
            Résistance complémentaire requise : {fmt(r.geo.key.additional, 3)}{" "}
            kN/m.
          </p>
          <p>{r.geo.key.conclusion}</p>
          <p className="hint">
            Le plan de rupture incliné et la butée mobilisable d’une bêche
            nécessitent une justification géotechnique spécifique.
          </p>
        </details>
        <details>
          <summary>Charges et résultantes · {loadCase}</summary>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Repère et action</th>
                  <th>V · kN/m</th>
                  <th>H · kN/m</th>
                  <th>x · m</th>
                  <th>z · m</th>
                </tr>
              </thead>
              <tbody>
                {mechanicalForces(r, loadCase).map((a) => (
                  <tr key={a.id}>
                    <td>
                      {a.id} · {a.name}
                    </td>
                    <td>{fmt(a.V, 3)}</td>
                    <td>{fmt(a.H, 3)}</td>
                    <td>{fmt(a.x, 3)}</td>
                    <td>{fmt(a.z, 3)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
        {r.geo.settlement && (
          <p>Tassement final : {fmt(r.geo.settlement.total)} mm.</p>
        )}
      </section>
      <section>
        <h3>Dimensionnement Béton Armé</h3>
        {!r.geo.ok ? (
          <p>Complétez d’abord les contrôles et justifications du sol.</p>
        ) : (
          r.reinforcement.sections.map((s: any) => (
            <details key={s.label}>
              <summary>
                {s.label} · {s.ok ? "Vérifié" : "Non vérifié"}
              </summary>
              <p>
                {s.face} · MEd = {fmt(s.M)} kN·m{s.width === 1 ? "/m" : ""}
              </p>
              <p>
                Armatures principales : {s.main.count} HA{s.main.phi}
                {s.width === 1 ? "/m" : ""} · {fmt(s.main.area_mm2 / 100)} cm²
                {s.width === 1 ? "/m" : ""} · espacement{" "}
                {fmt(s.main.spacing / 10)} cm.
              </p>
              <p>
                Face opposée : {s.opposite.count} HA{s.opposite.phi} ·
                répartition : {s.secondary.count} HA{s.secondary.phi}.
              </p>
              <p>
                Ancrage requis lbd = {fmt(s.anchorage / 1000, 3)} m · place
                disponible et formes à justifier.
              </p>
              {checks(s.checks)}
            </details>
          ))
        )}
      </section>
      <section>
        <h3>Justifications complémentaires</h3>
        {r.limits.map((p: string) => (
          <p className="hint" key={p}>
            {p}
          </p>
        ))}
        <p className="hint">
          Les résultats sont un dimensionnement dans le domaine déclaré, pas une
          validation complète d’exécution.
        </p>
      </section>
    </>
  );
}

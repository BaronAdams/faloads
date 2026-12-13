import { useRef, useState } from "react";
import {
  CircleCheck,
  CircleX,
  FileChartColumn,
  Layers,
  PanelRightOpen,
  Play,
  Settings,
} from "lucide-react";
import { CalculationStatus } from "@/components/calculation-state";
import { IconButton, Notice, ProjectHeader } from "@/components/common";
import { EditorFooter, EditorSheet } from "@/components/editor-sheet";
import {
  FoundationScene,
  type FoundationView,
} from "@/components/foundation-scene";
import { Playground } from "@/components/playground";
import { RibbonGroup } from "@/components/project-ribbon";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { Button } from "@/components/ui/button";
import { foundationRows, num, scope } from "@/domain/foundation";
import { predimSchema, type PredimModel } from "@/domain/predim";
import { useDesktopCommands } from "@/lib/desktop-commands";
import type { Project } from "@/lib/storage";
import { studyAction } from "@/lib/study-events";
import {
  editFoundation,
  FoundationFields,
  foundationTabs,
  type FoundationTab,
} from "./foundation-parameters";
import "@/styles/rc-design.css";
import "@/styles/foundation-workspace.css";

const toolIcons = {
  geometry: "catalogue",
  loads: "loads",
  materials: "materials",
  steel: "reinforcement",
} as const;
const tabs = Object.keys(foundationTabs) as FoundationTab[];
const views: Record<FoundationView, string> = {
  structure: "Structure",
  terrain: "Terrain",
  steel: "Armatures",
};
const resultTabs = {
  soil: "Géotechnique",
  steel: "Armatures",
  checks: "Vérifications",
} as const;
type ResultTab = keyof typeof resultTabs;
type Result = ReturnType<typeof foundationRows>;

function Rows({
  rows,
  checks = false,
}: {
  rows: string[][];
  checks?: boolean;
}) {
  return (
    <dl className="footing-result-list">
      {rows.map(([label, value, state], i) => (
        <div key={i}>
          <dt>{label}</dt>
          <dd>
            <span className="mono">{value}</span>
            {checks && state && (
              <span
                className={`footing-verdict ${state === "Vérifié" ? "pass" : "fail"}`}
              >
                {state === "Vérifié" ? (
                  <CircleCheck size={14} />
                ) : (
                  <CircleX size={14} />
                )}
                {state}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function FoundationStudy({
  project,
  name,
  setName,
  model,
  setModel,
}: {
  project?: Project;
  name: string;
  setName: (name: string) => void;
  model: PredimModel;
  setModel: (model: PredimModel) => void;
}) {
  const f = model.foundation!;
  const strip = model.footing === "filante";
  const [editor, setEditor] = useState<PredimModel | null>(null);
  const [tab, setTab] = useState<FoundationTab>("geometry");
  const [results, setResults] = useState(false);
  const [resultTab, setResultTab] = useState<ResultTab>("soil");
  const [calculated, setCalculated] = useState<{
    model: PredimModel;
    result: Result;
  }>();
  const [view, setView] = useState<FoundationView>("structure");
  const [combination, setCombination] = useState(0);
  const [cut, setCut] = useState<0 | 1>(0);
  const form = useRef<HTMLFormElement>(null);
  const resultBody = useRef<HTMLDivElement>(null);
  const r = calculated?.model === model ? calculated.result : undefined;
  const drawableSteel = !!r?.calculation.rc && !r.calculation.baIssues.length;
  const shownView = view === "steel" && !drawableSteel ? "structure" : view;

  function showResults(open = true) {
    setResults(open);
    studyAction(open ? "results:open" : "results:close");
  }
  function open(t: FoundationTab = "geometry", width?: number) {
    if (editor) return;
    if (results) showResults(false);
    const next = structuredClone(model);
    if (width !== undefined) next.foundation = editFoundation(f, { B: width });
    setTab(t);
    setEditor(next);
    studyAction("parameters:open");
  }
  function close() {
    setEditor(null);
    studyAction("parameters:close");
  }
  function run() {
    if (editor) return;
    setCalculated({ model, result: foundationRows(f, strip, model.concrete) });
    setResultTab("soil");
    resultBody.current?.scrollTo(0, 0);
    studyAction("calculation:complete");
    setResults(true);
  }
  useDesktopCommands({
    "view:parameters": () => open(),
    "view:results": () => {
      if (!editor) showResults();
    },
    "study:calculate": run,
  });

  return (
    <div
      className="project-page analysis-page focused-analysis-page rc-page footing-page"
      data-testid="foundation-study"
    >
      <ProjectHeader
        type="footing"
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
            <RibbonGroup label="Géométrie" className="footing-ribbon-size">
              <span className="mono">
                B {num(f.B)} m{strip ? "" : ` · L ${num(f.L)} m`}
              </span>
              <span className="mono">h {num(f.h)} m</span>
            </RibbonGroup>
            <RibbonGroup label="Paramètres">
              {tabs.map((t) => (
                <IconButton
                  key={t}
                  label={foundationTabs[t]}
                  onClick={() => open(t)}
                >
                  {t === "soil" ? (
                    <Layers />
                  ) : (
                    <ProjectToolIcon name={toolIcons[t]} />
                  )}
                </IconButton>
              ))}
            </RibbonGroup>
            <RibbonGroup label="Calcul">
              <IconButton
                label="Lancer le calcul"
                data-tour="calculate"
                onClick={run}
              >
                <Play />
              </IconButton>
              <IconButton
                label="Ouvrir les résultats"
                data-tour="results"
                onClick={() => showResults()}
              >
                <ProjectToolIcon name="results" />
              </IconButton>
            </RibbonGroup>
          </>
        }
      />
      <div className="analysis-canvas-workspace rc-workspace footing-workspace">
        <Playground
          immersive
          height={600}
          label="Plan, coupe et ferraillage de la semelle"
          controls={
            <>
              <div className="rc-canvas-heading footing-heading">
                <strong>Semelle BA</strong>
                <span>
                  {strip ? "Filante sous mur" : "Isolée sous poteau"} · {name}
                </span>
              </div>
              <div className="footing-shortcuts">
                <Button size="sm" variant="secondary" onClick={() => open()}>
                  <Settings />
                  Paramètres
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => showResults()}
                >
                  <PanelRightOpen />
                  Résultats
                </Button>
                <Button
                  size="sm"
                  className="footing-mobile-calculate"
                  onClick={run}
                >
                  <Play />
                  Calculer
                </Button>
              </div>
              <div className="footing-views">
                <div
                  className="rc-view-controls"
                  role="group"
                  aria-label="Vues de la semelle"
                >
                  {(Object.keys(views) as FoundationView[]).map((v) => (
                    <Button
                      key={v}
                      size="sm"
                      variant={v === shownView ? "secondary" : "ghost"}
                      aria-pressed={v === shownView}
                      onClick={() => setView(v)}
                      disabled={v === "steel" && !drawableSteel}
                    >
                      {views[v]}
                    </Button>
                  ))}
                </div>
                {shownView !== "terrain" && (
                  <div className="footing-view-options">
                    {shownView === "structure" && (
                      <select
                        aria-label="Combinaison du schéma"
                        value={combination}
                        onChange={(e) => setCombination(Number(e.target.value))}
                      >
                        <option value={0}>ELU fondamental</option>
                        <option value={1}>ELS caractéristique</option>
                        <option value={2}>ELS quasi-permanent</option>
                      </select>
                    )}
                    {!strip && (
                      <select
                        aria-label="Coupe affichée"
                        className="footing-cut-control"
                        value={cut}
                        onChange={(e) =>
                          setCut(Number(e.target.value) as 0 | 1)
                        }
                      >
                        <option value={0}>Coupe selon B</option>
                        <option value={1}>Coupe selon L</option>
                      </select>
                    )}
                  </div>
                )}
                {shownView === "terrain" && !f.soilLayers.length && (
                  <div className="footing-view-options">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => open("soil")}
                    >
                      Renseigner le terrain
                    </Button>
                  </div>
                )}
              </div>
              <div className="rc-workspace-status footing-status">
                <CalculationStatus fresh={!!r} hasResult={!!calculated} />
                <span>
                  {r
                    ? r.calculation.geotechnicalOK
                      ? r.calculation.baIssues.length
                        ? "Contrôles BA à compléter"
                        : "Contrôles calculés satisfaits"
                      : "Géotechnique à compléter · BA suspendu"
                    : "Géotechnique NF P94-261, puis béton armé EC2"}
                </span>
              </div>
            </>
          }
        >
          <FoundationScene
            f={f}
            strip={strip}
            calculation={r?.calculation}
            combination={combination}
            cut={strip ? 0 : cut}
            view={shownView}
          />
        </Playground>
      </div>
      <EditorSheet
        open={!!editor}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        title="Paramètres · semelle BA"
        description="Appliquez les paramètres pour mettre à jour le modèle."
        className="footing-parameter-sheet"
      >
        {editor && (
          <form
            ref={form}
            className="footing-parameter-form"
            onSubmit={(e) => {
              e.preventDefault();
              const next = predimSchema.safeParse(editor);
              if (!next.success) return;
              if (JSON.stringify(next.data) !== JSON.stringify(model))
                setModel(next.data);
              close();
            }}
          >
            <nav
              className="rc-form-tabs footing-parameter-tabs"
              aria-label="Catégories des paramètres"
            >
              {tabs.map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant={tab === t ? "secondary" : "ghost"}
                  aria-pressed={tab === t}
                  onClick={() => {
                    if (form.current?.reportValidity()) setTab(t);
                  }}
                >
                  {foundationTabs[t]}
                </Button>
              ))}
            </nav>
            <div
              className="footing-parameter-body"
              key={tab}
              data-tour="parameters-inputs"
            >
              <FoundationFields
                model={editor}
                tab={tab}
                patch={(change) =>
                  setEditor((old) => old && { ...old, ...change })
                }
              />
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
      </EditorSheet>
      <EditorSheet
        open={results}
        onOpenChange={showResults}
        desktopSide="right"
        className="rc-results-sheet"
        title="Résultats · semelle BA"
        description="Vérification géotechnique et dimensionnement des armatures."
      >
        <div className="rc-result-body" ref={resultBody}>
          {r ? (
            <>
              <nav
                className="rc-result-categories"
                aria-label="Catégories des résultats"
              >
                {(Object.keys(resultTabs) as ResultTab[]).map((tab) => (
                  <Button
                    key={tab}
                    variant={resultTab === tab ? "secondary" : "ghost"}
                    aria-pressed={resultTab === tab}
                    onClick={() => {
                      setResultTab(tab);
                      resultBody.current?.scrollTo(0, 0);
                    }}
                  >
                    {resultTabs[tab]}
                  </Button>
                ))}
              </nav>
              <FoundationResults
                r={r}
                tab={resultTab}
                width={f.B}
                support={f.b}
                onAdopt={(B) => open("geometry", B)}
              />
            </>
          ) : (
            <div className="rc-empty-results">
              <FileChartColumn size={32} />
              <h3>{calculated ? "Calcul non actualisé" : "Calcul à lancer"}</h3>
              <p>
                {calculated
                  ? "Relancez le calcul avec les paramètres appliqués."
                  : "Lancez le calcul pour vérifier le terrain et dimensionner les armatures."}
              </p>
              <Button onClick={run}>
                <Play />
                Lancer le calcul
              </Button>
            </div>
          )}
        </div>
        <EditorFooter>
          <Button onClick={() => showResults(false)} data-tour="results-done">
            Fermer les résultats
          </Button>
        </EditorFooter>
      </EditorSheet>
    </div>
  );
}

function FoundationResults({
  r,
  tab,
  width,
  support,
  onAdopt,
}: {
  r: Result;
  tab: ResultTab;
  width: number;
  support: number;
  onAdopt: (B: number) => void;
}) {
  const c = r.calculation;
  const candidate = r.width;
  return (
    <div className="rc-results footing-results">
      {tab === "soil" ? (
        <section className="rc-result-section">
          <h3>Vérification géotechnique · NF P94-261</h3>
          {c.geotechnicalIssues.length ? (
            <Notice danger>
              {c.geotechnicalIssues.map((issue) => (
                <p key={issue}>{issue}</p>
              ))}
            </Notice>
          ) : (
            <div className="rc-verdict passed">
              <CircleCheck size={18} />
              <strong>Passage au BA autorisé pour les données étudiées.</strong>
            </div>
          )}
          <Rows rows={r.ground} />
          {candidate !== null &&
            candidate !== width &&
            candidate > support &&
            candidate <= 50 && (
              <>
                <p className="text-sm">
                  Après modification de B, confirmez les paramètres du sol pour
                  la nouvelle géométrie.
                </p>
                <Button
                  className="justify-self-start"
                  variant="outline"
                  onClick={() => onAdopt(candidate)}
                >
                  Adopter B = {num(candidate)} m
                </Button>
              </>
            )}
          {!c.geotechnicalOK && (
            <p className="text-sm font-medium">Calcul BA suspendu.</p>
          )}
        </section>
      ) : (
        <section className="rc-result-section">
          <h3>
            {tab === "steel"
              ? "Armatures inférieures · EC2"
              : "Contrôles du béton armé"}
          </h3>
          {c.baIssues.length > 0 && (
            <Notice danger>
              {c.baIssues.map((issue) => (
                <p key={issue}>{issue}</p>
              ))}
            </Notice>
          )}
          {r.bars.length ? (
            <Rows
              rows={tab === "steel" ? r.bars : r.checks}
              checks={tab === "checks"}
            />
          ) : (
            <p>
              Calcul BA suspendu. Consultez la géotechnique et les hypothèses de
              calcul.
            </p>
          )}
        </section>
      )}
      <Notice>{scope}</Notice>
    </div>
  );
}

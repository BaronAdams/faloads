import { toast } from "sonner";
import { PreliminaryControl } from "@/components/preliminary-control";
import { resolvePreliminary } from "@/domain/preliminary-models";
import { WallStudyResults } from "@/components/wall-study-results";
import { WallStiffenersEditor } from "@/components/wall-stiffeners-editor";
import { GeometryChoice } from "@/components/geometry-choice";
import "@/styles/rc-design.css";
import { useEffect, useState, useMemo } from "react";
import { wallPlans } from "@/domain/rc/wall-plans";
import { WallPlanDrawing } from "@/components/wall-plan-drawing";
import { Settings, Play, PanelRightOpen } from "lucide-react";
import {
  wallStudySchema,
  rcWallDefaults,
  rcTieDefaults,
  tieRoles,
  type WallStudyModel,
} from "@/domain/rc/wall-model";
import { useWorkspace } from "@/lib/workspace";
import { type Project } from "@/lib/storage";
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
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Playground } from "@/components/playground";
import { WallStudyDrawing } from "@/components/wall-study-drawing";
import {
  CalculationOverlay,
  CalculationStatus,
} from "@/components/calculation-state";
import { studyAction } from "@/lib/study-events";
import { fmt } from "@/lib/utils";
import "@/styles/wall-study.css";
type Tab = "geometry" | "loads" | "materials" | "detailing";
const tabs: Record<Tab, string> = {
  geometry: "Géométrie",
  loads: "Actions",
  materials: "Matériaux",
  detailing: "Armatures",
};
export function WallStudyPage({
  type,
  project,
}: {
  type: "wall" | "tie";
  project?: Project;
}) {
  const { drafts, workspace } = useWorkspace(),
    key = project?.id ?? type;
  const [model, setModel] = useState<WallStudyModel>(() => {
    const p = wallStudySchema.safeParse(drafts.get(key) ?? project?.data);
    return p.success
      ? p.data.kind === "rc-wall"
        ? resolvePreliminary(p.data).model
        : p.data
      : type === "wall"
        ? rcWallDefaults()
        : rcTieDefaults();
  });
  const [name, setName] = useState(
      project?.name ?? (type === "wall" ? "Voile BA" : "Chaînage BA"),
    ),
    [tab, setTab] = useState<Tab>("geometry"),
    [edit, setEdit] = useState<WallStudyModel | null>(null),
    [results, setResults] = useState(false),
    [wallView, setWallView] = useState<"geometry" | "steel">("geometry"),
    [planIndex, setPlanIndex] = useState(0),
    [migration, setMigration] = useState(
      type === "wall" &&
        !!project &&
        !wallStudySchema.safeParse(project.data).success,
    );
  useEffect(() => {
    if (!migration) drafts.set(key, model);
  }, [model, key, drafts, migration]);
  const calc = useRCCalculation(model),
    result = calc.fresh ? calc.result : undefined;
  const plans = useMemo(
    () =>
      model.kind === "rc-wall" && result
        ? wallPlans(model, result, {
            project: name,
            author: workspace.profile.name,
            date: new Intl.DateTimeFormat("fr-FR").format(new Date()),
          })
        : [],
    [model, result, name, workspace.profile.name],
  );
  const selectedPlan = plans[Math.min(planIndex, plans.length - 1)];
  function open(t: Tab = "geometry") {
    setTab(t);
    setEdit(structuredClone(model));
    studyAction("parameters:open");
  }
  function close() {
    setEdit(null);
    studyAction("parameters:close");
  }
  async function run() {
    if (migration) return;
    if (await calc.run()) setResults(true);
  }
  function showResults() {
    setResults(true);
    studyAction("results:open");
  }
  useDesktopCommands({
    "view:parameters": () => open(),
    "view:results": showResults,
    "study:calculate": () => void run(),
  });
  function patch(
    section: "geometry" | "materials" | "loads" | "detailing",
    p: Record<string, unknown>,
  ) {
    setEdit((old) =>
      old
        ? ((next) =>
            next.kind === "rc-wall" ? resolvePreliminary(next).model : next)({
            ...old,
            [section]: { ...old[section], ...p },
            ...(old.kind === "rc-wall" &&
            old.geometry.stiffeners?.length &&
            section === "loads"
              ? {
                  geometry: { ...old.geometry, stiffenerLoadsConfirmed: false },
                }
              : {}),
            ...(old.kind === "rc-wall" &&
            old.geometry.stiffeners?.length &&
            section === "geometry" &&
            ["length_m", "thickness_m", "height_m"].some((k) => k in p)
              ? {
                  geometry: {
                    ...old.geometry,
                    ...p,
                    stiffenerLoadsConfirmed: false,
                    stiffeners: old.geometry.stiffeners.map((r) => ({
                      ...r,
                      connectionConfirmed: false,
                      restraintConfirmed: false,
                    })),
                  },
                }
              : {}),
          } as WallStudyModel)
        : old,
    );
  }
  const wall = model.kind === "rc-wall",
    ParameterEditor = wall ? RCParameterEditor : EditorSheet,
    e = edit;
  return (
    <div
      className="project-page analysis-page focused-analysis-page rc-page wall-study-page"
      data-testid="wall-study"
    >
      <ProjectHeader
        type={type}
        project={project}
        name={name}
        setName={setName}
        data={migration ? project?.data : model}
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
                L {fmt(model.geometry.length_m)} m
              </span>
              <span className="wall-ribbon-value">
                {wall
                  ? `t ${fmt(model.geometry.thickness_m)} m`
                  : `${fmt(model.geometry.b_m)} × ${fmt(model.geometry.h_m)} m`}
              </span>
            </RibbonGroup>
            <RibbonGroup label="Paramètres">
              {(Object.keys(tabs) as Tab[]).map((t) => (
                <IconButton key={t} label={tabs[t]} onClick={() => open(t)}>
                  <ProjectToolIcon
                    name={
                      t === "geometry"
                        ? "catalogue"
                        : t === "loads"
                          ? "loads"
                          : t === "materials"
                            ? "materials"
                            : "reinforcement"
                    }
                  />
                </IconButton>
              ))}
            </RibbonGroup>
            <RibbonGroup label="Calcul">
              <IconButton
                label="Lancer le calcul"
                data-tour="calculate"
                disabled={calc.busy || migration}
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
          <span>
            {wall
              ? "EC2 · bandes verticales et second ordre"
              : "EC2 · traction et continuité"}
          </span>
        </div>
        {migration ? (
          <div className="wall-migration">
            <Notice>
              Cette étude ancienne contient un prédimensionnement d’épaisseur.
              Le nouveau calcul BA exige des efforts ELU, des liaisons et un
              ferraillage à confirmer. L’original reste conservé.
            </Notice>
            <Button
              onClick={() => {
                const data = project?.data as { length?: number; n?: number };
                setEdit({
                  ...rcWallDefaults(),
                  geometry: {
                    ...rcWallDefaults().geometry,
                    length_m: data?.length ?? 4,
                  },
                  loads: { ...rcWallDefaults().loads, NEd_kN: data?.n ?? 1500 },
                });
                setTab("geometry");
              }}
            >
              Préparer la conversion et vérifier les données
            </Button>
          </div>
        ) : null}
        <Playground
          immersive
          height={600}
          label={
            wall
              ? "Schéma du voile BA et de ses nappes"
              : "Schéma du chaînage BA"
          }
          controls={
            <div className="row-actions">
              {model.kind === "rc-wall" && (
                <>
                  <Button
                    variant={wallView === "geometry" ? "secondary" : "ghost"}
                    aria-pressed={wallView === "geometry"}
                    onClick={() => setWallView("geometry")}
                  >
                    Géométrie
                  </Button>
                  <Button
                    variant={wallView === "steel" ? "secondary" : "ghost"}
                    aria-pressed={wallView === "steel"}
                    disabled={!result}
                    onClick={() => setWallView("steel")}
                  >
                    Plan de ferraillage
                  </Button>
                </>
              )}
              {wallView === "steel" && selectedPlan && (
                <select
                  className="wall-plan-selector"
                  aria-label="Planche de ferraillage"
                  value={Math.min(planIndex, plans.length - 1)}
                  onChange={(e) => setPlanIndex(Number(e.target.value))}
                >
                  {plans.map((p, i) => (
                    <option key={p.number} value={i}>
                      {p.number} · {p.title}
                    </option>
                  ))}
                </select>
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
          {wallView === "steel" && selectedPlan ? (
            <WallPlanDrawing plan={selectedPlan} />
          ) : (
            <WallStudyDrawing model={model} result={result} view="geometry" />
          )}
        </Playground>
        {!result && (
          <p className="wall-study-caption">
            {wall
              ? "Définissez le voile et les efforts ELU, puis lancez le dimensionnement."
              : "Choisissez le rôle du chaînage, puis vérifiez les armatures et la continuité."}
          </p>
        )}
        {calc.error && (
          <div className="wall-study-error">
            <Notice danger>{calc.error}</Notice>
            <Button onClick={() => open()}>Corriger les paramètres</Button>
          </div>
        )}
        <CalculationOverlay busy={calc.busy} description={calc.phase} />
      </div>
      <ParameterEditor
        open={!!e}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        title={`Paramètres · ${wall ? "voile BA" : "chaînage BA"}`}
        description={
          wall
            ? undefined
            : "Les changements sont appliqués ensemble. Annuler conserve les données précédentes."
        }
      >
        {e && (
          <form
            key={tab}
            className="wall-study-form"
            data-tour="parameters-inputs"
            onSubmit={(ev) => {
              ev.preventDefault();
              const p = wallStudySchema.safeParse(e);
              if (!p.success) return;
              const proposed =
                p.data.kind === "rc-wall"
                  ? resolvePreliminary(p.data)
                  : { model: p.data, error: undefined };
              if (proposed.error) return toast.error(proposed.error);
              setModel(proposed.model);
              setMigration(false);
              close();
            }}
          >
            <nav
              className="wall-study-tabs"
              aria-label="Catégories des paramètres"
            >
              {(Object.keys(tabs) as Tab[]).map((t) => (
                <Button
                  type="button"
                  variant={tab === t ? "secondary" : "ghost"}
                  key={t}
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
                  {e.kind === "rc-wall" ? (
                    <>
                      <h3>
                        {e.geometry.stiffeners?.length
                          ? "Voile principal et raidisseurs"
                          : "Voile plein rectangulaire"}
                      </h3>
                      <PreliminaryControl model={e} onChange={setEdit} />
                      <WallStiffenersEditor
                        geometry={e.geometry}
                        onChange={(p) => patch("geometry", p)}
                      />
                      <FormGrid>
                        <Numeric
                          label="Longueur L"
                          unit="m"
                          value={e.geometry.length_m}
                          min={0.4}
                          onChange={(length_m) =>
                            patch("geometry", { length_m })
                          }
                        />
                        <Numeric
                          readOnly={!!e.preliminary?.enabled}
                          label="Épaisseur t"
                          unit="m"
                          value={e.geometry.thickness_m}
                          min={0.1}
                          max={2}
                          step={0.01}
                          onChange={(thickness_m) =>
                            patch("geometry", { thickness_m })
                          }
                        />
                        <Numeric
                          label="Hauteur libre H"
                          unit="m"
                          value={e.geometry.height_m}
                          min={0.1}
                          max={30}
                          onChange={(height_m) =>
                            patch("geometry", { height_m })
                          }
                        />
                      </FormGrid>
                      <GeometryChoice
                        label="Liaisons du voile"
                        value={e.geometry.support}
                        options={{
                          two: "Deux rives · haut et bas maintenus",
                          cantilever: "Console · encastré en pied",
                          ...(!e.geometry.stiffeners?.length
                            ? {
                                three: "Trois rives · un retour",
                                four: "Quatre rives · deux retours",
                              }
                            : {}),
                        }}
                        onChange={(support) => patch("geometry", { support })}
                      />
                      <p className="hint">
                        Traits bleus : rives maintenues hors du plan. Hachures :
                        encastrement en pied.
                        {!e.geometry.stiffeners?.length &&
                          " Les retours de rive servent ici au maintien latéral. Décrivez les raidisseurs pour inclure leur section résistante."}
                      </p>
                      {["three", "four"].includes(e.geometry.support) && (
                        <>
                          <Label className="switch-field">
                            <Switch
                              checked={e.geometry.returnsConfirmed}
                              onCheckedChange={(returnsConfirmed) =>
                                patch("geometry", { returnsConfirmed })
                              }
                            />
                            Retours solidaires et maintiens vérifiés
                          </Label>
                          <p className="hint">
                            Même hauteur, épaisseur ≥ t/2, longueur ≥ H/5 et
                            ouvertures compatibles (§12.6.5).
                          </p>
                        </>
                      )}
                      <FormGrid>
                        <Choice
                          label="Second ordre"
                          value={e.geometry.secondOrder}
                          options={[
                            { value: "courbure", label: "Courbure nominale" },
                            { value: "rigidite", label: "Rigidité nominale" },
                          ]}
                          onChange={(secondOrder) =>
                            patch("geometry", { secondOrder })
                          }
                        />
                        <Numeric
                          label="Fluage effectif φef"
                          value={e.geometry.phi_ef}
                          min={0}
                          max={10}
                          onChange={(phi_ef) => patch("geometry", { phi_ef })}
                        />
                      </FormGrid>
                      <Notice>
                        Les voiles percés, zones sismiques et murs de
                        soutènement ne sont pas couverts par ce modèle.
                        Décomposez les trumeaux et fournissez leurs efforts.
                      </Notice>
                    </>
                  ) : (
                    <>
                      <Choice
                        label="Rôle du chaînage"
                        value={e.role}
                        options={Object.entries(tieRoles).map(
                          ([value, label]) => ({ value, label }),
                        )}
                        onChange={(role) =>
                          setEdit({ ...e, role: role as typeof e.role })
                        }
                      />
                      <FormGrid>
                        <Numeric
                          label="Longueur"
                          unit="m"
                          value={e.geometry.length_m}
                          min={0.1}
                          onChange={(length_m) =>
                            patch("geometry", { length_m })
                          }
                        />
                        <Numeric
                          label="Largeur b"
                          unit="m"
                          value={e.geometry.b_m}
                          min={0.1}
                          step={0.01}
                          onChange={(b_m) => patch("geometry", { b_m })}
                        />
                        <Numeric
                          label="Hauteur h"
                          unit="m"
                          value={e.geometry.h_m}
                          min={0.1}
                          step={0.01}
                          onChange={(h_m) => patch("geometry", { h_m })}
                        />
                        {["AT", "AV", "AH"].includes(e.role) && (
                          <Numeric
                            label="Largeur d’influence / entraxe"
                            unit="m"
                            value={e.geometry.influence_m}
                            min={0.05}
                            onChange={(influence_m) =>
                              patch("geometry", { influence_m })
                            }
                          />
                        )}
                      </FormGrid>
                      <Label className="switch-field">
                        <Switch
                          checked={e.geometry.continuityConfirmed}
                          onCheckedChange={(continuityConfirmed) =>
                            patch("geometry", { continuityConfirmed })
                          }
                        />
                        Continuité et ancrage dans les éléments adjacents
                        confirmés
                      </Label>
                      <Notice>
                        Les minima constructifs ne remplacent pas les forces de
                        robustesse du §9.10. Un chaînage porteur travaillant en
                        flexion doit aussi être étudié comme une poutre.
                      </Notice>
                    </>
                  )}
                </>
              )}
              {tab === "loads" && (
                <>
                  <h3>Efforts de calcul</h3>
                  <p className="hint">
                    Saisir une combinaison ELU cohérente, poids propre déjà
                    inclus. Refaire le calcul pour envelopper les combinaisons
                    et sens du vent.
                    {e.kind === "rc-wall" &&
                      " Le moment hors plan est saisi au premier ordre, avant les imperfections et le second ordre calculés dans l’épaisseur."}
                  </p>
                  <FormGrid>
                    <Numeric
                      label={
                        e.kind === "rc-wall"
                          ? "Effort normal NEd · compression +"
                          : "Traction de calcul NEd"
                      }
                      unit="kN"
                      value={e.loads.NEd_kN}
                      min={e.kind === "rc-wall" ? -1e5 : 0}
                      max={e.kind === "rc-wall" ? 1e6 : 1e5}
                      onChange={(NEd_kN) => patch("loads", { NEd_kN })}
                    />
                    {e.kind === "rc-wall" && (
                      <>
                        <Numeric
                          label="Moment dans le plan M∥"
                          unit="kN·m"
                          min={-1e6}
                          max={1e6}
                          value={e.loads.MEd_in_kNm}
                          onChange={(MEd_in_kNm) =>
                            patch("loads", { MEd_in_kNm })
                          }
                        />
                        <Numeric
                          label="Moment hors plan M⊥"
                          unit="kN·m"
                          min={-1e6}
                          max={1e6}
                          value={e.loads.MEd_out_kNm}
                          onChange={(MEd_out_kNm) =>
                            patch("loads", { MEd_out_kNm })
                          }
                        />
                        <Numeric
                          label="Effort tranchant dans le plan VEd"
                          unit="kN"
                          value={e.loads.VEd_kN}
                          onChange={(VEd_kN) => patch("loads", { VEd_kN })}
                        />
                      </>
                    )}
                  </FormGrid>
                  {e.kind === "rc-wall" && !!e.geometry.stiffeners?.length && (
                    <>
                      <Choice
                        label="Référence des moments"
                        value={e.geometry.stiffenerMomentReference ?? "wall"}
                        options={[
                          {
                            value: "wall",
                            label: "Centre du voile principal · x = L/2, y = 0",
                          },
                          {
                            value: "section",
                            label: "Centre G de la section composée",
                          },
                        ]}
                        onChange={(ref) =>
                          patch("geometry", {
                            stiffenerMomentReference: ref,
                            stiffenerLoadsConfirmed: false,
                          })
                        }
                      />
                      <p className="hint">
                        +M∥ comprime vers +x, +M⊥ vers la face A (+y). Le
                        transport au centre G est automatique si les moments
                        sont fournis au centre du voile principal. Inclure les
                        poids propres du voile et des raidisseurs dans NEd.
                      </p>
                      <label className="wall-stiffener-check">
                        <input
                          type="checkbox"
                          checked={!!e.geometry.stiffenerLoadsConfirmed}
                          onChange={(ev) =>
                            patch("geometry", {
                              stiffenerLoadsConfirmed: ev.target.checked,
                            })
                          }
                        />
                        Efforts et poids propres confirmés pour le voile et ses
                        raidisseurs
                      </label>
                    </>
                  )}
                  {e.kind === "rc-tie" && (
                    <Notice>
                      Pour un tirant de robustesse calculé, l’effort de traction
                      issu de la situation accidentelle est obligatoire. Pour
                      CH/CV constructifs, une valeur nulle conserve uniquement
                      le minimum du cours.
                    </Notice>
                  )}
                </>
              )}
              {tab === "materials" && (
                <>
                  <h3>Résistances caractéristiques</h3>
                  <FormGrid>
                    <Numeric
                      label="Béton fck"
                      unit="MPa"
                      value={e.materials.fck}
                      min={12}
                      max={50}
                      onChange={(fck) => patch("materials", { fck })}
                    />
                    <Numeric
                      label="Acier fyk"
                      unit="MPa"
                      value={e.materials.fyk}
                      min={400}
                      max={600}
                      onChange={(fyk) => patch("materials", { fyk })}
                    />
                  </FormGrid>
                  <p className="hint">
                    γC = 1,50 ; γS = 1,15. Édition EC2 2004/2005. Enrobage de
                    durabilité et résistance au feu à confirmer pour le projet.
                  </p>
                </>
              )}
              {tab === "detailing" && (
                <>
                  <h3>Armatures autorisées</h3>
                  <p className="hint">
                    Le moteur choisit automatiquement une section logeable parmi
                    les diamètres cochés.
                  </p>
                  <div className="wall-diameter-options">
                    {[8, 10, 12, 14, 16, 20, 25, 32].map((phi) => (
                      <Button
                        type="button"
                        variant={
                          e.detailing.diameters_mm.includes(phi)
                            ? "secondary"
                            : "outline"
                        }
                        key={phi}
                        aria-pressed={e.detailing.diameters_mm.includes(phi)}
                        onClick={() =>
                          patch("detailing", {
                            diameters_mm: e.detailing.diameters_mm.includes(phi)
                              ? e.detailing.diameters_mm.length > 1
                                ? e.detailing.diameters_mm.filter(
                                    (p) => p !== phi,
                                  )
                                : [phi]
                              : [...e.detailing.diameters_mm, phi],
                          })
                        }
                      >
                        HA{phi}
                      </Button>
                    ))}
                  </div>
                  <FormGrid>
                    <Numeric
                      label="Enrobage nominal"
                      unit="mm"
                      value={e.detailing.cnom_mm}
                      min={15}
                      max={100}
                      onChange={(cnom_mm) => patch("detailing", { cnom_mm })}
                    />
                    <Numeric
                      label="Tolérance d’enrobage Δcdev"
                      unit="mm"
                      value={e.detailing.coverDev_mm}
                      min={0}
                      max={15}
                      onChange={(coverDev_mm) =>
                        patch("detailing", { coverDev_mm })
                      }
                    />
                    <Numeric
                      label="Granulat dg"
                      unit="mm"
                      value={e.detailing.dg_mm}
                      min={5}
                      max={63}
                      onChange={(dg_mm) => patch("detailing", { dg_mm })}
                    />
                    {e.kind === "rc-wall" ? (
                      <Choice
                        label="Diamètre horizontal"
                        value={String(e.detailing.horizontalPhi_mm)}
                        options={[6, 8, 10, 12, 14, 16].map(String)}
                        onChange={(v) =>
                          patch("detailing", { horizontalPhi_mm: Number(v) })
                        }
                      />
                    ) : (
                      <Choice
                        label="Diamètre du cadre constructif"
                        value={String(e.detailing.linkPhi_mm)}
                        options={[6, 8, 10, 12].map(String)}
                        onChange={(v) =>
                          patch("detailing", { linkPhi_mm: Number(v) })
                        }
                      />
                    )}
                  </FormGrid>
                  <p className="hint">
                    Les espacements sont calculés en cm. Les aciers sont
                    exprimés en cm²{e.kind === "rc-wall" ? "/m" : ""}. La
                    nomenclature retenue respecte la place disponible.
                  </p>
                </>
              )}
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
      </ParameterEditor>
      <EditorSheet
        open={results}
        onOpenChange={(v) => {
          setResults(v);
          if (!v) studyAction("results:close");
        }}
        className="rc-results-sheet"
        title={`Résultats · ${wall ? "voile BA" : "chaînage BA"}`}
        desktopSide="right"
        description="Armatures, stabilité et vérifications du périmètre calculé."
      >
        <div className="rc-result-body">
          {result ? (
            <WallStudyResults result={result} />
          ) : (
            <>
              <Notice danger={!!calc.result}>
                {calc.result
                  ? "Calcul non actualisé. Relancez le calcul après vos modifications."
                  : "Lancez le calcul pour déterminer les armatures."}
              </Notice>
              <Button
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

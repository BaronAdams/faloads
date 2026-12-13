import { useEffect, useState } from "react";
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
import type { RCResult } from "@/lib/rc-engine";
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
  const { drafts } = useWorkspace(),
    key = project?.id ?? type;
  const [model, setModel] = useState<WallStudyModel>(() => {
    const p = wallStudySchema.safeParse(drafts.get(key) ?? project?.data);
    return p.success
      ? p.data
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
        ? ({ ...old, [section]: { ...old[section], ...p } } as WallStudyModel)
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
          <WallStudyDrawing model={model} result={result} />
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
              setModel(p.data);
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
                      <h3>Voile plein rectangulaire</h3>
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
                      <Choice
                        label="Liaisons du voile"
                        value={e.geometry.support}
                        options={[
                          {
                            value: "two",
                            label: "Deux rives · haut et bas maintenus",
                          },
                          {
                            value: "cantilever",
                            label: "Console · encastré en pied",
                          },
                          { value: "three", label: "Trois rives · un retour" },
                          {
                            value: "four",
                            label: "Quatre rives · deux retours",
                          },
                        ]}
                        onChange={(support) => patch("geometry", { support })}
                      />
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
                      onChange={(NEd_kN) => patch("loads", { NEd_kN })}
                    />
                    {e.kind === "rc-wall" && (
                      <>
                        <Numeric
                          label="Moment dans le plan M∥"
                          unit="kN·m"
                          value={e.loads.MEd_in_kNm}
                          onChange={(MEd_in_kNm) =>
                            patch("loads", { MEd_in_kNm })
                          }
                        />
                        <Numeric
                          label="Moment hors plan M⊥"
                          unit="kN·m"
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
        title={`Résultats · ${wall ? "voile BA" : "chaînage BA"}`}
        desktopSide="right"
        description="Armatures, stabilité et vérifications du périmètre calculé."
      >
        <div className="wall-results-body">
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
function WallStudyResults({ result: r }: { result: RCResult }) {
  const wall = r.kind === "rc-wall",
    s = r.reinforcement;
  return (
    <>
      <section>
        <h3>Armatures {wall ? "verticales" : "longitudinales"}</h3>
        <dl className="wall-result-list">
          <dt>Section calculée</dt>
          <dd>
            {fmt(wall ? s.As_calculated_cm2_m : s.As_calculated_cm2)}{" "}
            {wall ? "cm²/m" : "cm²"}
          </dd>
          <dt>Section requise avec minimum</dt>
          <dd>
            {fmt(wall ? s.As_required_cm2_m : s.As_required_cm2)}{" "}
            {wall ? "cm²/m" : "cm²"}
          </dd>
          <dt>Section réelle</dt>
          <dd>
            {fmt(wall ? s.As_total_cm2_m : s.As_real_cm2)}{" "}
            {wall ? "cm²/m · deux faces" : "cm²"}
          </dd>
          <dt>Nomenclature</dt>
          <dd>
            {wall
              ? `HA${s.phi_mm} / ${fmt(s.spacing_cm)} cm par face`
              : `${s.n} HA${s.phi_mm}`}
          </dd>
        </dl>
      </section>
      {wall ? (
        <>
          <section>
            <h3>Armatures horizontales</h3>
            <p>
              HA{s.horizontalPhi_mm} / {fmt(s.horizontalSpacing_cm)} cm par face
            </p>
            <p>{fmt(s.Ash_face_cm2_m)} cm²/m par face</p>
          </section>
          <section>
            <h3>Stabilité et bandes</h3>
            <dl className="wall-result-list">
              <dt>Longueur de flambement l0</dt>
              <dd>{fmt(r.geometry.l0_m, 3)} m</dd>
              <dt>Élancement λ</dt>
              <dd>{fmt(r.geometry.lambda_)}</dd>
              <dt>Bandes calculées</dt>
              <dd>{r.strips.length}</dd>
              <dt>Béton non armé · comparaison</dt>
              <dd>
                {r.plain_ok
                  ? "Résistance suffisante dans ce domaine"
                  : "Armatures nécessaires"}
              </dd>
            </dl>
            <details>
              <summary>Efforts et résistance de chaque bande</summary>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Bande</th>
                      <th>N · kN</th>
                      <th>MEd · kN·m</th>
                      <th>MRd · kN·m</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.strips.map((v: any) => (
                      <tr key={v.index}>
                        <td>{v.index}</td>
                        <td>{fmt(v.NEd_kN)}</td>
                        <td>{fmt(v.MEd_kNm)}</td>
                        <td>{fmt(v.capacity.MRd_kNm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
          <section>
            <h3>Effort tranchant</h3>
            <p>
              VEd = {fmt(r.shear.VEd_kN)} kN · VRd,c = {fmt(r.shear.VRdc_kN)} kN
            </p>
          </section>
        </>
      ) : (
        <section>
          <h3>Ancrage droit indicatif</h3>
          <p>
            lbd = {fmt(r.anchorage.lbd_m, 3)} m · mandrin minimal{" "}
            {fmt(r.anchorage.mandrel_mm)} mm
          </p>
          <p className="hint">
            La place disponible dans les nœuds et les recouvrements restent à
            vérifier.
          </p>
        </section>
      )}
      <section>
        <h3>Vérifications calculées</h3>
        <ul className="wall-checks">
          {r.checks.map((c, i) => (
            <li key={i} className={c.ok ? "pass" : "fail"}>
              <strong>{c.ok ? "Satisfait" : "À corriger"}</strong> {c.name}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Vérifications complémentaires</h3>
        {r.limits.map((l, i) => (
          <p className="hint" key={i}>
            {l}
          </p>
        ))}
      </section>
    </>
  );
}

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ProjectHeader,
  Panel,
  FormGrid,
  Numeric,
  Choice,
  Metric,
  Notice,
} from "@/components/common";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/lib/workspace";
import type { Project } from "@/lib/storage";
import { fmt } from "@/lib/utils";
import {
  groundSlabDefaults,
  groundSlabSchema,
  groundSlabResults,
  groundSlabDrawing,
  groundSlabLimits,
  groundSlabUsage,
  type GroundSlab,
} from "@/domain/ground-slab";
export function GroundSlabPage({ project }: { project?: Project }) {
  const { drafts } = useWorkspace(),
    key = project?.id ?? "ground-slab";
  const [m, setModel] = useState<GroundSlab>(() => {
    const p = groundSlabSchema.safeParse(drafts.get(key) ?? project?.data);
    return p.success ? p.data : groundSlabDefaults();
  });
  const [name, setName] = useState(project?.name ?? "Dallage — nouvelle étude");
  useEffect(() => {
    drafts.set(key, m);
  }, [m, key, drafts]);
  const patch = (value: Partial<GroundSlab>) =>
    setModel((old) => ({ ...old, ...value }));
  const r = useMemo(() => {
    const p = groundSlabSchema.safeParse(m);
    return p.success ? groundSlabResults(p.data) : null;
  }, [m]);
  return (
    <div className="project-page">
      <ProjectHeader
        type="ground-slab"
        project={project}
        data={m}
        name={name}
        setName={setName}
      />
      <div className="two-columns">
        <Panel
          title="Dallage sur terre-plein"
          description="Pré-étude : géométrie, actions et quantités de béton."
        >
          <form
            className="form-stack"
            data-tour="predim-inputs"
            onSubmit={(e) => {
              e.preventDefault();
              const p = groundSlabSchema.safeParse(m);
              if (!p.success) {
                toast.error(p.error.issues[0].message);
                return;
              }
              toast.success("Données du dallage validées.");
            }}
          >
            <Choice
              label="Usage des locaux"
              value={m.usage}
              options={Object.entries(groundSlabUsage).map(
                ([value, label]) => ({ value, label }),
              )}
              onChange={(usage) =>
                patch({ usage: usage as GroundSlab["usage"] })
              }
            />
            <FormGrid>
              <Numeric
                label="Longueur du dallage"
                value={m.length}
                unit="m"
                min={0.1}
                max={1000}
                onChange={(length) => patch({ length })}
              />
              <Numeric
                label="Largeur du dallage"
                value={m.width}
                unit="m"
                min={0.1}
                max={1000}
                onChange={(width) => patch({ width })}
              />
            </FormGrid>
            <Numeric
              label="Épaisseur du dallage"
              value={m.thicknessCm}
              unit="cm"
              min={5}
              max={100}
              onChange={(thicknessCm) => patch({ thicknessCm })}
            />
            <Choice
              label="Classe de béton"
              value={m.concrete}
              options={["C20/25", "C25/30", "C30/37", "C35/45"]}
              onChange={(concrete) =>
                patch({ concrete: concrete as GroundSlab["concrete"] })
              }
            />
            <Numeric
              label="Poids volumique du béton"
              value={m.density}
              unit="kN/m³"
              min={10}
              max={40}
              onChange={(density) => patch({ density })}
            />
            <Numeric
              label="Charges permanentes hors poids propre"
              value={m.permanent}
              unit="kN/m²"
              min={0}
              max={1000}
              onChange={(permanent) => patch({ permanent })}
            />
            <Numeric
              label="Charge d’exploitation répartie"
              value={m.live}
              unit="kN/m²"
              min={0}
              max={1000}
              onChange={(live) => patch({ live })}
            />
            <Numeric
              label="Charge ponctuelle à étudier séparément"
              value={m.pointLoad}
              unit="kN"
              min={0}
              max={1e6}
              onChange={(pointLoad) => patch({ pointLoad })}
            />
            <Button type="submit">Valider les données</Button>
          </form>
        </Panel>
        <div className="result-stack" data-testid="predim-result">
          <Panel title="Coupe de principe et quantités">
            <div
              data-testid="ground-slab-sketch"
              dangerouslySetInnerHTML={{ __html: groundSlabDrawing(m) }}
            />
            {r ? (
              <>
                <div className="metrics-grid">
                  <Metric
                    label="Surface du dallage"
                    value={fmt(r.area)}
                    unit="m²"
                  />
                  <Metric
                    label="Volume de béton"
                    value={fmt(r.volume)}
                    unit="m³"
                  />
                  <Metric
                    label="Poids propre"
                    value={fmt(r.selfWeight)}
                    unit="kN/m²"
                  />
                  <Metric label="G + Q" value={fmt(r.els)} unit="kN/m²" />
                </div>
                <Notice danger={!r.thicknessOk}>
                  Minimum nominal pour ces données : {r.minimumCm} cm.{" "}
                  {r.thicknessOk
                    ? "Épaisseur nominale minimale atteinte ; la résistance reste à justifier."
                    : "Augmentez l’épaisseur renseignée avant de poursuivre l’étude."}
                </Notice>
                <p className="hint">
                  Charges uniformes ELU : 1,35G + 1,5Q = {fmt(r.elu)} kN/m². La
                  charge ponctuelle est conservée séparément.
                </p>
              </>
            ) : (
              <Notice danger>
                Vérifiez les dimensions et les charges saisies.
              </Notice>
            )}
          </Panel>
          <Notice>{groundSlabLimits}</Notice>
        </div>
      </div>
    </div>
  );
}

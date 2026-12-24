import type { RCAction } from "@/domain/rc/model";
import { Numeric, Choice, FormGrid, IconButton } from "@/components/common";
import { Button } from "@/components/ui/button";
import { ProjectToolIcon } from "@/components/project-tool-icon";
import { Trash2 } from "lucide-react";
import { uid } from "@/lib/utils";

export function HorizontalLoads({
  action: a,
  height,
  index,
  onChange,
  disabled = false,
}: {
  action: RCAction;
  height: number;
  index: number;
  onChange: (a: RCAction) => void;
  disabled?: boolean;
}) {
  const set = (id: string, patch: Partial<RCAction["transverse"][number]>) =>
    onChange({
      ...a,
      transverse: a.transverse.map((l) =>
        l.id === id ? { ...l, ...patch } : l,
      ),
    });
  return (
    <section
      className="rc-horizontal-loads"
      aria-label={`Forces horizontales — action ${index + 1}`}
    >
      <h4>Forces horizontales</h4>
      <p className="hint">
        Ponctuelles à une hauteur choisie, ou uniformes entre deux hauteurs
        choisies. Elles sont combinées avec les charges verticales et leurs
        excentricités ; choisissez le plan de flexion correspondant.
      </p>
      {!a.transverse.length && (
        <p className="hint">Aucune force horizontale pour cette action.</p>
      )}
      {a.transverse.map((load, j) => (
        <div className="rc-edit-row" key={load.id}>
          <div className="rc-row-heading">
            <h4>Force horizontale {j + 1}</h4>
            <IconButton
              type="button"
              label={`Supprimer la force horizontale ${j + 1} — action ${index + 1}`}
              onClick={() =>
                onChange({
                  ...a,
                  transverse: a.transverse.filter((l) => l.id !== load.id),
                })
              }
            >
              <Trash2 />
            </IconButton>
          </div>
          <FormGrid>
            <Choice
              label={`Type de force ${j + 1}`}
              value={load.type}
              options={[
                { value: "point", label: "Ponctuelle" },
                { value: "uniform", label: "Répartie sur la hauteur" },
              ]}
              onChange={(type) =>
                set(load.id, { type: type as typeof load.type })
              }
            />
            <Choice
              label={`Plan de flexion ${j + 1}`}
              value={load.plane}
              options={[
                { value: "y", label: "Plan My" },
                { value: "z", label: "Plan Mz" },
              ]}
              onChange={(plane) => set(load.id, { plane: plane as "y" | "z" })}
            />
            <Numeric
              label={`Intensité horizontale ${j + 1} — action ${index + 1}`}
              shortLabel="Intensité"
              value={load.type === "point" ? load.F_kN : load.q_kN_m}
              min={-1e5}
              max={1e5}
              unit={load.type === "point" ? "kN" : "kN/m"}
              onChange={(v) =>
                set(load.id, { [load.type === "point" ? "F_kN" : "q_kN_m"]: v })
              }
            />
            {load.type === "uniform" && (
              <>
                <Numeric
                  label={`Début de la charge répartie ${j + 1} — action ${index + 1}`}
                  value={load.z_start_m ?? 0}
                  min={0}
                  max={(load.z_end_m ?? height) - 0.000001}
                  unit="m"
                  onChange={(z_start_m) => set(load.id, { z_start_m })}
                />
                <Numeric
                  label={`Fin de la charge répartie ${j + 1} — action ${index + 1}`}
                  value={load.z_end_m ?? height}
                  min={(load.z_start_m ?? 0) + 0.000001}
                  max={height}
                  unit="m"
                  onChange={(z_end_m) => set(load.id, { z_end_m })}
                />
              </>
            )}
            {load.type === "point" && (
              <Numeric
                label={`Hauteur de la force ${j + 1} depuis le pied — action ${index + 1}`}
                shortLabel="Hauteur depuis le pied"
                value={load.z_m}
                min={0}
                max={height}
                unit="m"
                onChange={(z_m) => set(load.id, { z_m })}
              />
            )}
          </FormGrid>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() =>
          onChange({
            ...a,
            transverse: [
              ...a.transverse,
              {
                id: uid(),
                plane: "y",
                type: "point",
                z_m: height,
                F_kN: 0,
                q_kN_m: 0,
              },
            ],
          })
        }
      >
        <ProjectToolIcon name="horizontal-load" />
        Ajouter une force horizontale
      </Button>
      {disabled && (
        <p className="hint">
          Pour les forces horizontales et la flexion, utilisez une section
          rectangulaire. La section circulaire est limitée à la compression
          centrée.
        </p>
      )}
    </section>
  );
}

import { resolvePreliminary } from "@/domain/preliminary-models";
import "@/styles/preliminary.css";
import type { PreliminarySettings } from "@/domain/preliminary";
import type { RCModel } from "@/domain/rc/model";
import type { RCWallModel } from "@/domain/rc/wall-model";
import type { RetainingModel } from "@/domain/retaining/model";
import type { PredimModel } from "@/domain/predim";
type Model = RCModel | RCWallModel | RetainingModel | PredimModel;
export function PreliminaryControl<T extends Model>({
  model,
  onChange,
  type,
}: {
  model: T;
  onChange: (m: T) => void;
  type?: string;
}) {
  const enabled = !!model.preliminary?.enabled;
  const feedback = resolvePreliminary(model, type);
  const update = (preliminary: PreliminarySettings) =>
    onChange(resolvePreliminary({ ...model, preliminary }, type).model);
  return (
    <div className="preliminary-control">
      <label className="rc-toggle">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) =>
            update({ ...model.preliminary, enabled: e.target.checked })
          }
        />
        <span>Prédimensionner automatiquement</span>
      </label>
      <p className="hint">
        {enabled
          ? "Les dimensions avec un cadenas se recalculent lorsque les données changent. Décochez pour les ajuster."
          : "Cochez pour proposer les dimensions à partir des données du projet."}
      </p>
      {enabled && <p className="hint">{feedback.text}</p>}
      {enabled && feedback.error && (
        <p className="field-error" role="alert">
          {feedback.error}
        </p>
      )}
    </div>
  );
}

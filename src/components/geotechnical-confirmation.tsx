import { useId } from "react";
import { Disclosure } from "./common";
/** Keeps existing reports intact. Confirmation is a user declaration, never a computed check. */
export function GeotechnicalConfirmation({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="geo-confirmation">
      <label htmlFor={id}>
        <input
          id={id}
          type="checkbox"
          checked={!!value}
          onChange={(ev) =>
            onChange(
              ev.target.checked
                ? "Justification externe favorable déclarée pour la géométrie et les actions de cette étude."
                : "",
            )
          }
        />
        <span>{label}</span>
      </label>
      <p className="hint">
        Je dispose d’une justification externe favorable pour les données
        saisies.
      </p>
      {!!value && (
        <Disclosure title="Référence du justificatif (facultative)">
          <label className="field">
            Rapport ou document · référence courte
            <input
              className="geo-reference-input"
              maxLength={80}
              placeholder="Ex. G2-2026, p. 12"
              defaultValue={
                value.startsWith("Justification externe favorable déclarée · ")
                  ? value.replace(
                      "Justification externe favorable déclarée · ",
                      "",
                    )
                  : value.startsWith("Justification externe favorable déclarée")
                    ? ""
                    : value.length <= 80
                      ? value
                      : ""
              }
              onBlur={(ev) => {
                const reference = ev.target.value.trim();
                onChange(
                  reference
                    ? "Justification externe favorable déclarée · " + reference
                    : "Justification externe favorable déclarée pour la géométrie et les actions de cette étude.",
                );
              }}
            />
          </label>
          {value.length > 80 &&
            !value.startsWith("Justification externe favorable déclarée") && (
              <p className="hint">Référence conservée : {value}</p>
            )}
        </Disclosure>
      )}
    </div>
  );
}

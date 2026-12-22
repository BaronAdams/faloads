import { FormGrid, Numeric, Choice } from "@/components/common";
import { Input } from "@/components/ui/input";
import type {
  RCDocumentation,
  TitleBlockData,
} from "@/domain/rc/documentation";

export function TitleBlockFields({
  value,
  onChange,
  disabled = false,
}: {
  value: TitleBlockData;
  onChange: (next: TitleBlockData) => void;
  disabled?: boolean;
}) {
  const fields = [
    ["organization", "Bureau d’études / organisme"],
    ["projectTitle", "Intitulé de l’affaire"],
    ["projectReference", "Référence de l’affaire"],
    ["drawnBy", "Dessiné par"],
    ["checkedBy", "Vérifié par"],
    ["revision", "Indice du plan"],
    ["date", "Date du plan"],
  ] as const;
  return (
    <FormGrid>
      {fields.map(([key, label]) => (
        <label className="field" key={key}>
          <span>{label}</span>
          <Input
            aria-label={label}
            value={value[key] ?? ""}
            disabled={disabled}
            maxLength={key === "revision" ? 20 : key === "date" ? 40 : 160}
            onChange={(e) => onChange({ ...value, [key]: e.target.value })}
          />
        </label>
      ))}
    </FormGrid>
  );
}
export function RCDocumentationFields({
  value,
  onChange,
  exposure,
  onlyDurability = false,
  onlyMetadata = false,
}: {
  value: RCDocumentation;
  onChange: (next: RCDocumentation) => void;
  exposure?: string;
  onlyDurability?: boolean;
  onlyMetadata?: boolean;
}) {
  const fields = [
    ["reference", "Repère de l’élément"],
    ["level", "Niveau de l’élément"],
    ["grid", "File / axes"],
    ["location", "Localisation de l’ouvrage"],
    ["nationalAnnex", "Annexe nationale et édition"],
  ] as const;
  return (
    <div className="form-stack">
      {!onlyDurability && (
        <section className="rc-form-group">
          <h3>Identification et référentiel de la note</h3>
          <FormGrid>
            {fields.map(([key, label]) => (
              <label className="field" key={key}>
                <span>{label}</span>
                <Input
                  aria-label={label}
                  value={value[key] ?? ""}
                  maxLength={160}
                  onChange={(e) =>
                    onChange({ ...value, [key]: e.target.value })
                  }
                />
              </label>
            ))}
          </FormGrid>
          <p className="hint">
            Les champs laissés vides sont indiqués « Non renseigné » dans la
            note. L’annexe nationale saisie identifie le référentiel ; elle ne
            remplace pas automatiquement les coefficients du moteur.
          </p>
        </section>
      )}
      {!onlyMetadata && (
        <section className="rc-form-group">
          <h3>Durabilité et exigences particulières</h3>
          <FormGrid>
            {exposure ? (
              <p>Classe d’exposition : {exposure} (onglet Matériaux).</p>
            ) : (
              <Choice
                label="Classe d’exposition"
                value={value.exposure || "unset"}
                options={[
                  { value: "unset", label: "À définir" },
                  ...[
                    "X0",
                    "XC1",
                    "XC2",
                    "XC3",
                    "XC4",
                    "XD1",
                    "XD2",
                    "XD3",
                    "XS1",
                    "XS2",
                    "XS3",
                    "XF1",
                    "XF2",
                    "XF3",
                    "XF4",
                    "XA1",
                    "XA2",
                    "XA3",
                  ].map((v) => ({ value: v, label: v })),
                ]}
                onChange={(v) =>
                  onChange({ ...value, exposure: v === "unset" ? "" : v })
                }
              />
            )}
            <Choice
              label="Classe structurale"
              value={value.structuralClass || "unset"}
              options={[
                { value: "unset", label: "À définir" },
                ...["S1", "S2", "S3", "S4", "S5", "S6"].map((v) => ({
                  value: v,
                  label: v,
                })),
              ]}
              onChange={(v) =>
                onChange({
                  ...value,
                  structuralClass: (v === "unset"
                    ? ""
                    : v) as RCDocumentation["structuralClass"],
                })
              }
            />
            <label className="rc-toggle">
              <input
                type="checkbox"
                checked={value.cminDur_mm != null}
                onChange={(e) =>
                  onChange({
                    ...value,
                    cminDur_mm: e.target.checked ? 25 : undefined,
                  })
                }
              />
              <span>
                Renseigner cmin,dur depuis la table de l’annexe applicable
              </span>
            </label>
            {value.cminDur_mm != null && (
              <Numeric
                label="Enrobage minimal de durabilité cmin,dur"
                unit="mm"
                value={value.cminDur_mm}
                min={0}
                max={150}
                onChange={(v) => onChange({ ...value, cminDur_mm: v })}
              />
            )}
            <Choice
              label="Résistance au feu exigée"
              value={value.fireRating || "unset"}
              options={[
                { value: "unset", label: "Non exigée" },
                ...["R30", "R60", "R90", "R120", "R180", "R240"].map((v) => ({
                  value: v,
                  label: v,
                })),
              ]}
              onChange={(v) =>
                onChange({
                  ...value,
                  fireRating: (v === "unset"
                    ? ""
                    : v) as RCDocumentation["fireRating"],
                })
              }
            />
          </FormGrid>
          <p className="hint">
            cmin,dur est une valeur fournie pour le projet, pas une valeur
            devinée depuis l’exposition. La résistance au feu n’est pas calculée
            par ce moteur : une exigence saisie restera signalée « Non vérifié
            ».
          </p>
        </section>
      )}
      {!onlyDurability && (
        <section className="rc-form-group">
          <h3>Cartouche des plans de ferraillage</h3>
          <TitleBlockFields
            value={value.titleBlock ?? {}}
            onChange={(titleBlock) => onChange({ ...value, titleBlock })}
          />
          <p className="hint">
            Commun aux PDF et DXF, pour cet élément. Les numéros et titres de
            chaque planche peuvent aussi être modifiés dans l’export des plans.
            Le format A4 et les échelles indiquées correspondent à la géométrie
            réelle du dessin.
          </p>
        </section>
      )}
    </div>
  );
}

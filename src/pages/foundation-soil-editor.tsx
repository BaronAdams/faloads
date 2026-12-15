import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormGrid, Numeric } from "@/components/common";
import { soilIntervals, type SoilLayer } from "@/domain/foundation-soil";
import { foundationSoilSvg } from "@/domain/foundation-drawing";
import { num } from "@/domain/foundation";
import type { SoilFooting } from "@/domain/foundation-embedment-drawing";

export function FoundationSoilEditor({
  layers,
  depth,
  footing,
  onChange,
}: {
  layers: SoilLayer[];
  depth: number;
  footing?: SoilFooting;
  onChange: (layers: SoilLayer[]) => void;
}) {
  const change = (index: number, patch: Partial<SoilLayer>) =>
    onChange(
      layers.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  return (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer font-medium">
        Couches du terrain et essais ({layers.length})
      </summary>
      <div className="form-stack pt-3">
        <p className="text-sm">
          Saisir les couches depuis le terrain après travaux. Reporter les
          valeurs représentatives des essais par couche et leur référence. Une
          valeur de 0 laisse la donnée non renseignée dans la note.
        </p>
        {soilIntervals(layers).map(({ number, top, bottom, color }, index) => {
          const layer = layers[index];
          return (
            <fieldset
              key={index}
              className="form-stack min-w-0 rounded-md border p-3"
            >
              <legend className="px-1 text-sm font-medium">
                <span
                  className="me-2 inline-block size-2.5 rounded-sm border border-black/25"
                  style={{ backgroundColor: color }}
                />
                Couche {number} · {num(top)} à {num(bottom)} m
              </legend>
              <label className="field">
                Nature de la couche {number}
                <Input
                  aria-label={"Nature de la couche " + number}
                  maxLength={90}
                  value={layer.name}
                  onChange={(e) => change(index, { name: e.target.value })}
                />
              </label>
              <FormGrid>
                <Numeric
                  label={"Épaisseur couche " + number}
                  unit="m"
                  min={0.01}
                  max={100}
                  value={layer.thickness}
                  onChange={(thickness) => change(index, { thickness })}
                />
                <Numeric
                  label={"Poids volumique couche " + number}
                  unit="kN/m³"
                  min={0}
                  max={100}
                  value={layer.weight}
                  onChange={(weight) => change(index, { weight })}
                />
                <Numeric
                  label={"Pression limite nette couche " + number}
                  unit="kPa"
                  max={1e7}
                  value={layer.pressure}
                  onChange={(pressure) => change(index, { pressure })}
                />
                <Numeric
                  label={"Module Ménard couche " + number}
                  unit="MPa"
                  max={1e5}
                  value={layer.modulus}
                  onChange={(modulus) => change(index, { modulus })}
                />
                <Numeric
                  label={"Résistance de pointe couche " + number}
                  unit="kPa"
                  max={1e7}
                  value={layer.cone}
                  onChange={(cone) => change(index, { cone })}
                />
              </FormGrid>
              <label className="field">
                Référence d’essai couche {number}
                <Input
                  aria-label={"Référence d’essai couche " + number}
                  maxLength={90}
                  value={layer.testRef}
                  onChange={(e) => change(index, { testRef: e.target.value })}
                />
              </label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={"Supprimer la couche " + number}
                onClick={() => onChange(layers.filter((_, i) => i !== index))}
              >
                Supprimer la couche
              </Button>
            </fieldset>
          );
        })}
        <Button
          type="button"
          variant="outline"
          disabled={layers.length >= 16}
          onClick={() =>
            onChange([
              ...layers,
              {
                name: "",
                thickness: 1,
                weight: 0,
                testRef: "",
                pressure: 0,
                modulus: 0,
                cone: 0,
              },
            ])
          }
        >
          Ajouter une couche de terrain
        </Button>
        {layers.length > 0 && (
          <img
            className="w-full rounded-md"
            alt={
              footing
                ? "Semelle enfouie dans les couches du terrain, profondeur et couche d’assise"
                : "Coupe du terrain avec couleur et profondeur de chaque couche"
            }
            src={
              "data:image/svg+xml;charset=utf-8," +
              encodeURIComponent(foundationSoilSvg(layers, depth, footing))
            }
          />
        )}
      </div>
    </details>
  );
}

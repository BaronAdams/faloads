import {
  ColumnCharacteristicLoads,
  commonColumnActions,
} from "./column-characteristic-loads";
import { ColumnLengthSketch, ColumnActionSketch } from "./column-input-sketch";
import { PreliminaryControl } from "@/components/preliminary-control";
import { resolvePreliminary } from "@/domain/preliminary-models";
import { TorsionParameters } from "./torsion-parameters";
import { HorizontalLoads } from "./horizontal-loads";
import { RCDocumentationFields } from "./documentation-fields";
import type { RCModel, RCColumnModel, RCAction } from "@/domain/rc/model";
import { newRCAction } from "@/domain/rc/model";
import {
  Numeric,
  Choice,
  FormGrid,
  Disclosure,
  IconButton,
} from "@/components/common";
import { SectionSketch, ProfileIcon } from "@/components/section-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Copy } from "lucide-react";
import { uid } from "@/lib/utils";
import type { ReactNode } from "react";
export type RCTab =
  "geometry" | "materials" | "loads" | "detailing" | "analysis" | "torsion";
export const rcTabs: { id: RCTab; label: string }[] = [
  { id: "geometry", label: "Géométrie" },
  { id: "materials", label: "Matériaux" },
  { id: "loads", label: "Actions" },
  { id: "detailing", label: "Armatures" },
  { id: "torsion", label: "Torsion" },
  { id: "analysis", label: "Méthode" },
];
export function Toggle({
  label,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="rc-toggle">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rc-form-group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}
const diameters: RCColumnModel["detailing"]["phi_l_min_mm"][] = [
  8, 10, 12, 14, 16, 20, 25, 32,
];
export function RCParameters({
  model: m,
  onChange: change,
  tab,
  compressionRequired = false,
}: {
  model: RCModel;
  onChange: (m: RCModel) => void;
  tab: RCTab;
  compressionRequired?: boolean;
}) {
  const onChange = (next: RCModel) => change(resolvePreliminary(next).model);
  if (tab === "torsion")
    return m.kind === "rc-beam" ? (
      <TorsionParameters model={m} onChange={onChange} />
    ) : null;
  const set = (path: string, value: unknown) => {
    const next = structuredClone(m) as any;
    if (
      next.kind === "rc-beam" &&
      path.startsWith("detailing.") &&
      !next.detailing.bar_selection
    ) {
      next.detailing.bar_selection = "selected";
      next.detailing.allowed_diameters = [next.detailing.phi_l_mm];
    }
    const keys = path.split(".");
    if (path.startsWith("serviceability.") && !next.serviceability)
      next.serviceability = {
        cracking: false,
        deflection: false,
        psi2: 0.3,
        wmax_cm: 0.03,
        partitions: false,
      };
    let obj = next;
    for (const k of keys.slice(0, -1)) {
      if (k === "anchorage" && !obj[k])
        obj[k] = { left: "auto", right: "auto", mandrel_mm: 0, tail_cm: 0 };
      obj = obj[k];
    }
    obj[keys.at(-1)!] = value;
    if (
      next.kind === "rc-column" &&
      next.geometry.effective === "end" &&
      [
        "geometry.end_conditions",
        "geometry.effective",
        "geometry.static_scheme",
      ].includes(path)
    ) {
      if (path === "geometry.static_scheme")
        next.geometry.end_conditions =
          value === "console" ? "encastre_libre" : "articule_articule";
      const cantilever = next.geometry.end_conditions === "encastre_libre";
      next.geometry.static_scheme = cantilever ? "console" : "simple";
      if (cantilever) next.geometry.braced = false;
    }

    if (path.startsWith("section.") && path !== "section.presetId")
      delete next.section.presetId;
    if (path.startsWith("spans.") && next.kind === "rc-beam") {
      const span = next.spans[Number(keys[1])];
      if (path.endsWith("g_kN_m")) delete span.g_breakdown;
      else if (span.g_breakdown)
        span.g_kN_m = Object.values(span.g_breakdown).reduce(
          (sum: number, v) => sum + Number(v),
          0,
        );
    }
    onChange(next);
  };
  const get = (path: string) => {
    if (path.startsWith("serviceability.") && m.kind === "rc-beam") {
      const key = path.split(".")[1];
      const defaults: Record<string, unknown> = {
        curvature: false,
        psi1: 0.5,
        Ecm_MPa: 0,
        creep_phi: 2,
        shrinkage_micro: 300,
        limit_total: 250,
      };
      if (key in defaults)
        return (m.serviceability as any)?.[key] ?? defaults[key];
    }
    if (
      path.startsWith("serviceability.") &&
      m.kind === "rc-beam" &&
      !m.serviceability
    )
      return (
        {
          cracking: false,
          deflection: false,
          psi2: 0.3,
          wmax_cm: 0.03,
          partitions: false,
        } as any
      )[path.split(".")[1]];
    return path.split(".").reduce((v, k) => v[k], m as any);
  };
  const parameterError = (path: string) => {
    if (m.kind !== "rc-beam") return undefined;
    const s = m.section;
    if (s.type === "t") {
      if (path === "section.beff_cm" && s.beff_cm < s.bw_cm)
        return "La largeur efficace beff doit être supérieure ou égale à bw.";
      if (path === "section.hf_cm" && s.hf_cm >= s.h_cm)
        return "L’épaisseur du hourdis hf doit rester inférieure à h.";
    }
    if (path === "section.d_cm" && s.depthMode === "manual" && s.d_cm >= s.h_cm)
      return "La hauteur utile d doit rester inférieure à h.";
    if (path === "detailing.max_bars_per_layer") {
      const count = m.detailing.max_bars_per_layer ?? 0;
      if (!Number.isInteger(count) || count === 1)
        return "Indiquez 0 pour automatique ou un nombre entier de 2 à 24 barres par lit.";
    }
    if (path === "serviceability.Ecm_MPa") {
      const modulus = m.serviceability?.Ecm_MPa ?? 0;
      if (modulus > 0 && modulus < 5000)
        return "Indiquez 0 pour la relation EC2 ou un module compris entre 5 000 et 60 000 MPa.";
    }
    if (
      path === "serviceability.limit_total" &&
      !Number.isInteger(m.serviceability?.limit_total ?? 250)
    )
      return "Le diviseur de la limite L/n doit être un nombre entier.";
    return undefined;
  };
  const num = (
    path: string,
    label: string,
    unit?: string,
    min = 0,
    max = 10000,
  ) => (
    <Numeric
      key={path}
      readOnly={
        !!m.preliminary?.enabled &&
        [
          "section.b_cm",
          "section.h_cm",
          "section.a_cm",
          "section.bw_cm",
        ].includes(path)
      }
      label={label}
      value={get(path)}
      unit={unit}
      min={min}
      max={max}
      errorMessage={parameterError(path)}
      onChange={(v) => set(path, v)}
    />
  );
  const choice = (
    path: string,
    label: string,
    options: (string | { value: string; label: string })[],
  ) => (
    <Choice
      key={path}
      label={label}
      value={String(get(path))}
      options={options}
      onChange={(v) => set(path, typeof get(path) === "number" ? Number(v) : v)}
    />
  );
  const diameter = (path: string, label: string) =>
    choice(
      path,
      label,
      (path.endsWith("phi_t_mm") ? [6, ...diameters] : diameters).map((v) => ({
        value: String(v),
        label: `HA ${v}`,
      })),
    );
  const toggle = (path: string, label: string) => (
    <Toggle label={label} checked={get(path)} onChange={(v) => set(path, v)} />
  );
  if (tab === "materials")
    return (
      <div className="form-stack">
        <Group title="Résistances caractéristiques">
          <FormGrid>
            {num("materials.fck", "Béton fck", "MPa", 12, 50)}
            {choice(
              "materials.fyk",
              "Acier fyk",
              [400, 500, 600].map((v) => ({
                value: String(v),
                label: `S${v}`,
              })),
            )}
            {m.kind === "rc-column" && (
              <Choice
                label="Classe de ductilité de l’acier"
                value={m.materials.steelClass ?? "unset"}
                options={[
                  { value: "unset", label: "À confirmer" },
                  "A",
                  "B",
                  "C",
                ]}
                onChange={(v) =>
                  set("materials.steelClass", v === "unset" ? undefined : v)
                }
              />
            )}
          </FormGrid>
          <p className="hint">
            Situation durable : γc = 1,50 · γs = 1,15 · αcc = 1. Béton jusqu’à
            C50/60.
          </p>
        </Group>
        {m.kind === "rc-column" ? (
          <>
            <RCDocumentationFields
              onlyDurability
              value={m.documentation ?? {}}
              onChange={(documentation) => onChange({ ...m, documentation })}
            />
            <Group title="Fluage">
              {num(
                "materials.phi_inf_t0",
                "Coefficient final φ(∞,t₀)",
                undefined,
                0,
                10,
              )}
              <p className="hint">
                Le fluage effectif est déduit de la combinaison quasi permanente
                et du moment ELU.
              </p>
            </Group>
          </>
        ) : (
          <>
            <Group title="Comportement de l’acier">
              <FormGrid>
                {choice("materials.steelClass", "Ductilité", ["A", "B", "C"])}
                {choice("materials.diagram", "Diagramme", [
                  { value: "horizontal", label: "Palier horizontal" },
                  { value: "inclined", label: "Palier incliné — S500" },
                ])}
              </FormGrid>
            </Group>
            <RCDocumentationFields
              onlyDurability
              value={m.documentation ?? {}}
              exposure={m.materials.exposure}
              onExposureChange={(exposure) =>
                onChange({ ...m, materials: { ...m.materials, exposure } })
              }
              onChange={(documentation) => onChange({ ...m, documentation })}
            />
            <Group title="Vérifications de service">
              <FormGrid>
                {num(
                  "materials.alpha_e",
                  "Coefficient d’équivalence αe",
                  undefined,
                  5,
                  30,
                )}
              </FormGrid>
              {toggle(
                "materials.crack_control",
                "Prendre fct,eff = fctm pour le minimum de fissuration",
              )}
              {toggle(
                "serviceChecks",
                "Vérifier les contraintes ELS caractéristiques",
              )}
              {toggle(
                "serviceability.cracking",
                "Vérifier l’ouverture des fissures sous combinaison quasi permanente",
              )}
              {toggle(
                "serviceability.deflection",
                "Maîtriser la déformation par le rapport portée / hauteur utile (L/d)",
              )}
              <FormGrid>
                {num(
                  "serviceability.psi1",
                  "Coefficient fréquent ψ1 de Q",
                  undefined,
                  0,
                  1,
                )}
                {num(
                  "serviceability.psi2",
                  "Coefficient quasi permanent ψ2 de Q",
                  undefined,
                  0,
                  1,
                )}
                {num(
                  "serviceability.wmax_cm",
                  "Ouverture admissible des fissures",
                  "cm",
                  0.005,
                  0.1,
                )}
              </FormGrid>
              {toggle(
                "serviceability.partitions",
                "Éléments fragiles ou cloisons : correction de L/d au-delà de 7 m",
              )}
              {toggle(
                "serviceability.curvature",
                "Calculer la flèche par intégration des courbures (EC2 7.4.3)",
              )}
              {get("serviceability.curvature") && (
                <>
                  <FormGrid>
                    {num(
                      "serviceability.Ecm_MPa",
                      "Module Ecm (0 = relation EC2)",
                      "MPa",
                      0,
                      60000,
                    )}
                    {num(
                      "serviceability.creep_phi",
                      "Coefficient de fluage φ",
                      undefined,
                      0,
                      10,
                    )}
                    {num(
                      "serviceability.shrinkage_micro",
                      "Retrait libre εcs",
                      "µm/m",
                      0,
                      2000,
                    )}
                    {num(
                      "serviceability.limit_total",
                      "Diviseur de la limite L/n",
                      undefined,
                      100,
                      2000,
                    )}
                  </FormGrid>
                  <p className="hint">
                    Hypothèses initiales à confirmer : φ = 2, retrait = 300 µm/m
                    et limite L/250. Ecm automatique suppose des granulats de
                    quartzite. Le fluage dépend notamment de l’âge, de
                    l’humidité et du ciment. Le retrait est positif en
                    contraction. Flèches sous QP ; historique de construction et
                    flèche après pose des cloisons non vérifiés.
                  </p>
                </>
              )}
              <p className="hint">
                Les profils XD, XF et XS sont ici limités à S500. Confirmez ψ2
                et l’ouverture admissible selon la catégorie d’usage et
                l’exposition. Le contrôle L/d est une dispense de calcul
                détaillé ; activez les courbures pour une valeur calculée. La
                fissuration due au retrait ou à la température reste hors
                périmètre. L’exposition ne détermine pas automatiquement
                l’enrobage de durabilité.
              </p>
            </Group>
          </>
        )}
      </div>
    );
  if (tab === "geometry")
    return (
      <div className="form-stack">
        <PreliminaryControl model={m} onChange={onChange} />
        {m.sectionTypes.filter(
          (s) =>
            s.kind === (m.kind === "rc-column" ? "column" : "beam") &&
            (!s.shape ||
              s.shape === "rect" ||
              (m.kind === "rc-column" && s.shape === "circle")),
        ).length > 0 && (
          <Group title="Dimensions types de cette étude">
            <Choice
              label="Appliquer une section"
              disabled={!!m.preliminary?.enabled}
              value={m.section.presetId ?? "custom"}
              options={[
                { value: "custom", label: "Section personnalisée" },
                ...m.sectionTypes
                  .filter(
                    (s) =>
                      s.kind === (m.kind === "rc-column" ? "column" : "beam") &&
                      (!s.shape ||
                        s.shape === "rect" ||
                        (m.kind === "rc-column" && s.shape === "circle")),
                  )
                  .map((s) => ({ value: s.id, label: s.name })),
              ]}
              onChange={(id) => {
                if (id === "custom") {
                  const n = structuredClone(m);
                  delete n.section.presetId;
                  onChange(n);
                  return;
                }
                const s = m.sectionTypes.find((s) => s.id === id)!;
                const n = structuredClone(m);
                if (n.kind === "rc-column")
                  Object.assign(n.section, {
                    type: s.shape === "circle" ? "circ" : "rect",
                    presetId: id,
                    a_cm: s.b,
                    b_cm: s.b,
                    h_cm: s.h,
                  });
                else
                  Object.assign(n.section, {
                    type: "rect",
                    presetId: id,
                    bw_cm: s.b,
                    h_cm: s.h,
                  });
                onChange(n);
              }}
            />
          </Group>
        )}

        {m.kind === "rc-column" ? (
          <>
            <Group title="Section du poteau">
              <div
                className="profile-picker"
                role="group"
                aria-label="Forme de la section du poteau"
              >
                <IconButton
                  type="button"
                  label="Section rectangulaire"
                  aria-pressed={m.section.type === "rect"}
                  variant={m.section.type === "rect" ? "secondary" : "ghost"}
                  onClick={() => set("section.type", "rect")}
                >
                  <ProfileIcon shape="rect" />
                </IconButton>
                <IconButton
                  type="button"
                  label="Section circulaire — compression centrée"
                  aria-pressed={m.section.type === "circ"}
                  variant={m.section.type === "circ" ? "secondary" : "ghost"}
                  onClick={() => set("section.type", "circ")}
                >
                  <ProfileIcon shape="circle" />
                </IconButton>
              </div>
              <SectionSketch
                value={{
                  shape: m.section.type === "circ" ? "circle" : "rect",
                  b:
                    m.section.type === "circ" ? m.section.a_cm : m.section.b_cm,
                  h: m.section.h_cm,
                }}
              />
              <FormGrid>
                {m.section.type === "rect" ? (
                  <>
                    {num("section.b_cm", "Largeur b", "cm", 10, 300)}
                    {num("section.h_cm", "Hauteur h — plan y", "cm", 10, 300)}
                  </>
                ) : (
                  num("section.a_cm", "Diamètre a", "cm", 10, 300)
                )}
                {num("geometry.l_m", "Hauteur libre l", "m", 0.3, 100)}
              </FormGrid>
            </Group>
            <Group title="Longueurs de flambement">
              {choice("geometry.effective", "Définition de l₀", [
                { value: "end", label: "Poteau entre 2 appuis classiques" },
                { value: "lengths", label: "Longueurs imposées par plan" },
                { value: "frame", label: "Poteau entre 2 planchers" },
              ])}
              {m.geometry.effective === "end" ? (
                choice("geometry.end_conditions", "Liaisons", [
                  { value: "articule_articule", label: "Articulé – articulé" },
                  { value: "encastre_articule", label: "Encastré – articulé" },
                  { value: "encastre_encastre", label: "Encastré – encastré" },
                  { value: "encastre_libre", label: "Encastré – libre" },
                  { value: "encastre_guide", label: "Encastré – guidé" },
                ])
              ) : m.geometry.effective === "lengths" ? (
                <FormGrid>
                  {num("geometry.l0y_m", "l₀ dans le plan y", "m", 0.01, 200)}
                  {num("geometry.l0z_m", "l₀ dans le plan z", "m", 0.01, 200)}
                </FormGrid>
              ) : (
                <>
                  <FormGrid>
                    {num("geometry.k1", "Souplesse k₁", undefined, 0.1, 100)}
                    {num("geometry.k2", "Souplesse k₂", undefined, 0.1, 100)}
                  </FormGrid>
                  <p className="hint">
                    k = 0,10 suppose des poutres très rigides. Confirmez cette
                    hypothèse pour votre portique.
                  </p>
                </>
              )}
              <ColumnLengthSketch model={m} />
              {toggle("geometry.braced", "Structure contreventée")}
              {choice("geometry.static_scheme", "Schéma transversal", [
                { value: "simple", label: "Poteau entre deux appuis" },
                { value: "console", label: "Console encastrée en pied" },
              ])}
            </Group>
          </>
        ) : (
          <>
            <Group title="Section constante">
              <div
                className="profile-picker"
                role="group"
                aria-label="Forme de la section de poutre"
              >
                <IconButton
                  type="button"
                  label="Section rectangulaire"
                  aria-pressed={m.section.type === "rect"}
                  variant={m.section.type === "rect" ? "secondary" : "ghost"}
                  onClick={() => set("section.type", "rect")}
                >
                  <ProfileIcon shape="rect" />
                </IconButton>
                <IconButton
                  type="button"
                  label="Section en T"
                  aria-pressed={m.section.type === "t"}
                  variant={m.section.type === "t" ? "secondary" : "ghost"}
                  onClick={() => set("section.type", "t")}
                >
                  <ProfileIcon shape="T" />
                </IconButton>
              </div>
              <SectionSketch
                value={{
                  shape: m.section.type === "t" ? "T" : "rect",
                  b:
                    m.section.type === "t"
                      ? m.section.beff_cm
                      : m.section.bw_cm,
                  h: m.section.h_cm,
                  tw: m.section.bw_cm,
                  tf: m.section.hf_cm,
                }}
              />
              <FormGrid>
                {num("section.bw_cm", "Largeur de l’âme bw", "cm", 10, 200)}
                {num("section.h_cm", "Hauteur totale h", "cm", 15, 300)}
                {m.section.type === "t" && (
                  <>
                    {num(
                      "section.beff_cm",
                      "Largeur efficace beff",
                      "cm",
                      10,
                      1000,
                    )}
                    {num(
                      "section.hf_cm",
                      "Épaisseur du hourdis hf",
                      "cm",
                      3,
                      100,
                    )}
                  </>
                )}
              </FormGrid>
              <p className="hint">
                beff est une largeur efficace à justifier suivant EC2 5.3.2.1,
                et non la largeur totale du plancher.
              </p>
            </Group>
            <Group title="Hauteur utile">
              {choice("section.depthMode", "Calcul de d", [
                { value: "auto", label: "Automatique — lits réels" },
                { value: "manual", label: "Valeur initiale imposée" },
              ])}
              {m.section.depthMode === "manual" && (
                <Numeric
                  label="Hauteur utile initiale d"
                  unit="m"
                  value={m.section.d_cm / 100}
                  min={0.01}
                  max={3}
                  errorMessage={parameterError("section.d_cm")}
                  onChange={(v) => set("section.d_cm", v * 100)}
                />
              )}
              <p className="hint">
                Le moteur diminue d si le centre de gravité des lits
                effectivement retenus l’exige.
              </p>
            </Group>
            <Group title="Travées et appuis">
              <p className="hint">
                Les longueurs sont mesurées entre nus. La portée efficace inclut
                les débords EC2 aux appuis.
              </p>
              {m.spans.map((s, i) => (
                <div className="rc-edit-row" key={s.id}>
                  <div className="rc-row-heading">
                    <h4>{s.name}</h4>
                    <IconButton
                      type="button"
                      label={`Supprimer la travée ${i + 1}`}
                      disabled={m.spans.length === 1}
                      onClick={() => {
                        const next = structuredClone(m);
                        next.spans.splice(i, 1);
                        next.supports.splice(i + 1, 1);
                        onChange(next);
                      }}
                    >
                      <Trash2 />
                    </IconButton>
                  </div>
                  <FormGrid>
                    {num(
                      `spans.${i}.ln_m`,
                      `Portée nue L${i + 1}`,
                      "m",
                      0.2,
                      50,
                    )}
                    {num(
                      `supports.${i}.width_m`,
                      `Largeur appui ${i + 1}`,
                      "m",
                      0.05,
                      3,
                    )}
                  </FormGrid>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                disabled={m.spans.length >= 8}
                onClick={() => {
                  const next = structuredClone(m);
                  next.spans.push({
                    ...next.spans.at(-1)!,
                    id: uid(),
                    name: `Travée ${next.spans.length + 1}`,
                  });
                  next.supports.push({
                    id: uid(),
                    width_m: 0.3,
                    condition: "simple",
                  });
                  onChange(next);
                }}
              >
                <Plus />
                Ajouter une travée
              </Button>
              {num(
                `supports.${m.spans.length}.width_m`,
                "Largeur du dernier appui",
                "m",
                0.05,
                3,
              )}
              <FormGrid>
                {choice("supports.0.condition", "Appui d’origine", [
                  { value: "simple", label: "Simple" },
                  { value: "fixed", label: "Encastré" },
                ])}
                {choice(
                  `supports.${m.spans.length}.condition`,
                  "Appui d’extrémité",
                  [
                    { value: "simple", label: "Simple" },
                    { value: "fixed", label: "Encastré" },
                  ],
                )}
              </FormGrid>
            </Group>
          </>
        )}
      </div>
    );
  if (tab === "loads")
    return (
      <div className="form-stack">
        {m.kind === "rc-column" ? (
          <>
            <Group title="Origine des sollicitations">
              {choice("loads.mode", "Saisie", [
                {
                  value: "actions",
                  label: "Actions caractéristiques — combinaisons automatiques",
                },
                { value: "direct", label: "Efforts de calcul ELU imposés" },
              ])}
              {toggle(
                "loads.self_weight",
                m.loads.mode === "direct"
                  ? "Ajouter le poids propre au NEd fourni en tête"
                  : "Ajouter le poids propre s’il n’est pas déjà dans G",
              )}
              <p className="hint">
                Compression positive. Les moments sont calculés à partir des
                excentricités et des forces horizontales. Le poids propre est
                ajouté une seule fois.
              </p>
              <p className="hint">
                Les forces horizontales se saisissent dans les actions
                caractéristiques pour conserver leur position et leur
                distribution.
              </p>
            </Group>
            {m.loads.mode === "direct" ? (
              <Group title="Efforts imposés">
                <ColumnActionSketch />
                {num(
                  "loads.direct.NEd_kN",
                  "Effort normal NEd",
                  "kN",
                  0.01,
                  1e6,
                )}
                <FormGrid>
                  {(["y", "z"] as const).map((p) => (
                    <Numeric
                      key={p}
                      label={`Excentricité ${p} — effort ELU`}
                      value={m.loads.direct.eccentricity_m?.[p] ?? 0}
                      min={-10}
                      max={10}
                      unit="m"
                      onChange={(v) =>
                        set("loads.direct.eccentricity_m", {
                          ...(m.loads.direct.eccentricity_m ?? { y: 0, z: 0 }),
                          [p]: v,
                        })
                      }
                    />
                  ))}
                </FormGrid>
                {!m.loads.direct.eccentricity_m &&
                  [m.loads.direct.y, m.loads.direct.z].some((p) =>
                    Object.values(p).some((v) => Math.abs(v) > 1e-12),
                  ) && (
                    <p className="hint">
                      Moments imposés de l’ancienne étude conservés. Modifier
                      les excentricités les remplace par NEd × e.
                    </p>
                  )}
                {toggle(
                  "loads.direct.qp_enabled",
                  "Définir la combinaison quasi permanente pour le fluage",
                )}
                {m.loads.direct.qp_enabled && (
                  <>
                    {num(
                      "loads.direct.qp.N_kN",
                      "N quasi permanent",
                      "kN",
                      0,
                      1e6,
                    )}
                  </>
                )}
              </Group>
            ) : (
              <Group title="Actions caractéristiques">
                {commonColumnActions(m.loads.actions) ? (
                  <ColumnCharacteristicLoads
                    model={m}
                    onChange={(actions) => set("loads.actions", actions)}
                  />
                ) : (
                  <>
                    <p className="hint">
                      Cette étude conserve ses actions détaillées et leurs
                      excentricités propres.
                    </p>
                    <ColumnActionSketch />
                    {m.loads.actions.map((a, i) => (
                      <ActionEditor
                        key={a.id}
                        action={a}
                        model={m}
                        circular={m.section.type === "circ"}
                        height={m.geometry.l_m}
                        index={i}
                        onChange={(v) => set(`loads.actions.${i}`, v)}
                        onDuplicate={() =>
                          set("loads.actions", [
                            ...m.loads.actions,
                            {
                              ...structuredClone(a),
                              id: uid(),
                              name: `${a.name} (copie)`,
                            },
                          ])
                        }
                        onRemove={() =>
                          set(
                            "loads.actions",
                            m.loads.actions.filter((v) => v.id !== a.id),
                          )
                        }
                        removable={m.loads.actions.length > 1}
                        duplicable={m.loads.actions.length < 12}
                      />
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      disabled={m.loads.actions.length >= 12}
                      onClick={() =>
                        set("loads.actions", [
                          ...m.loads.actions,
                          newRCAction("Q"),
                        ])
                      }
                    >
                      <Plus />
                      Ajouter une action
                    </Button>
                  </>
                )}
              </Group>
            )}
          </>
        ) : (
          <>
            <Group title="Charges réparties caractéristiques">
              {toggle("selfWeight", "Inclure le poids propre — 25 kN/m³")}
              {m.spans.map((s, i) => (
                <Group key={s.id} title={s.name}>
                  <FormGrid>
                    {num(
                      `spans.${i}.g_kN_m`,
                      `Charge G — travée ${i + 1}`,
                      "kN/m",
                      0,
                      10000,
                    )}
                    {num(
                      `spans.${i}.q_kN_m`,
                      `Charge Q — travée ${i + 1}`,
                      "kN/m",
                      0,
                      10000,
                    )}
                  </FormGrid>
                  <Toggle
                    label={`Détailler les charges permanentes — travée ${i + 1}`}
                    checked={!!s.g_breakdown}
                    onChange={(enabled) => {
                      const next = structuredClone(m);
                      const span = next.spans[i];
                      if (enabled)
                        span.g_breakdown = {
                          slabs: span.g_kN_m,
                          finishes: 0,
                          partitions: 0,
                          other: 0,
                        };
                      else delete span.g_breakdown;
                      onChange(next);
                    }}
                  />
                  {s.g_breakdown && (
                    <FormGrid>
                      {(
                        [
                          ["slabs", "Planchers portés"],
                          ["finishes", "Revêtements"],
                          ["partitions", "Cloisons"],
                          ["other", "Autres charges Gk"],
                        ] as const
                      ).map(([key, label]) =>
                        num(
                          `spans.${i}.g_breakdown.${key}`,
                          `${label} — travée ${i + 1}`,
                          "kN/m",
                          0,
                          10000,
                        ),
                      )}
                    </FormGrid>
                  )}
                </Group>
              ))}
              <p className="hint">
                ELU : 1,35G + 1,50Q. ELS caractéristique : G + Q. Charges
                descendantes uniformes sur chaque travée.
              </p>
              {toggle(
                "analysis.patterned",
                "Envelopper toutes les dispositions de Q (damiers)",
              )}
            </Group>
          </>
        )}
      </div>
    );
  if (tab === "detailing")
    return (
      <div className="form-stack">
        <Group title="Enrobage et mise en place">
          <FormGrid>
            {num("detailing.cnom_mm", "Enrobage nominal cnom", "mm", 10, 150)}
            {num("detailing.coverDev_mm", "Tolérance Δcdev", "mm", 0, 20)}
            {num("detailing.dg_mm", "Granulat maximal dg", "mm", 5, 60)}
            {diameter("detailing.phi_t_mm", "Diamètre transversal")}
          </FormGrid>
          <p className="hint">
            L’enrobage doit aussi satisfaire la durabilité et le feu. Le
            contrôle automatique couvre la liaison et la tolérance saisie.
          </p>
        </Group>
        {m.kind === "rc-column" ? (
          <>
            <Group title="Armatures longitudinales">
              {m.detailing.mode === "verify" && (
                <p className="hint">
                  Le ferraillage imposé de cette ancienne étude reste conservé.{" "}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      onChange({
                        ...m,
                        detailing: { ...m.detailing, mode: "design" },
                      })
                    }
                  >
                    Recalculer avec les diamètres autorisés
                  </Button>
                </p>
              )}
              <div
                className="rc-diameter-options"
                role="group"
                aria-label="Diamètres autorisés pour le poteau"
              >
                {diameters.map((phi) => {
                  const selected =
                    m.detailing.allowed_diameters ??
                    diameters.filter(
                      (d) =>
                        d >= m.detailing.phi_l_min_mm &&
                        d <= m.detailing.phi_l_max_mm,
                    );
                  return (
                    <Toggle
                      key={phi}
                      label={`HA${phi}`}
                      checked={selected.includes(phi)}
                      disabled={selected.length === 1 && selected.includes(phi)}
                      onChange={(checked) => {
                        const next = checked
                          ? [...selected, phi]
                          : selected.filter((d) => d !== phi);
                        onChange({
                          ...m,
                          detailing: {
                            ...m.detailing,
                            mode: "design",
                            allowed_diameters: next.sort((a, b) => a - b),
                            phi_l_min_mm: Math.min(
                              ...next,
                            ) as RCColumnModel["detailing"]["phi_l_min_mm"],
                            phi_l_max_mm: Math.max(
                              ...next,
                            ) as RCColumnModel["detailing"]["phi_l_max_mm"],
                          },
                        });
                      }}
                    />
                  );
                })}
              </div>
              <p className="hint">
                Choix automatique de la disposition la plus économique parmi les
                diamètres cochés : nombre total pair, enrobage et espacements
                libres respectés.
              </p>
            </Group>
            <Group title="Recouvrements">
              {toggle("detailing.lap", "Dimensionner les recouvrements")}
              {m.detailing.lap && (
                <>
                  {num(
                    "detailing.rho1",
                    "Proportion recouverte ρ₁",
                    "%",
                    1,
                    100,
                  )}
                  {toggle(
                    "detailing.good_bond",
                    "Bonnes conditions d’adhérence",
                  )}
                  {toggle(
                    "detailing.welded",
                    "Armatures transversales soudées",
                  )}
                </>
              )}
            </Group>
          </>
        ) : (
          <>
            <Group title="Nappes longitudinales">
              <Choice
                label="Choix des diamètres"
                value={m.detailing.bar_selection ?? "selected"}
                options={[
                  { value: "auto", label: "Automatique — économique" },
                  { value: "selected", label: "Diamètres autorisés" },
                ]}
                onChange={(v) => set("detailing.bar_selection", v)}
              />
              {(m.detailing.bar_selection ?? "selected") === "selected" && (
                <div
                  className="rc-diameter-options"
                  role="group"
                  aria-label="Diamètres longitudinaux autorisés"
                >
                  {diameters.map((phi) => {
                    const allowed = m.detailing.allowed_diameters ?? [
                      m.detailing.phi_l_mm,
                    ];
                    return (
                      <Toggle
                        key={phi}
                        label={`HA${phi}`}
                        checked={allowed.includes(phi as any)}
                        disabled={
                          allowed.length === 1 && allowed.includes(phi as any)
                        }
                        onChange={(checked) =>
                          set(
                            "detailing.allowed_diameters",
                            checked
                              ? [...allowed, phi].sort((a, b) => a - b)
                              : allowed.filter((p) => p !== phi),
                          )
                        }
                      />
                    );
                  })}
                </div>
              )}
              <p className="hint">
                Recherche de la section réelle la plus économe, avec deux
                diamètres proches au maximum et un placement symétrique.
              </p>
              <Disclosure title="Contraintes de disposition">
                <FormGrid>
                  <Choice
                    label="Nombre maximal de lits"
                    value={String(m.detailing.max_layers ?? 2)}
                    options={[1, 2, 3].map((n) => ({
                      value: String(n),
                      label: `${n} lit${n > 1 ? "s" : ""}`,
                    }))}
                    onChange={(v) => set("detailing.max_layers", Number(v))}
                  />
                  <Numeric
                    label="Barres par lit au maximum"
                    value={m.detailing.max_bars_per_layer ?? 0}
                    min={0}
                    max={24}
                    errorMessage={parameterError(
                      "detailing.max_bars_per_layer",
                    )}
                    onChange={(v) => set("detailing.max_bars_per_layer", v)}
                  />
                </FormGrid>
                <p className="hint">
                  0 : nombre adapté automatiquement à la largeur, à l’enrobage
                  et aux espacements.
                </p>
              </Disclosure>
            </Group>
            <Group title="Aciers de montage">
              <Choice
                label="Diamètre des aciers de montage"
                value={
                  m.detailing.montage_mode === "manual"
                    ? String(m.detailing.montage_phi_mm ?? 12)
                    : "auto"
                }
                disabled={compressionRequired}
                options={[
                  {
                    value: "auto",
                    label: "Automatique — selon les longitudinaux",
                  },
                  ...[8, 10, 12, 14, 16].map((n) => ({
                    value: String(n),
                    label: `HA${n}`,
                  })),
                ]}
                onChange={(v) => {
                  const next = structuredClone(m);
                  next.detailing.montage_mode =
                    v === "auto" ? "auto" : "manual";
                  if (v !== "auto")
                    next.detailing.montage_phi_mm = Number(v) as
                      8 | 10 | 12 | 14 | 16;
                  if (!next.detailing.bar_selection) {
                    next.detailing.bar_selection = "selected";
                    next.detailing.allowed_diameters = [
                      next.detailing.phi_l_mm,
                    ];
                  }
                  onChange(next);
                }}
              />
              <p className="hint">
                {compressionRequired
                  ? "Des aciers comprimés sont nécessaires : leur section et leurs diamètres sont déterminés par le calcul."
                  : "Auto : HA8 pour les longitudinaux HA8–HA10, HA10 pour HA12–HA16, HA12 à partir de HA20. Pour une composition, le plus grand diamètre sert de référence. Le choix manuel reste possible sans acier comprimé requis."}
              </p>
            </Group>
            <Group title="Cadres et étriers">
              <FormGrid>
                {choice(
                  "detailing.branches",
                  "Brins du cadre",
                  [2, 4, 6, 8].map((v) => ({
                    value: String(v),
                    label: `${v} brins`,
                  })),
                )}
                {m.torsion?.enabled ? (
                  <p className="hint">Cadres à 90° pour la torsion.</p>
                ) : (
                  num(
                    "detailing.alpha_deg",
                    "Inclinaison des cadres α",
                    "°",
                    45,
                    90,
                  )
                )}
              </FormGrid>
              <Choice
                label="Crochets des cadres"
                value={String(m.detailing.stirrup_hook_deg ?? 135)}
                options={[
                  { value: "135", label: "135° — retours intérieurs" },
                  { value: "90", label: "90° — retours droits" },
                ]}
                onChange={(v) => set("detailing.stirrup_hook_deg", Number(v))}
              />
              <p className="hint">
                Retours minimaux : 5 diamètres et 5 cm à 135° ; 10 diamètres et
                7 cm à 90°. Les barres longitudinales sont placées à l’intérieur
                des cintrages.
              </p>
            </Group>
            <Group title="Ancrages longitudinaux">
              <FormGrid>
                {(["left", "right"] as const).map((side) => (
                  <Choice
                    key={side}
                    label={`Ancrage ${side === "left" ? "gauche" : "droit"}`}
                    value={m.detailing.anchorage?.[side] ?? "auto"}
                    options={[
                      {
                        value: "hook135",
                        label: "Crochet à 135° — vers l’intérieur",
                      },
                      { value: "bend90", label: "Coude à 90°" },
                      { value: "straight", label: "Droit" },
                      ...((m.detailing.anchorage?.[side] ?? "auto") === "auto"
                        ? [
                            {
                              value: "auto",
                              label: "Auto — droit ou coude 90°",
                            },
                          ]
                        : []),
                    ]}
                    onChange={(v) => set(`detailing.anchorage.${side}`, v)}
                  />
                ))}
              </FormGrid>
              <p className="hint">
                La longueur développée, le mandrin et la place dans l’appui sont
                vérifiés. Les ancrages comprimés restent droits ; un crochet ne
                réduit pas leur longueur.
              </p>
              <Disclosure title="Détails de façonnage">
                <FormGrid>
                  <Numeric
                    label="Mandrin longitudinal minimal"
                    unit="mm"
                    value={m.detailing.anchorage?.mandrel_mm ?? 0}
                    min={0}
                    max={1000}
                    onChange={(v) => set("detailing.anchorage.mandrel_mm", v)}
                  />
                  <Numeric
                    label="Retour longitudinal minimal"
                    unit="cm"
                    value={m.detailing.anchorage?.tail_cm ?? 0}
                    min={0}
                    max={100}
                    onChange={(v) => set("detailing.anchorage.tail_cm", v)}
                  />
                  <Numeric
                    label="Mandrin des cadres"
                    unit="mm"
                    value={m.detailing.stirrup_mandrel_mm ?? 0}
                    min={0}
                    max={500}
                    onChange={(v) => set("detailing.stirrup_mandrel_mm", v)}
                  />
                  <Numeric
                    label="Retour des cadres"
                    unit="cm"
                    value={m.detailing.stirrup_tail_cm ?? 0}
                    min={0}
                    max={50}
                    onChange={(v) => set("detailing.stirrup_tail_cm", v)}
                  />
                </FormGrid>
                <p className="hint">
                  0 : valeur calculée. Une valeur imposée ne permet pas de
                  descendre sous les minima EC2.
                </p>
              </Disclosure>
            </Group>
            <Group title="Répartition transversale">
              {m.torsion?.enabled ? (
                <p className="hint">
                  Bielles à 45° communes au cisaillement et à la torsion.
                </p>
              ) : (
                choice("shear.method", "Bielles", [
                  { value: "variable", label: "Inclinaison variable" },
                  { value: "standard", label: "Bielles à 45°" },
                ])
              )}
              {choice("shear.distribution", "Pas des cadres", [
                {
                  value: "caquot",
                  label: "Série commerciale Caquot enveloppe",
                },
                { value: "direct", label: "Enveloppe directe — pas de 0,5 cm" },
              ])}
              <p className="hint">
                Les pas sont arrondis vers le bas. Le tracé d’armatures est un
                schéma de principe à compléter par un plan d’exécution.
              </p>
            </Group>
          </>
        )}
      </div>
    );
  return (
    <div className="form-stack">
      {m.kind === "rc-column" ? (
        <>
          <Group title="Cascade de dimensionnement">
            <ol className="rc-method-list">
              <li>
                Compression simple : arrêt si tous les critères sont vérifiés
                avec les aciers retenus, excentricité minimale EC2 comprise
              </li>
              <li>
                Flexion composée au premier ordre, excentricité minimale incluse
              </li>
              <li>
                Second ordre si nécessaire, puis vérification du ferraillage
                réel
              </li>
            </ol>
            {choice("options.second_order_method", "Méthode de second ordre", [
              { value: "courbure", label: "Courbure nominale" },
              { value: "rigidite", label: "Rigidité nominale" },
            ])}
            <FormGrid>
              {num(
                m.options.second_order_method === "courbure"
                  ? "options.c_curvature"
                  : "options.c0",
                "Coefficient de distribution des moments",
                undefined,
                4,
                20,
              )}
              {num(
                "geometry.l_total_m",
                "Hauteur totale — imperfections",
                "m",
                0.3,
                200,
              )}
              {num(
                "geometry.m_elements",
                "Nombre d’éléments — imperfections",
                undefined,
                1,
                1000,
              )}
            </FormGrid>
            <p className="hint">
              La méthode générale et les portiques déplaçables ne sont pas
              résolus. Les longueurs efficaces imposées ne remplacent pas une
              analyse globale de stabilité.
            </p>
          </Group>
        </>
      ) : (
        <>
          <Group title="Construction et analyse">
            {choice(
              "analysis.construction",
              "Liaison de la poutre aux appuis",
              [
                { value: "unspecified", label: "À préciser avant de calculer" },
                { value: "posed", label: "Poutre posée" },
                { value: "monolithic", label: "Poutre solidaire des appuis" },
              ],
            )}
            {choice("analysis.method", "Analyse", [
              {
                value: "elastic",
                label: "Élastique — théorème des trois moments",
              },
              { value: "plastic", label: "Plastique — équilibre et ductilité" },
              { value: "compare", label: "Comparer élastique et plastique" },
            ])}
            {m.analysis.method === "compare" &&
              choice("analysis.reference", "Ferraillage retenu", [
                { value: "elastic", label: "Enveloppe élastique" },
                { value: "plastic", label: "Équilibre plastique" },
              ])}
            <p className="hint">
              L’analyse plastique suppose le chargement intégral. Ses critères
              de ductilité sont vérifiés ; les damiers restent à traiter en
              analyse élastique.
            </p>
          </Group>
          <Group title="Redistribution élastique">
            {toggle(
              "analysis.redistribution",
              "Autoriser la redistribution limitée des moments ELU",
            )}
            {m.analysis.redistribution &&
              num(
                "analysis.delta",
                "Rapport minimal δ = Mredistribué / Mélastique",
                undefined,
                0.7,
                1,
              )}
            <p className="hint">
              Les critères EC2 5.5 et les maxima en travée limitent la
              réduction. L’ELS n’est pas redistribué.
            </p>
          </Group>
          <Group title="Dispositions d’appui">
            {num(
              "analysis.beta2",
              "Fraction d’acier inférieur β₂ à ancrer",
              undefined,
              0,
              0.5,
            )}
            {m.section.type === "t" &&
              choice("analysis.flange_joint", "Jonction hourdis–nervure", [
                { value: "monolithic", label: "Monolithique" },
                {
                  value: "rough",
                  label: "Reprise rugueuse — coefficient réduit",
                },
              ])}
          </Group>
        </>
      )}
      <Group title="Profil normatif">
        <p className="hint">
          EC2 EN 1992-1-1 de première génération. Les coefficients utilisés
          figurent dans les résultats et dans la note. Ce module ne couvre pas
          une vérification réglementaire complète de l’ouvrage.
        </p>
      </Group>
    </div>
  );
}
function ActionEditor({
  action: a,
  model,
  onChange,
  height,
  circular,
  index,
  onDuplicate,
  onRemove,
  removable,
  duplicable,
}: {
  action: RCAction;
  model: RCColumnModel;
  onChange: (a: RCAction) => void;
  height: number;
  circular: boolean;
  index: number;
  onDuplicate: () => void;
  onRemove: () => void;
  removable: boolean;
  duplicable: boolean;
}) {
  const change = (v: Partial<RCAction>) => onChange({ ...a, ...v });
  const plane = (p: "y" | "z") => (
    <Numeric
      key={p}
      label={`Excentricité ${p} — action ${index + 1}`}
      value={a.eccentricity_m[p]}
      min={-10}
      max={10}
      unit="m"
      onChange={(v) =>
        change({ eccentricity_m: { ...a.eccentricity_m, [p]: v } })
      }
    />
  );
  return (
    <div className="rc-edit-row">
      <div className="rc-row-heading">
        <h4>{a.name}</h4>
        <div>
          <IconButton
            type="button"
            label={`Dupliquer l’action ${index + 1}`}
            onClick={onDuplicate}
            disabled={!duplicable}
          >
            <Copy />
          </IconButton>
          <IconButton
            type="button"
            label={`Supprimer l’action ${index + 1}`}
            onClick={onRemove}
            disabled={!removable}
          >
            <Trash2 />
          </IconButton>
        </div>
      </div>

      {Object.values(a.moments).some((p) =>
        Object.values(p).some((v) => Math.abs(v) > 1e-12),
      ) && (
        <p className="hint">
          Cette étude contient des moments imposés antérieurs, conservés dans le
          calcul.{" "}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              change({
                moments: { y: { top: 0, bottom: 0 }, z: { top: 0, bottom: 0 } },
              })
            }
          >
            Utiliser uniquement les excentricités et les forces
          </Button>
        </p>
      )}
      <label className="field">
        Nom de l’action
        <Input
          aria-label={`Nom de l’action ${index + 1}`}
          value={a.name}
          maxLength={100}
          onChange={(e) => change({ name: e.target.value })}
        />
      </label>
      <FormGrid>
        <Choice
          label={`Nature — action ${index + 1}`}
          value={a.category}
          options={["G", "Q", "W", "S", "T"]}
          onChange={(v) => change({ category: v as RCAction["category"] })}
        />
        <Numeric
          label={`Effort normal — action ${index + 1}`}
          value={a.N_kN}
          unit="kN"
          min={-1e6}
          max={1e6}
          onChange={(N_kN) => change({ N_kN })}
        />
        {a.category !== "G" && (
          <>
            <Numeric
              label={`ψ₀ — action ${index + 1}`}
              value={a.psi0}
              min={0}
              max={1}
              onChange={(psi0) => change({ psi0 })}
            />
            <Numeric
              label={`ψ₂ — action ${index + 1}`}
              value={a.psi2}
              min={0}
              max={1}
              onChange={(psi2) => change({ psi2 })}
            />
          </>
        )}
      </FormGrid>
      <HorizontalLoads
        action={a}
        height={height}
        index={index}
        onChange={onChange}
        disabled={circular}
      />
      <Disclosure title={`Excentricités et charges locales — ${a.name}`}>
        {plane("y")}
        {plane("z")}
        <p className="hint">
          z est la distance depuis le pied du poteau. Les efforts locaux sont
          combinés automatiquement avec l’effort normal et les excentricités.
        </p>
        {a.axial.map((v, j) => (
          <div className="rc-edit-row" key={v.id}>
            <FormGrid>
              <Numeric
                label={`N local ${j + 1}`}
                value={v.N_kN}
                unit="kN"
                min={-1e6}
                max={1e6}
                onChange={(n) =>
                  change({
                    axial: a.axial.map((t) =>
                      t.id === v.id ? { ...t, N_kN: n } : t,
                    ),
                  })
                }
              />
              <Numeric
                label={`z axial ${j + 1}`}
                value={v.z_m}
                unit="m"
                max={height}
                onChange={(n) =>
                  change({
                    axial: a.axial.map((t) =>
                      t.id === v.id ? { ...t, z_m: n } : t,
                    ),
                  })
                }
              />
            </FormGrid>
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                change({ axial: a.axial.filter((t) => t.id !== v.id) })
              }
            >
              Retirer cette charge axiale
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          disabled={a.axial.length >= 30}
          onClick={() =>
            change({
              axial: [...a.axial, { id: uid(), z_m: height / 2, N_kN: 0 }],
            })
          }
        >
          <Plus />
          Charge axiale intermédiaire
        </Button>
      </Disclosure>
    </div>
  );
}

import type { RCModel } from "./rc/model";
import type { RCWallModel } from "./rc/wall-model";
import type { RetainingModel } from "./retaining/model";
import type { PredimModel } from "./predim";
import {
  foundationBearing,
  resolveFoundationActions,
} from "./foundation-actions";
import {
  compressionSection,
  preliminaryCentimetres,
  hussonBeam,
  hussonSlab,
  retainingT,
  roundUp,
  staircase,
  type PreliminaryFeedback,
} from "./preliminary";

type Model = RCModel | RCWallModel | RetainingModel | PredimModel;
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));
export function preliminaryMethod(m: Model) {
  if ("kind" in m) {
    if (m.kind === "rc-beam")
      return "h > L/14 ; travées continues : L/18 en rive, L/20 à l’intérieur. b ≥ max(a ; h/2). Vérifications EC2 après calcul.";
    if (m.kind === "rc-column" || m.kind === "rc-wall")
      return "Compression centrée de départ avec 1 % d’acier supposé ; λ ≤ 20ABC/√n. Les moments, le second ordre et le ferraillage seront vérifiés au calcul EC2.";
    return "Proportions de départ du mur en T : B = 1,15 × (0,20 + 0,45Htotal), semelle Htotal/12. La géotechnique puis le béton armé restent à calculer.";
  }
  if (m.foundation)
    return "Charge centrée : Vd ≤ Rd avec poids propres et combinaisons ELU/ELS, puis d ≥ débord/2. Glissement, tassements, cisaillement et poinçonnement restent à vérifier.";
  return "Épaisseur préliminaire : dalle pleine selon le type de travée, ou paillasse selon EC2 §7.4.2 et flexion. Les vérifications finales restent nécessaires.";
}
export function resolvePreliminary<T extends Model>(
  input: T,
  type?: string,
): { model: T } & PreliminaryFeedback {
  const text = preliminaryMethod(input);
  if (!input.preliminary?.enabled) return { model: input, text };
  const m = structuredClone(input) as Model;
  try {
    if ("kind" in m && m.kind === "rc-column") {
      const g = m.geometry;
      let l0 = Math.max(g.l0y_m, g.l0z_m);
      if (g.effective === "end")
        l0 =
          g.l_m *
          {
            articule_articule: 1,
            encastre_articule: 0.7,
            encastre_encastre: 0.5,
            encastre_libre: 2,
            encastre_guide: 1,
          }[g.end_conditions];
      if (g.effective === "frame") {
        if (!g.braced)
          throw Error(
            "Fournissez les longueurs efficaces du portique non contreventé.",
          );
        l0 =
          0.5 *
          g.l_m *
          Math.sqrt((1 + g.k1 / (0.45 + g.k1)) * (1 + g.k2 / (0.45 + g.k2)));
      }
      const N =
        m.loads.mode === "direct"
          ? m.loads.direct.NEd_kN
          : m.loads.actions.reduce(
              (sum, a) =>
                sum +
                (a.category === "G" ? 1.35 : 1.5) *
                  (Math.max(0, a.N_kN) +
                    a.axial.reduce((n, p) => n + Math.max(0, p.N_kN), 0)),
              0,
            );
      const r = compressionSection({
        N,
        l0,
        fck: m.materials.fck,
        fyk: m.materials.fyk,
        circular: m.section.type === "circ",
        actualHeight: g.l_m,
        selfWeightHeight: m.loads.self_weight ? g.l_m : 0,
      });
      m.section = {
        ...m.section,
        b_cm: preliminaryCentimetres(r.dimension),
        h_cm: preliminaryCentimetres(r.dimension),
        a_cm: preliminaryCentimetres(r.dimension),
      };
      delete m.section.presetId;
    } else if ("kind" in m && m.kind === "rc-beam") {
      const spans = m.spans.map(
        (s, i) =>
          s.ln_m + (m.supports[i].width_m + m.supports[i + 1].width_m) / 2,
      );
      const r = hussonBeam(
        spans,
        Math.max(...m.supports.map((s) => s.width_m)),
      );
      if (r.height > 3 || r.width > 2)
        throw Error("La section proposée dépasse le domaine du projet Poutre.");
      m.section = {
        ...m.section,
        h_cm: preliminaryCentimetres(r.height),
        bw_cm: preliminaryCentimetres(r.width),
        depthMode: "auto",
      };
      delete m.section.presetId;
      if (
        m.section.type === "t" &&
        (m.section.beff_cm < m.section.bw_cm ||
          m.section.hf_cm >= m.section.h_cm)
      )
        throw Error(
          "Adaptez la largeur efficace et l’épaisseur du hourdis à la section proposée.",
        );
    } else if ("kind" in m && m.kind === "rc-wall") {
      const g = m.geometry;
      if (g.openings)
        throw Error(
          "Le prédimensionnement automatique concerne les voiles pleins.",
        );
      // No beneficial stiffness/area credit for unverified returns or stiffeners.
      const l0 = (g.support === "cantilever" ? 2 : 1) * g.height_m;
      if (m.loads.NEd_kN <= 0)
        throw Error(
          "Le prédimensionnement du voile nécessite un effort normal de compression positif.",
        );
      const N =
        m.loads.NEd_kN + (6 * Math.abs(m.loads.MEd_in_kNm)) / g.length_m;
      const r = compressionSection({
        N,
        l0,
        length: g.length_m,
        fck: m.materials.fck,
        fyk: m.materials.fyk,
        phiEf: g.phi_ef,
      });
      if (g.thickness_m !== r.dimension) {
        g.thickness_m = r.dimension;
        g.returnsConfirmed = false;
        g.stiffenerLoadsConfirmed = false;
        g.stiffeners = g.stiffeners?.map((s) => ({
          ...s,
          connectionConfirmed: false,
          restraintConfirmed: false,
        }));
      }
    } else if ("kind" in m && m.kind === "rc-retaining") {
      if (m.geometry.type !== "t")
        throw Error(
          "Les proportions sourcées concernent le mur en T. Décochez le mode automatique pour les autres types.",
        );
      const r = retainingT(m.geometry.height);
      const changed = ["stem", "toe", "heel", "base"].some(
        (k) => m.geometry[k as "stem"] !== r[k as "stem"],
      );
      Object.assign(m.geometry, {
        stem: r.stem,
        top: r.stem,
        base: r.base,
        toe: r.toe,
        heel: r.heel,
        depth: Math.max(m.geometry.depth, r.base),
      });
      if (changed)
        Object.assign(m.soil, {
          soilReference: "",
          stabilityReference: "",
          displacementReference: "",
          settlementReference: "",
        });
    } else if (!("kind" in m)) {
      if (m.code !== "ec2")
        throw Error(
          "Le prédimensionnement automatique proposé utilise l’Eurocode 2.",
        );
      if (m.foundation) {
        const strip = m.footing === "filante",
          f = resolveFoundationActions(m.foundation, strip);
        if (f.mu || f.ms || f.mq || f.H)
          throw Error(
            "Le prédimensionnement de semelle nécessite une charge verticale centrée, sans effort horizontal.",
          );
        const net = f.soilMode === "net" ? f.net : f.factor * f.equivalent;
        if (!(net > 0))
          throw Error(
            "Renseignez la résistance du terrain dans l’onglet Terrain pour prédimensionner la semelle.",
          );
        let found = false;
        for (let i = 1; i <= 490; i++) {
          const overhang = i * 0.05;
          const B = roundUp(f.b + 2 * overhang, 0.05),
            L = strip ? 1 : roundUp(f.l + 2 * overhang, 0.05);
          if (B > 50 || L > 50) break;
          const d = Math.max(B - f.b, strip ? 0 : L - f.l) / 4;
          const h = roundUp(
            Math.max(0.15, d + (f.cover + 1.5 * f.phi) / 1000),
            0.05,
          );
          const minOverhang = Math.min(
            (B - f.b) / 2,
            strip ? Infinity : (L - f.l) / 2,
          );
          if (h - (f.cover + f.phi / 2) / 1000 > 2 * minOverhang + 1e-10)
            continue;
          const candidate = { ...f, B, L, h };
          const r = foundationBearing(candidate, strip);
          if (r.allRows.every((row) => row.ok)) {
            const changed = f.B !== B || f.L !== L || f.h !== h;
            m.foundation = {
              ...candidate,
              ...(changed
                ? {
                    soilReference: "",
                    settlementReference: "",
                    stabilityReference: "",
                    differentialReference: "",
                  }
                : {}),
            };
            found = true;
            break;
          }
        }
        if (!found)
          throw Error(
            "Aucune semelle préliminaire dans le domaine : revoir les charges et la résistance du terrain.",
          );
      } else if (type === "slab") {
        if (!m.full)
          throw Error(
            "La règle fournie concerne les dalles pleines. Décochez le mode automatique pour un plancher à corps creux.",
          );
        m.thickness_cm = preliminaryCentimetres(
          hussonSlab(
            m.length,
            m.preliminary?.position ?? "isolated",
            m.preliminary?.directions ?? 1,
          ).thickness,
        );
      } else if (type === "stairs") {
        m.thickness_cm = preliminaryCentimetres(
          staircase({
            height: m.height,
            run: m.length,
            g: m.g,
            q: m.q,
            fck: Number(m.concrete.match(/\d+/)?.[0] ?? 25),
            cover: 30,
            phi: 12,
          }).thickness,
        );
      }
    }
    return { model: m as T, text };
  } catch (e) {
    return { model: input, text, error: message(e) };
  }
}

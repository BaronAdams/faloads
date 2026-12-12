#!/usr/bin/env python3
"""EC2 torsion ULS core. SI geometry, kN/kNm actions, MPa strengths.

This is not a spatial analysis solver or a complete reinforcement design.
Shear results are an explicit hand-off from ec2-effort-tranchant; no hidden API.
"""
import argparse
import json
import math
from pathlib import Path


class InputError(ValueError):
    pass


def number(obj, key, minimum=None, maximum=None):
    value = obj.get(key)
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise InputError(f"{key}: nombre fini obligatoire")
    if minimum is not None and value < minimum:
        raise InputError(f"{key}: minimum {minimum}")
    if maximum is not None and value > maximum:
        raise InputError(f"{key}: maximum {maximum}")
    return float(value)


def positive(obj, key):
    v = number(obj, key, minimum=0)
    if v == 0:
        raise InputError(f"{key}: doit être strictement positif")
    return v


def equal(actual, expected, name, rel=1e-7):
    if not math.isclose(actual, expected, rel_tol=rel, abs_tol=1e-8):
        raise InputError(f"{name}: incohérence {actual} / {expected}")


def theta(cot):
    if not 1 <= cot <= 2.5:
        raise InputError("cot_theta doit appartenir à [1 ; 2.5]")
    return math.degrees(math.atan(1 / cot))


def section(g):
    b, h = positive(g, "b_m"), positive(g, "h_m")
    kind = g.get("kind")
    c_axis = positive(g, "c_axis_m")
    if 2 * c_axis >= min(b, h):
        raise InputError("c_axis_m incompatible avec les dimensions extérieures")
    warnings = []
    if kind == "solid_rectangle":
        t = positive(g, "tef_m")
        basis = g.get("tef_basis")
        if basis == "course_explicit":
            # Course pp. 397, 410: explicit academic model, not optimization.
            if t < 2 * c_axis - 1e-12 or t > b * h / (2 * (b + h)) + 1e-12:
                raise InputError("tef_m hors de la plage du cours [2*c_axis ; A/u]")
            warnings.append("Épaisseur équivalente explicitement choisie selon le modèle du cours.")
        elif basis == "ec2_recommended":
            equal(t, max(b * h / (2 * (b + h)), 2 * c_axis), "tef EC2 = max(A/u,2*c_axis)")
        else:
            raise InputError("tef_basis obligatoire : course_explicit ou ec2_recommended")
        if t >= min(b, h):
            raise InputError("Épaisseur équivalente incompatible avec un contour fermé intérieur")
        bk, hk = b - t, h - t
        walls = {"top": (bk, t), "right": (hk, t),
                 "bottom": (bk, t), "left": (hk, t)}
        bw = b
    elif kind == "single_cell_box":
        tt, tb = positive(g, "t_top_m"), positive(g, "t_bottom_m")
        tl, tr = positive(g, "t_left_m"), positive(g, "t_right_m")
        if tl + tr >= b or tt + tb >= h:
            raise InputError("Les parois se recouvrent : cellule creuse impossible")
        if 2 * c_axis >= min(tt, tb, tl, tr):
            raise InputError("Axes des aciers incompatibles avec l'épaisseur de paroi")
        bk, hk = b - (tl + tr) / 2, h - (tt + tb) / 2
        walls = {"top": (bk, tt), "right": (hk, tr),
                 "bottom": (bk, tb), "left": (hk, tl)}
        t, bw = min(tt, tb, tl, tr), tl + tr
        warnings.append("Caisson : cisaillement vertical symétrique seulement ; vérifier aussi la flexion transversale des parois.")
    else:
        raise InputError("Section non prise en charge : solid_rectangle ou single_cell_box")
    if "actual_bar_geometry" in g:
        bar = g["actual_bar_geometry"]
        actual_axis = (number(bar, "cover_mm", 0) + positive(bar, "stirrup_mm")
                       + positive(bar, "max_longitudinal_mm") / 2) / 1000
        if actual_axis > c_axis + 1e-12:
            warnings.append(f"Axe réel minimal {actual_axis:g} m > axe modélisé {c_axis:g} m : recalcul géométrique obligatoire.")
        if kind == "solid_rectangle" and 2 * actual_axis > t + 1e-12:
            warnings.append("tef < 2*c_axis réel : disposition publiée non validée géométriquement.")
    return {"kind": kind, "b_m": b, "h_m": h, "Ak_m2": bk * hk,
            "uk_m": 2 * (bk + hk), "u_outer_m": 2 * (b + h),
            "tef_min_m": t, "bw_vertical_m": bw, "c_axis_m": c_axis,
            "walls": walls, "warnings": warnings}


def bar_area_cm2(diameter_mm):
    return math.pi * diameter_mm ** 2 / 400


def balanced_torsion(Ak_m2, uk_m, Asl_torsion_cm2, asw_torsion_cm2_m,
                     fyd_MPa, fywd_MPa):
    """ONLY torsion-allocated reinforcement, after removing M/V commitments."""
    values = (Ak_m2, uk_m, Asl_torsion_cm2, asw_torsion_cm2_m, fyd_MPa, fywd_MPa)
    if any(isinstance(v, bool) or not math.isfinite(v) or v <= 0 for v in values):
        raise InputError("Équilibrage : valeurs positives finies requises")
    q = math.sqrt(Asl_torsion_cm2 * fyd_MPa /
                  (asw_torsion_cm2_m * uk_m * fywd_MPa))
    T = 2 * Ak_m2 * math.sqrt((asw_torsion_cm2_m * 1e-4 * fywd_MPa * 1000)
                             * (Asl_torsion_cm2 * 1e-4 / uk_m * fyd_MPa * 1000))
    return {"cot_theta_unbounded": q, "theta_deg": math.degrees(math.atan(1 / q)),
            "angle_in_range": 1 <= q <= 2.5, "T_balanced_kNm": T,
            "requires_concrete_and_combined_recheck": True}


def split_torsion(T_kNm, cells):
    """Independent equivalent closed contours, common G and equal twist only."""
    if not cells or not math.isfinite(T_kNm):
        raise InputError("Répartition : effort fini et contours requis")
    stiffness = []
    for cell in cells:
        ak = positive(cell, "Ak_m2")
        sides = cell.get("walls", [])
        if not sides:
            raise InputError("Contour incomplet")
        integral = sum(positive(w, "length_m") / positive(w, "thickness_m") for w in sides)
        stiffness.append(4 * ak ** 2 / integral)
    return [{"K_m4": k, "T_kNm": T_kNm * k / sum(stiffness)} for k in stiffness]


def uniform_torsion_diagram(L_m, mt_kNm_m, restraint_A, restraint_B, n=21):
    if not all(math.isfinite(x) for x in (L_m, mt_kNm_m)) or L_m <= 0:
        raise InputError("Diagramme : portée positive et couple linéique fini requis")
    if type(restraint_A) is not bool or type(restraint_B) is not bool or type(n) is not int or n < 2:
        raise InputError("Blocages booléens et au moins deux points requis")
    if not restraint_A and not restraint_B and mt_kNm_m != 0:
        raise InputError("Aucun blocage en torsion : équilibre impossible pour ce chargement net")
    if restraint_A and restraint_B:
        TA = mt_kNm_m * L_m / 2
    elif restraint_A:
        TA = mt_kNm_m * L_m
    else:
        TA = 0.0
    return [{"x_m": L_m * i / (n - 1),
             "T_kNm": TA - mt_kNm_m * L_m * i / (n - 1)} for i in range(n)]


def auvent_loads(p):
    """Course pp. 409-413; free projection and linear thickness variation.

    Specified analysis length is used as supplied, not silently extended.
    UDL variable load includes the beam width, exactly as in the example.
    """
    L, l = positive(p, "L_m"), positive(p, "projection_m")
    b, h = positive(p, "b_m"), positive(p, "h_m")
    root, edge = positive(p, "root_thickness_m"), positive(p, "edge_thickness_m")
    gamma, q = positive(p, "concrete_kN_m3"), number(p, "Q_kN_m2", 0)
    gg, gq = positive(p, "gamma_G"), positive(p, "gamma_Q")
    if root < edge:
        raise InputError("Cas guidé : épaisseur à la racine >= épaisseur au bord")
    G1, G2, G3 = gamma * edge * l, gamma * (root - edge) * l / 2, gamma * b * h
    e1, e2, eq = l / 2 + b / 2, l / 3 + b / 2, l / 2
    qline = q * (l + b)
    G = G1 + G2 + G3
    mg, mq = G1 * e1 + G2 * e2, qline * eq
    qed, mt = gg * G + gq * qline, gg * mg + gq * mq
    return {"G_components_kN_m": [G1, G2, G3], "G_kN_m": G,
            "Q_kN_m": qline, "lever_arms_m": [e1, e2, 0, eq],
            "mG_kNm_m": mg, "mQ_kNm_m": mq, "qEd_kN_m": qed,
            "mtEd_kNm_m": mt, "M_support_kNm": -qed * L * L / 12,
            "M_midspan_kNm": qed * L * L / 24, "V_support_kN": qed * L / 2,
            "T_diagram": uniform_torsion_diagram(L, mt, True, True),
            "assumptions": ["Deux encastrements en flexion", "Deux blocages en torsion",
                            "Section constante ; GJ constant ; portée explicite",
                            "Charges uniformes longitudinalement ; pente supérieure négligée"]}


def design(data):
    if data.get("units") != "m-kN-kNm-MPa-mm-cm2":
        raise InputError("units doit être m-kN-kNm-MPa-mm-cm2 ; aucune conversion implicite")
    classification = data.get("torsion_type")
    if classification not in ("equilibrium", "compatibility"):
        raise InputError("torsion_type : equilibrium ou compatibility requis")
    loads = data["actions"]
    case_id = loads.get("case_id")
    if not isinstance(case_id, str) or not case_id.strip():
        raise InputError("case_id concomitant requis")
    if not isinstance(loads.get("source"), str) or not loads["source"].strip():
        raise InputError("Origine des sollicitations requise")
    signed_T, signed_V = number(loads, "T_kNm"), number(loads, "V_kN")
    T, V = abs(signed_T), abs(signed_V)
    M = None if loads.get("M_kNm") is None else abs(number(loads, "M_kNm"))
    if number(loads, "N_kN") != 0:
        raise InputError("N non nul : consulter ec2-flexion-composee ; noyau N=0 seulement")
    cot = number(data, "cot_theta")
    angle = theta(cot)
    g = section(data["geometry"])
    mat = data["materials"]
    fck, fyk = number(mat, "fck_MPa", 12, 50), positive(mat, "fyk_MPa")
    alpha_cc = number(mat, "alpha_cc", 0.8, 1.0)
    fcd = alpha_cc * fck / positive(mat, "gamma_c")
    fy = fyk / positive(mat, "gamma_s")
    nu = .6 * (1 - fck / 250)
    d = positive(data, "d_m")
    if d >= g["h_m"]:
        raise InputError("d_m doit être inférieur à h_m")
    factor = 1 / (cot + 1 / cot)
    Ak, uk = g["Ak_m2"], g["uk_m"]
    TRmax = 2 * nu * fcd * 1000 * Ak * g["tef_min_m"] * factor
    asT = T / (2 * Ak * fy * cot) * 10  # kN/MPa -> 0.001m2 -> 10cm2
    AsT = T * uk * cot / (2 * Ak * fy) * 10
    warnings = list(g["warnings"])
    pending = ["Ancrages, recouvrements, position et répartition réelle des barres",
               "ELS sous combinaisons appropriées (la torsion n'est pas un ELS de flexion)"]
    if M:
        pending.append("Cumul longitudinal M+T : allocation par face après ec2-flexion-simple")
    elif M is None:
        pending.append("M non fourni : flexion et cumul M+T à étudier, sans assimiler M inconnu à zéro")
    if any("réel" in w for w in g["warnings"]) and "actual_bar_geometry" in data["geometry"]:
        pending.append("Reprise de la section équivalente avec les axes réels des barres")
    if classification == "compatibility":
        justification = data.get("compatibility_justification", {})
        if not isinstance(justification, dict) or not justification.get("reference") or not justification.get("redistributed_case_id"):
            pending.append("Justification de la redistribution globale et de la stabilité requise")
        elif justification["redistributed_case_id"] != case_id:
            raise InputError("Le cas redistribué ne correspond pas au cas calculé")
        warnings.append("Compatibilité : aucun annulement automatique de T ; la justification globale reste externe au noyau.")
    shear = data.get("shear_result")
    Vratio = 0.0
    aV = {name: 0.0 for name in g["walls"]}
    shear_meta = None
    z = .9 * d
    if V:
        if not isinstance(shear, dict) or shear.get("source_skill") != "ec2-effort-tranchant":
            raise InputError("V non nul : résultat explicite du skill ec2-effort-tranchant requis")
        if shear.get("evidence") not in ("skill_result", "course_reference"):
            raise InputError("Indiquer evidence=skill_result ou course_reference")
        if shear.get("case_id") != case_id:
            raise InputError("V et T doivent appartenir au même cas concomitant")
        for name, expected in (("cot_theta", cot), ("fck_MPa", fck), ("fyk_MPa", fyk),
                               ("fcd_MPa", fcd), ("fywd_MPa", fy), ("d_m", d)):
            equal(positive(shear, name), expected, name)
        equal(abs(number(shear, "VEd_full_kN")), V, "VEd_full_kN")
        Vs = number(shear, "VEd_steel_kN", 0, V)
        z = positive(shear, "z_m")
        if z > d:
            raise InputError("z_m > d_m")
        vrmax = positive(shear, "VRdmax_kN")
        expected_vmax = g["bw_vertical_m"] * z * nu * fcd * 1000 * factor
        equal(vrmax, expected_vmax, "VRdmax_kN", rel=.01)
        Vratio = V / vrmax  # always unreduced V
        avtotal = number(shear, "Asw_s_total_cm2_m", 0)
        vr_c = number(shear, "VRdc_kN", 0)
        if Vs > vr_c and avtotal + 1e-8 < Vs / (z * fy * cot) * 10:
            raise InputError("Armatures de cisaillement inférieures au besoin déclaré")
        distribution = shear.get("wall_distribution", {})
        # Only validated symmetric two-web vertical shear in this implementation.
        if distribution != {"left": .5, "right": .5}:
            raise InputError("Noyau : répartition verticale explicite left=.5, right=.5 uniquement")
        if g["kind"] == "single_cell_box":
            equal(g["walls"]["left"][1], g["walls"]["right"][1], "Épaisseurs des âmes symétriques")
        aV["left"] = aV["right"] = avtotal / 2
        shear_meta = {"evidence": shear["evidence"], "V_full_kN": V, "V_steel_kN": Vs,
                      "VRdmax_kN": vrmax, "VRdc_kN": vr_c, "z_m": z}
        if shear["evidence"] == "course_reference":
            warnings.append("Cisaillement : valeurs de référence du cours, pas un appel automatique au skill dépendant.")
    global_ratio = T / TRmax + Vratio
    wall_results = {}
    for name, (length, thickness) in g["walls"].items():
        trwall = 2 * nu * fcd * 1000 * Ak * thickness * factor
        # EC2-2 wall-wise signed superposition for the symmetric box case.
        ratio_wall = T / trwall
        if name in ("left", "right") and V:
            if g["kind"] == "single_cell_box":
                vrwall = thickness * z * nu * fcd * 1000 * factor
                # Local convention: signed vertical shear plus/minus signed torsion.
                ratio_wall = abs(signed_V / 2 / vrwall + (signed_T / trwall if name == "left" else -signed_T / trwall))
            else:
                ratio_wall += Vratio
        minT = .08 * math.sqrt(fck) / fyk * thickness * 10000
        minV = (.08 * math.sqrt(fck) / fyk * g["bw_vertical_m"] / 2 * 10000
                if V and name in ("left", "right") else 0.0)
        minwall = max(minT, minV)
        wall_results[name] = {
            "length_m": length, "thickness_m": thickness,
            "concrete_ratio": ratio_wall, "AswT_s_cm2_m": asT,
            "AswV_s_cm2_m": aV[name], "minimum_cm2_m": minwall,
            "minimum_T_cm2_m": minT, "minimum_V_cm2_m": minV,
            "required_cm2_m": max(asT + aV[name], minwall),
            "AslT_required_cm2": AsT * length / uk,
        }
    smax = min(.75 * d, g["u_outer_m"] / 8, g["b_m"], g["h_m"])
    tie_results = []
    covered_walls = set()
    for tie in data.get("ties", []):
        walls = tie.get("walls", [])
        if not walls or any(w not in wall_results for w in walls):
            raise InputError("Parois du cadre absentes ou inconnues")
        if covered_walls.intersection(walls) or len(set(walls)) != len(walls):
            raise InputError("Ne pas créditer deux fois une même paroi")
        covered_walls.update(walls)
        branch = positive(tie, "effective_branches_per_wall")
        if not branch.is_integer():
            raise InputError("Nombre entier de brins actifs par paroi requis")
        if tie.get("topology") == "outer_closed":
            if branch != 1 or set(walls) != set(wall_results):
                raise InputError("Un cadre extérieur fermé a UN brin par paroi et quatre parois")
        elif tie.get("topology") == "wall_closed_frame":
            if g["kind"] != "single_cell_box" or branch != 2:
                raise InputError("Petit cadre de paroi du caisson : deux brins actifs par paroi")
        else:
            raise InputError("Topologie du cadre non reconnue")
        if tie.get("closed") is not True or tie.get("anchorage") not in ("hooks", "lap"):
            raise InputError("Cadres fermés ancrés par crochets ou recouvrement requis")
        diameter, spacing = positive(tie, "diameter_mm"), positive(tie, "spacing_cm")
        provided = branch * bar_area_cm2(diameter) / (spacing / 100)
        required = max(wall_results[w]["required_cm2_m"] for w in walls)
        tie_results.append({"walls": walls, "diameter_mm": diameter, "spacing_cm": spacing,
                            "provided_cm2_m_per_wall": provided, "required_cm2_m_per_wall": required,
                            "strength_ok": provided + 1e-9 >= required,
                            "spacing_ok": spacing / 100 <= smax + 1e-12,
                            "max_spacing_strength_cm": 100 * branch * bar_area_cm2(diameter) / required})
    if covered_walls != set(wall_results):
        pending.append("Cadres réels de toutes les parois à définir")
    failed = global_ratio > 1 + 1e-9 or any(w["concrete_ratio"] > 1 + 1e-9 for w in wall_results.values())
    if failed:
        status = "FAIL_CONCRETE"
    elif any(not t["strength_ok"] or not t["spacing_ok"] for t in tie_results):
        status = "FAIL_TIES"
    else:
        status = "TORSION_ULS_CORE_OK_PENDING_FULL_DESIGN"
    low_torsion = None
    if g["kind"] == "solid_rectangle" and V and shear is not None:
        fctm = .3 * fck ** (2 / 3)
        fctd = .7 * fctm / mat["gamma_c"]  # alpha_ct=1, first-generation default
        trdc = 2 * Ak * g["tef_min_m"] * fctd * 1000
        vrdc = shear["VRdc_kN"]
        low_torsion = {"fctd_MPa": fctd, "TRdc_kNm": trdc,
                       "ratio": T / trdc + V / vrdc if vrdc > 0 else None,
                       "minimum_only_possible": vrdc > 0 and T / trdc + V / vrdc <= 1,
                       "scope": "Section pleine proche du rectangle ; aciers minimaux restent requis"}
    return {"status": status, "complete_design_verified": False, "case_id": case_id,
            "geometry": {k: v for k, v in g.items() if k not in ("walls", "warnings")},
            "materials": {"fcd_MPa": fcd, "fyd_MPa": fy, "nu": nu},
            "theta_deg": angle, "cot_theta": cot, "TRdmax_kNm": TRmax,
            "global_concrete_ratio": global_ratio, "AslT_total_cm2": AsT,
            "AswT_s_per_wall_cm2_m": asT, "smax_cm": smax * 100,
            "walls": wall_results, "ties": tie_results, "shear_evidence": shear_meta,
            "low_torsion_screen": low_torsion, "warnings": warnings,
            "pending_checks": pending}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--mode", choices=("design", "auvent"), default="design")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    try:
        data = json.loads(args.input.read_text(encoding="utf-8"))
        result = auvent_loads(data) if args.mode == "auvent" else design(data)
        rendered = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False) + "\n"
        if args.output:
            args.output.write_text(rendered, encoding="utf-8")
        else:
            print(rendered, end="")
    except (InputError, KeyError, TypeError, json.JSONDecodeError) as exc:
        parser.exit(2, f"Entrée refusée : {exc}\n")


if __name__ == "__main__":
    main()

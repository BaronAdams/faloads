#!/usr/bin/env python3
"""Affichage compact d'une sortie de poteau_complet_ec2.py (usage interne / tests)."""
import json, sys
for f in sys.argv[1:]:
    d = json.load(open(f))
    print("=" * 8, f)
    g = d["geometry"]
    print(" λy=%.1f λz=%.1f | l0y=%.2f l0z=%.2f | contreventé=%s | e_i=%.3f m | αm=%.3f" % (
        g["plane_y"]["lambda"], g["plane_z"]["lambda"], g["plane_y"]["l0_m"], g["plane_z"]["l0_m"], g["braced"],
        d["imperfections"]["ei_y_m"], d["imperfections"]["alpha_m"]))
    for c in d["combinations"]:
        print(" combo:", c["name"], "N_base=%.1f" % c["N_base_kN"])
    for i, c in enumerate(d["cases"]):
        print("  cas%d plan %s: N=%.1f M0=%.2f M02=%.2f rm=%.2f φef=%s M0Eqp=%s" % (
            i, c["plane"], c["N"], c["M0"], c["M02"], c["rm"],
            None if c["phi_ef"] is None else round(c["phi_ef"], 3), c.get("M0Eqp")))
    for st in d["cascade"]:
        print(" -- Niveau", st["stage"], "|", st.get("decision", st.get("skipped", "")))
        for k in ("reason", "As_calc_cm2", "As_req_cm2", "As_face_req_y_cm2", "As_face_req_z_cm2"):
            if k in st: print("     %s = %s" % (k, round(st[k], 3) if isinstance(st[k], float) else st[k]))
        if "layout" in st:
            l = st["layout"]; print("     barres: %d HA%d (k=%d, m=%d) As=%.2f  couches y/z = %.2f/%.2f" % (l["n"], l["phi"], l["k"], l["m"], l["As_prov"], l["layer_y"], l["layer_z"]))
        for b in st.get("recheck_buckling", []):
            print("     λ%s=%.1f ≤ λlim=%.1f (A=%.2f B=%.2f C=%.2f n=%.2f) %s" % (b["plane"], b["lam"], b["lam_lim"], b["A"], b["B"], b["C"], b["n"], b["ok"]))
        for it in st.get("iterations", []):
            print("     it%d As_prov=%.2f → requis face y/z = %.2f/%.2f ok=%s" % (it["iter"], it["As_prov_cm2"], it["As_face_req_y"], it["As_face_req_z"], it["all_ok"]))
    v = d["verification"]
    for it in v["sections"]:
        if it["second_order"]:
            for s in it["sections"]:
                so = s.get("second_order")
                if so: print("  2nd ordre cas%d %s: %s M0=%.1f M2=%.1f MEd=%.1f φef=%.3f 1/r=%s NB=%s" % (it["case"], it["plane"], so["method"], so["M0Ed_kNm"], so["MEd_kNm"]-so["M0Ed_kNm"], so["MEd_kNm"], so["phi_ef_used"], so.get("inv_r"), so.get("NB_MN")))
    r = d["reinforcement"]; l = r["layout"]
    print(" FINAL niveau", d["final_stage"], ": %d HA%d  As=%.2f cm²  (req face y=%.2f z=%.2f ; As,min=%.2f)" % (l["n"], l["phi"], l["As_prov"], r["As_face_req_y_cm2"], r["As_face_req_z_cm2"], r["As_min_tot_cm2"]))
    t = r["transverse"]; print(" cadres HA%d e=%s cm (nœuds %s cm)" % (t["phi_t_mm"], t["s_current_cm"], t["s_node_cm"]))
    if r["lap"]: print(" recouvrement l0=%s cm (σsd=%.0f)" % (r["lap"]["l0_cm"], r["lap"]["sigma_sd"]))
    print(" warnings:", d["warnings"]); print(" notes:", d["notes"])
    print(" échecs:", [c["name"] for c in d["checks"] if not c["ok"]], " all_ok=", d["all_ok"])

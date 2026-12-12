#!/usr/bin/env python3
"""Regression tests against course examples plus invalid engineering inputs."""
import copy
import json
import math
from pathlib import Path
import unittest

from torsion_ec2 import (InputError, auvent_loads, balanced_torsion,
                         bar_area_cm2, design, section, split_torsion,
                         uniform_torsion_diagram)

ROOT = Path(__file__).resolve().parents[1]


def fixture(name):
    return json.loads((ROOT / "examples" / f"{name}.json").read_text())


class CourseTests(unittest.TestCase):
    def test_auvent_loads_lever_arms_and_diagram(self):
        r = auvent_loads(fixture("auvent-loads"))
        for key, expected in {"G_kN_m": 17.28, "Q_kN_m": 3.96,
                              "mG_kNm_m": 19.224, "mQ_kNm_m": 7.128,
                              "qEd_kN_m": 29.268, "mtEd_kNm_m": 36.6444,
                              "M_support_kNm": -39.024,
                              "M_midspan_kNm": 19.512, "V_support_kN": 58.536}.items():
            self.assertAlmostEqual(r[key], expected, places=9)
        ts = r["T_diagram"]
        self.assertAlmostEqual(ts[0]["T_kNm"], 73.2888)
        self.assertAlmostEqual(ts[10]["T_kNm"], 0)
        self.assertAlmostEqual(ts[-1]["T_kNm"], -73.2888)
        self.assertEqual(r["lever_arms_m"], [1.98, 1.38, 0, 1.8])

    def test_auvent_core_and_real_axis_warning(self):
        r = design(fixture("auvent-design"))
        self.assertAlmostEqual(r["geometry"]["Ak_m2"], .1701)
        self.assertAlmostEqual(r["geometry"]["uk_m"], 1.8)
        self.assertAlmostEqual(r["TRdmax_kNm"], 137.781)
        self.assertAlmostEqual(r["global_concrete_ratio"], .5936887803554469)
        self.assertAlmostEqual(r["AslT_total_cm2"], 8.918742857142858)
        self.assertAlmostEqual(r["AswT_s_per_wall_cm2_m"], 4.9548571428571435)
        self.assertAlmostEqual(r["ties"][0]["required_cm2_m_per_wall"], 6.105564835164836)
        self.assertEqual(r["smax_cm"], 27)
        self.assertTrue(r["ties"][0]["strength_ok"])
        self.assertFalse(r["complete_design_verified"])
        self.assertTrue(any("0.048" in w for w in r["warnings"]))

    def test_bridge_box_core_and_per_wall(self):
        r = design(fixture("bridge-box-design"))
        self.assertAlmostEqual(r["geometry"]["Ak_m2"], 3.0525)
        self.assertAlmostEqual(r["geometry"]["uk_m"], 9.05)
        self.assertAlmostEqual(r["TRdmax_kNm"], 8058.6)
        self.assertAlmostEqual(r["global_concrete_ratio"], .6392411695441998)
        self.assertAlmostEqual(r["AslT_total_cm2"], 9.887551187551185)
        self.assertAlmostEqual(r["walls"]["left"]["concrete_ratio"], .6332434362737392)
        self.assertLess(r["walls"]["right"]["concrete_ratio"], r["walls"]["left"]["concrete_ratio"])
        self.assertAlmostEqual(r["walls"]["top"]["AswV_s_cm2_m"], 0)
        self.assertAlmostEqual(r["walls"]["left"]["required_cm2_m"], 20.65532487032487)
        self.assertAlmostEqual(r["walls"]["bottom"]["minimum_cm2_m"], 2.6290682760247974)
        self.assertTrue(all(t["strength_ok"] and t["spacing_ok"] for t in r["ties"]))
        self.assertEqual(r["smax_cm"], 75)

    def test_course_rounded_values_not_forced(self):
        r = design(fixture("auvent-design"))
        # Book rounds during each step. Differences are below 1%, not zero.
        self.assertLess(abs(r["AslT_total_cm2"] / 8.88 - 1), .01)
        self.assertLess(abs(r["AswT_s_per_wall_cm2_m"] / (100 / 20.27) - 1), .01)

    def test_low_torsion_uses_tension_strength(self):
        a = fixture("auvent-design")
        a["actions"]["T_kNm"] = 1
        r = design(a)
        trdc = r["low_torsion_screen"]["TRdc_kNm"]
        expected = 2 * .1701 * .09 * (.7 * .3 * 25 ** (2 / 3) / 1.5) * 1000
        self.assertAlmostEqual(trdc, expected)
        self.assertLess(trdc, 50)  # wrong fcd gives about 510 kNm
        self.assertTrue(r["low_torsion_screen"]["minimum_only_possible"])

    def test_zero_torsion_does_not_remove_minimum_ties(self):
        a = fixture("auvent-design")
        a["actions"].update(T_kNm=0, V_kN=0, M_kNm=0)
        r = design(a)
        self.assertEqual(r["AslT_total_cm2"], 0)
        self.assertGreater(r["walls"]["left"]["required_cm2_m"], 0)
        self.assertIsNone(r["shear_evidence"])

    def test_sign_reversal_preserves_design_magnitudes(self):
        a = fixture("bridge-box-design")
        r = design(a)
        a["actions"]["T_kNm"] *= -1
        a["actions"]["V_kN"] *= -1
        s = design(a)
        self.assertEqual(s["AslT_total_cm2"], r["AslT_total_cm2"])
        self.assertEqual(s["global_concrete_ratio"], r["global_concrete_ratio"])

    def test_torsion_sign_swaps_critical_box_web(self):
        a = fixture("bridge-box-design")
        r = design(a)
        a["actions"]["T_kNm"] *= -1
        s = design(a)
        self.assertEqual(s["walls"]["right"]["concrete_ratio"], r["walls"]["left"]["concrete_ratio"])
        self.assertEqual(s["walls"]["left"]["concrete_ratio"], r["walls"]["right"]["concrete_ratio"])

    def test_fail_concrete(self):
        a = fixture("auvent-design")
        a["actions"]["T_kNm"] = 200
        self.assertEqual(design(a)["status"], "FAIL_CONCRETE")

    def test_fail_tie_spacing(self):
        a = fixture("bridge-box-design")
        a["ties"][1]["spacing_cm"] = 80
        r = design(a)
        self.assertFalse(r["ties"][1]["spacing_ok"])
        self.assertEqual(r["status"], "FAIL_TIES")

    def test_one_outer_stirrup_branch_per_wall(self):
        a = fixture("auvent-design")
        a["ties"][0]["effective_branches_per_wall"] = 2
        with self.assertRaises(InputError):
            design(a)

    def test_wrong_cases_angle_materials_and_units_rejected(self):
        base = fixture("auvent-design")
        for field, value in [("case_id", "autre-cas"), ("cot_theta", 2),
                             ("fck_MPa", 30), ("d_m", .6),
                             ("fcd_MPa", 17), ("fywd_MPa", 400)]:
            a = copy.deepcopy(base)
            a["shear_result"][field] = value
            with self.subTest(field=field), self.assertRaises(InputError):
                design(a)
        a = copy.deepcopy(base)
        a["units"] = "mm-N-MPa"
        with self.assertRaises(InputError):
            design(a)

    def test_non_finite_bool_or_out_of_range_angle_rejected(self):
        for value in [float("nan"), float("inf"), True, .9, 2.6]:
            a = fixture("auvent-design")
            a["cot_theta"] = value
            with self.subTest(value=value), self.assertRaises(InputError):
                design(a)

    def test_impossible_geometry_and_actual_axis(self):
        a = fixture("auvent-design")["geometry"]
        a["tef_m"] = .07
        with self.assertRaises(InputError):
            section(a)
        b = fixture("bridge-box-design")["geometry"]
        b["t_top_m"] = 1
        with self.assertRaises(InputError):
            section(b)

    def test_recommended_wall_can_exceed_A_over_u(self):
        g = dict(kind="solid_rectangle", b_m=.2, h_m=.5, c_axis_m=.048,
                 tef_basis="ec2_recommended", tef_m=.096)
        r = section(g)
        self.assertAlmostEqual(r["Ak_m2"], .042016)
        g["tef_m"] = .2 * .5 / 1.4
        with self.assertRaises(InputError):
            section(g)

    def test_combined_ties_still_respect_global_shear_minimum(self):
        a = fixture("auvent-design")
        a["actions"]["T_kNm"] = 0
        a["shear_result"]["Asw_s_total_cm2_m"] = 0
        r = design(a)
        self.assertAlmostEqual(r["walls"]["left"]["minimum_V_cm2_m"], 1.44)
        self.assertAlmostEqual(r["walls"]["left"]["required_cm2_m"], 1.44)

    def test_no_shear_handoff_or_normal_force_rejected(self):
        a = fixture("auvent-design")
        a.pop("shear_result")
        with self.assertRaises(InputError):
            design(a)
        a = fixture("auvent-design")
        a["actions"]["N_kN"] = 10
        with self.assertRaises(InputError):
            design(a)

    def test_compatibility_never_auto_zeroes_torsion(self):
        a = fixture("auvent-design")
        a["torsion_type"] = "compatibility"
        r = design(a)
        self.assertGreater(r["AslT_total_cm2"], 0)
        self.assertTrue(any("redistribution globale" in p for p in r["pending_checks"]))
        a["compatibility_justification"] = {"reference": "modele-3D-v2", "redistributed_case_id": "wrong"}
        with self.assertRaises(InputError):
            design(a)

    def test_unknown_m_not_treated_as_zero(self):
        a = fixture("bridge-box-design")
        a["actions"]["M_kNm"] = None
        self.assertTrue(any("M non fourni" in p for p in design(a)["pending_checks"]))

    def test_single_and_double_torsion_restraints(self):
        self.assertEqual([p["T_kNm"] for p in uniform_torsion_diagram(4, 10, True, False, 3)], [40, 20, 0])
        self.assertEqual([p["T_kNm"] for p in uniform_torsion_diagram(4, 10, False, True, 3)], [0, -20, -40])
        self.assertEqual([p["T_kNm"] for p in uniform_torsion_diagram(4, 10, True, True, 3)], [20, 0, -20])
        with self.assertRaises(InputError):
            uniform_torsion_diagram(4, 10, False, False)

    def test_stiffness_split_and_balance_units(self):
        cells = [dict(Ak_m2=1, walls=[dict(length_m=1, thickness_m=.1)] * 4)] * 2
        r = split_torsion(100, cells)
        self.assertAlmostEqual(sum(c["T_kNm"] for c in r), 100)
        self.assertEqual(r[0]["T_kNm"], 50)
        # Exact hand calculation with reinforcement reserved for T alone.
        b = balanced_torsion(.2, 2, 10, 5, 400, 400)
        self.assertAlmostEqual(b["cot_theta_unbounded"], 1)
        self.assertAlmostEqual(b["T_balanced_kNm"], 80)
        self.assertTrue(b["angle_in_range"])
        self.assertAlmostEqual(bar_area_cm2(8), .5026548245743669)


if __name__ == "__main__":
    unittest.main(verbosity=2)

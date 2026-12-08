"""The report reuses actual section states without altering reinforcement."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'public/ec2-engine'))
from bridge import COL, column_design_trace


class ColumnReportTrace(unittest.TestCase):
    def cases(self):
        for name in ['ex_12_7_3_3', 'ex_12_7_3_6', 'ex_12_9_1_verification']:
            data = json.loads((ROOT / 'tests/ec2/fixtures/ec2-poteau-complet' / (name + '.json')).read_text())
            yield name, COL.run(data)

    def test_trace_preserves_solver_outputs(self):
        for name, original in self.cases():
            with self.subTest(name=name):
                result = column_design_trace(copy.deepcopy(original))
                for v in result['verification']['sections']:
                    self.assertIn('design_trace', v)
                    del v['design_trace']
                self.assertEqual(result, original)

    def test_required_and_actual_faces_satisfy_the_reported_equilibria(self):
        for name, result in self.cases():
            with self.subTest(name=name):
                column_design_trace(result)
                for v in result['verification']['sections']:
                    t = v['design_trace']
                    for key, area in [('required', t['As_face_req_cm2']), ('retained', t['As_face_real_cm2'])]:
                        state = t[key]
                        self.assertIsNotNone(state)
                        force = state['Fc_kN'] + .1 * area * (state['sigma_sc_MPa'] + state['sigma_s_MPa'])
                        moment = state['Fc_kN'] * (t['d_m'] - state['yc_m']) + .1 * area * state['sigma_sc_MPa'] * (t['d_m'] - t['dp_m'])
                        self.assertAlmostEqual(force, t['NEd_kN'], places=5)
                        self.assertAlmostEqual(moment, state['MA_kNm'], places=5)
                        self.assertAlmostEqual(moment - t['NEd_kN'] * (t['d_m'] - t['h_m'] / 2), state['MRd_kNm'], places=5)
                    if t['As_face_req_cm2'] > 1e-8:
                        self.assertAlmostEqual(t['required']['MRd_kNm'], t['MEd_kNm'], delta=1e-5)


if __name__ == '__main__':
    unittest.main()

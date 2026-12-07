"""Independent EC2/JRC checks: no duplicated implementation expectations."""
import copy
import json
import math
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'public/ec2-engine'))
from serviceability import crack_response, slenderness_control
from bridge import compute


class Serviceability(unittest.TestCase):
    def setUp(self):
        self.m=json.loads((ROOT/'tests/ec2/default-beam.json').read_text())
        self.m['detailing'].update(bar_selection='auto',montage_mode='auto')
        self.m['serviceability']=dict(cracking=True,deflection=True,psi2=.3,wmax_cm=.03,partitions=False)

    def test_jrc_worked_example_mid_span_p99(self):
        # JRC89037 p99: sigma=270 MPa, rho=2.28%, c=29 mm, HA12.
        # Published rounded sr=188.1 mm, eps=1.09e-3, wk=0.20 mm.
        sr,eps=crack_response(270,2.6,7,.0228,29,12)
        self.assertAlmostEqual(sr,188.1,delta=.1)
        self.assertAlmostEqual(eps,1.09e-3,delta=.01e-3)
        self.assertAlmostEqual(sr*eps,.20,delta=.005)

    def test_strain_lower_bound_prevents_negative_cracks(self):
        sr,eps=crack_response(20,4,15,.001,35,12)
        self.assertAlmostEqual(eps,.6*20/200000)
        self.assertGreater(sr*eps,0)

    def test_ec2_span_depth_two_branches_and_actual_steel(self):
        sec=dict(type='rect',bw_cm=25,h_cm=55)
        mat=dict(fck=25,fyk=500)
        a=slenderness_control(sec,mat,6,500,625,0,625,1,False)
        self.assertAlmostEqual(a['rho'],.005)
        self.assertAlmostEqual(a['base_ratio'],18.5)
        b=slenderness_control(sec,mat,6,500,1250,250,1500,1.3,False)
        expected=1.3*(11+1.5*5*.005/(.01-.002)+5/12*math.sqrt(.002/.005))
        self.assertAlmostEqual(b['base_ratio'],expected)
        self.assertGreater(b['steel_factor'],a['steel_factor'])
        self.assertEqual(b['branch'],'7.16b')

    def test_wide_flange_and_fragile_partitions_corrections(self):
        sec=dict(type='t',bw_cm=25,h_cm=55,beff_cm=100)
        a=slenderness_control(sec,dict(fck=25,fyk=500),10,500,1250,0,1600,1.3,True)
        self.assertEqual(a['flange_factor'],.8)
        self.assertEqual(a['partition_factor'],.7)

    def test_qp_moment_is_recomputed_not_scaled_from_elu(self):
        r=compute(self.m)
        c=r['serviceability']['cracking'][0]
        g=r['permanent_kN_m'][0];q=r['variable_kN_m'][0];L=r['effective_lengths_m'][0]
        self.assertAlmostEqual(c['Mqp_kNm'],(g+.3*q)*L**2/8)
        self.assertNotAlmostEqual(c['Mqp_kNm'],r['spans'][0]['MEd_kNm']*.3)
        self.assertGreater(c['wk_cm'],0)
        self.assertTrue(r['all_ok'])

    def test_higher_qp_load_increases_cracks_and_failed_check_is_not_green(self):
        lo=compute(self.m)['serviceability']['cracking'][0]['wk_cm']
        self.m['serviceability']['psi2']=1
        hi=compute(self.m)['serviceability']['cracking'][0]['wk_cm']
        self.assertGreater(hi,lo)
        self.m['serviceability']['wmax_cm']=.005
        r=compute(self.m)
        self.assertFalse(r['all_ok'])
        self.assertTrue(any(not c['ok'] and 'Fissuration' in c['name'] for c in r['checks']))

    def test_disabled_checks_and_legacy_model_do_not_gain_a_verdict(self):
        self.m['serviceability'].update(cracking=False,deflection=False)
        r=compute(self.m)
        self.assertEqual(r['serviceability']['cracking'],[])
        self.assertEqual(r['serviceability']['deflection'],[])
        del self.m['serviceability']
        self.assertNotIn('serviceability',compute(self.m))

    def test_continuous_beam_checks_both_tension_faces_with_real_cutoffs(self):
        self.m['section']['bw_cm']=40
        self.m['spans']*=2
        self.m['supports'].append(copy.deepcopy(self.m['supports'][0]))
        r=compute(self.m)
        cracks=r['serviceability']['cracking']
        self.assertEqual({c['span'] for c in cracks},{1,2})
        self.assertEqual({c['negative'] for c in cracks},{False,True})
        self.assertTrue(all(c['stations']>80 for c in cracks))
        self.assertTrue(all(math.isfinite(c['wk_cm']) for c in cracks))
        self.assertEqual([c['K'] for c in r['serviceability']['deflection']],[1.3,1.3])


if __name__=='__main__':unittest.main()

"""Independent wall/robustness regressions. No source arithmetic errors copied."""
import importlib.util
import math
import os
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[2]
os.environ['EC2_SKILLS_ROOT']=str(ROOT/'public/ec2-engine/skills')
def load(name,path):
    spec=importlib.util.spec_from_file_location(name,path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module);return module
W=load('voile_test',ROOT/'.agents/skills/ec2-voile/scripts/voile_ec2.py')
T=load('tie_test',ROOT/'.agents/skills/ec2-voile/scripts/chainage_ec2.py')
def model():
    return dict(kind='rc-wall',geometry=dict(length_m=4,thickness_m=.2,height_m=3,support='two',returnsConfirmed=False,openings=False,secondOrder='courbure',phi_ef=1.5),materials=dict(fck=25,fyk=500),loads=dict(NEd_kN=1500,MEd_in_kNm=150,MEd_out_kNm=10,VEd_kN=40),detailing=dict(cnom_mm=30,dg_mm=20,diameters_mm=[8,10,12,14,16,20,25],horizontalPhi_mm=8,linkPhi_mm=6))
class Walls(unittest.TestCase):
    def test_source_plain_example_corrected(self):
        l0,b=W.effective_length(3.8,3.5,'three')
        self.assertAlmostEqual(l0,3.36,delta=.005)
        r=W.plain_resistance(1,.15,l0,.02,30)
        self.assertAlmostEqual(r['NRd1_kN'],1760)
        self.assertAlmostEqual(r['NRd12_kN'],608,delta=2)
        self.assertAlmostEqual(1*.15**3/12,281.25e-6)
    def test_wall_force_conservation_real_capacity_and_spacing(self):
        m=model();r=W.run(m);s=r['reinforcement']
        self.assertAlmostEqual(sum(v['NEd_kN'] for v in r['strips']),1500)
        for v in r['strips']:
            self.assertAlmostEqual(v['M0Ed_kNm'],max(10*v['width_m']/4+v['NEd_kN']*.02,v['NEd_kN']*.02))
        self.assertGreaterEqual(s['As_total_cm2_m'],s['As_required_cm2_m']-1e-5)
        self.assertGreaterEqual(s['Ash_face_cm2_m'],max(.25*s['As_total_cm2_m'],.001*.2*1e4))
        self.assertLessEqual(s['spacing_cm'],40)
        for v in r['strips']:
            self.assertGreaterEqual(v['capacity']['MRd_kNm'],v['MEd_kNm']-1e-5)
            self.assertGreater(v['MEd_kNm'],v['M0Ed_kNm'])
            self.assertEqual(v['second_order']['c'],8)
            c=v['capacity'];face=s['As_face_cm2_m']*v['width_m']
            self.assertAlmostEqual(c['Fc_kN']+face*(c['sigma_sc_MPa']+c['sigma_s_MPa'])/10,v['NEd_kN'],places=6)
        self.assertFalse(r['scope_complete'])
    def test_rigidity_honours_creep_and_rejects_euler_failure(self):
        m=model();m['geometry']['secondOrder']='rigidite';r=W.run(m)
        for v in r['strips']:
            s=v['second_order'];self.assertTrue(s['NB_gt_NEd'])
            if s['rho']<.01:self.assertAlmostEqual(s['Kc'],s['k1']*s['k2']/2.5)
    def test_retained_steel_does_not_decrease_with_load(self):
        a=W.run(model())['reinforcement']['As_total_cm2_m'];m=model();m['loads']['NEd_kN']=3000
        b=W.run(m)['reinforcement']['As_total_cm2_m'];self.assertGreaterEqual(b,a)
    def test_tension_and_reversal(self):
        m=model();m['loads'].update(NEd_kN=-100,MEd_in_kNm=0,MEd_out_kNm=0)
        r=W.run(m);self.assertTrue(all(s['capacity'].get('steelOnly') for s in r['strips']))
        m=model();a=W.run(m);m['loads']['MEd_in_kNm']*=-1;b=W.run(m)
        self.assertAlmostEqual(a['reinforcement']['As_total_cm2_m'],b['reinforcement']['As_total_cm2_m'])
    def test_transverse_exception_is_not_assumed_for_large_bars(self):
        m=model();m['detailing']['diameters_mm']=[16]
        r=W.run(m);self.assertTrue(r['reinforcement']['linksRequired']);self.assertFalse(r['all_ok'])
        self.assertTrue(any('4 armatures transversales' in c['name'] for c in r['checks']))
        # Link diameter is physically outside the vertical bar, under cnom.
        self.assertEqual(r['reinforcement']['linkOffset_mm'],6)
        for strip in r['strips']:
            self.assertAlmostEqual(strip['dp_m'],(.030+.006+.016/2))
            self.assertAlmostEqual(strip['d_m']+strip['dp_m'],strip['thickness_m'])
            self.assertGreaterEqual(strip['capacity']['MRd_kNm'],strip['MEd_kNm']-1e-6)
    def test_portable_skill_rejects_nonphysical_details(self):
        m=model();m['detailing']['horizontalPhi_mm']=-8
        with self.assertRaises(ValueError):W.run(m)
        m=model();m['geometry']['support']='three';m['geometry']['returnsConfirmed']='false'
        with self.assertRaises(ValueError):W.run(m)
    def test_unsupported_and_impossible_never_pass(self):
        m=model();m['geometry']['openings']=True
        with self.assertRaises(ValueError):W.run(m)
        m=model();m['loads']['NEd_kN']=1e5
        with self.assertRaises(ValueError):W.run(m)
        m=model();m['loads']['VEd_kN']=10000;r=W.run(m)
        self.assertFalse(r['all_ok']);self.assertFalse(r['checks'][1]['ok'])
class Ties(unittest.TestCase):
    def base(self):
        return dict(role='CH',geometry=dict(length_m=4,b_m=.2,h_m=.2,influence_m=1,continuityConfirmed=True),materials=dict(fck=25,fyk=500),loads=dict(NEd_kN=0),detailing=dict(cnom_mm=30,dg_mm=20,diameters_mm=[8,10,12,14,16,20],linkPhi_mm=6))
    def test_ch_minimum_and_tension(self):
        m=self.base();r=T.run(m)
        self.assertAlmostEqual(r['reinforcement']['As_constructive_cm2'],1.2)
        self.assertGreaterEqual(r['reinforcement']['As_real_cm2'],1.2)
        m['loads']['NEd_kN']=100;r=T.run(m)
        self.assertAlmostEqual(r['reinforcement']['As_calculated_cm2'],2.3)
        self.assertGreaterEqual(r['reinforcement']['As_real_cm2'],2.3)
    def test_vertical_robustness_requires_force(self):
        m=self.base();m['role']='structural'
        with self.assertRaises(ValueError):T.run(m)
    def test_minimum_per_metre_and_continuity(self):
        m=self.base();m['role']='AV';m['geometry']['influence_m']=.5;m['geometry']['continuityConfirmed']=False
        r=T.run(m);self.assertAlmostEqual(r['reinforcement']['As_constructive_cm2'],.24);self.assertFalse(r['all_ok'])
if __name__=='__main__':unittest.main()

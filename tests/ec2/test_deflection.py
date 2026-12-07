"""Numerical references independent of the nonlinear beam implementation."""
import copy
import json
import math
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'public/ec2-engine'))
from beam_deflection import integrate_curvatures, response, solve_case, section_states, beam_deflections
from beam_reinforcement import summarize
from bridge import compute

class Deflection(unittest.TestCase):
    def elastic_case(self,n=1,fixed=False):
        # Constant EI benchmark: both states deliberately equal, infinite Mcr.
        L=[5.]*n;E=30000.;I=2e9;xs=[5*j/400 for j in range(401)]
        s=dict(I1_mm4=I,I2_mm4=I,E_MPa=E,alpha_e=200000/E,
               S1_mm3=0,S2_mm3=0,Mcr_kNm=1e10,x1_mm=250,x2_mm=250,steel_extreme_mm=200)
        prop=[dict(xs=xs,short=[{False:s,True:s} for _ in xs],long=[{False:s,True:s} for _ in xs]) for _ in L]
        m=dict(supports=[dict(condition='fixed' if fixed else 'simple') for _ in range(n+1)],materials=dict(fck=25,fyk=500))
        return L,prop,m,E*1e6*I*1e-12

    def test_exact_uniform_elastic_simply_supported_and_fixed(self):
        for fixed,factor in [(False,5/384),(True,1/384)]:
            L,p,m,EI=self.elastic_case(fixed=fixed)
            r=solve_case(L,[10],p,m,0,0,1)
            self.assertTrue(r['converged'])
            actual=max(r['records'][0]['v']);exact=factor*10000*5**4/EI
            self.assertAlmostEqual(actual/exact,1,delta=3e-5)
            self.assertAlmostEqual(r['records'][0]['v'][0],0)
            self.assertAlmostEqual(r['records'][0]['v'][-1],0,delta=1e-12)
            if fixed:
                self.assertAlmostEqual(r['moments'][0],-10*25/12,delta=.001)
                self.assertLess(abs(r['records'][0]['angles'][0]),2e-8)

    def test_two_span_exact_support_moment_and_rotation_continuity(self):
        L,p,m,EI=self.elastic_case(n=2)
        r=solve_case(L,[10,10],p,m,0,0,1)
        self.assertTrue(r['converged'])
        self.assertAlmostEqual(r['moments'][1],-10*25/8,delta=.001)
        self.assertAlmostEqual(r['records'][0]['angles'][-1],r['records'][1]['angles'][0],delta=2e-8)
        self.assertAlmostEqual(r['records'][0]['v'][100],r['records'][1]['v'][-101],delta=1e-7)

    def test_free_uniform_shrinkage_curvature_exact_shape(self):
        xs=[j/10 for j in range(51)]
        v,a=integrate_curvatures(xs,[.001]*51)
        self.assertAlmostEqual(max(v),.001*25/8)
        self.assertAlmostEqual(a[0],.001*5/2)

    def test_interpolation_limits_and_signs(self):
        s=dict(I1_mm4=4e9,I2_mm4=1e9,E_MPa=10000,alpha_e=20,S1_mm3=1e6,S2_mm3=2e6)
        a=response(20,s,30,.5,0);b=response(60,s,30,.5,0)
        self.assertEqual(a[1],0)
        self.assertAlmostEqual(b[1],.875)
        self.assertAlmostEqual(response(-60,s,30,.5,0)[0],-b[0])
        self.assertGreater(response(60,s,30,.5,300e-6)[0],b[0])

    def model(self):
        m=json.loads((ROOT/'tests/ec2/default-beam.json').read_text())
        m['detailing'].update(bar_selection='auto',montage_mode='auto')
        m['serviceability']=dict(cracking=True,deflection=True,curvature=True,psi2=.3,wmax_cm=.03,creep_phi=2,shrinkage_micro=300)
        return m

    def test_actual_qp_final_deflection_and_total_limit(self):
        m=self.model();r=compute(m);c=r['serviceability']['curvature'][0]
        self.assertTrue(c['verified']);self.assertTrue(c['ok'])
        self.assertGreater(c['final_cm'],c['instantaneous_cm'])
        self.assertAlmostEqual(c['limit_cm'],r['effective_lengths_m'][0]/250*100)
        m['serviceability']['limit_total']=2000
        c=compute(m)['serviceability']['curvature'][0]
        self.assertFalse(c['ok'])
        m['serviceability'].update(creep_phi=0,shrinkage_micro=0)
        no_creep=compute(m)['serviceability']['curvature'][0]
        self.assertLess(no_creep['final_cm'],c['final_cm'])

    def test_continuous_nonlinear_rotation_compatibility_and_failures(self):
        m=self.model();m['section']['bw_cm']=40
        m['spans']*=2;m['supports'].append(copy.deepcopy(m['supports'][0]))
        r=compute(m);curves=r['serviceability']['curvature']
        self.assertEqual(len(curves),2)
        for c in curves:
            self.assertTrue(c['verified'],c.get('reason'))
            self.assertLess(c['residual_rad'],2e-8)
            self.assertLess(c['support_moments_kNm'][1],0)
            self.assertTrue(all(math.isfinite(v['final_cm']) for v in c['curve']))

    def test_cracked_solution_mesh_refinement(self):
        m=self.model();r=compute(m)
        def layouts(i,x):
            return [summarize([b for g in r['bars'][i][key]['groups'] if g['start_m']-1e-8<=x<=g['end_m']+1e-8 for b in g['bars']]) for key in ['bottom','top']]
        fine=beam_deflections(m,r,m['serviceability'],layouts,intervals=320)[0]
        coarse=r['serviceability']['curvature'][0]
        self.assertLess(abs(fine['final_cm']/coarse['final_cm']-1),.01)

    def test_out_of_linear_creep_domain_has_no_green_verdict(self):
        L,p,m,EI=self.elastic_case()
        # A deliberately weak concrete, otherwise regular elastic geometry.
        m['materials']['fck']=.1
        r=solve_case(L,[10],p,m,2,0,.5)
        self.assertTrue(r['converged'])
        self.assertFalse(r['records'][0]['domain'])

    def test_invalid_material_parameters_are_rejected(self):
        m=self.model();m['serviceability']['creep_phi']=-1
        with self.assertRaisesRegex(ValueError,'Paramètres de flèche'):
            compute(m)

    def test_old_els_studies_do_not_silently_enable_curvature(self):
        m=self.model();del m['serviceability']['curvature']
        self.assertEqual(compute(m)['serviceability']['curvature'],[])

if __name__=='__main__':unittest.main()

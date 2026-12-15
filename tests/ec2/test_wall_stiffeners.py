"""Independent geometry/equilibrium checks for participating transverse walls."""
import copy
import importlib.util
import json
import math
import os
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
SKILL = ROOT / '.agents/skills/ec2-voile'
os.environ['EC2_SKILLS_ROOT'] = str(ROOT / 'public/ec2-engine/skills')
def load(name, filename):
    spec = importlib.util.spec_from_file_location(name, SKILL / 'scripts' / filename)
    module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    return module
S = load('stiffening_test', 'stiffeners.py')
W = load('stiffened_wall_test', 'voile_ec2.py')

def model():
    m = json.loads((SKILL/'examples/voile-plein.json').read_text())
    m['geometry'].update(stiffenerLoadsConfirmed=True, stiffenerMomentReference='section')
    return m
def rib(x=0, length=.8, thickness=.2, side='both', height=3):
    return dict(position_m=x, length_m=length, thickness_m=thickness, height_m=height,
                side=side, openings=False, connectionConfirmed=True, restraintConfirmed=True)

class Stiffeners(unittest.TestCase):
    def test_adets_T_geometry_independent_huyghens_correction(self):
        g=model()['geometry'];g.update(length_m=3.65,thickness_m=.15,height_m=3.8,
            stiffeners=[rib(0,.5,.15,height=3.8)])
        q=S.section(g)
        self.assertAlmostEqual(q['area_m2'],.6)
        self.assertAlmostEqual(q['gx_m'],1.671875)
        self.assertAlmostEqual(q['gy_m'],0)
        # The printed 1.525 m distance of the transverse part is inconsistent with G.
        self.assertAlmostEqual(q['Iyy_m4'],.754650390625)
        self.assertAlmostEqual(q['Ixy_m4'],0)
        self.assertFalse(q['stiffeners'][0]['eligible'])  # .50 < 3.80/5

    def test_asymmetric_section_conserves_signed_N_and_both_moments(self):
        m=model();m['geometry']['stiffeners']=[rib(side='A')]
        m['loads'].update(NEd_kN=1700,MEd_in_kNm=-300,MEd_out_kNm=50)
        q, strips, _=S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)
        self.assertLess(q['Ixy_m4'],0)
        for field, expected in [('NEd_kN',1700),('section_M_in_kNm',-300),('section_M_out_kNm',50)]:
            self.assertAlmostEqual(sum(s[field] for s in strips),expected,places=8)

    def test_reference_transport_preserves_the_supplied_actions(self):
        m=model();m['geometry'].update(stiffeners=[rib(side='B')],stiffenerMomentReference='wall')
        q, strips, _=S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)
        expected_in=150+1500*(2-q['gx_m']); expected_out=10-1500*q['gy_m']
        self.assertAlmostEqual(sum(s['section_M_in_kNm'] for s in strips),expected_in,places=8)
        self.assertAlmostEqual(sum(s['section_M_out_kNm'] for s in strips),expected_out,places=8)

    def test_multiple_returns_use_clear_panel_width_without_double_counting(self):
        m=model();m['geometry']['stiffeners']=[rib(),rib(3.8)]
        q, _, l0=S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)
        self.assertAlmostEqual(q['area_m2'],1.04)
        self.assertAlmostEqual(q['gx_m'],2)
        self.assertAlmostEqual(l0,3/(1+(3/3.6)**2))
        self.assertEqual(len(q['panels']),1)
        self.assertEqual(q['panels'][0]['support'],'four')
        m['geometry']['stiffeners'][0]['restraintConfirmed']=False
        _, _, weaker=S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)
        self.assertGreater(weaker,l0)
        m['geometry']['support']='cantilever'
        q, _, l0=S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)
        self.assertEqual(l0,6)
        self.assertFalse(any(r['restraint_used'] for r in q['stiffeners']))

    def test_invalid_geometry_and_missing_justifications_never_gain_capacity(self):
        base=model()['geometry'];base['stiffeners']=[rib()]
        edits=[{'height_m':2.5},{'openings':True},{'connectionConfirmed':False},
               {'connectionConfirmed':'false'},{'position_m':4},{'length_m':.1},
               {'length_m':float('nan')},{'thickness_m':float('inf')}]
        for edit in edits:
            g=copy.deepcopy(base);g['stiffeners'][0].update(edit)
            with self.subTest(edit=edit),self.assertRaises(ValueError):S.section(g)
        g=copy.deepcopy(base);g['stiffeners'].append(rib(.1))
        with self.assertRaises(ValueError):S.section(g)
        g=copy.deepcopy(base);g['stiffenerLoadsConfirmed']=False
        with self.assertRaises(ValueError):S.section(g)
        # Do not enlarge the permitted strip width when the compressed edge is tiny.
        m=model();m['geometry']['stiffeners']=[rib()]
        q=S.section(m['geometry']);a=100/q['Iyy_m4']
        m['loads'].update(NEd_kN=-q['area_m2']*a*(4-q['gx_m'])+1e-7,MEd_in_kNm=100,MEd_out_kNm=0)
        with self.assertRaisesRegex(ValueError,'trop étroite'):
            S.strips(m['geometry'],m['loads'],W.effective_length,W.plain_resistance,25)

    def test_local_resistances_cover_parts_with_different_thicknesses(self):
        m=model();m['geometry']['stiffeners']=[rib(),rib(3.7,thickness=.3,side='A')]
        r=W.run(m);s=r['reinforcement']
        self.assertEqual(s['thickness_min_m'],.2)
        self.assertEqual(s['thickness_max_m'],.3)
        self.assertGreaterEqual(s['As_total_cm2_m'],s['As_required_cm2_m']-1e-8)
        self.assertEqual({v['thickness_m'] for v in r['strips']},{.2,.3})
        for v in r['strips']:
            self.assertAlmostEqual(v['d_m'],v['thickness_m']-(30+s['phi_mm']/2)/1000)
            self.assertGreaterEqual(v['capacity']['MRd_kNm'],v['MEd_kNm']-1e-5)
        self.assertFalse(r['scope_complete'])
        self.assertTrue(any('Jonctions' in c['name'] and not c['ok'] for c in r['checks']))

    def test_no_stiffener_keeps_existing_results(self):
        m=model();a=W.run(m);m['geometry']['stiffeners']=[];b=W.run(m)
        self.assertEqual(a,b)

if __name__=='__main__':unittest.main()

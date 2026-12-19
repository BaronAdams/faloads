"""Independent equilibria, source arithmetic and integration contract for retaining walls."""
import copy
import json
import math
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'public/ec2-engine'))
from retaining_design import GEO, RC, run
from beam_sections import flexure, materials


def example():
    return json.loads((ROOT/'tools/fixtures/retaining-example.json').read_text())['data']


class RetainingReferences(unittest.TestCase):
    def test_rankine_limit_and_cantilever(self):
        ka = GEO.coulomb(30, 0)['horizontal']
        self.assertAlmostEqual(ka, 1/3, places=12)
        self.assertAlmostEqual(ka*18*3**2/2, 27)
        self.assertAlmostEqual(ka*18*3**3/6, 27)
        self.assertAlmostEqual(ka*10*3, 10)
        self.assertAlmostEqual(ka*10*3**2/2, 15)
        for phi,beta,delta in [(30,30,0),(30,-1,0),(30,0,31)]:
            with self.assertRaises(ValueError): GEO.coulomb(phi,beta,delta)

    def test_cerema_tables_38_39_unrounded(self):
        # Cerema p.89, torseur ELU1 about centre of a 3.2 m footing.
        r=GEO.verify_resultant(384.6,59,-36,3.2,897.6,10,30)
        self.assertAlmostEqual(r['e'],-36/384.6)
        self.assertAlmostEqual(r['effective']/3.2,.9414976599063962)
        self.assertAlmostEqual(r['resistance'],1931.6303989304814)
        self.assertTrue(all(c['ok'] for c in r['checks']))
        # Same position under ELS, but different partial bearing coefficient.
        els=GEO.verify_resultant(284.9,43.7,-26.7,3.2,897.6,10,30,False)
        self.assertEqual(els['checks'][1]['value'],.5)
        self.assertAlmostEqual(els['resistance'],els['effective']*897.6/2.3)

    def test_wall_specific_resistance_factors(self):
        r=GEO.verify_resultant(330.3,59,-28.6,3.2,897.6,10,30)
        self.assertAlmostEqual(r['sliding'],192.625044221899,places=6)
        other=GEO.verify_resultant(330.3,59,-28.6,3.2,897.6,10,30,model=1.7)
        self.assertAlmostEqual(other['resistance']*1.7,r['resistance'])
        # ADETS Table 5.8 p.33 accepts a small overrun in prose. We fail it.
        self.assertFalse(GEO.check('ADETS C1',149.85,144.69)['ok'])
        # ELS middle half requirement, not the misprinted ELU 1/15.
        els=GEO.verify_resultant(100,0,100,3.2,1000,0,30,False)
        self.assertFalse(els['checks'][1]['ok'])

    def test_adets_triangular_and_uniform_pressure_arithmetic(self):
        H=4.65
        self.assertAlmostEqual(32.09*H/2,74.60925)
        self.assertAlmostEqual(32.09*H**2/6,115.6443375)
        self.assertAlmostEqual(.345*10*H,16.0425)
        self.assertAlmostEqual(.345*10*H**2/2,37.2988125)
        self.assertAlmostEqual(.345*15*H**2/2,55.94821875)

    def test_contact_force_and_moment_full_partial_both_sides(self):
        B,V=4,300
        for eccentricity in [0,.2,-.2,.9,-.9]:
            row=GEO.contact(V,V*eccentricity,B)
            count=12000; dx=B/count
            pressures=[(GEO.reaction(row,B,(i+.5)*dx),(i+.5)*dx) for i in range(count)]
            self.assertGreaterEqual(min(q for q,x in pressures),0)
            self.assertAlmostEqual(sum(q*dx for q,x in pressures),V,places=5)
            self.assertAlmostEqual(sum(q*dx*(B/2-x) for q,x in pressures),V*eccentricity,places=4)

    def test_menard_units_shape_and_homogeneity(self):
        r=GEO.menard(2,40,100,10,12,10,.5)
        sc=.5*90*1.5*2/(9*12)
        sd=2*90*.6*(2.65*2/.6)**.5/(9*10)
        self.assertAlmostEqual(r['total'],sc+sd)
        self.assertAlmostEqual(GEO.menard(2,40,100,10,24,20,.5)['total'],r['total']/2)


class RetainingIntegration(unittest.TestCase):
    def test_all_four_models_and_same_flexure_solver(self):
        for typ in ['t','l','gravity','counterfort']:
            with self.subTest(typ=typ):
                m=example(); m['geometry']['type']=typ
                if typ=='l': m['geometry'].update(toe=0,heel=3.1)
                if typ=='gravity': m['geometry'].update(stem=1.3,top=.5,toe=.5,heel=.8)
                r=run(m)
                self.assertTrue(r['geo']['ok'],[c for c in r['checks'] if not c['ok']])
                self.assertGreaterEqual(len(r['reinforcement']['sections']),5)
                self.assertFalse(r['scope_complete'])
                for section in r['reinforcement']['sections']:
                    t=section['trace']; h=section['thickness']*1000; bw=section['width']*1000
                    ref=flexure(dict(type='rect',bw_cm=bw/10,h_cm=h/10),materials(dict(m['materials'],crack_control=True,exposure='XC2')),section['M'],section['Ms'],t['d_mm'],t['dp_mm'])
                    self.assertEqual(t,ref)
                    for key in ['main','opposite','secondary']:
                        bars=section[key]
                        self.assertLessEqual(bars['spacing'],min(250,2*h))
                        if section['width']!=1:
                            self.assertAlmostEqual((bars['count']-1)*bars['spacing']+m['detailing']['phi']+2*m['detailing']['cover'],bw)
                if typ=='counterfort':
                    horizontal=next(v for v in r['reinforcement']['sections'] if 'horizontale' in v['label'])
                    self.assertEqual(horizontal['main']['area_mm2'],horizontal['opposite']['area_mm2'])
                self.assertEqual(r['all_ok'],all(c['ok'] for c in r['checks']))

    def test_plot_pins_reserve_actual_depth_before_flexure(self):
        # The drawing specifies pins even where ordinary maintenance could be
        # omitted. Their diameter must not be added after capacity calculation.
        m=example();r=run(m)
        for section in r['reinforcement']['sections']:
            self.assertTrue(section['links']['required'])
            reserve=section['links']['phi_mm']
            self.assertEqual(section['links']['offset_mm'],reserve)
            dp=m['detailing']['cover']+reserve+m['detailing']['phi']/2
            self.assertAlmostEqual(section['trace']['dp_mm'],dp)
            self.assertLessEqual(section['trace']['d_mm'],section['thickness']*1000-dp)

    def test_separate_wall_footing_covers_reach_the_section_solver(self):
        m=example();m['detailing'].update(coverStem=45,coverBase=75)
        r=run(m)
        for section in r['reinforcement']['sections']:
            nominal=45 if section['label'].startswith('Voile') else 75
            dp=nominal+section['links']['phi_mm']+m['detailing']['phi']/2
            self.assertAlmostEqual(section['trace']['dp_mm'],dp)
            self.assertLessEqual(section['trace']['d_mm'],section['thickness']*1000-dp)

    def test_ba_suspended_for_missing_reference_water_or_resistance(self):
        for changes in [dict(soilReference=''),dict(stabilityReference=''),dict(displacementReference=''),dict(water=True),dict(net=1),dict(settlement=False,settlementReference='')]:
            m=example();m['soil'].update(changes);r=run(m)
            self.assertFalse(r['geo']['ok'])
            self.assertEqual(r['reinforcement']['sections'],[])
            self.assertFalse(r['all_ok'])

    def test_correlated_factors_and_variable_absence(self):
        m=example();r=run(m); geo=r['geo']
        self.assertEqual(len(geo['rows']),18)
        self.assertTrue(any(row['factors'][-1]==0 for row in geo['rows'] if row['ultimate']))
        for row in geo['rows']:
            for value in ['V','H','M']:
                self.assertAlmostEqual(row[value],sum(a[value]*factor for a,factor in zip(geo['actions'],row['factors'])))
        self.assertEqual(geo['rows'][-1]['factors'],[1,1,1,m['loads']['psi2']])

    def test_slope_load_and_original_example(self):
        m=example();r=run(m)
        self.assertAlmostEqual(r['reinforcement']['sections'][0]['M'],68.74804513760982)
        self.assertAlmostEqual(r['geo']['settlement']['total'],3.6745607113306815)
        flat=copy.deepcopy(m);flat['soil']['slope']=0
        self.assertGreater(GEO.run(m)['earth']['horizontal'],GEO.run(flat)['earth']['horizontal'])
        less=copy.deepcopy(m);less['loads']['variable']=0
        self.assertLess(run(less)['reinforcement']['sections'][0]['M'],r['reinforcement']['sections'][0]['M'])

    def test_force_schedule_matches_every_group_and_combination(self):
        for typ in ['t','l','gravity','counterfort']:
            m=example();m['geometry']['type']=typ
            if typ=='l':m['geometry'].update(toe=0,heel=3.1)
            if typ=='gravity':m['geometry'].update(stem=1.3,top=.5,toe=.5,heel=.8,depth=.8)
            geo=GEO.run(m)
            self.assertEqual(len({a['id'] for a in geo['forces']}),len(geo['forces']))
            for group,action in enumerate(geo['actions']):
                for component in ['V','H','M']:
                    self.assertAlmostEqual(sum(a[component] for a in geo['forces'] if a['group']==group),action[component])
            for row in geo['rows']:
                self.assertAlmostEqual(sum(a['V']*row['factors'][a['group']] for a in geo['forces']),row['V'])
                self.assertAlmostEqual(sum((a['V']*(geo['width']/2-a['x'])+a['H']*a['z'])*row['factors'][a['group']] for a in geo['forces']),row['M'])

    def test_key_need_assesses_all_ultimate_combinations_without_passive_credit(self):
        m=example();geo=GEO.run(m);key=geo['key']
        self.assertTrue(key['sliding_ok']);self.assertFalse(key['needed']);self.assertEqual(key['additional'],0)
        m['soil']['delta']=5;geo=GEO.run(m);key=geo['key']
        self.assertTrue(key['needed']);self.assertFalse(key['sliding_ok']);self.assertFalse(geo['ok'])
        self.assertAlmostEqual(key['additional'],max(max(0,abs(row['H'])-row['sliding']) for row in geo['rows'] if row['ultimate']))
        self.assertEqual(run(m)['reinforcement']['sections'],[])

    def test_rejected_geometry(self):
        for changes in [dict(type='l',toe=.2),dict(type='counterfort',rib=3),dict(top=1),dict(depth=.1)]:
            m=example();m['geometry'].update(changes)
            with self.assertRaises(ValueError):run(m)

    def test_no_anchorage_is_falsely_certified(self):
        r=run(example())
        for section in r['reinforcement']['sections']:
            self.assertGreaterEqual(section['anchorage'],10*section['main']['phi'])
            self.assertFalse(any('Ancrage' in c['name'] for c in section['checks']))
        self.assertTrue(any('nœuds' in v for v in r['limits']))

if __name__=='__main__':unittest.main()

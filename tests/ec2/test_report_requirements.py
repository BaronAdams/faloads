import json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'public/ec2-engine'))
from bridge import compute
from beam_sections import materials
from beam_anchorage import end_anchorage

class ReportRequirements(unittest.TestCase):
    def model(self):
        m=json.loads((ROOT/'tests/ec2/default-beam.json').read_text());m['detailing'].update(bar_selection='auto',montage_mode='auto');return m
    def test_durability_is_never_invented_and_insufficient_cover_is_not_green(self):
        m=self.model();r=compute(m);self.assertFalse(r['cover']['verified'])
        m['documentation']={'cminDur_mm':45};r=compute(m)
        self.assertEqual(r['cover']['required_mm'],55);self.assertFalse(r['all_ok'])
    def test_permanent_inventory_and_service_families_use_their_own_factors(self):
        m=self.model();m['spans'][0]['g_breakdown']={'slabs':5,'finishes':1,'partitions':2,'other':.5}
        m['serviceability']={'cracking':False,'deflection':False,'psi1':.6,'psi2':.3,'wmax_cm':.03,'partitions':False}
        r=compute(m);self.assertAlmostEqual(r['permanent_kN_m'][0],8.5+r['self_weight_kN_m'])
        for key,factor in [('characteristic',1),('frequent',.6),('quasipermanent',.3)]:
            c=r['service_families'][key][-1]
            self.assertAlmostEqual(c['q'][0],r['permanent_kN_m'][0]+factor*5)
            self.assertAlmostEqual(c['maxima'][0],c['q'][0]*r['effective_lengths_m'][0]**2/8)
    def test_an_explicit_fire_requirement_remains_unverified(self):
        m=self.model();m['documentation']={'fireRating':'R60'};r=compute(m)
        self.assertFalse(r['scope_complete']);self.assertFalse(r['all_ok'])
        self.assertTrue(any('R60' in c['name'] and not c['ok'] for c in r['checks']))
    def test_auto_anchor_uses_a_verified_bend_and_compression_stays_straight(self):
        mat=materials({'fck':25,'fyk':500,'steelClass':'B','diagram':'horizontal'})
        det={'phi_t_mm':8,'anchorage':{'left':'auto','right':'auto'}}
        bend=end_anchorage(mat,16,100,35,30,300,600,51,det,'left')
        self.assertTrue(bend['fits']);self.assertEqual(bend['shape'],'bend90');self.assertGreater(len(bend['points_mm']),20)
        compression=end_anchorage(mat,16,100,35,30,800,600,51,det,'left',compression=True)
        self.assertEqual(compression['shape'],'straight')

if __name__=='__main__':unittest.main()

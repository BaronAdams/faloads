import importlib.util,json
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
def load(name):
    s=importlib.util.spec_from_file_location(name,ROOT/f'scripts/{name}.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
class Reference(unittest.TestCase):
    def test_plain(self):
        w=load('voile_ec2');l,_=w.effective_length(3.8,3.5,'three');r=w.plain_resistance(1,.15,l,.02,30)
        self.assertAlmostEqual(r['NRd12_kN'],608,delta=2)
    def test_example(self):
        r=load('voile_ec2').run(json.loads((ROOT/'examples/voile-plein.json').read_text()))
        self.assertAlmostEqual(sum(s['NEd_kN'] for s in r['strips']),1500)
        self.assertTrue(all(s['capacity']['MRd_kNm']>=s['MEd_kNm']-1e-5 for s in r['strips']))
    def test_tie(self):
        r=load('chainage_ec2').run(json.loads((ROOT/'examples/chainage-CH.json').read_text()))
        self.assertGreaterEqual(r['reinforcement']['As_real_cm2'],1.2)
    def test_transverse_stiffeners(self):
        m=json.loads((ROOT/'examples/voile-raidisseurs.json').read_text())
        r=load('voile_ec2').run(m);q=r['geometry']['section']
        self.assertEqual(len(q['stiffeners']),3)
        self.assertAlmostEqual(sum(s['NEd_kN'] for s in r['strips']),m['loads']['NEd_kN'])
        self.assertAlmostEqual(sum(s['section_M_in_kNm'] for s in r['strips']),q['M_in_G_kNm'])
        self.assertAlmostEqual(sum(s['section_M_out_kNm'] for s in r['strips']),q['M_out_G_kNm'])
        self.assertFalse(r['scope_complete'])

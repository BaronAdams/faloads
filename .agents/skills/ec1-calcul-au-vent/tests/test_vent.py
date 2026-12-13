import importlib.util
from pathlib import Path
import unittest
p=Path(__file__).resolve().parents[1]/'scripts/vent_ec1.py'
s=importlib.util.spec_from_file_location('vent',p);v=importlib.util.module_from_spec(s);s.loader.exec_module(v)
class Vent(unittest.TestCase):
    def test_cours(self):
        self.assertAlmostEqual(v.peak(22,10,'IIIb','fr-2014')['qp_kPa'],.418412,places=5)
        self.assertAlmostEqual(v.peak(22,10,'IIIb','fr-2014',cdir=.7)['qp_kPa'],.205022,places=5)
    def test_units_and_clamp(self):
        self.assertAlmostEqual(v.peak(24,0)['qb_kPa'],.36)
        self.assertEqual(v.peak(24,0)['qp_kPa'],v.peak(24,2)['qp_kPa'])
    def test_scope(self):
        with self.assertRaises(ValueError):v.peak(24,201)
        with self.assertRaises(ValueError):v.peak(24,10,'IIIb','en')

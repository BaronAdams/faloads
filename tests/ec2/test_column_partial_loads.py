"""Independent equilibrium cases, including extrema between plotting stations."""
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'public/ec2-engine'))
from bridge import COL

class ColumnPartialLoads(unittest.TestCase):
    def profile(self,load,L,scheme='simple'):
        pl={'Mtop':0,'Mbot':0,'trans':[load]}
        return COL.moment_profile(pl,L,scheme)
    def test_partial_uniform_between_supports(self):
        z,m=self.profile({'type':'uniform','a':1,'b':3,'q':10},4)
        self.assertAlmostEqual(m[0],0);self.assertAlmostEqual(m[-1],0)
        self.assertAlmostEqual(max(m),15)
        self.assertAlmostEqual(m[z.index(1)],10)
    def test_partial_uniform_cantilever(self):
        z,m=self.profile({'type':'uniform','a':1,'b':3,'q':10},4,'console')
        self.assertAlmostEqual(m[0],40);self.assertEqual(m[-1],0)
        self.assertAlmostEqual(m[z.index(1)],20)
    def test_critical_station_is_exact_off_display_grid(self):
        a,b,q,L=1.13,3.17,7.5,5
        reaction=q*(b-a)*(L-(a+b)/2)/L
        critical=a+reaction/q
        z,m=self.profile({'type':'uniform','a':a,'b':b,'q':q},L)
        i=min(range(len(z)),key=lambda i:abs(z[i]-critical))
        self.assertAlmostEqual(z[i],critical)
        self.assertAlmostEqual(m[i],reaction*critical-q*(critical-a)**2/2)
        self.assertEqual(max(m),m[i])
    def test_point_load_peak_is_not_lost_between_samples(self):
        F,a,L=11,1.137,4
        z,m=self.profile({'type':'point','F':F,'z':a},L)
        self.assertAlmostEqual(max(m),F*a*(L-a)/L)
        self.assertIn(a,z)
    def test_legacy_full_uniform_keeps_exact_solution_and_signed_loads(self):
        for q in [-12,12]:
            z,m=self.profile({'type':'uniform','q':q},4)
            self.assertAlmostEqual(max(abs(v) for v in m),abs(q)*4**2/8)
    def test_invalid_interval_is_rejected_and_not_clipped(self):
        for a,b in [(2,1),(-1,2),(0,5),(2,2)]:
            with self.assertRaises(ValueError):
                COL.action_effect({'transverse':[{'type':'uniform','q_kN_m':10,'z_start_m':a,'z_end_m':b}]},4)

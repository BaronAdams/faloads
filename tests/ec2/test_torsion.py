import copy
import json
from pathlib import Path
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'public/ec2-engine'))
from beam_torsion import solve, at
from bridge import compute


def beam():
    m=json.loads((Path(__file__).parent/'default-beam.json').read_text())
    m['shear']['method']='standard'
    m['supports'][0]['torsionBlocked']=True
    m['torsion']=dict(enabled=True,nature='equilibrium',justification='',loads=[])
    return m


class TorsionTests(unittest.TestCase):
    def test_one_restraint_uniform(self):
        r=solve([4],[(0,4,10)],[],[0])
        self.assertAlmostEqual(at(r['elements'],0),40)
        self.assertAlmostEqual(at(r['elements'],4),0)
        self.assertAlmostEqual(r['reactions'][0]['reaction_kNm'],-40)
        self.assertAlmostEqual(r['equilibrium_residual_kNm'],0)

    def test_two_restraints_course_auvent(self):
        r=solve([4],[(0,4,36.6444)],[],[0,1])
        self.assertAlmostEqual(at(r['elements'],0),73.2888)
        self.assertAlmostEqual(at(r['elements'],2),0)
        self.assertAlmostEqual(at(r['elements'],4),-73.2888)

    def test_point_jump_and_intermediate_restraint(self):
        r=solve([2,2],[],[(1,20),(3,-10)],[0,1,2])
        self.assertAlmostEqual(at(r['elements'],1,'left'),10)
        self.assertAlmostEqual(at(r['elements'],1,'right'),-10)
        self.assertAlmostEqual(at(r['elements'],3,'left'),-5)
        self.assertAlmostEqual(at(r['elements'],3,'right'),5)
        self.assertAlmostEqual(r['equilibrium_residual_kNm'],0)

    def test_no_restraint_rejected(self):
        with self.assertRaisesRegex(ValueError,'bloquez'):
            solve([4],[(0,4,1)],[],[])

    def test_eccentric_external_load_and_centred_self_weight(self):
        m=beam();m['spans'][0]['eccentricity_m']=.15
        r=compute(m);L=r['effective_lengths_m'][0]
        expected=(1.35*m['spans'][0]['g_kN_m']+1.5*m['spans'][0]['q_kN_m'])*.15*L
        self.assertAlmostEqual(max(abs(s['peak']['T_kNm']) for s in r['torsion']['spans']),expected)
        self.assertFalse(r['scope_complete'])
        self.assertFalse(r['torsion']['detailing_complete'])
        self.assertTrue(r['torsion']['pending'])
        m['selfWeight']=not m['selfWeight'];other=compute(m)
        self.assertAlmostEqual(other['torsion']['spans'][0]['peak']['T_kNm'],r['torsion']['spans'][0]['peak']['T_kNm'])

    def test_point_torque_input_has_design_moment_not_second_factoring(self):
        m=beam();m['torsion']['loads']=[dict(id='t1',spanId=m['spans'][0]['id'],type='point',x_m=2,g=8,q=2)]
        r=compute(m);span=r['torsion']['spans'][0]
        self.assertAlmostEqual(abs(span['peak']['T_kNm']),1.35*8+1.5*2)
        c=span['critical'];t=r['torsion']['geometry'];fyd=r['materials']['fyd']
        self.assertAlmostEqual(span['AslT_cm2'],(1.35*8+1.5*2)*t['uk_m']/(2*t['Ak_m2']*fyd)*10)
        self.assertGreater(c['TRdmax_kNm'],0)
        self.assertNotIn('torsion et poinçonnement non calculés',' '.join(r['limits']))

    def test_different_case_patterns_are_not_cross_enveloped(self):
        m=beam();m['spans'][0]['eccentricity_m']=.1
        r=compute(m)
        for tc,bc in zip(r['torsion']['cases'],r['cases']):
            self.assertEqual(tc['pattern'],bc['pattern'])
        self.assertTrue(all(s['critical']['combination'] in [c['name'] for c in r['torsion']['cases']] for s in r['torsion']['spans']))

    def test_disabled_preserves_flexion_and_no_new_scope_limit(self):
        m=beam();m['torsion']['enabled']=False
        baseline=copy.deepcopy(m);baseline.pop('torsion')
        self.assertEqual(compute(m),compute(baseline))

    def test_missing_reference_or_bad_angle_rejected(self):
        m=beam();m['torsion']['nature']='compatibility'
        with self.assertRaisesRegex(ValueError,'référence'):
            compute(m)
        m=beam();m['shear']['method']='variable'
        with self.assertRaisesRegex(ValueError,'45'):
            compute(m)


if __name__=='__main__':
    unittest.main()

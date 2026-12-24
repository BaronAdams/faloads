"""Numerical acceptance checks from the supplied skills and independent statics."""
import copy
import hashlib
import json
import math
from pathlib import Path
import random
import sys
import unittest
ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'public/ec2-engine'))
from beam_sections import materials,flexure,shear,anchorage,area,design_section
from beam_reinforcement import choose_layout,mounting_layout,arrangement,physical_bars,mounting_diameter
from beam_anchorage import end_anchorage,stirrup_detail,mandrel_min
from beam_design import moments,reactions,peak,value,elastic_cases,plastic_case,demand_minimum_margin,run
from bridge import compute,load

class EC2(unittest.TestCase):
    def setUp(self):
        self.beam=json.loads((ROOT/'tests/ec2/default-beam.json').read_text())
        self.mat=materials(dict(fck=25,fyk=500,steelClass='B',diagram='horizontal'))
    def test_skill_engines_match_reviewed_pinned_snapshot(self):
        provenance=json.loads((ROOT/'public/ec2-engine/provenance.json').read_text())
        for file,digest in provenance['files'].items():
            self.assertEqual(hashlib.sha256((ROOT/'public/ec2-engine'/file).read_bytes()).hexdigest(),digest)
    def test_simply_supported_and_fixed_end_exact_solutions(self):
        q,L=20,6
        self.assertEqual(moments([L],[q]),[0,0])
        self.assertAlmostEqual(peak(q,L,0,0)[0],q*L*L/8)
        mm=moments([L],[q],'fixed','fixed')
        for v in mm:self.assertAlmostEqual(v,-q*L*L/12)
        self.assertAlmostEqual(peak(q,L,*mm)[0],q*L*L/24)
        mm=moments([L],[q],'fixed','simple')
        self.assertAlmostEqual(mm[0],-q*L*L/8)
        self.assertAlmostEqual(mm[1],0)
    def test_two_equal_spans_use_general_system_not_infinite_span_shortcut(self):
        mm=moments([6,6],[20,20]);self.assertAlmostEqual(mm[1],-90)
        self.assertNotAlmostEqual(mm[1],-20*36/12)
    def test_unequal_span_book_cases_and_patterns(self):
        L=[5,4]
        expected=[([15.735,15.735],-41.2885),([15.735,8.235],-34.6218),([8.235,15.735],-28.2677)]
        for q,M in expected:self.assertAlmostEqual(moments(L,q)[1],M,delta=.025)
        q=[15.735,8.235];mm=moments(L,q)
        self.assertAlmostEqual(peak(q[0],L[0],*mm[:2])[0],33.38,delta=.02)
    def test_random_beams_satisfy_vertical_and_moment_equilibrium(self):
        rng=random.Random(19)
        for n in range(1,9):
            L=[rng.uniform(2,10) for _ in range(n)];q=[rng.uniform(1,80) for _ in range(n)]
            for left,right in [('simple','simple'),('fixed','simple'),('fixed','fixed')]:
                M=moments(L,q,left,right);R=reactions(L,q,M)
                self.assertAlmostEqual(sum(R),sum(a*b for a,b in zip(L,q)),places=8)
                loads_m=sum(q[i]*L[i]*(sum(L[:i])+L[i]/2) for i in range(n))
                reaction_m=sum(R[i]*sum(L[:i]) for i in range(n+1))
                self.assertAlmostEqual(reaction_m-loads_m,M[0]-M[-1],places=7)
    def test_flexure_reference_and_mandatory_compression_steel(self):
        sec=dict(type='rect',bw_cm=18,h_cm=60)
        mat=materials(dict(fck=25,fyk=500,steelClass='A',diagram='horizontal',exposure='XD2',alpha_e=15))
        low=flexure(sec,mat,204.8,146.3,550,50)
        self.assertAlmostEqual(low['mu'],.2252,delta=.0005)
        self.assertAlmostEqual(low['As1_calc_mm2']/100,9.82,delta=.06)
        high=flexure(sec,mat,250,250/1.4,550,50)
        self.assertGreater(high['As2_calc_mm2'],0)
        self.assertAlmostEqual(high['As2_calc_mm2']/100,3.58,delta=.12)
        self.assertAlmostEqual(high['As1_calc_mm2']/100,11.93,delta=.12)
    def test_T_section_reference_bending_and_negative_moment_web(self):
        sec=dict(type='t',bw_cm=22,h_cm=85,beff_cm=266,hf_cm=15)
        r=flexure(sec,self.mat,777,550,800,50)
        self.assertAlmostEqual(r['MT_kNm'],4821.25,delta=.001) # exact fcd=25/1.5; book rounds to 16.7
        self.assertAlmostEqual(r['As1_calc_mm2']/100,22.70,delta=.1)
        negative=flexure(sec,self.mat,100,70,800,50,True)
        rect=flexure(dict(type='rect',bw_cm=22,h_cm=85),self.mat,100,70,800,50,True)
        self.assertAlmostEqual(negative['As1_req_mm2'],rect['As1_req_mm2'])
    def test_transverse_reference_variable_and_standard_methods(self):
        variable=shear(220,800,self.mat,269.47,222.62,1608,8,2)
        standard=shear(220,800,self.mat,269.47,222.62,1608,8,2,method='standard')
        self.assertAlmostEqual(variable['VRdc_kN'],89,delta=1)
        self.assertEqual(variable['cot_theta'],2.5)
        self.assertEqual(variable['spacing_mm'],350)
        self.assertEqual(standard['spacing_mm'],140)
        close=shear(350,1580,self.mat,1980.77,1551.47,4020,12,4)
        self.assertLessEqual(close['cot_theta'],1.668)
        self.assertTrue(close['all_ok'])
    def test_actual_layers_reduce_effective_depth_and_ELS_use_provided_bars(self):
        m=self.beam;sec=m['section'];det=m['detailing']
        low=design_section(sec,self.mat,det,100,70)
        high=design_section(sec,self.mat,det,260,185)
        self.assertGreaterEqual(high['tension']['count'],low['tension']['count'])
        self.assertLessEqual(high['d_mm'],high['actual_d_mm']+1e-8)
        self.assertLessEqual(high['d_mm'],low['d_mm'])
        self.assertGreater(high['service']['sigma_s_MPa'],0)
    def test_full_default_result_anchors_and_bar_lengths(self):
        r=compute(self.beam);self.assertTrue(r['all_ok'])
        bars=r['bars'][0]['bottom'];self.assertTrue(bars['left_end']['fits'])
        self.assertGreaterEqual(bars['margin_kNm'],-1e-5)
        self.assertAlmostEqual(bars['groups'][0]['length_m'],4.5+(bars['left_end']['lbd_mm']+bars['right_end']['lbd_mm'])/1000)
        self.assertEqual(sum(z['count'] for z in r['shear'][0]['zones']),r['shear'][0]['count'])
    def test_missing_construction_and_unsupported_internal_fixity_fail_explicitly(self):
        self.beam['analysis']['construction']='unspecified'
        with self.assertRaisesRegex(ValueError,'Précisez'):compute(self.beam)
        self.beam['analysis']['construction']='posed';self.beam['spans']*=2;self.beam['supports'].append(dict(width_m=.3,condition='simple'));self.beam['supports'][1]['condition']='fixed'
        with self.assertRaisesRegex(ValueError,'intermédiaires'):compute(self.beam)
    def test_overstressed_strut_is_not_validated_by_a_tighter_spacing(self):
        sh=shear(200,350,self.mat,2000,1900,400,8,2)
        self.assertFalse(sh['all_ok'])
        self.assertTrue(any(not c['ok'] and 'bielles' in c['name'] for c in sh['checks']))
    def test_T_longitudinal_shear_is_checked_and_joint_changes_demand(self):
        self.beam['section'].update(type='t',beff_cm=120,hf_cm=12)
        r=compute(self.beam);self.assertTrue(r['scope_complete']);self.assertEqual(len(r['flange']),1)
        f=r['flange'][0];self.assertGreater(f['vEd_MPa'],0)
        self.assertEqual(len(f['checks']),3)
        self.beam['analysis']['flange_joint']='rough';s=compute(self.beam)['flange'][0]
        self.assertAlmostEqual(s['threshold_MPa'],f['threshold_MPa']/2)
    def test_plastic_ductility_and_pattern_scope_do_not_silently_fall_back(self):
        self.beam['analysis'].update(method='plastic',patterned=False)
        r=compute(self.beam);self.assertEqual(r['method'],'plastic')
        self.assertTrue(all(c['ok'] for c in r['plastic_checks']))
        self.beam['materials']['steelClass']='A'
        r=compute(self.beam);self.assertFalse(r['all_ok'])
        self.assertEqual(r['method'],'plastic')
        self.beam['materials']['steelClass']='B';self.beam['analysis']['patterned']=True
        self.assertFalse(compute(self.beam)['all_ok'])
    def test_a_span_entirely_in_hogging_is_not_designed_with_a_fake_sagging_moment(self):
        m=self.beam;m['section'].update(bw_cm=100,h_cm=100);m['detailing'].update(phi_l_mm=25,cnom_mm=40,branches=4)
        m['analysis']['patterned']=False;m['spans']=[dict(m['spans'][0],g_kN_m=g,q_kN_m=0) for g in [500,0,500]]
        m['supports']=[dict(m['supports'][0],width_m=1) for _ in range(4)]
        r=compute(m)
        self.assertLess(max(c['maxima'][1] for c in r['cases']),0)
        self.assertEqual(r['spans'][1]['MEd_kNm'],0)
        self.assertGreater(r['supports'][1]['MEd_kNm'],0)
        self.assertGreaterEqual(r['bars'][1]['bottom']['groups'][0]['area_mm2'],r['spans'][1]['As_min_mm2'])
        self.assertGreaterEqual(r['spans'][1]['compression']['area_mm2'],r['spans'][1]['As2_req_mm2'])

    def test_compressed_anchor_does_not_receive_the_tension_cover_reduction(self):
        tension=anchorage(self.mat,8,435,50,60)
        compression=anchorage(self.mat,8,435,50,60,compression=True)
        self.assertLess(tension['alpha2'],1)
        self.assertEqual(compression['alpha2'],1)
        self.assertGreaterEqual(compression['lbd_mm'],compression['lb_rqd_mm'])
        self.assertGreaterEqual(compression['minimum_mm'],.6*compression['lb_rqd_mm'])

    def test_support_compression_steel_also_limits_stirrup_spacing(self):
        m=self.beam;m['materials']['exposure']='XD2';m['spans'][0].update(ln_m=8,q_kN_m=20)
        for support in m['supports']:support.update(condition='fixed',width_m=1)
        r=compute(m)
        self.assertEqual(r['spans'][0]['As2_calc_mm2'],0)
        self.assertTrue(any(s['As2_calc_mm2']>0 for s in r['supports']))
        self.assertTrue(all(c['maximum_spacing_mm']<=15*m['detailing']['phi_l_mm'] for c in r['shear'][0]['critical']))

    def test_fixed_end_top_anchors_cannot_be_silently_ignored(self):
        m=self.beam
        for support in m['supports']:support['condition']='fixed'
        r=compute(m)
        anchors=[r['bars'][0]['top'][side] for side in ['left_end','right_end']]
        self.assertTrue(all(a['lbd_mm']>0 for a in anchors))
        if any(not a['fits'] for a in anchors):self.assertFalse(r['all_ok'])
        self.assertEqual(sum(c['name'].startswith('Ancrage droit supérieur disponible') for c in r['checks']),2)
        for support in m['supports']:support['width_m']=1
        wide=compute(m)
        self.assertTrue(all(wide['bars'][0]['top'][side]['fits'] for side in ['left_end','right_end']))

    def test_actual_compression_bars_remain_continuous_in_a_doubly_reinforced_span(self):
        m=self.beam;m['section'].update(bw_cm=35,h_cm=65);m['detailing'].update(phi_l_mm=20,cnom_mm=40)
        m['materials']['exposure']='XD2';m['spans'][0].update(ln_m=6,g_kN_m=20,q_kN_m=70)
        for support in m['supports']:support['width_m']=1
        r=compute(m);d=r['spans'][0];top=r['bars'][0]['top']['groups'][0]
        self.assertGreater(d['As2_req_mm2'],2*area(20))
        self.assertGreaterEqual(top['area_mm2'],d['As2_req_mm2'])
        self.assertGreaterEqual(d['compression']['area_mm2'],d['As2_req_mm2'])
        self.assertEqual(d['compression']['phi_mm'],20)
        self.assertLessEqual(d['d_mm'],d['actual_d_mm']+1e-8)
        self.assertTrue(any(c['name'].startswith('Nappe comprimée réellement') for c in r['checks']))

    def test_finite_capacity_envelope_minimum_covers_plateau_roots(self):
        cases=[dict(q=[20],moments=[-30,-60])];L=5
        groups=[dict(area_mm2=400,start_m=-1,end_m=6,anchor_m=1)]
        exact=demand_minimum_margin(groups,cases,0,L,.4,-1,400,435,cap=45)
        def margin(x):
            capacity=400*435*400/1e6*min(1,x+1,6-x)
            demand=min(45,max(0,-value(20,L,-30,-60,max(0,x-.4)),-value(20,L,-30,-60,min(L,x+.4))))
            return capacity-demand
        brute=min(margin(L*i/10000) for i in range(10001))
        self.assertLessEqual(exact,brute+1e-6);self.assertAlmostEqual(exact,brute,delta=.02)


class EconomicalBars(unittest.TestCase):
    def setUp(self):
        self.model=json.loads((ROOT/'tests/ec2/default-beam.json').read_text())
        self.sec=self.model['section']
        self.det=self.model['detailing']
        self.det.update(bar_selection='auto',montage_phi_mm=12,max_layers=2,max_bars_per_layer=0)
        self.mat=materials(self.model['materials'])

    def assert_geometry(self,layout):
        bars=physical_bars(layout);c=self.det['cnom_mm']+self.det['phi_t_mm'];w=self.sec['bw_cm']*10
        self.assertAlmostEqual(sum(math.pi*b['phi_mm']**2/4 for b in bars),layout['area_mm2'])
        first=[b['x_mm'] for b in bars if b['row']==0]
        for row in layout['rows']:
            xs=sorted(b['x_mm'] for b in row['bars'])
            for a,b in zip(xs,sorted(w-x for x in xs)):self.assertAlmostEqual(a,b,places=8)
            for b in row['bars']:
                self.assertGreaterEqual(b['x_mm']-b['phi_mm']/2,c-1e-8)
                self.assertLessEqual(b['x_mm']+b['phi_mm']/2,w-c+1e-8)
                self.assertTrue(any(abs(b['x_mm']-x)<1e-8 for x in first))
            rods=sorted(row['bars'],key=lambda b:b['x_mm'])
            for a,b in zip(rods,rods[1:]):
                gap=b['x_mm']-a['x_mm']-(a['phi_mm']+b['phi_mm'])/2
                self.assertGreaterEqual(gap,max(20,self.det['dg_mm']+5,a['phi_mm'],b['phi_mm'])-1e-8)
        for r1,r2 in zip(layout['rows'],layout['rows'][1:]):
            gap=r2['offset_mm']-r1['offset_mm']-(r1['phi_mm']+r2['phi_mm'])/2
            self.assertGreaterEqual(gap,max(20,self.det['dg_mm']+5,r1['phi_mm'],r2['phi_mm'])-1e-8)

    def test_user_examples_and_economic_mixed_choice(self):
        self.det.update(bar_selection='selected',allowed_diameters=[20,25])
        tension=choose_layout(1100,self.sec,self.det,True)
        self.assertEqual(tension['designation'],'2 HA20 + 1 HA25')
        self.assertAlmostEqual(tension['area_mm2']/100,11.1919238284)
        self.assertEqual(mounting_layout(tension,self.sec,self.det)['designation'],'3 HA12')
        self.assert_geometry(tension)
        two=choose_layout(850,self.sec,self.det,True)
        self.assertEqual(two['designation'],'2 HA25')
        self.assertEqual(mounting_layout(two,self.sec,self.det)['designation'],'2 HA12')
        # Independent enumeration of every one-layer symmetric 20/25 cage.
        costs=[]
        w=self.sec['bw_cm']*10-2*(self.det['cnom_mm']+self.det['phi_t_mm'])
        for a in range(8):
            for b in range(8):
                count=a+b;As=(a*20**2+b*25**2)*math.pi/4
                if count<2 or As<1100 or a%2+b%2>1:continue
                if a*20+b*25+(count-1)*max(25,self.det['dg_mm']+5)>w:continue
                costs.append(As+count*12**2*math.pi/4)
        self.assertAlmostEqual(tension['area_mm2']+mounting_layout(tension,self.sec,self.det)['area_mm2'],min(costs))

    def test_allowed_diameters_bounds_layers_and_exact_area_stability(self):
        self.det.update(bar_selection='selected',allowed_diameters=[20,25],max_bars_per_layer=3)
        lay=choose_layout(1800,self.sec,self.det)
        self.assertEqual(len(lay['rows']),2);self.assert_geometry(lay)
        self.assertLessEqual(max(b['phi_mm'] for b in lay['bars'])/min(b['phi_mm'] for b in lay['bars']),1.35)
        for _ in range(5):
            same=choose_layout(lay['area_mm2'],self.sec,self.det)
            self.assertEqual(same['designation'],lay['designation']);lay=same
        self.det['max_layers']=1
        with self.assertRaisesRegex(ValueError,'Aucune nomenclature'):choose_layout(1800,self.sec,self.det)
        self.det['allowed_diameters']=[]
        with self.assertRaisesRegex(ValueError,'au moins un diamètre'):choose_layout(500,self.sec,self.det)

    def test_mounting_adjustment_and_cover_tolerance(self):
        self.det.update(bar_selection='selected',allowed_diameters=[20,25],coverDev_mm=15,cnom_mm=40)
        lay=choose_layout(1100,self.sec,self.det,True)
        self.det['montage_mode']='manual';self.det['montage_phi_mm']=10
        self.assertEqual(mounting_layout(lay,self.sec,self.det)['designation'],'3 HA10')
        self.det.update(coverDev_mm=0,cnom_mm=15,montage_phi_mm=16,allowed_diameters=[12])
        with self.assertRaises(ValueError):choose_layout(300,self.sec,self.det,True)
        self.det['montage_phi_mm']=12
        self.assertIsNotNone(choose_layout(300,self.sec,self.det,True))

    def test_compression_is_sized_and_does_not_use_mounting_diameter(self):
        a=design_section(self.sec,self.mat,{**self.det,'montage_phi_mm':8},450,450/1.4)
        b=design_section(self.sec,self.mat,{**self.det,'montage_phi_mm':16},450,450/1.4)
        self.assertGreater(a['As2_req_mm2'],0)
        self.assertFalse(a['compression']['mounting'])
        self.assertGreaterEqual(a['compression']['area_mm2'],a['As2_req_mm2'])
        self.assertEqual(a['compression']['designation'],b['compression']['designation'])
        self.assert_geometry(a['tension']);self.assert_geometry(a['compression'])

    def test_physical_mixed_schedule_and_support_cages_are_checked(self):
        self.model['spans'][0]['g_kN_m']=40
        self.det.update(bar_selection='selected',allowed_diameters=[20,25])
        result=run(self.model)
        self.assertTrue(result['spans'][0]['tension']['mixed'])
        for span in result['bars']:
            for nappe in ['top','bottom']:
                groups=span[nappe]['groups']
                for g in groups:
                    self.assertEqual(len(g['bars']),g['count'])
                    self.assertEqual({b['phi_mm'] for b in g['bars']},{g['phi_mm']})
                    self.assertAlmostEqual(g['area_mm2'],g['count']*math.pi*g['phi_mm']**2/4)
                    self.assertAlmostEqual(g['length_m'],g['end_m']-g['start_m'])
                if nappe=='bottom':
                    self.assertGreaterEqual(span[nappe]['margin_kNm'],-1e-5)
        self.assertTrue(any('Hauteur utile réelle à l’appui' in c['name'] for c in result['checks']))
        for section in result['spans']:
            self.assertGreaterEqual(section['actual_d_mm'],section['d_mm']-1e-8)
        self.assertEqual(result['supports'][0]['As1_req_mm2'],0)


class BendingDetails(unittest.TestCase):
    def setUp(self):
        self.model=json.loads((ROOT/'tests/ec2/default-beam.json').read_text())
        self.det=self.model['detailing'];self.det.update(bar_selection='auto',montage_mode='auto',max_layers=2)
        self.sec=self.model['section'];self.mat=materials(self.model['materials'])

    def test_mounting_thresholds_and_manual_override(self):
        for phi,expected in [(8,8),(10,8),(12,10),(14,10),(16,10),(20,12),(25,12),(32,12)]:
            self.assertEqual(mounting_diameter(dict(phi_mm=phi),self.det),expected)
        self.assertEqual(mounting_diameter(dict(phi_mm=25),{**self.det,'montage_mode':'manual','montage_phi_mm':16}),16)
        r=run(self.model)
        self.assertEqual(r['spans'][0]['tension']['designation'],'2 HA16')
        self.assertEqual(r['spans'][0]['compression']['designation'],'2 HA10')
        self.assertTrue(r['all_ok'])

    def test_links_hooks_returns_mandrels_and_impossible_fit(self):
        for phi in [6,8,10,16,20]:
            for angle in [90,135]:
                r=stirrup_detail(self.sec,{**self.det,'phi_t_mm':phi,'stirrup_hook_deg':angle})
                self.assertEqual(r['minimum_tail_mm'],max((5 if angle==135 else 10)*phi,50 if angle==135 else 70))
                self.assertEqual(r['mandrel_mm'],(4 if phi<=16 else 7)*phi)
        r=stirrup_detail(self.sec,{**self.det,'stirrup_hook_deg':90,'stirrup_tail_cm':12})
        self.assertEqual(r['tail_mm'],120)
        self.assertFalse(stirrup_detail(dict(bw_cm=12,h_cm=15),self.det)['fits'])

    def test_actual_bends_satisfy_development_concrete_and_cover(self):
        self.det['anchorage']=dict(left='bend90',right='bend90')
        r=run(self.model);self.assertTrue(r['all_ok'])
        for nappe in ['bottom','top']:
            for group in r['bars'][0][nappe]['groups']:
                for side,e in group['end_details'].items():
                    self.assertEqual(e['shape'],'bend90');self.assertTrue(e['fits'])
                    self.assertGreaterEqual(e['mandrel_mm'],mandrel_min(group['phi_mm']))
                    self.assertGreaterEqual(e['mandrel_mm'],e['concrete_mandrel_mm']-1e-8)
                    self.assertGreaterEqual(e['tail_mm'],5*group['phi_mm'])
                    self.assertGreaterEqual(e['length_mm'],e['lbd_mm']-1e-8)
                    self.assertAlmostEqual(e['length_mm'],e['straight_mm']+math.pi*e['radius_mm']/2+e['tail_mm'])
                    self.assertLessEqual(e['extension_mm'],e['available_mm']+1e-8)
                    offset=max(b['offset_mm'] for b in group['bars'])
                    self.assertLessEqual(offset+e['rise_mm']+self.det['cnom_mm']+self.det['phi_t_mm']+group['phi_mm']/2,self.sec['h_cm']*10+1e-8)
                    # Independent residual-force equilibrium at start of bend.
                    force=math.pi*group['phi_mm']**2/4*e['sigma_sd_MPa']
                    residual=max(0,force-math.pi*group['phi_mm']*e['fbd_MPa']*e['straight_mm'])
                    self.assertAlmostEqual(residual/1000,e['Fbt_kN'])
        self.assertGreaterEqual(r['bars'][0]['bottom']['margin_kNm'],-1e-5)

    def test_compression_never_credits_hooks_and_failed_bends_never_validate(self):
        det={**self.det,'anchorage':dict(left='bend90',right='bend90')}
        comp=end_anchorage(self.mat,20,400,35,30,200,550,60,det,'left',compression=True)
        self.assertEqual(comp['shape'],'straight')
        self.assertFalse(comp['fits'])
        narrow=end_anchorage(self.mat,25,435,35,25,120,150,60,det,'left')
        self.assertFalse(narrow['fits']);self.assertTrue(narrow['bend_unavailable'])
        auto=end_anchorage(self.mat,16,100,35,70,80,550,54,{**self.det,'anchorage':dict(left='auto')},'left')
        self.assertFalse(auto['fits'])

    def test_inward_135_hooks_keep_development_cover_and_concrete_checks(self):
        self.det['anchorage']=dict(left='hook135',right='hook135')
        r=run(self.model)
        self.assertTrue(r['all_ok'])
        for nappe in ['bottom','top']:
            for group in r['bars'][0][nappe]['groups']:
                for e in group.get('end_details',{}).values():
                    self.assertEqual(e['shape'],'hook135')
                    self.assertEqual(e['angle_deg'],135)
                    self.assertTrue(e['fits'])
                    self.assertEqual(e['alpha1'],1)
                    self.assertEqual(e['alpha2'],1)
                    self.assertGreaterEqual(e['mandrel_mm'],e['concrete_mandrel_mm']-1e-8)
                    self.assertGreaterEqual(e['mandrel_mm'],mandrel_min(group['phi_mm']))
                    self.assertGreaterEqual(e['tail_mm'],5*group['phi_mm'])
                    self.assertGreaterEqual(e['length_mm'],e['lbd_mm']-1e-8)
                    self.assertAlmostEqual(e['length_mm'],e['straight_mm']+3*math.pi/4*e['radius_mm']+e['tail_mm'])
                    last,previous=e['points_mm'][-1],e['points_mm'][-2]
                    self.assertAlmostEqual(last[0]-previous[0],-e['tail_mm']/math.sqrt(2))
                    self.assertAlmostEqual(last[1]-previous[1],e['tail_mm']/math.sqrt(2))
                    for x,y in e['points_mm']:
                        self.assertGreaterEqual(x,-1e-8)
                        self.assertLessEqual(x,e['available_mm']+1e-8)
                        self.assertGreaterEqual(y,-1e-8)
                        offset=max(b['offset_mm'] for b in group['bars'])
                        self.assertLessEqual(offset+y+self.det['cnom_mm']+self.det['phi_t_mm']+group['phi_mm']/2,self.sec['h_cm']*10+1e-8)
                    force=math.pi*group['phi_mm']**2/4*e['sigma_sd_MPa']
                    residual=max(0,force-math.pi*group['phi_mm']*e['fbd_MPa']*e['straight_mm'])
                    self.assertAlmostEqual(e['Fbt_kN'],residual/1000)

    def test_requested_135_cannot_replace_failed_hook_or_compression_anchorage(self):
        det={**self.det,'anchorage':dict(left='hook135',right='hook135')}
        failed=end_anchorage(self.mat,25,435,35,25,120,150,60,det,'left')
        self.assertFalse(failed['fits'])
        self.assertTrue(failed['bend_unavailable'])
        self.assertEqual(failed['shape'],'straight')
        self.assertIn('135°',failed['reason'])
        comp=end_anchorage(self.mat,20,400,35,30,200,550,60,det,'left',compression=True)
        self.assertEqual(comp['shape'],'straight')
        self.assertFalse(comp['fits'])

if __name__=='__main__':unittest.main(verbosity=2)

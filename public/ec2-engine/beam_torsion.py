"""Applied torques and eccentric G/Q: scalar Saint-Venant analysis + EC2 ULS.

Uniform section/GJ, independent torsional restraints, concomitant beam cases.
The extra longitudinal torsion steel is NOT silently credited to the flexural
cage. Its detailing and torsional SLS remain explicitly outside that cage.
"""
import bisect
import importlib.util
import math
from pathlib import Path
from beam_design import gauss, value, reaction_left
from beam_sections import shear

path = Path(__file__).parent / 'skills/ec2-torsion/scripts/torsion_ec2.py'
spec = importlib.util.spec_from_file_location('torsion_skill', path)
CORE = importlib.util.module_from_spec(spec)
spec.loader.exec_module(CORE)


def solve(lengths, distributed, points, blocked):
    """Normalized GJ=1; absolute twist is not published (cracked GJ unknown).

    distributed: [(start, end, torque/length)], points: [(x, torque)].
    T positive at the left cut, dT/dx=-mt; an applied +P causes a -P jump.
    """
    end = sum(lengths)
    supports = [0.]
    for length in lengths:
        supports.append(supports[-1] + length)
    if not blocked:
        raise ValueError('Torsion : bloquez la rotation d’au moins un appui.')
    if any(i < 0 or i >= len(supports) for i in blocked):
        raise ValueError('Appui de torsion inconnu.')
    nodes = sorted(set(round(x, 10) for x in supports +
                       [x for a, b, _ in distributed for x in (a, b)] +
                       [x for x, _ in points]))
    if nodes[0] < -1e-8 or nodes[-1] > end + 1e-8:
        raise ValueError('Couple appliqué hors de la poutre.')
    n = len(nodes)
    K = [[0.] * n for _ in nodes]
    F = [0.] * n
    qs = []
    for i, (a, b) in enumerate(zip(nodes, nodes[1:])):
        L = b - a
        mt = sum(q for start, stop, q in distributed if start - 1e-8 <= (a+b)/2 <= stop + 1e-8)
        qs.append(mt)
        K[i][i] += 1/L; K[i+1][i+1] += 1/L
        K[i][i+1] -= 1/L; K[i+1][i] -= 1/L
        F[i] += mt*L/2; F[i+1] += mt*L/2
    for x, torque in points:
        index = min(range(n), key=lambda i: abs(nodes[i]-x))
        F[index] += torque
    fixed = {min(range(n), key=lambda j: abs(nodes[j]-supports[i])) for i in blocked}
    free = [i for i in range(n) if i not in fixed]
    u = [0.] * n
    if free:
        solution = gauss([[K[i][j] for j in free] for i in free], [F[i] for i in free])
        for i, v in zip(free, solution):
            u[i] = v
    reactions = [sum(K[i][j]*u[j] for j in range(n))-F[i] for i in range(n)]
    elements = [dict(a=a, b=b, mt=qs[i], Tleft=(u[i+1]-u[i])/(b-a)+qs[i]*(b-a)/2)
                for i, (a, b) in enumerate(zip(nodes, nodes[1:]))]
    total = sum((b-a)*q for a, b, q in distributed) + sum(p for _, p in points)
    residual = sum(reactions[i] for i in fixed) + total
    return dict(elements=elements, reactions=[dict(support=i, reaction_kNm=reactions[min(range(n),key=lambda j:abs(nodes[j]-x))])
                                              for i,x in enumerate(supports) if i in blocked],
                equilibrium_residual_kNm=residual)


def at(elements, x, side='right'):
    candidates = [e for e in elements if e['a']-1e-8 <= x <= e['b']+1e-8]
    e = candidates[0] if side == 'left' else candidates[-1]
    return e['Tleft']-e['mt']*(x-e['a'])


def apply_torsion(model, result):
    config = model.get('torsion') or {}
    if not config.get('enabled'):
        return result
    if abs(model['detailing']['alpha_deg']-90) > 1e-8:
        raise ValueError('Torsion : cadres à 90° nécessaires.')
    if config.get('nature') == 'compatibility' and not config.get('justification', '').strip():
        raise ValueError('Torsion de compatibilité : référence de l’analyse globale requise.')
    if model['shear']['method'] != 'standard':
        raise ValueError('Torsion : utilisez la méthode standard à 45° commune à V et T.')
    lengths = result['effective_lengths_m']
    xs = [0.]
    for L in lengths:
        xs.append(xs[-1]+L)
    blocked = [i for i,s in enumerate(model['supports']) if s.get('torsionBlocked')]
    ids = {span['id']: i for i,span in enumerate(model['spans'])}
    b, h = model['section']['bw_cm']/100, model['section']['h_cm']/100
    mat, det = result['materials'], model['detailing']
    largest = max(g['phi_mm'] for row in result['bars'] for face in ['top','bottom'] for g in row[face]['groups'])
    axis = (det['cnom_mm']+det['phi_t_mm']+largest/2)/1000
    tef = max(b*h/(2*(b+h)), 2*axis)
    geom = dict(kind='solid_rectangle', b_m=b, h_m=h, c_axis_m=axis,
                tef_m=tef, tef_basis='ec2_recommended')
    CORE.section(geom)  # no invented contour if the real cover consumes the section
    cases = []
    rows = [[] for _ in lengths]
    for ci, case in enumerate(result['cases']):
        distributed, points = [], []
        for i, span in enumerate(model['spans']):
            q_on = bool(case['pattern'][i])
            e = span.get('eccentricity_m', 0.)
            # Beam self-weight stays centred; only the specified external G/Q is eccentric.
            mt = (1.35*span['g_kN_m']+(1.5*span['q_kN_m'] if q_on else 0))*e
            if mt:
                distributed.append((xs[i], xs[i+1], mt))
        for load in config.get('loads', []):
            if load['spanId'] not in ids:
                raise ValueError('Torsion : charge rattachée à une travée supprimée.')
            i = ids[load['spanId']]
            p = 1.35*load['g']+(1.5*load['q'] if case['pattern'][i] else 0)
            face = min(model['supports'][i]['width_m']/2, h/2)
            right_face = min(model['supports'][i+1]['width_m']/2, h/2)
            if load['type'] == 'point':
                if not 0 <= load['x_m'] <= model['spans'][i]['ln_m']:
                    raise ValueError('Position du couple hors de la travée aux nus.')
                points.append((xs[i]+face+load['x_m'], p))
            else:
                distributed.append((xs[i]+face, xs[i+1]-right_face, p))
        solved = solve(lengths, distributed, points, blocked)
        if abs(solved['equilibrium_residual_kNm']) > 1e-6:
            raise ValueError('Équilibre des couples non satisfait.')
        label = f"{ci+1} — {case['name']}"
        cases.append(dict(name=label, pattern=case['pattern'], **solved))
        for i, L in enumerate(lengths):
            positions = {0., L}
            for el in solved['elements']:
                for x in [el['a'], el['b']]:
                    if xs[i] <= x <= xs[i+1]: positions.add(max(0,min(L,x-xs[i])))
            depth = min(result['spans'][i]['d_mm'], result['supports'][i]['d_mm'], result['supports'][i+1]['d_mm'])/1000
            anchored = min(result['spans'][i]['tension']['area_mm2'],result['spans'][i]['As_min_mm2'])
            for x in sorted(positions):
                sides = ['right'] if x == 0 else ['left'] if abs(x-L)<1e-8 else ['left','right']
                for side in sides:
                    T = at(solved['elements'],xs[i]+x,side)
                    V = reaction_left(case['q'][i],L,*case['moments'][i:i+2])-case['q'][i]*x
                    M = value(case['q'][i],L,*case['moments'][i:i+2],x)
                    # Full V for both struts and steel: conservative, no near-support reduction for T.
                    sh = shear(b*1000,depth*1000,mat,V,V,anchored,det['phi_t_mm'],det['branches'],90,'standard')
                    # For V below VRdc, the shear minimum is still present.
                    handoff = dict(source_skill='ec2-effort-tranchant',evidence='skill_result',case_id=label,
                        cot_theta=1.,fck_MPa=mat['fck'],fyk_MPa=mat['fyk'],fcd_MPa=mat['fcd'],fywd_MPa=mat['fyd'],
                        d_m=depth,z_m=sh['z_mm']/1000,VEd_full_kN=abs(V),VEd_steel_kN=abs(V),
                        VRdmax_kN=sh['VRdmax_kN'],VRdc_kN=sh['VRdc_kN'],
                        # Once combined with torsion, do not credit uncracked-concrete
                        # shear resistance: reserve steel for the full V as well.
                        Asw_s_total_cm2_m=max(sh['minimum_mm2_mm']*10,abs(V)/(sh['z_mm']/1000*mat['fyd'])*10),
                        wall_distribution={'left':.5,'right':.5})
                    inp = dict(units='m-kN-kNm-MPa-mm-cm2',torsion_type=config['nature'],cot_theta=1.,d_m=depth,
                        geometry=geom,materials=dict(fck_MPa=mat['fck'],fyk_MPa=mat['fyk'],alpha_cc=1.,gamma_c=1.5,gamma_s=1.15),
                        actions=dict(case_id=label,source='Analyse élastique de torsion, cas concomitant M/V/T',T_kNm=T,V_kN=V,M_kNm=M,N_kN=0),
                        shear_result=handoff,
                        ties=[dict(walls=['top','right','bottom','left'],topology='outer_closed',effective_branches_per_wall=1,
                                   diameter_mm=det['phi_t_mm'],spacing_cm=5,closed=True,anchorage='hooks')])
                    if config['nature']=='compatibility':
                        inp['compatibility_justification']=dict(reference=config['justification'],redistributed_case_id=label)
                    core = CORE.design(inp)
                    need = max(w['required_cm2_m'] for w in core['walls'].values())
                    compression_limit=min(c['maximum_spacing_mm']/10 for c in result['shear'][i]['critical'])
                    limit = min(core['smax_cm'],compression_limit,100*CORE.bar_area_cm2(det['phi_t_mm'])/need)
                    spacing_cm = math.floor((limit+1e-9)*2)/2
                    rows[i].append(dict(x_m=x,side=side,combination=label,M_kNm=M,V_kN=V,T_kNm=T,
                        concrete_ratio=core['global_concrete_ratio'],TRdmax_kNm=core['TRdmax_kNm'],VRdmax_kN=sh['VRdmax_kN'],
                        AslT_cm2=core['AslT_total_cm2'],AswT_cm2_m=core['AswT_s_per_wall_cm2_m'],
                        required_cm2_m=need,spacing_cm=spacing_cm,wall_needs=core['walls']))
    spans, checks, traces = [], [], []
    for i, values in enumerate(rows):
        critical = max(values,key=lambda s:s['concrete_ratio'])
        peakT = max(values,key=lambda s:abs(s['T_kNm']))
        spacing = min(v['spacing_cm'] for v in values)
        # Check the actual existing V-only schedule; do not call it a V+T plan.
        positions = result['shear'][i]['positions_m']
        existing_gap = max((b-a)*100 for a,b in zip(positions,positions[1:])) if len(positions)>1 else 0
        check = dict(name='Torsion — interaction béton V/T — '+model['spans'][i]['name'],ok=critical['concrete_ratio']<=1+1e-8,
                     value=critical['concrete_ratio'],limit=1,unit='',element='span:'+str(i))
        checks.append(check)
        checks.append(dict(name='Torsion — pas constructible ≥ 5 cm — '+model['spans'][i]['name'],ok=spacing>=5,
                           value=spacing,limit=5,unit='cm',element='span:'+str(i)))
        spans.append(dict(span=i,label=model['spans'][i]['name'],critical=critical,peak=peakT,
                          AslT_cm2=max(v['AslT_cm2'] for v in values),required_cm2_m=max(v['required_cm2_m'] for v in values),
                          spacing_cm=spacing,existing_max_gap_cm=existing_gap,existing_ties_ok=existing_gap<=spacing+1e-6))
        xs_local = set(lengths[i]*j/120 for j in range(121))
        xs_local.update(v['x_m'] for v in values)
        trace=[]
        for x in sorted(xs_local):
            sides = ['right'] if x==0 else ['left'] if abs(x-lengths[i])<1e-8 else ['left','right']
            # Both cuts at discontinuities; identical points at ordinary stations are omitted.
            for side in sides:
                vals = [at(c['elements'],xs[i]+x,side) for c in cases]
                p=dict(x_m=x,Tmax_kNm=max(vals),Tmin_kNm=min(vals))
                if not trace or p!=trace[-1]:trace.append(p)
        traces.append(trace)
    active = any(abs(v['T_kNm'])>1e-8 for values in rows for v in values)
    result['torsion']=dict(enabled=True,active=active,nature=config['nature'],theta_deg=45,cot_theta=1,
        geometry=CORE.section(geom),cases=cases,spans=spans,traces=traces,
        justification=config.get('justification',''),
        detailing_complete=not active,
        pending=['Répartir et ancrer As,T en complément de la flexion sur tout le pourtour.',
                 'Reprendre le plan des cadres avec les besoins V+T avant exécution.',
                 'Vérifier la fissuration et les rotations dues à la torsion.'] if active else [])
    result['checks'].extend(checks)
    result['limits']=[s.replace('torsion et poinçonnement non calculés','poinçonnement non calculés') for s in result['limits']]
    result['notes'].extend(['Torsion : angle de 45° commun au cisaillement et à la torsion ; mêmes cas G/Q concomitants.',
        'Le poids propre de la poutre reste centré. L’excentricité s’applique aux charges externes G/Q de chaque travée.',
        'Couples ponctuels repérés depuis le nu gauche ; couples répartis sur la portée aux nus. L’excentricité G/Q suit la portée de calcul existante.',
        'GJ constant ; aucune rotation absolue ou redistribution après fissuration calculée.'])
    if model['section']['type']=='t':
        result['notes'].append('Torsion calculée sur le seul rectangle d’âme bw × h, sans créditer la table du T.')
    if active:
        result['scope_complete']=False
        result['limits'].extend(result['torsion']['pending'])
        result['warnings'].append('Torsion : le ferraillage de flexion dessiné ne comprend pas les compléments As,T ni la reprise des cadres V+T. Voir la catégorie Torsion.')
    result['all_ok']=all(c['ok'] for c in result['checks'])
    return result

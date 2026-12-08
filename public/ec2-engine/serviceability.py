"""Scoped EC2 serviceability checks for constant-section G/Q beams.

7.3.4: load-induced cracking in pure bending, quasi-permanent elastic cases,
actual bars at the investigated station. 7.4.2: span/depth exemption.
7.4.3: optional curvature integration, linear creep and free shrinkage.
Post-partition loading history is not covered.
No changes to the supplied skill engines or to their ELU design algorithms.
"""
import math
from beam_sections import service, check
from beam_reinforcement import summarize, physical_bars


def crack_response(sigma_s, fct_eff, alpha_e, rho_eff, cover_mm, phi_eq_mm):
    """EC2 7.9/7.11, ribbed bars in pure bending, long-duration loading."""
    sr=3.4*cover_mm+.8*.5*.425*phi_eq_mm/rho_eff
    eps=max((sigma_s-.4*fct_eff/rho_eff*(1+alpha_e*rho_eff))/200000,
            .6*sigma_s/200000)
    return sr,eps


def crack_width(section, mat, det, tension, opposite, moment, negative, wmax_cm):
    h=section['h_cm']*10
    d=h-tension['centroid_mm'];dp=opposite['centroid_mm']
    stress=service(section,dict(mat,crack_control=True),tension,opposite,moment,d,dp,negative)
    result=dict(Mqp_kNm=abs(moment),negative=negative,d_m=d/1000,x_m=stress['x_mm']/1000,
                sigma_s_MPa=stress['sigma_s_MPa'],cracked=stress['cracked'],wmax_cm=wmax_cm,
                wk_cm=0.,ok=True,stress=stress)
    if not stress['cracked']:return result
    x=stress['x_mm']
    hc=min(2.5*(h-d),(h-x)/3,h/2)
    bw=section['bw_cm']*10
    # Area of the actual tension band, including a tension flange in hogging.
    Ac=bw*hc
    if negative and section['type']=='t':
        Ac+=(section['beff_cm']-section['bw_cm'])*10*min(hc,section['hf_cm']*10)
    rods=[b for b in physical_bars(tension) if b['offset_mm']<=hc+1e-8]
    As=sum(math.pi*b['phi_mm']**2/4 for b in rods)
    if Ac<=0 or As<=0:
        return dict(result,ok=False,reason='Aucune barre dans la zone efficace de béton tendu : vérifier le modèle de fissuration.')
    rho=As/Ac
    phi=sum(b['phi_mm']**2 for b in rods)/sum(b['phi_mm'] for b in rods)
    cover=det['cnom_mm']+det['phi_t_mm']
    # 7.11 (bonded ribbed bars, pure bending), or conservative large-spacing
    # bound 7.14. Using the larger value cannot underestimate crack width.
    sr_formula,eps=crack_response(stress['sigma_s_MPa'],mat['fctm'],mat['ae'],rho,cover,phi)
    xs=sorted({b['x_mm'] for b in rods})
    gap=max((b-a for a,b in zip(xs,xs[1:])),default=0.)
    wide=gap>5*(cover+phi/2)
    sr=max(sr_formula,1.3*(h-x)) if wide else sr_formula
    kt=.4
    wk=sr*eps/10
    return dict(result,hceff_m=hc/1000,Aceff_cm2=Ac/100,As_eff_cm2=As/100,
                rho_eff=rho,phi_eq_mm=phi,cover_long_mm=cover,sr_max_cm=sr/10,
                kt=kt,k1=.8,k2=.5,k3=3.4,k4=.425,epsilon_diff=eps,
                wide_spacing=wide,wk_cm=wk,ok=wk<=wmax_cm+1e-10)


def slenderness_control(section, mat, length, d_mm, required_mm2, compressed_mm2,
                       provided_mm2, K, partitions):
    d=d_mm/1000;bw=section['bw_cm']/100
    rho=required_mm2/(section['bw_cm']*10*d_mm)
    rhop=compressed_mm2/(section['bw_cm']*10*d_mm)
    rho0=1e-3*math.sqrt(mat['fck'])
    if rho<=0 or rho-rhop<=0:
        return dict(L_m=length,d_m=d,K=K,ok=False,reason='Domaine de la méthode L/d non couvert : ρ doit être positif et supérieur à ρ′.')
    if rho<=rho0:
        base=K*(11+1.5*math.sqrt(mat['fck'])*rho0/rho+3.2*math.sqrt(mat['fck'])*(rho0/rho-1)**1.5)
        branch='7.16a'
    else:
        base=K*(11+1.5*math.sqrt(mat['fck'])*rho0/(rho-rhop)+math.sqrt(mat['fck'])/12*math.sqrt(rhop/rho0))
        branch='7.16b'
    # 7.17: estimate at SLS, with required steel in the numerator. A cap at
    # 1.5 is a documented conservative application choice, not an EC2 limit.
    sigma_est=.625*mat['fyk']*required_mm2/provided_mm2
    steel=min(1.5,310/sigma_est)
    flange=.8 if section['type']=='t' and section['beff_cm']/section['bw_cm']>3 else 1.
    partition=min(1.,7/length) if partitions else 1.
    limit=base*steel*flange*partition
    return dict(L_m=length,d_m=d,K=K,rho=rho,rho_prime=rhop,rho0=rho0,branch=branch,
                base_ratio=base,sigma_s_est_MPa=sigma_est,steel_factor=steel,
                flange_factor=flange,partition_factor=partition,ratio=length/d,
                limit=limit,ok=length/d<=limit+1e-10)


def apply_beam_serviceability(m,r):
    options=m.get('serviceability')
    if m.get('serviceChecks'):
        for section in r['spans']+r['supports']:
            stress=section.get('service')
            if not stress:continue
            # An explicit conservative project check is shown for every
            # exposure; the original ELU sizing profile remains unchanged.
            stress['sigma_c_limit_MPa']=.6*r['materials']['fck']
            stress['ok']=stress['ok'] and stress['sigma_c_MPa']<=stress['sigma_c_limit_MPa']+1e-8
            # Split the original combined stress check into its two physical
            # criteria so a passing steel stress cannot mask concrete failure.
            for item in section.get('checks',[]):
                if item['name'].startswith('Contraintes ELS'):
                    item.update(name=item['name'].replace('Contraintes ELS','Traction des aciers ELS',1),ok=stress['sigma_s_MPa']<=stress['sigma_s_limit_MPa']+1e-8)
            for item in r['checks']:
                if item.get('element')==section['id'] and item['name'].startswith('Contraintes ELS'):
                    item.update(name=item['name'].replace('Contraintes ELS','Traction des aciers ELS',1),ok=stress['sigma_s_MPa']<=stress['sigma_s_limit_MPa']+1e-8)
            r['checks'].append(check('Compression du béton ELS caractéristique — '+section['label'],stress['sigma_c_MPa'],stress['sigma_c_limit_MPa'],stress['sigma_c_MPa']<=stress['sigma_c_limit_MPa']+1e-8,'MPa'))
    from beam_design import moments,peak,value,case_record
    r['service_families']={}
    for family,factor in [('characteristic',1.),('frequent',(options or {}).get('psi1',.5)),('quasipermanent',(options or {}).get('psi2',.3))]:
        if not 0<=factor<=1:raise ValueError('Coefficient ELS ψ hors domaine [0;1].')
        records=[]
        for case in r['service_cases']:
            q=[g+(factor*r['variable_kN_m'][i] if case['pattern'][i] else 0) for i,g in enumerate(r['permanent_kN_m'])]
            mm=moments(r['effective_lengths_m'],q,m['supports'][0]['condition'],m['supports'][-1]['condition'])
            records.append(case_record(case['pattern'],r['effective_lengths_m'],q,mm,case['name']))
        r['service_families'][family]=records
    if not options:return r
    sec=m['section'];mat=r['materials'];det=m['detailing'];L=r['effective_lengths_m']
    enabled=options.get('cracking',True);deflection=options.get('deflection',True)
    psi=options.get('psi2',.3);wmax=options.get('wmax_cm',.03)
    if not 0<=psi<=1 or not .005<=wmax<=.1:raise ValueError('Paramètres ELS hors domaine : vérifier ψ2 et l’ouverture admissible.')
    data=dict(cracking=[],deflection=[],curvature=[],psi2=psi,wmax_cm=wmax,
              assumptions=['Combinaisons ELS élastiques, sans redistribution plastique ; ψ2 commun aux charges Q, à confirmer selon leur catégorie.',
                           'Ouverture des fissures dues aux charges en flexion simple ; fissures dues au retrait, à la température, aux déformations imposées et précoces non prédites.',
                           'Maîtrise de déformation par L/d EC2 7.4.2 : dispense du calcul détaillé ; aucune flèche réelle ni flèche après cloisons n’est calculée.'])
    qp=[]
    if enabled:
        for case in r['service_cases']:
            q=[r['permanent_kN_m'][i]+(psi*r['variable_kN_m'][i] if case['pattern'][i] else 0) for i in range(len(L))]
            qp.append(dict(q=q,moments=moments(L,q,m['supports'][0]['condition'],m['supports'][-1]['condition']),name=case['name']))
    def layouts_at(i,x):
        out=[]
        for key in ['bottom','top']:
            groups=[g for g in r['bars'][i][key]['groups'] if g['start_m']-1e-8<=x<=g['end_m']+1e-8]
            if not all('bars' in g for g in groups):return None
            rods=[b for g in groups for b in g['bars']]
            if not rods:return None
            out.append(summarize(rods))
        return out
    for i,l in enumerate(L):
        def layouts(x):return layouts_at(i,x)
        if enabled:
            xmin,xmax=r['bars'][i]['bottom']['domain_m']
            points={xmin,xmax,l/2,r['spans'][i]['x_m']}
            for c in qp:points.add(max(xmin,min(xmax,peak(c['q'][i],l,*c['moments'][i:i+2])[1])))
            # Include changes of steel and a mesh. The result is explicitly a
            # section check on these stations, not an exact global supremum.
            points.update(xmin+(xmax-xmin)*j/80 for j in range(81))
            for key in ['bottom','top']:
                for g in r['bars'][i][key]['groups']:
                    for x in [g['start_m']-1e-6,g['start_m']+1e-6,g['end_m']-1e-6,g['end_m']+1e-6]:
                        if xmin<=x<=xmax:points.add(x)
            worst={}
            for x in sorted(points):
                lay=layouts(x)
                if not lay:continue
                vals=[(value(c['q'][i],l,*c['moments'][i:i+2],x),c['name']) for c in qp]
                for negative in [False,True]:
                    M,name=min(vals) if negative else max(vals)
                    if (negative and M>=-1e-10) or (not negative and M<=1e-10):continue
                    a,other=(lay[1],lay[0]) if negative else lay
                    c=crack_width(sec,mat,det,a,other,M,negative,wmax)
                    c.update(span=i+1,label=m['spans'][i]['name'],x_station_m=x,case=name,stations=len(points))
                    if (negative not in worst or (not c['ok'] and worst[negative]['ok']) or
                        (c['ok']==worst[negative]['ok'] and c['wk_cm']>worst[negative]['wk_cm'])):worst[negative]=c
            if not worst:
                data['cracking'].append(dict(span=i+1,label=m['spans'][i]['name'],ok=False,reason='Pas de section vérifiable avec les barres réelles.'))
            else:data['cracking'].extend(worst.values())
        if deflection:
            lay=layouts(l/2);s=r['spans'][i]
            if lay:
                K=1. if len(L)==1 else (1.3 if i in [0,len(L)-1] else 1.5)
                dmm=sec['h_cm']*10-lay[0]['centroid_mm']
                c=slenderness_control(sec,mat,l,dmm,s['As1_req_mm2'],s['As2_req_mm2'],lay[0]['area_mm2'],K,options.get('partitions',False))
            else:c=dict(ok=False,reason='Barres réelles indisponibles à mi-travée.')
            c.update(span=i+1,label=m['spans'][i]['name']);data['deflection'].append(c)
    if options.get('curvature',False):
        from beam_deflection import beam_deflections
        data['curvature']=beam_deflections(m,r,options,layouts_at)
        data['assumptions'][-1]='L/d est une dispense indépendante du calcul de flèche par courbures (EC2 7.4.3). Flèches instantanée et finale sous QP, sans redistribution ELU ; courbures et rotations compatibles entre travées.'
        data['assumptions'].extend(['Ecm : valeur saisie ou relation EC2 pour granulats de quartzite ; fluage φ et retrait libre εcs saisis, à confirmer pour l’âge, l’humidité et le ciment du projet.',
            'Fluage linéaire seulement (σc,QP ≤ 0,45 fck). Retrait inclus dans les courbures, sans prédiction des fissures de retrait empêché ni historique de fissuration antérieur.',
            'Limite totale choisie L/n (L/250 par défaut). Flèche après pose des cloisons (souvent L/500) non vérifiée : historique de construction non renseigné.',
            'Béton brut + αe fois les aciers réels pour les sections homogénéisées ; cages de rive prolongées jusqu’aux axes des appuis pour l’intégration.'])
    for c in data['curvature']:
        r['checks'].append(check('Flèche finale QP par courbures — '+c['label'],c.get('final_cm'),c.get('limit_cm'),c['ok'],'cm'))
    for c in data['cracking']:
        r['checks'].append(check('Fissuration sous QP — '+c['label']+(' (nappe haute)' if c.get('negative') else ' (nappe basse)'),c.get('wk_cm'),wmax,c['ok'],'cm'))
    for c in ([] if options.get('curvature',False) else data['deflection']):
        r['checks'].append(check('Maîtrise de déformation par L/d — '+c['label'],c.get('ratio'),c.get('limit'),c['ok']))
    r['serviceability']=data
    if enabled or deflection or options.get('curvature',False):
        r['limits']=[x for x in r['limits'] if not x.startswith('Flèche différée, ouverture')]
        r['limits'].extend(data['assumptions'])
        r['limits'].append('Feu, fatigue, torsion et poinçonnement non calculés. Les contrôles de fissuration portent sur les stations examinées, dont les maxima de moment et les changements de ferraillage ; ils ne sont pas une preuve d’un maximum global exact.')
    r['all_ok']=all(c['ok'] for c in r['checks'])
    return r

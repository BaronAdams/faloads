"""EC2 strips, calls the application's reviewed flexure and service solvers.
Concrete compression in N is ignored in bending design, a conservative assumption.
"""
import math
from beam_sections import materials, flexure, service, shear, area


def integrate(function, a, b, count=240):
    if b <= a:
        return 0
    step = (b-a)/count
    return sum(function(a+(i+.5)*step)*step for i in range(count))


def section_design(label, thickness, M, Ms, V, m, face, width=1, symmetric=False, link_offset=0):
    det = m['detailing']
    nominal_cover = det['cover']
    if m['geometry']['type'] in ('t','l'):
        nominal_cover = det.get('coverStem' if label.startswith('Voile') else 'coverBase', nominal_cover)
    phi, cover = det['phi'], nominal_cover + link_offset
    h, bw = thickness*1000, width*1000
    if h - 2*cover - 4*phi < max(20,phi,det['aggregate']+5):
        raise ValueError(label + ' : épaisseur insuffisante pour les deux nappes.')
    d_real = h-cover-phi/2
    d = min(.9*h, d_real)
    dp = cover+phi/2
    sec = dict(type='rect',bw_cm=bw/10,h_cm=h/10)
    mat = materials(dict(m['materials'], crack_control=True, exposure='XC2'))
    trace = flexure(sec,mat,M,Ms,d,dp)
    maximum_spacing = min(250, 2*h)
    clear_required = max(phi,20,det['aggregate']+5)
    def bars(required):
        span = bw if width == 1 else bw-2*cover-phi
        if span <= 0:
            raise ValueError(label + " : largeur insuffisante pour les enrobages.")
        count = max(2,math.ceil(required/area(phi)),math.ceil(span/maximum_spacing)+(0 if width == 1 else 1))
        spacing = span/(count if width == 1 else count-1)
        return dict(count=count,phi=phi,spacing=spacing,area_mm2=count*area(phi),clear=spacing-phi)
    # Opposite face carries at least the wall secondary horizontal minimum.
    a1 = bars(trace['As1_req_mm2'])
    a2 = bars(max(trace['As2_req_mm2'], a1['area_mm2'] if symmetric else .2*a1['area_mm2'], .001*bw*h))
    dense = a1['area_mm2'] + a2['area_mm2'] > .02*bw*h
    # Plot drawings specify 135-degree pins on T/L walls, including the
    # optional-maintenance case. Reserve their real diameter before flexure.
    pins = m['geometry']['type'] in ('t','l') or not (phi <= 16 and det['cover'] > 2*phi)
    link_phi = min(x for x in (6,8,10,12,14,16) if x >= max(6,phi/4))
    if (dense or pins) and not link_offset:
        return section_design(label,thickness,M,Ms,V,m,face,width,symmetric,link_phi)
    sls = service(sec,mat,a1,a2,Ms,d_real,dp)
    raw_shear = shear(bw,d,mat,V,V,a1['area_mm2'],cover=cover,phi_l=phi)
    shear_result = {key: raw_shear[key] for key in ['VRdc_kN','VRdc1_kN','VRdc2_kN','k','rho_l']}
    checks = []
    def add(name,value,limit,unit,relation='<='):
        checks.append(dict(name=name,value=value,limit=limit,unit=unit,relation=relation,
                           ok=value<=limit if relation=='<=' else value>=limit,element=label))
    add('Armatures tendues',trace['As1_req_mm2']/100,a1['area_mm2']/100,'cm²')
    add('Armatures comprimées',trace['As2_req_mm2']/100,a2['area_mm2']/100,'cm²')
    add('Armatures maximales', (a1['area_mm2']+a2['area_mm2'])/100,trace['As_max_mm2']/100,'cm²')
    add('Espacement libre',clear_required,min(a1['clear'],a2['clear']),'mm')
    add('Contrainte acier ELS',sls['sigma_s_MPa'],.8*mat['fyk'],'MPa')
    add('Contrainte béton ELS',sls['sigma_c_MPa'],.6*mat['fck'],'MPa')
    add('Cisaillement sans armatures transversales',abs(V),shear_result['VRdc_kN'],'kN')
    sigma = min(mat['fyd'], abs(M)*1e6/(max(trace['z_mm'],1)*a1['area_mm2']))
    fbd = 2.25*.7*mat['fctm']/1.5
    basic = phi*sigma/(4*fbd)
    anchorage = max(basic,10*phi,100)
    # Secondary bars are specified along the transverse direction of each strip.
    distribution = max(.2*a1['area_mm2'],.001*bw*h)
    secondary = bars(distribution)
    return dict(label=label,face=face,thickness=thickness,width=width,M=abs(M),Ms=abs(Ms),V=abs(V),
                trace=trace,symmetric=symmetric,main=a1,opposite=a2,secondary=secondary,service=sls,shear=shear_result,
                links=dict(required=dense or pins,dense=dense,phi_mm=link_phi,offset_mm=link_offset),
                anchorage=anchorage,checks=checks,ok=all(c['ok'] for c in checks))


def run(m, geo, reaction):
    if not geo['ok']:
        return dict(sections=[],checks=[],pending=['BA suspendu. Compléter d’abord les contrôles et justifications géotechniques.'])
    g,s,l=m['geometry'],m['soil'],m['loads']
    H,t,stem,top,toe,heel=(g[k] for k in ['height','base','stem','top','toe','heel'])
    B=geo['width']
    kh=geo['wallEarth']['horizontal']
    ultimate=[r for r in geo['rows'] if r['ultimate']]
    characteristic=geo['rows'][-2]
    rows=[*ultimate,characteristic]
    sections=[]
    # Sample the main stem sections specified in ADETS figure 5.35.
    for fraction in [0,1/3,.5,2/3]:
        upper=H*(1-fraction)
        thickness=top+(stem-top)*(1-fraction)
        def stem_effort(row):
            permanent = row['factors'][1]*s['gamma']
            surcharge = row['factors'][2]*l['permanent']+row['factors'][3]*l['variable']
            M=kh*(permanent*upper**3/6+surcharge*upper**2/2)
            V=kh*(permanent*upper**2/2+surcharge*upper)
            return M,V
        values=[stem_effort(row) for row in rows]
        M=max(v[0] for v in values[:-1]); V=max(v[1] for v in values[:-1])
        sections.append(section_design('Voile · z = '+format(H*fraction, '.3f').rstrip('0').rstrip('.').replace('.', ',')+' m',thickness,M,values[-1][0],V,m,'Côté remblai'))
    for name,a,b,root,face in [('Patin',0,toe,toe,'Face inférieure'),('Talon',toe+stem,B,toe+stem,'Face supérieure')]:
        if b<=a:
            continue
        def base_load(row,x):
            gf,gs,gp,gq=row['factors']
            soil_height=max(0,g['depth']-t) if name=='Patin' else H+(x-toe-stem)*math.tan(math.radians(s['slope']))
            downward=gf*25*t+gs*s['gamma']*soil_height
            if name=='Talon':
                downward+=gp*l['permanent']+gq*l['variable']
                if g['type']=='counterfort':
                    rib_height=H*(B-x)/heel
                    downward+=(gf*25-gs*s['gamma'])*rib_height*g['rib']/g['spacing']
            return (reaction(row,B,x)-downward)*(1 if name=='Patin' else -1)
        moments=[integrate(lambda x:base_load(row,x)*abs(x-root),a,b) for row in rows]
        shears=[integrate(lambda x:base_load(row,x),a,b) for row in rows]
        for direction,caption in [(1,face),(-1,'Face opposée · inversion de flexion')]:
            M=max(0,max(direction*v for v in moments[:-1]))
            if M<=1e-8 and direction==-1:
                continue
            Ms=max(0,direction*moments[-1])
            V=max(abs(v) for v in shears[:-1])
            section=section_design(name+(' · inversion' if direction<0 else ''),t,M,Ms,V,m,caption)
            section['momentCases']=[dict(label=row['label'],M=value,V=shear_value) for row,value,shear_value in zip(rows,moments,shears)]
            sections.append(section)
    pending=['Longueurs d’ancrage calculées, formes, recouvrements et nœuds voile–semelle à justifier avant exécution.',
             'Ouverture des fissures, effets thermiques/retrait, exposition et durabilité à vérifier séparément.']
    if g['type']=='counterfort':
        span=g['spacing']-g['rib']
        permanent=1.35*(kh*s['gamma']*H+kh*l['permanent'])
        variable=1.5*kh*l['variable']
        pressure=permanent+variable
        service_pressure=kh*(s['gamma']*H+l['permanent']+l['variable'])
        sections.append(section_design('Voile entre contreforts · bande horizontale',stem,
                        pressure*span**2/8,service_pressure*span**2/8,pressure*span/2,m,'Deux faces, enveloppe travée/appui',symmetric=True))
        # Cantilever envelope also retained for the wall and heel; no beneficial two-way sharing.
        stem_root=sections[0]
        sections.append(section_design('Contrefort · section à la base',heel,stem_root['M']*g['spacing'],
                        stem_root['Ms']*g['spacing'],stem_root['V']*g['spacing'],m,'Arête arrière du contrefort',g['rib']))
        pending.append('Contreforts : enveloppe de poutres en console et bandes horizontales. Compléter le modèle de bielles-tirants, les nœuds et la flexion locale du talon. Aucun partage favorable entre plaques n’est crédité.')
    head_offset=max(section['links']['offset_mm'] for section in sections)
    if top*1000 - 2*(m['detailing']['cover']+head_offset) - 4*m['detailing']['phi'] < max(20,m['detailing']['phi'],m['detailing']['aggregate']+5):
        raise ValueError('Épaisseur en tête insuffisante pour les deux nappes, leurs maintiens et le passage du granulat.')
    return dict(sections=sections,checks=[check for section in sections for check in section['checks']],pending=pending)

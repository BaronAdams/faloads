"""Solid transverse walls attached to a straight wall: elastic section and strips.

Areas are disjoint. No flange width, connection capacity, seismic redistribution,
or beneficial lateral restraint is inferred from a drawing alone.
"""
import math


def section(g):
    L, t, H = g['length_m'], g['thickness_m'], g['height_m']
    stiffeners = g.get('stiffeners') or []
    if g.get('stiffenerLoadsConfirmed') is not True:
        raise ValueError('Confirmer les efforts, la référence des moments et les poids propres pour la section complète avec raidisseurs.')
    if not isinstance(stiffeners, list) or len(stiffeners) > 12:
        raise ValueError('Renseigner au plus douze raidisseurs.')
    if g['support'] not in ('two', 'cantilever'):
        raise ValueError('Avec des raidisseurs décrits, choisir deux rives ou console ; les maintiens latéraux sont déduits des raidisseurs.')
    parts = [dict(name='Voile', x=0., y=-t/2, dx=L, dy=t, axis='x', thickness=t, length=L)]
    described = []
    for i, r in enumerate(stiffeners):
        name = f'R{i+1}'
        values = [r.get(k) for k in ('position_m', 'length_m', 'thickness_m', 'height_m')]
        if not all(isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v) for v in values):
            raise ValueError(f'{name} : dimensions non finies.')
        x, length, width, h = values
        if x < 0 or width < .1 or width > 2 or x+width > L+1e-9 or length <= t or length > 30 or abs(h-H) > 1e-8:
            raise ValueError(f'{name} : le raidisseur doit être plein, de même hauteur que le voile, compris dans sa longueur et dépasser son épaisseur.')
        if r.get('side') not in ('both', 'A', 'B') or r.get('openings') is not False:
            raise ValueError(f'{name} : choisir la face et un raidisseur sans ouverture pour cette méthode.')
        if r.get('connectionConfirmed') is not True:
            raise ValueError(f'{name} : justifier la solidarité et la transmission des efforts avec le voile.')
        for previous in described:
            if x < previous['end_m']-1e-9 and x+width > previous['position_m']+1e-9:
                raise ValueError('Les raidisseurs ne doivent pas se recouvrir le long du voile.')
        projections = [('A', t/2, length-t)] if r['side']=='A' else [('B', t/2-length, length-t)] if r['side']=='B' else [('A', t/2, (length-t)/2), ('B', -length/2, (length-t)/2)]
        for face, y, span in projections:
            parts.append(dict(name=f'{name} · côté {face}', x=x, y=y, dx=width, dy=span, axis='y', thickness=width, length=span))
        eligible = width >= .5*t-1e-9 and length >= H/5-1e-9
        described.append(dict(r, name=name, end_m=x+width, eligible=eligible,
                              restraint_used=eligible and r.get('restraintConfirmed') is True and g['support']=='two'))
    A = sum(p['dx']*p['dy'] for p in parts)
    gx = sum(p['dx']*p['dy']*(p['x']+p['dx']/2) for p in parts)/A
    gy = sum(p['dx']*p['dy']*(p['y']+p['dy']/2) for p in parts)/A
    Ixx = Iyy = Ixy = 0.
    for p in parts:
        area = p['dx']*p['dy']; x=p['x']+p['dx']/2-gx; y=p['y']+p['dy']/2-gy
        Ixx += p['dx']*p['dy']**3/12 + area*y*y
        Iyy += p['dy']*p['dx']**3/12 + area*x*x
        Ixy += area*x*y
    return dict(area_m2=A, gx_m=gx, gy_m=gy, Ixx_m4=Ixx, Iyy_m4=Iyy, Ixy_m4=Ixy, parts=parts, stiffeners=described)


def strips(g, loads, effective_length, plain_resistance, fck):
    q=section(g); H=g['height_m']; L=g['length_m']; t=g['thickness_m']
    N=loads['NEd_kN']; mx=loads['MEd_out_kNm']; my=loads['MEd_in_kNm']
    reference=g.get('stiffenerMomentReference','wall')
    if reference not in ('wall','section'):raise ValueError('Référence des moments inconnue.')
    if reference=='wall':
        my+=N*(L/2-q['gx_m']);mx-=N*q['gy_m']
    q.update(moment_reference=reference,M_in_G_kNm=my,M_out_G_kNm=mx)
    determinant=q['Ixx_m4']*q['Iyy_m4']-q['Ixy_m4']**2
    if not math.isfinite(determinant) or determinant<=1e-18:raise ValueError('Section composée dégénérée.')
    a=(my*q['Ixx_m4']-mx*q['Ixy_m4'])/determinant
    b=(mx*q['Iyy_m4']-my*q['Ixy_m4'])/determinant
    panels=[]; left=0.; supported=False
    for r in sorted((r for r in q['stiffeners'] if r['restraint_used']), key=lambda r:r['position_m']):
        if r['position_m']-left>1e-8:
            support='four' if supported else 'three'
            l0,beta=effective_length(H,r['position_m']-left,support)
            panels.append(dict(start_m=left,end_m=r['position_m'],support=support,beta=beta,l0_m=l0))
        left=r['end_m']; supported=True
    if L-left>1e-8:
        support='three' if supported else g['support']
        l0,beta=effective_length(H,L-left,support)
        panels.append(dict(start_m=left,end_m=L,support=support,beta=beta,l0_m=l0))
    main_l0=max((p['l0_m'] for p in panels),default=2*H if g['support']=='cantilever' else H)
    q.update(stress_a_kPa_m=a,stress_b_kPa_m=b,stress_N_kPa=N/q['area_m2'],panels=panels)
    theta=1/200*max(2/3,min(1,2/math.sqrt(H)))
    result=[]
    for p in q['parts']:
        along_x=p['axis']=='x'; length=p['length']; thickness=p['thickness']
        l0=main_l0 if along_x else (2*H if g['support']=='cantilever' else H)
        lam=l0*math.sqrt(12)/thickness; ei=max(.02,theta*l0/2)
        xc=p['x']+p['dx']/2; yc=p['y']+p['dy']/2
        center=N/q['area_m2']+a*(xc-q['gx_m'])+b*(yc-q['gy_m'])
        gradient=a if along_x else b
        low=center-abs(gradient)*length/2; high=center+abs(gradient)*length/2
        compressed=length if low>=0 else min(length,max(0,high/abs(gradient))) if gradient else 0.
        limit=min(H/2,2*compressed/3) if compressed>0 else H/2
        count=max(1,math.ceil(length/limit)); width=length/count
        if len(result)+count>100:
            raise ValueError('Zone comprimée trop étroite ou trop de bandes pour cette étude ; traiter séparément les éléments.')
        p.update(l0_m=l0,beta=l0/H,lambda_=lam,NEd_kN=center*p['dx']*p['dy'],compressedLength_m=compressed,min_kN_m=low*thickness,max_kN_m=high*thickness)
        for i in range(count):
            offset=-length/2+(i+.5)*width
            x=xc+offset if along_x else xc; y=yc if along_x else yc+offset
            area=width*thickness; sigma=N/q['area_m2']+a*(x-q['gx_m'])+b*(y-q['gy_m'])
            ni=sigma*area
            # First moments include the within-strip linear field, for equilibrium traces.
            ix=thickness*width**3/12 if along_x else width*thickness**3/12
            iy=width*thickness**3/12 if along_x else thickness*width**3/12
            local_moment=(b if along_x else a)*width*thickness**3/12
            m0=max(abs(local_moment)+ni*ei,ni*max(.02,thickness/30)) if ni>0 else abs(local_moment)
            plain=plain_resistance(width,thickness,l0,m0/ni if ni>0 else 0,fck)
            result.append(dict(index=len(result)+1,element=p['name'],axis=p['axis'],x_m=x,y_m=y,
              width_m=width,thickness_m=thickness,l0_m=l0,lambda_=lam,ei_m=ei,NEd_kN=ni,
              section_M_in_kNm=ni*(x-q['gx_m'])+a*ix,section_M_out_kNm=ni*(y-q['gy_m'])+b*iy,
              local_M_kNm=local_moment,M0Ed_kNm=m0,**plain,
              plain_ok=ni>=0 and lam<=86 and ni<=min(plain['NRd1_kN'],plain['NRd12_kN'])))
    if len(result)>100:raise ValueError('Trop de bandes pour cette étude ; réduire le modèle ou traiter séparément les éléments.')
    return q,result,main_l0

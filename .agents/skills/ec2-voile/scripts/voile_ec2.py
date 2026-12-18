"""EC2 2004 solid wall with optional transverse stiffeners, strip method. SI geometry, kN, cm² steel.
Uses the existing flexion-composee strain compatibility engine unchanged.
No seismic design, openings, soil pressure or automatic 3D bracing analysis.
"""
import importlib.util
import math
import os
from pathlib import Path


def _fc():
    root=Path(os.environ.get('EC2_SKILLS_ROOT',Path(__file__).resolve().parents[2]))
    path=root/'ec2-flexion-composee/scripts/flexion_composee_ec2.py'
    if not path.exists() and not os.environ.get('EC2_SKILLS_ROOT'):
        # A fresh application checkout already contains the pinned dependency.
        bundled=Path(__file__).resolve().parents[4]/'public/ec2-engine/skills/ec2-flexion-composee/scripts/flexion_composee_ec2.py'
        if bundled.exists():path=bundled
    if not path.exists(): raise ValueError('Dépendance absente : ec2-flexion-composee/scripts/flexion_composee_ec2.py')
    spec=importlib.util.spec_from_file_location('wall_flexion',path)
    module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
    return module


def effective_length(height,length,support):
    if support=='cantilever': beta=2.
    elif support=='two': beta=1.
    elif support=='three': beta=1/(1+(height/(3*length))**2)
    elif support=='four': beta=1/(1+(height/length)**2) if length>=height else length/(2*height)
    else: raise ValueError('Liaisons du voile inconnues.')
    return beta*height,beta


def plain_resistance(width,t,l0,e,fck,gamma_c=1.5):
    fcd_pl=.8*fck/gamma_c
    phi=max(0.,min(1.14*(1-2*e/t)-.026*l0/t,1-2*e/t))
    return dict(fcd_pl_MPa=fcd_pl,phi=phi,NRd1_kN=max(0.,width*t*fcd_pl*(1-2*e/t)*1000),NRd12_kN=width*t*fcd_pl*phi*1000)


def _capacity(engine,N_kN,face_cm2):
    """Same EC2 parabola/rectangle laws, root interval extended near x=0."""
    As=face_cm2/1e4;N=N_kN/1000
    lo=engine.h*1e-7;hi=engine.h*1e6
    if engine.state(lo,As,As)['N']>N or engine.state(hi,As,As)['N']<N:return None
    for _ in range(75):
        mid=(lo+hi)/2
        if engine.state(mid,As,As)['N']<N:lo=mid
        else:hi=mid
    x=(lo+hi)/2;st=engine.state(x,As,As)
    return dict(x_m=x,yc_m=st['yc'],epsilon_sc=engine.eps(x,engine.dp),epsilon_s=engine.eps(x,engine.d),MRd_kNm=(st['MA']-N*(engine.d-engine.h/2))*1000,
                sigma_s_MPa=st['sigma_s'],sigma_sc_MPa=st['sigma_sc'],Fc_kN=st['Fc']*1000)


def run(m):
    FC=_fc();g=m['geometry'];mat=m['materials'];loads=m['loads'];det=m['detailing']
    L,t,H=g['length_m'],g['thickness_m'],g['height_m'];N=loads['NEd_kN'];Min=abs(loads['MEd_in_kNm']);Mout=abs(loads['MEd_out_kNm']);V=abs(loads['VEd_kN'])
    numeric=[L,t,H,N,Min,Mout,V,mat['fck'],mat['fyk'],det['cnom_mm'],det['dg_mm'],g['phi_ef']]
    if not all(math.isfinite(x) for x in numeric) or min(L,t,H)<=0:raise ValueError('Données du voile non finies ou géométrie non positive.')
    if H>30 or L>100 or not .1<=t<=2 or g['secondOrder'] not in ('courbure','rigidite'):raise ValueError('Géométrie ou méthode hors du domaine du modèle.')
    if det['horizontalPhi_mm'] not in (6,8,10,12,14,16) or not 0<=det.get('coverDev_mm',10)<=15:raise ValueError('Diamètre horizontal ou tolérance d’enrobage invalide.')
    if L<4*t:raise ValueError('Un voile doit avoir une longueur au moins égale à quatre fois son épaisseur. Utilisez le projet Poteau.')
    if not 400<=mat['fyk']<=600 or not 15<=det['cnom_mm']<=100 or not 5<=det['dg_mm']<=63 or g['phi_ef']<0:raise ValueError('Acier, enrobage, granulats ou fluage hors du domaine admis.')
    if not 12<=mat['fck']<=50:raise ValueError('Le calcul est limité aux bétons fck de 12 à 50 MPa.')
    if g.get('openings'):raise ValueError('Voile percé : décomposez les trumeaux et saisissez leurs efforts. Les facteurs de rive du voile plein ne s’appliquent pas.')
    if g['support'] in ('three','four') and g.get('returnsConfirmed') is not True:raise ValueError('Confirmez que les voiles de retour assurent réellement le maintien latéral (§12.6.5).')
    l0,beta=effective_length(H,L,g['support']);lam=l0*math.sqrt(12)/t;fcd=mat['fck']/1.5;fyd=mat['fyk']/1.15
    theta=1/200*max(2/3,min(1,2/math.sqrt(H)));ei=max(.02,theta*l0/2)
    # Plane-section in-plane stress, integrated over each strip, preserving N.
    n0=N/L;gradient=12*Min/L**3;nmin=n0-gradient*L/2;nmax=n0+gradient*L/2
    comp=L if nmin>=0 else max(0.,min(L,nmax/gradient)) if gradient else 0.
    limit=min(H/2,2*comp/3) if comp>0 else H/2
    count=max(1,math.ceil(L/max(.05,limit)));width=L/count
    if count>100 and not g.get('stiffeners'):raise ValueError('Zone comprimée trop étroite pour la méthode simplifiée par bandes. Étudiez les zones de rive séparément.')
    strips=[]
    if not g.get('stiffeners'):
        for i in range(count):
            y=-L/2+(i+.5)*width;Ni=(n0+gradient*y)*width
            # Uniform out-of-plane moment, adverse sign. Minimum eccentricity is a floor on the imperfect first-order moment, not another imperfection.
            M0=max(Mout*width/L+Ni*ei,Ni*max(.02,t/30)) if Ni>0 else Mout*width/L
            e=M0/Ni if Ni>0 else 0
            plain=plain_resistance(width,t,l0,e,mat['fck'])
            strips.append(dict(index=i+1,y_m=y,width_m=width,NEd_kN=Ni,M0Ed_kNm=M0,**plain,plain_ok=Ni>=0 and lam<=86 and Ni<=min(plain['NRd1_kN'],plain['NRd12_kN'])))
    section=None
    if g.get('stiffeners'):
        path=Path(__file__).with_name('stiffeners.py')
        spec=importlib.util.spec_from_file_location('wall_stiffeners',path)
        helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
        section,strips,l0=helper.strips(g,loads,effective_length,plain_resistance,mat['fck'])
        beta=l0/H;lam=l0*math.sqrt(12)/t;ei=max(.02,theta*l0/2);count=len(strips)
        nmin=section['parts'][0]['min_kN_m'];nmax=section['parts'][0]['max_kN_m'];comp=section['parts'][0]['compressedLength_m']
    for v in strips:
        v.setdefault('thickness_m',t);v.setdefault('l0_m',l0);v.setdefault('lambda_',lam)
    tmin=min(v['thickness_m'] for v in strips);tmax=max(v['thickness_m'] for v in strips)
    # The standard recommended 9.6.2 minimum is used (total, both faces).
    # French special interpolation is not used: NRd6 must be independently established.
    Asmin_m=.002*tmax*1e4;Asmax_m=.04*tmin*1e4
    choices=[]
    for phi in sorted(set(det['diameters_mm'])):
        if phi not in (8,10,12,14,16,20,25,32):continue
        if det['cnom_mm']<max(phi,det['horizontalPhi_mm'],10)+det.get('coverDev_mm',10):continue
        pins_four=not (phi<=16 and det['cnom_mm']>2*phi)
        link_phi=min(x for x in (6,8,10,12,14,16) if x>=max(det.get('linkPhi_mm',6),6,phi/4))
        for spacing in range(5,math.floor(min(40,3*tmin*100))+1):
            if spacing*10-phi<max(20,phi,det['dg_mm']+5):continue
            face=math.pi*phi**2/4/100*100/spacing;total=2*face
            if total<Asmin_m-1e-9 or total>Asmax_m+1e-9:continue
            dense=total>.02*tmin*1e4
            offset=link_phi if dense or pins_four else 0
            a=(det['cnom_mm']+offset+phi/2)/1000
            if 2*a>=tmin or tmin*1000-2*(det['cnom_mm']+offset)-2*phi-det['horizontalPhi_mm']*2<max(20,det['dg_mm']+5):continue
            evaluated=[];okay=True
            for s in strips:
                Ni=s['NEd_kN'];width=s['width_m'];ts=s['thickness_m'];ls=s['l0_m'];lams=s['lambda_'];d=ts-a;area=face*width;M=s['M0Ed_kNm'];second=None
                geom=FC.Geom(dict(type='rect',b_cm=width*100,h_cm=ts*100,d_cm=d*100,dp_cm=a*100))
                if Ni>0:
                    # Always include second order: no favourable λlim exemption.
                    if g['secondOrder']=='rigidite':
                        second=FC.rigidite_M2(geom,dict(fck=mat['fck'],fcd=fcd,fyd=fyd),Ni,M,area,g['phi_ef'],ls,lams,8)
                        if not second['NB_gt_NEd']:okay=False;break
                    else:
                        second=FC.courbure_M2(geom,dict(fck=mat['fck'],fcd=fcd,fyd=fyd),Ni,M,area,g['phi_ef'],ls,lams,8,.4)
                        if not second['n_lt_nu']:okay=False;break
                    M=second['MEd_kNm']
                    engine=FC.RectEngine(width,ts,d,a,fcd,fyd);cap=_capacity(engine,Ni,area)
                    if cap is None or cap['MRd_kNm']<M-1e-6:okay=False;break
                else:
                    # Steel-only equilibrium is conservative, no concrete credited.
                    force=abs(Ni)/2+M/(ts-2*a)
                    cap=dict(MRd_kNm=max(0,(area*fyd/10-abs(Ni)/2)*(ts-2*a)),steelOnly=True)
                    if area*fyd/10<force-1e-6:okay=False;break
                evaluated.append(dict(**s,MEd_kNm=M,capacity=cap,second_order=second,d_m=d,dp_m=a))
            if okay:choices.append(dict(phi_mm=phi,spacing_cm=spacing,As_face_cm2_m=face,As_total_cm2_m=total,linkOffset_mm=offset,linkPhi_mm=link_phi,strips=evaluated))
    if not choices:raise ValueError('Aucun ferraillage dans les diamètres autorisés ne satisfait la résistance et les espacements. Augmentez l’épaisseur ou les diamètres.')
    chosen=min(choices,key=lambda c:(c['As_total_cm2_m'],c['phi_mm']));face=chosen['As_face_cm2_m']
    # Horizontal minimum: recommended EC2 9.6.3 applied on EACH face, conservative
    # against the supplied example which halves its total value once more.
    Ash_face=max(.25*chosen['As_total_cm2_m'],.001*tmax*1e4)
    ph=det['horizontalPhi_mm'];maxs=min(40,math.pi*ph**2/4/100*100/Ash_face)
    sh=math.floor(maxs*10)/10
    if sh<5 or sh*10-ph<max(20,ph,det['dg_mm']+5):raise ValueError('Aciers horizontaux non logeables : augmentez leur diamètre ou l’épaisseur.')
    actualh=math.pi*ph**2/4/100*100/sh
    allstrips=chosen.pop('strips');theory=0.
    # Theoretical symmetric vertical steel with the same physical bar axis.
    # Solve by bisection INCLUDING second order with the trial area.
    for s in allstrips:
        ni=s['NEd_kN'];width=s['width_m'];ts=s['thickness_m'];ls=s['l0_m'];lams=s['lambda_'];a=s['dp_m'];geom=FC.Geom(dict(type='rect',b_cm=width*100,h_cm=ts*100,d_cm=(ts-a)*100,dp_cm=a*100))
        eng=FC.RectEngine(width,ts,ts-a,a,fcd,fyd)
        def passes(A):
            if ni<=0:return A*fyd/10>=abs(ni)/2+s['M0Ed_kNm']/(ts-2*a)
            fn=FC.rigidite_M2 if g['secondOrder']=='rigidite' else FC.courbure_M2
            info=fn(geom,dict(fck=mat['fck'],fcd=fcd,fyd=fyd),ni,s['M0Ed_kNm'],A,g['phi_ef'],ls,lams,8) if g['secondOrder']=='rigidite' else fn(geom,dict(fck=mat['fck'],fcd=fcd,fyd=fyd),ni,s['M0Ed_kNm'],A,g['phi_ef'],ls,lams,8,.4)
            cap=_capacity(eng,ni,A)
            return info.get('NB_gt_NEd',info.get('n_lt_nu',False)) and cap is not None and cap['MRd_kNm']>=info['MEd_kNm']
        lo=Asmin_m*width/2 if g['secondOrder']=='rigidite' else 0.;hi=face*width
        for _ in range(45):
            mid=(lo+hi)/2
            if passes(mid):hi=mid
            else:lo=mid
        theory=max(theory,2*hi/width)
    if theory<1e-6:theory=0.
    # Shear without shear reinforcement, 6.2.2: conservative no credit for N,
    # actual tensile vertical reinforcement assigned along the wall length.
    d_in=L-(det['cnom_mm']+chosen['linkOffset_mm']+chosen['phi_mm']/2)/1000
    rho=min(.02,face*L/1e4/(t*d_in));k=min(2,1+math.sqrt(.2/d_in))
    vRdc=max(.18/1.5*k*(100*rho*mat['fck'])**(1/3),.035*k**1.5*math.sqrt(mat['fck']))
    VRdc=vRdc*t*d_in*1000
    # If shear needs a truss model it is explicitly unsatisfied, no fake pass.
    dense=chosen['As_total_cm2_m']>.02*tmin*1e4
    pins_four=not (chosen['phi_mm']<=16 and det['cnom_mm']>2*chosen['phi_mm'])
    ties=dense or pins_four
    checks=[dict(name='Flexion composée et second ordre — toutes les bandes',ok=True),dict(name='Cisaillement sans armatures calculées d’effort tranchant',ok=V<=VRdc,value=V,limit=VRdc,unit='kN'),dict(name='Armatures verticales minimales et maximales',ok=Asmin_m<=chosen['As_total_cm2_m']<=Asmax_m),dict(name='Espacements verticaux et horizontaux',ok=True)]
    if dense:checks.append(dict(name='Épingles : règles des poteaux et zones de recouvrement à justifier (> 2 % Ac)',ok=False))
    elif pins_four:checks.append(dict(name='Au moins 4 armatures transversales/m² : implantation et ancrages à justifier (§9.6.4)',ok=False))
    limits=['Voile plein rectangulaire, non sismique, méthode des bandes verticales sous N et moment dans le plan. Redistribution spatiale des efforts non calculée.',
      'Moments hors plan répartis uniformément. Les efforts ELU sont à envelopper pour chaque combinaison et chaque sens du vent.',
      'ELS (contraintes, fissuration, flèche), enrobage de durabilité, feu, ouvertures, reprises de bétonnage et ancrages des attentes restent à vérifier.',
      'Si VEd > VRd,c, un dimensionnement par bielles-tirants avec vérification de VRd,max reste nécessaire ; le projet ne conclut pas à la conformité.']
    if section:
        checks.append(dict(name='Jonctions voile–raidisseurs, ancrages et efforts de liaison à justifier',ok=False))
        limits[0]='Voile plein avec murs transversaux pleins et solidaires. Répartition élastique des sollicitations par la section composée, puis calcul local par bandes ; aucune redistribution plastique ou analyse spatiale du bâtiment.'
        limits[1]='Les moments sont transportés au centre G selon la référence choisie ; x suit la longueur du voile, y vers la face A. Les signes des deux moments sont conservés. Les poids propres sont déjà compris dans NEd.'
        limits.append('Ferraillage uniforme enveloppé sur les différentes parties. La résistance des jonctions et le cisaillement des raidisseurs ne sont pas vérifiés automatiquement ; la réduction 0,85 des liaisons rigides n’est pas appliquée.')
    return dict(kind='rc-wall',all_ok=all(c['ok'] for c in checks),scope_complete=False,checks=checks,warnings=[],notes=['Minimum vertical recommandé EC2 9.6.2 : 0,002 Ac total. Minimum horizontal EC2 9.6.3 appliqué par face ; pas de réduction française sans NRd6 calculé.'],limits=limits,
      geometry=dict(length_m=L,thickness_m=t,height_m=H,l0_m=l0,beta=beta,lambda_=lam,ei_m=ei,bands=count,section=section),materials=dict(fcd_MPa=fcd,fyd_MPa=fyd),stress=dict(min_kN_m=nmin,max_kN_m=nmax,compressedLength_m=comp),
      reinforcement=dict(**chosen,As_required_cm2_m=max(Asmin_m,theory),As_calculated_cm2_m=theory,As_min_cm2_m=Asmin_m,As_max_cm2_m=Asmax_m,thickness_min_m=tmin,thickness_max_m=tmax,horizontalPhi_mm=ph,horizontalSpacing_cm=sh,Ash_face_cm2_m=actualh,linksRequired=ties),strips=allstrips,shear=dict(VEd_kN=V,VRdc_kN=VRdc,rho=rho,k=k,d_m=d_in),plain_ok=all(s['plain_ok'] for s in strips))

if __name__=='__main__':
    import json,sys
    payload=json.load(open(sys.argv[1])) if len(sys.argv)>1 else json.load(sys.stdin)
    print(json.dumps(run(payload),ensure_ascii=False,allow_nan=False,indent=2))

"""EC2 2004 §§8.3–8.5: physical end details and link hooks.

No favourable shape reduction is taken for longitudinal bends. The straight
anchorage demand is retained along the centre-line. Concrete inside a bend is
checked with (8.1); no cross-bar exemption is assumed. Compression stays straight.
"""
import math
from beam_sections import anchorage, area


def mandrel_min(phi):
    return (4 if phi<=16 else 7)*phi


def stirrup_detail(section,det):
    phi=det['phi_t_mm'];angle=det.get('stirrup_hook_deg',135)
    if angle not in (90,135):raise ValueError('Crochets des cadres : choisir 90° ou 135°.')
    dm=max(mandrel_min(phi),det.get('stirrup_mandrel_mm',0))
    minimum=max((5 if angle==135 else 10)*phi,50 if angle==135 else 70)
    tail=max(minimum,det.get('stirrup_tail_cm',0)*10)
    c=det['cnom_mm'];radius=(dm+phi)/2
    width=section['bw_cm']*10-2*c-phi;height=section['h_cm']*10-2*c-phi
    # Hooks turn into the cage. Reserve the complete centre-line and bar radius.
    if angle==135:
        reach=(1+1/math.sqrt(2))*radius+tail/math.sqrt(2)+phi/2
    else:
        reach=radius+tail+phi/2
    fits=width>=max(2*radius,reach) and height>=max(2*radius,reach)
    return dict(angle_deg=angle,phi_mm=phi,mandrel_mm=dm,radius_mm=radius,
                minimum_tail_mm=minimum,tail_mm=tail,fits=fits,
                source='EN 1992-1-1:2004, 8.3, tableau 8.1N et figure 8.5')


def end_anchorage(mat,phi,sigma,cover,clear,width,height,offset,det,side,good_bond=True,compression=False):
    if compression:sigma=mat['fyd']
    base=anchorage(mat,phi,sigma,cover,clear,good_bond,compression)
    setting=det.get('anchorage',{})
    mode=setting.get(side,'auto')
    if mode not in ('auto','straight','bend90'):raise ValueError('Ancrage longitudinal inconnu.')
    # The demand is measured along the centre-line. Use the un-reduced lb,rqd
    # for bends; alpha1..alpha5=1 avoids claiming a reduction without confinement.
    lbd=base['lbd_mm']
    available=width-cover-det['phi_t_mm']-phi/2
    out=dict(base,shape='straight',requested=mode,compression=compression,
             available_mm=available,extension_mm=lbd,length_mm=lbd,rise_mm=0.,
             points_mm=[[0.,0.],[lbd,0.]],fits=lbd<=available+1e-8,
             source='EN 1992-1-1:2004, 8.3–8.4')
    if compression or mode=='straight':
        return out
    required=math.ceil(max(base['lb_rqd_mm'],base['minimum_mm'])/10)*10
    smallest=max(mandrel_min(phi),setting.get('mandrel_mm',0))
    minimum_tail=max(5*phi,setting.get('tail_cm',0)*10)
    vertical=height-offset-cover-det['phi_t_mm']-phi/2
    ab=min(cover+phi/2,(clear+phi)/2)
    force=area(phi)*min(max(0,sigma),mat['fyd'])
    bond=math.pi*phi*base['fbd_MPa']
    best=None
    # Select the smallest safe mandrel, then the shortest physical development.
    for dm in range(math.ceil(smallest/5)*5,math.floor(2*available-phi)+1,5):
        radius=(dm+phi)/2;arc=math.pi*radius/2
        force_limit=dm*mat['fcd']/(1/ab+1/(2*phi))
        straight=max(0.,(force-force_limit)/bond,required-arc-vertical+radius)
        if straight+radius>available+1e-8:continue
        tail=max(minimum_tail,required-straight-arc)
        if radius+tail>vertical+1e-8:continue
        residual=max(0,force-bond*straight)
        concrete_dm=residual*(1/ab+1/(2*phi))/mat['fcd']
        points=[[0.,0.],[straight,0.]]
        points.extend([straight+radius*math.sin(math.pi*k/48),radius*(1-math.cos(math.pi*k/48))] for k in range(1,25))
        points.append([straight+radius,radius+tail])
        best=dict(out,shape='bend90',fits=True,lbd_mm=required,alpha1=1.,alpha2=1.,
                  mandrel_mm=dm,minimum_mandrel_mm=mandrel_min(phi),concrete_mandrel_mm=concrete_dm,
                  straight_mm=straight,tail_mm=tail,radius_mm=radius,rise_mm=radius+tail,
                  extension_mm=straight+radius,length_mm=straight+arc+tail,
                  Fbt_kN=residual/1000,ab_mm=ab,points_mm=points)
        break
    if best:return best
    if mode=='auto' and out['fits']:return dict(out,reason='Ancrage droit retenu : aucun coude vérifié ne tient dans la géométrie disponible.')
    # Keep an explicit failed straight detail rather than drawing a hook which
    # cannot fit, or marking a decorative curve as a verified anchorage.
    return dict(out,fits=False,bend_unavailable=True,
                reason='Coude à 90° impossible : largeur, hauteur ou mandrin requis insuffisant. Élargir l’appui/la section ou revoir le détail.')

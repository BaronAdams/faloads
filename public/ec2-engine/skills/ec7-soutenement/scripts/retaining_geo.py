"""NF P94-281, Cerema 2017. Static drained, horizontal footing, uniform backfill.
Units m, kN, kPa, degrees. No favourable passive pressure or soil cohesion.
"""
from itertools import product
import math


def check(name, value, limit, unit="", relation="<="):
    ok = value <= limit if relation == "<=" else value >= limit
    return dict(name=name, value=value, limit=limit, unit=unit, relation=relation, ok=bool(ok))


def coulomb(phi_deg, beta_deg, delta_deg=0):
    """Vertical plane, planar active wedge. delta is downward from horizontal."""
    if not 0 <= beta_deg < phi_deg < 90 or not 0 <= delta_deg <= phi_deg:
        raise ValueError("Coulomb exige 0 ≤ pente β < φ et 0 ≤ δ ≤ φ.")
    phi, beta, delta = map(math.radians, (phi_deg, beta_deg, delta_deg))
    root = math.sin(phi + delta) * math.sin(phi - beta) / (math.cos(delta) * math.cos(beta))
    total = math.cos(phi) ** 2 / (math.cos(delta) * (1 + math.sqrt(root)) ** 2)
    return dict(total=total, horizontal=total * math.cos(delta), vertical=total * math.sin(delta))


def contact(V, M, width):
    """M about footing centre, positive resultant toward the toe x=0."""
    if V <= 0:
        return dict(e=0, effective=0, contact=0, left=0, right=0, peak=0)
    e = M / V
    effective = max(0, width - 2 * abs(e))
    if abs(e) <= width / 6:
        left = V / width * (1 + 6 * e / width)
        right = V / width * (1 - 6 * e / width)
        return dict(e=e, effective=effective, contact=1, left=left, right=right, peak=max(left, right))
    compressed = max(0, 3 * (width / 2 - abs(e)))
    peak = 2 * V / compressed if compressed else 0
    return dict(e=e, effective=effective, contact=compressed / width, left=peak if e > 0 else 0,
                right=peak if e < 0 else 0, peak=peak)


def reaction(row, width, x):
    if row["contact"] == 1:
        return row["left"] + (row["right"] - row["left"]) * x / width
    span = row["contact"] * width
    if span <= 0:
        return 0
    return row["peak"] * max(0, 1 - x / span) if row["e"] >= 0 else row["peak"] * max(0, 1 - (width - x) / span)


def verify_resultant(V, H, M, B, net, q0, delta, ultimate=True, model=1):
    c = contact(V, M, B)
    resistance = c["effective"] * net / ((1.4 if ultimate else 2.3) * model)
    r0 = B * q0
    sliding = max(0, V) * math.tan(math.radians(delta)) / (1.1 * .9)
    checks = [
        check("Compression verticale", V, 0, "kN/m", ">="),
        check("Excentrement", 1 / 15 if ultimate else .5, c["effective"] / B, ""),
        check("Précautions au-delà de B/3", abs(c["e"]), B / 3, "m"),
        check("Portance nette", V - r0, resistance, "kN/m"),
    ]
    if ultimate:
        checks.append(check("Glissement drainé", abs(H), sliding, "kN/m"))
    return dict(V=V, H=H, M=M, R0=r0, resistance=resistance, sliding=sliding, **c, checks=checks)


def menard(B, L, q, initial, Ec, Ed, alpha):
    if min(B, L, Ec, Ed, alpha) <= 0 or alpha > 1 or q <= initial:
        raise ValueError("Ménard exige des modules positifs, 0 < α ≤ 1 et une surcharge positive.")
    width = min(B, L)
    ratio = min(20, max(B, L) / width)
    shapes = [(1,1.1,1.12),(2,1.2,1.53),(3,1.3,1.78),(5,1.4,2.14),(20,1.5,2.65)]
    for a, b in zip(shapes, shapes[1:]):
        if ratio <= b[0]:
            fraction = (ratio - a[0]) / (b[0] - a[0])
            lc = a[1] + fraction * (b[1] - a[1])
            ld = a[2] + fraction * (b[2] - a[2])
            break
    increment = q - initial
    sc = alpha * increment * lc * width / (9 * Ec)
    sd = 2 * increment * .6 * (ld * width / .6) ** alpha / (9 * Ed)
    return dict(sc=sc, sd=sd, total=sc + sd, lc=lc, ld=ld, q=q, effectiveWidth=width)


def run(m):
    g, s, loads = m['geometry'], m['soil'], m['loads']
    H, t, stem, top, toe, heel = (g[k] for k in ['height','base','stem','top','toe','heel'])
    B = toe + stem + heel
    if top > stem or g['depth'] < t or g['depth'] > H+t or B <= stem or g['length'] < B:
        raise ValueError("Revoir les cotes, l’épaisseur en tête, l’encastrement ou la longueur du mur.")
    if g['type'] == 'l' and toe != 0:
        raise ValueError("Le mur en L retient un patin nul et un talon côté remblai.")
    if g['type'] == 'counterfort' and (heel <= 0 or g['rib'] >= g['spacing']):
        raise ValueError("Les contreforts exigent un talon et une épaisseur inférieure à leur entraxe.")
    if g['type'] != 'gravity' and abs(top-stem) > 1e-9:
        raise ValueError("Les murs en T, en L et à contreforts utilisent un voile d’épaisseur constante.")
    if s['delta'] > s['phi']:
        raise ValueError("Le frottement de base ne peut dépasser φ dans le domaine retenu.")
    beta = math.radians(s['slope'])
    earth = coulomb(s['phi'], s['slope'], s['slope'])
    wall = coulomb(s['phi'], s['slope'], 0)
    x_back = toe + stem
    screen_height = H + heel * math.tan(beta) + t
    # Trapezoid with vertical back face, front batter.
    rectangle = top * H
    triangle = (stem - top) * H / 2
    area = rectangle + triangle
    centroid = (rectangle * (x_back - top / 2) + triangle * (toe + 2 * (stem-top) / 3)) / area
    rib_volume = heel * H / 2 * g['rib'] / g['spacing'] if g['type'] == 'counterfort' else 0
    rib_x = x_back + heel / 3
    soil_area = H * heel + math.tan(beta) * heel * heel / 2
    soil_moment = H * heel * (x_back + heel/2) + math.tan(beta) * heel * heel / 2 * (x_back + 2*heel/3)
    front_area = toe * max(0, g['depth']-t)
    concrete_V = 25 * (B*t + area + rib_volume)
    concrete_moment = 25 * (area * (B/2-centroid) + rib_volume * (B/2-rib_x))
    soil_V = s['gamma'] * (soil_area + front_area - rib_volume)
    soil_centre_moment = s['gamma'] * (soil_area * B/2 - soil_moment + front_area*(B/2-toe/2) - rib_volume*(B/2-rib_x))
    ph = .5 * s['gamma'] * screen_height ** 2 * earth['horizontal']
    pv = .5 * s['gamma'] * screen_height ** 2 * earth['vertical']
    groups = [
      dict(name='Poids propre du béton', V=concrete_V, H=0, M=concrete_moment),
      dict(name='Remblai et poussée permanente', V=soil_V+pv, H=ph, M=soil_centre_moment+ph*screen_height/3-pv*B/2),
    ]
    for label, q in [('Surcharge permanente', loads['permanent']), ('Surcharge variable', loads['variable'])]:
        qh = q * screen_height * earth['horizontal']
        qv = q * screen_height * earth['vertical']
        groups.append(dict(name=label, V=q*heel+qv, H=qh,
                           M=q*heel*(B/2-x_back-heel/2)+qh*screen_height/2-qv*B/2))
    # Individual characteristic forces at their physical points of application.
    # They are a decomposition of groups, never additional loads.
    forces = []
    def force(code, name, group, V, horizontal, x, z):
        if abs(V)+abs(horizontal) > 1e-10:
            forces.append(dict(id=code,name=name,group=group,V=V,H=horizontal,x=x,z=z,
                               M=V*(B/2-x)+horizontal*z))
    force('G1','Poids de la semelle',0,25*B*t,0,B/2,t/2)
    stem_z=t+(rectangle*H/2+triangle*H/3)/area
    force('G2','Poids du voile',0,25*area,0,centroid,stem_z)
    force('G3','Poids des contreforts',0,25*rib_volume,0,rib_x,t+H/3)
    net_soil=soil_area-rib_volume
    soil_z_moment=t*soil_area+(H*H*heel+H*math.tan(beta)*heel**2+math.tan(beta)**2*heel**3/3)/2-rib_volume*(t+H/3)
    if net_soil>0:
        force('G4','Terres sur le talon',1,s['gamma']*net_soil,0,(soil_moment-rib_volume*rib_x)/net_soil,soil_z_moment/net_soil)
    force('G5','Terres sur le patin',1,s['gamma']*front_area,0,toe/2,(g['depth']+t)/2)
    force('P1','Poussée des terres',1,pv,ph,B,screen_height/3)
    for code, label, q, group in [('G6','Surcharge permanente',loads['permanent'],2),('Q1','Surcharge variable',loads['variable'],3)]:
        force(code,label+' sur talon',group,q*heel,0,x_back+heel/2,t+H+heel*math.tan(beta)/2)
        force('P2' if group==2 else 'P3','Poussée de '+('g' if group==2 else 'q'),group,q*screen_height*earth['vertical'],q*screen_height*earth['horizontal'],B,screen_height/2)
    rows = []
    factors = list(product([1,1.35], repeat=3))
    for weights in factors:
        for variable in ([0,1.5] if loads['variable'] else [0]):
            w = [*weights, variable]
            V,Hd,M = [sum(a[k]*f for a,f in zip(groups,w)) for k in ['V','H','M']]
            row = verify_resultant(V,Hd,M,B,s['net'],s['q0'],s['delta'],True,1 if s['bearingMethod']=='insitu' else 1.7)
            rows.append(dict(label='ELU ' + str(len(rows)+1), factors=w, ultimate=True, **row))
    for name, qfactor in [('ELS caractéristique',1),('ELS quasi-permanent',loads['psi2'])]:
        w = [1,1,1,qfactor]
        V,Hd,M = [sum(a[k]*f for a,f in zip(groups,w)) for k in ['V','H','M']]
        rows.append(dict(label=name, factors=w, ultimate=False,
                         **verify_resultant(V,Hd,M,B,s['net'],s['q0'],s['delta'],False,1 if s['bearingMethod']=='insitu' else 1.7)))
    checks = [dict(c, element=row['label']) for row in rows for c in row['checks']]
    pending = []
    if not s['net'] or not s['soilReference'].strip():
        pending.append('Renseigner qnet corrigé pour l’inclinaison et le site, sa méthode et la référence géotechnique.')
    if not s['stabilityReference'].strip():
        pending.append('Stabilité générale du site à justifier en approche 3.')
    if not s['displacementReference'].strip():
        pending.append('Déplacements différentiels et rotations à justifier dans l’étude géotechnique.')
    if s['water']:
        pending.append('Nappe ou écoulement déclaré. Compléter les poussées d’eau, sous-pressions et états limites HYD/UPL avec une étude adaptée.')
    settlement = None
    if s['settlement']:
        qp = rows[-1]
        try:
            settlement = menard(qp['effective'],g['length'],qp['V']/qp['effective'] if qp['effective'] else 0,
                                s['initial'],s['Ec'],s['Ed'],s['alpha'])
            checks.append(check('Tassement final Ménard',settlement['total'],s['allowable'],'mm'))
        except ValueError as error:
            pending.append(str(error))
    elif not s['settlementReference'].strip():
        pending.append('Tassement total à calculer ou à justifier par une référence externe.')
    sliding_rows=[row for row in rows if row['ultimate']]
    governing=max(sliding_rows,key=lambda row:abs(row['H'])-row['sliding'])
    missing=max(0,abs(governing['H'])-governing['sliding'])
    key_assessment=dict(case=governing['label'],demand=abs(governing['H']),resistance=governing['sliding'],
                        reserve=governing['sliding']-abs(governing['H']),additional=missing,
                        sliding_ok=missing==0,needed=missing>0,
                        conclusion='Bêche non nécessaire au seul titre du glissement.' if missing==0 else
                        'Résistance complémentaire requise. Étudier une bêche ou modifier la fondation ; la bêche n’est pas dimensionnée par ce contrôle.')
    return dict(width=B, screenHeight=screen_height, soilArea=soil_area, stemArea=area, stemCentroid=centroid,
                earth=earth, wallEarth=wall, actions=groups, forces=forces, key=key_assessment, rows=rows, checks=checks, pending=pending,
                settlement=settlement, ok=not pending and all(c['ok'] for c in checks))

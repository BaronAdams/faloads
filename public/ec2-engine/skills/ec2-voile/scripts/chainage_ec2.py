"""EC2 9.10 robustness ties + professional detailing figures 4.40–4.41.
Area minima are NOT general design forces; a vertical robustness tie requires an
explicit accidental force. Structural steel already present may contribute.
"""
import math
MINIMA={'CH':1.2,'CV':1.2,'RH':.8,'RV':.68,'RH1':1.88,'AT':.8,'AV':.48,'AH':.96,'structural':0.}
PER_METRE={'AT','AV','AH'}

def run(m):
    g=m['geometry'];mat=m['materials'];d=m['detailing'];load=m['loads'];role=m['role']
    if role not in MINIMA:raise ValueError('Rôle du chaînage inconnu.')
    if role=='structural' and load['NEd_kN']<=0:raise ValueError('Le chaînage de robustesse exige un effort de traction de calcul, issu de la situation accidentelle ou de la règle EC2 9.10 applicable.')
    if not 12<=mat['fck']<=50 or not 400<=mat['fyk']<=600:raise ValueError('Béton fck12–50 MPa et acier fyk400–600 MPa requis.')
    b,h=g['b_m'],g['h_m'];fyd=mat['fyk']/1.15
    if min(b,h,g['length_m'])<=0 or not all(math.isfinite(x) for x in [b,h,g['length_m'],load['NEd_kN'],fyd,d['cnom_mm']]):raise ValueError('Géométrie ou actions invalides.')
    if not 0<g['influence_m']<=10 or not math.isfinite(g['influence_m']) or not 15<=d['cnom_mm']<=100 or not 0<=d.get('coverDev_mm',10)<=15 or d['linkPhi_mm'] not in (6,8,10,12):raise ValueError('Influence, enrobage ou diamètre de cadre invalide.')
    if load['NEd_kN']<0:raise ValueError('Une traction positive est requise. La compression relève du calcul en flexion composée.')
    constructive=MINIMA[role]*500/mat['fyk']*(g['influence_m'] if role in PER_METRE else 1)
    theory=load['NEd_kN']*10/fyd;required=max(constructive,theory);choices=[]
    for phi in sorted(set(d['diameters_mm'])):
        if phi not in (8,10,12,14,16,20,25,32):continue
        if d['cnom_mm']<max(phi,d['linkPhi_mm'],10)+d.get('coverDev_mm',10):continue
        area=math.pi*phi**2/400;n=max(2,math.ceil(required/area-1e-10));n+=n%2
        # Two longitudinal faces with evenly distributed bars, not fictitious
        # bars overlapping at corners. Pair counts are actual bars per face.
        per=n//2;axis=d['cnom_mm']+d['linkPhi_mm']+phi/2
        clear=(b*1000-2*axis)/(per-1)-phi if per>1 else b*1000-2*axis-phi
        gap=h*1000-2*axis-phi
        if clear<max(20,phi,d['dg_mm']+5) or gap<max(20,phi,d['dg_mm']+5):continue
        choices.append(dict(n=n,phi_mm=phi,As_real_cm2=n*area,clear_mm=clear))
    if not choices:raise ValueError('Aucune nomenclature ne respecte l’enrobage et les espacements. Agrandissez le chaînage ou les diamètres autorisés.')
    selected=min(choices,key=lambda c:(c['As_real_cm2'],c['n'],c['phi_mm']))
    phi=selected['phi_mm'];fctm=.3*mat['fck']**(2/3);fctd=.7*fctm/1.5;fbd=2.25*fctd
    sigma=load['NEd_kN']*10/selected['As_real_cm2'] if load['NEd_kN']>0 else fyd
    lb=phi/4*sigma/fbd;lbd=max(lb,.3*lb,10*phi,100)
    checks=[dict(name='Section réelle ≥ section requise',ok=selected['As_real_cm2']>=required,value=selected['As_real_cm2'],limit=required,unit='cm²'),dict(name='Enrobage de liaison et espacements libres',ok=True)]
    continuous=g['continuityConfirmed'] is True;checks.append(dict(name='Continuité et ancrage dans les éléments adjacents confirmés',ok=continuous))
    if role=='AV':checks.append(dict(name='Espacement des liaisons AV ≤ 0,50 m',ok=g['influence_m']<=.5))
    if role=='AH':checks.append(dict(name='Espacement des liaisons AH ≤ 0,33 m',ok=g['influence_m']<=.33))
    return dict(kind='rc-tie',all_ok=all(c['ok'] for c in checks),scope_complete=False,checks=checks,warnings=[],notes=['Les minima des figures 4.40–4.41 sont des dispositions constructives, pas les forces générales de robustesse du §9.10.','Les armatures de structure déjà présentes peuvent contribuer si leur continuité et leurs ancrages sont justifiés.'],limits=['Traction axiale et dispositions constructives, hors séisme. Enrobage de durabilité à confirmer. La flexion, l’effort tranchant et le confinement d’un chaînage porteur ne sont pas dimensionnés.','Effort de robustesse à déterminer selon la situation de projet et l’annexe nationale ; aucune force de chaînage vertical n’est inventée.','Longueur d’ancrage indicative : bonnes conditions d’adhérence, α1…α5 = 1, sans vérification de la place disponible dans les nœuds. Recouvrements et assemblages à justifier.'],role=role,reinforcement=dict(**selected,As_calculated_cm2=theory,As_constructive_cm2=constructive,As_required_cm2=required),anchorage=dict(fbd_MPa=fbd,sigma_s_MPa=sigma,lbd_m=lbd/1000,mandrel_mm=(4 if phi<=16 else 7)*phi),materials=dict(fyd_MPa=fyd),geometry=g)

if __name__=='__main__':
    import json,sys
    payload=json.load(open(sys.argv[1])) if len(sys.argv)>1 else json.load(sys.stdin)
    print(json.dumps(run(payload),ensure_ascii=False,allow_nan=False,indent=2))

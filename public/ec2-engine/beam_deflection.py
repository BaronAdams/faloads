"""EC2 7.4.3 curvature integration for constant-section G/Q beams.

Linear creep, small displacements, zero support settlements. First-generation
EC2 7.18–7.21. Section properties use gross concrete + alpha_e*steel, as in
this application's supplied flexion course (steel displacement neglected).
No ULS redistribution and no fictitious scaling of a ULS displacement.
"""
import math
from beam_design import gauss, moments, value
from beam_reinforcement import physical_bars

ES=200000.


def section_states(sec, bottom, top, E, fct, negative=False):
    """Return both homogenised states, even before first cracking (mm, MPa)."""
    h=sec['h_cm']*10;bw=sec['bw_cm']*10;ae=ES/E
    flange=sec['type']=='t'
    bf=sec['beff_cm']*10 if flange else bw
    hf=sec['hf_cm']*10 if flange else 0.
    bands=[(0.,h,bw)]
    if flange:bands.append((h-hf,h,bf-bw) if negative else (0.,hf,bf-bw))
    rods=[(h-b['offset_mm'],math.pi*b['phi_mm']**2/4) for b in physical_bars(bottom)]
    rods += [(b['offset_mm'],math.pi*b['phi_mm']**2/4) for b in physical_bars(top)]
    if negative:rods=[(h-y,a) for y,a in rods]
    Ac=sum((b-a)*w for a,b,w in bands)
    first=sum((b*b-a*a)*w/2 for a,b,w in bands)
    second=sum((b**3-a**3)*w/3 for a,b,w in bands)
    A=Ac+ae*sum(a for y,a in rods)
    v=(first+ae*sum(y*a for y,a in rods))/A
    I1=second+ae*sum(y*y*a for y,a in rods)-A*v*v
    def equilibrium(x):
        return sum(w*(x*(min(x,b)-a)-(min(x,b)**2-a*a)/2) for a,b,w in bands if x>a)+ae*sum(a*(x-y) for y,a in rods)
    lo,hi=0.,h
    for _ in range(55):
        x=(lo+hi)/2
        if equilibrium(x)>0:hi=x
        else:lo=x
    x=(lo+hi)/2
    I2=ae*sum(a*(y-x)**2 for y,a in rods)
    I2+=sum(w*((x-a)**3-(x-min(x,b))**3)/3 for a,b,w in bands if x>a)
    S1=sum(a*(y-v) for y,a in rods);S2=sum(a*(y-x) for y,a in rods)
    return dict(I1_mm4=I1,I2_mm4=I2,x1_mm=v,x2_mm=x,S1_mm3=S1,S2_mm3=S2,
                Mcr_kNm=fct*I1/(h-v)/1e6,alpha_e=ae,E_MPa=E,h_mm=h,
                steel_extreme_mm=max(abs(y-x) for y,a in rods))


def response(M,state,Mcr,beta,eps_cs):
    """Signed curvature (1/m); epsilon_cs is positive free contraction."""
    zeta=0. if abs(M)<=Mcr else max(0.,1-beta*(Mcr/abs(M))**2)
    invI=(1-zeta)/state['I1_mm4']+zeta/state['I2_mm4']
    sign=-1 if M<0 else 1
    elastic=M*1e6/state['E_MPa']*invI*1000
    shrink=sign*eps_cs*state['alpha_e']*((1-zeta)*state['S1_mm3']/state['I1_mm4']+zeta*state['S2_mm3']/state['I2_mm4'])*1000
    return elastic+shrink,zeta,elastic,shrink


def integrate_curvatures(xs,curvatures):
    """Exact integration of a piecewise linear curvature; v(0)=v(L)=0.

    Positive curvature gives positive downward deflection (-v''). Angles are
    derivatives of downward deflection; their continuity is imposed globally.
    """
    angles=[0.];v=[0.]
    for j in range(1,len(xs)):
        dx=xs[j]-xs[j-1];a,b=curvatures[j-1:j+1]
        v.append(v[-1]+angles[-1]*dx-dx*dx*(2*a+b)/6)
        angles.append(angles[-1]-dx*(a+b)/2)
    theta=-v[-1]/xs[-1]
    return [y+theta*x for x,y in zip(xs,v)],[a+theta for a in angles]


def solve_case(L,q,properties,model,phi,eps_cs,beta):
    """Solve end moments by compatibility of the nonlinear section curvatures.

    Includes the rotations induced by shrinkage. No independent span reset of
    rotations at intermediate supports. A failed solve is never a green check.
    """
    fixedL=model['supports'][0]['condition']=='fixed'
    fixedR=model['supports'][-1]['condition']=='fixed'
    unknown=([0] if fixedL else [])+list(range(1,len(L)))+([len(L)] if fixedR else [])
    M=moments(L,q,model['supports'][0]['condition'],model['supports'][-1]['condition'])
    def evaluate(m):
        records=[]
        for i,l in enumerate(L):
            xs=properties[i]['xs'];states=properties[i]['long' if phi else 'short'];short=properties[i]['short']
            ks=[];zs=[];elastic=[];shrinks=[];ms=[];domain=True;max_sigma_c=0.
            for j,x in enumerate(xs):
                moment=value(q[i],l,m[i],m[i+1],x);neg=moment<0
                s=states[j][neg];cr=short[j][neg]['Mcr_kNm']
                k,z,e,sh=response(moment,s,cr,beta,eps_cs)
                ks.append(k);zs.append(z);elastic.append(e);shrinks.append(sh);ms.append(moment)
                inertia=s['I2_mm4'] if z else s['I1_mm4']
                neutral=s['x2_mm'] if z else s['x1_mm']
                sigma_c=abs(moment)*1e6*neutral/inertia
                max_sigma_c=max(max_sigma_c,sigma_c)
                # EC2 7.2(3): linear creep at QP sigma_c <= .45 fck.
                if phi and sigma_c>.45*model['materials']['fck']+1e-8:domain=False
                if s['alpha_e']*abs(moment)*1e6*s['steel_extreme_mm']/inertia>model['materials']['fyk']+1e-8:domain=False
            vs,angles=integrate_curvatures(xs,ks)
            records.append(dict(xs=xs,v=vs,angles=angles,k=ks,zeta=zs,moment=ms,elastic=elastic,shrink=shrinks,domain=domain,max_sigma_c_MPa=max_sigma_c))
        residual=[]
        for j in unknown:
            residual.append(records[0]['angles'][0] if j==0 else records[-1]['angles'][-1] if j==len(L) else records[j-1]['angles'][-1]-records[j]['angles'][0])
        return residual,records
    converged=False
    for iteration in range(35):
        residual,records=evaluate(M)
        error=max(map(abs,residual),default=0.)
        if error<2e-8:converged=True;break
        jac=[[0.]*len(unknown) for _ in unknown]
        for col,j in enumerate(unknown):
            step=max(1e-4,abs(M[j])*1e-4);test=M[:];test[j]+=step
            rr,_=evaluate(test)
            for row in range(len(unknown)):jac[row][col]=(rr[row]-residual[row])/step
        try:delta=gauss(jac,[-v for v in residual])
        except ValueError:break
        improved=False
        for damping in [1.,.5,.25,.125,.0625,.03125]:
            trial=M[:]
            for j,d in zip(unknown,delta):trial[j]+=damping*d
            rr,_=evaluate(trial)
            if max(map(abs,rr),default=0.)<error:
                M=trial;improved=True;break
        if not improved:break
    residual,records=evaluate(M)
    return dict(records=records,moments=M,converged=converged,
                residual_rad=max(map(abs,residual),default=0.),iterations=iteration+1)


def beam_deflections(m,r,options,layouts,intervals=160):
    L=r['effective_lengths_m'];sec=m['section'];fck=r['materials']['fck'];fct=r['materials']['fctm']
    E=options.get('Ecm_MPa') or 22000*((fck+8)/10)**.3
    phi=options.get('creep_phi',2.);shrink=options.get('shrinkage_micro',300.)*1e-6
    divisor=options.get('limit_total',250)
    if not 5000<=E<=60000 or not 0<=phi<=10 or not 0<=shrink<=.002 or not 100<=divisor<=2000:
        raise ValueError('Paramètres de flèche hors domaine : vérifier Ecm, fluage, retrait et limite L/n.')
    properties=[]
    for i,l in enumerate(L):
        xs={l*j/intervals for j in range(intervals+1)}
        for key in ['bottom','top']:
            for g in r['bars'][i][key]['groups']:
                for x in [g['start_m']-1e-6,g['start_m']+1e-6,g['end_m']-1e-6,g['end_m']+1e-6]:
                    if 0<x<l:xs.add(x)
        xs=sorted(xs);short=[];long=[]
        for x in xs:
            # Extend support-face cages into the support only for the flexural
            # integration; retain actual bar cutoffs inside the clear span.
            xmin,xmax=r['bars'][i]['bottom']['domain_m']
            lay=layouts(i,max(xmin,min(xmax,x)))
            if not lay:
                return [dict(span=j+1,label=m['spans'][j]['name'],ok=False,reason='Flèche non calculée : barres réelles indisponibles.') for j in range(len(L))]
            short.append({neg:section_states(sec,*lay,E,fct,neg) for neg in [False,True]})
            long.append({neg:section_states(sec,*lay,E/(1+phi),fct,neg) for neg in [False,True]})
        properties.append(dict(xs=xs,short=short,long=long))
    worst=[None]*len(L);failure=[None]*len(L);instant_worst=[None]*len(L);sigma_worst=[0.]*len(L)
    for case in r['service_cases']:
        q=[r['permanent_kN_m'][i]+(options.get('psi2',.3)*r['variable_kN_m'][i] if case['pattern'][i] else 0) for i in range(len(L))]
        instant=solve_case(L,q,properties,m,0.,0.,1.)
        final=solve_case(L,q,properties,m,phi,shrink,.5)
        for i,l in enumerate(L):
            rec=final['records'][i];sigma_worst[i]=max(sigma_worst[i],rec['max_sigma_c_MPa']);j=max(range(len(rec['v'])),key=lambda j:abs(rec['v'][j]))
            a=abs(rec['v'][j]);ai=max(map(abs,instant['records'][i]['v']))
            ji=max(range(len(rec['v'])),key=lambda k:abs(instant['records'][i]['v'][k]))
            if instant_worst[i] is None or ai>instant_worst[i]['value']:
                instant_worst[i]=dict(value=ai,case=case['name'],x=rec['xs'][ji])
            neg=rec['moment'][j]<0;s=properties[i]['long' if phi else 'short'][j][neg]
            valid=final['converged'] and instant['converged'] and rec['domain'] and instant['records'][i]['domain']
            item=dict(span=i+1,label=m['spans'][i]['name'],L_m=l,x_m=rec['xs'][j],final_cm=a*100,
                      instantaneous_cm=ai*100,limit_cm=l/divisor*100,limit_divisor=divisor,case=case['name'],
                      Ecm_MPa=E,Ec_eff_MPa=E/(1+phi),creep_phi=phi,shrinkage_micro=shrink*1e6,
                      beta=.5,M_kNm=rec['moment'][j],Mcr_kNm=properties[i]['short'][j][neg]['Mcr_kNm'],
                      I1_inst_m4=properties[i]['short'][j][neg]['I1_mm4']*1e-12,
                      x1_inst_m=properties[i]['short'][j][neg]['x1_mm']/1000,h_m=s['h_mm']/1000,
                      x1_m=s['x1_mm']/1000,x2_m=s['x2_mm']/1000,alpha_e=s['alpha_e'],
                      S1_m3=(-1 if neg else 1)*s['S1_mm3']*1e-9,S2_m3=(-1 if neg else 1)*s['S2_mm3']*1e-9,
                      zeta=rec['zeta'][j],I1_m4=s['I1_mm4']*1e-12,I2_m4=s['I2_mm4']*1e-12,
                      curvature_per_m=rec['k'][j],load_curvature_per_m=rec['elastic'][j],shrinkage_curvature_per_m=rec['shrink'][j],
                      residual_rad=final['residual_rad'],iterations=final['iterations'],support_moments_kNm=final['moments'],
                      verified=valid,ok=valid and a<=l/divisor+1e-10,
                      # One actual load case per curve; never integrate a moment envelope.
                      curve=[dict(x_m=x,final_cm=v*100,instantaneous_cm=vi*100) for x,v,vi in zip(rec['xs'],rec['v'],instant['records'][i]['v'])])
            if not valid:
                item['reason']='Flèche indicative : convergence des rotations non obtenue.' if not final['converged'] or not instant['converged'] else 'Flèche indicative : domaine du fluage linéaire (σc,QP ≤ 0,45 fck) ou des aciers élastiques dépassé.'
                failure[i]=item
            if worst[i] is None or a>worst[i]['final_cm']/100:worst[i]=item
    result=[failure[i] or worst[i] for i in range(len(L))]
    for i,c in enumerate(result):
        c.update(sigma_c_qp_MPa=sigma_worst[i],sigma_c_qp_limit_MPa=.45*fck,instantaneous_cm=instant_worst[i]['value']*100,instantaneous_case=instant_worst[i]['case'],instantaneous_x_m=instant_worst[i]['x'])
    return result

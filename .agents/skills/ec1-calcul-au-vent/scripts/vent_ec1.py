"""Portable reference for EN1991-1-4 peak pressure and rectangular wall cpe.
Inputs m, m/s, kg/m³; pressures kPa. No national wind map is inferred.
"""
import math
EN={'0':(.003,1),'I':(.01,1),'II':(.05,2),'III':(.3,5),'IV':(1,10)}
FR={'0':(.005,1),'II':(.05,2),'IIIa':(.2,5),'IIIb':(.5,9),'IV':(1,15)}

def peak(vb0,z,terrain='II',profile='en',cdir=1,cseason=1,co=1,rho=None):
    rho=rho if rho is not None else 1.225 if profile=='fr-2014' else 1.25
    if profile not in ('en','fr-2014'):raise ValueError('Profil normatif inconnu')
    if not all(math.isfinite(v) for v in [vb0,z,cdir,cseason,co,rho]) or vb0<=0 or not 0<=z<=200 or not 0<cdir<=1 or not 0<cseason<=1 or not 1<=co<=5 or not .8<=rho<=1.6:raise ValueError('Paramètres du vent invalides')
    terrains=FR if profile=='fr-2014' else EN
    if terrain not in terrains:raise ValueError('Terrain incompatible avec le profil')
    z0,zmin=terrains[terrain];ze=max(z,zmin);vb=vb0*cdir*cseason;kr=.19*(z0/.05)**.07
    cr=kr*math.log(ze/z0);kl=co*(1-2e-4*(math.log10(z0)+3)**6) if profile=='fr-2014' else 1
    Iv=kl/(co*math.log(ze/z0));vm=cr*co*vb;qb=.5*rho*vb*vb/1000
    qp=(1+7*Iv)*.5*rho*vm*vm/1000
    return dict(qb_kPa=qb,qp_kPa=qp,ce=qp/qb,cr=cr,kr=kr,kl=kl,Iv=Iv,vm_mps=vm,zEffective_m=ze)

def interpolate(x,points):
    if x<=points[0][0]:return points[0][1]
    for (a,fa),(b,fb) in zip(points,points[1:]):
        if x<=b:return fa+(fb-fa)*(x-a)/(b-a)
    return points[-1][1]

def coefficients(h,d,area=10):
    if min(h,d,area)<=0:raise ValueError('Géométrie positive requise')
    r=h/d;f=0 if area<=1 else 1 if area>=10 else math.log10(area)
    D=interpolate(r,[(.25,.7),(1,.8),(5,.8)])
    E=interpolate(r,[(.25,-.3),(1,-.5),(5,-.7)])
    return dict(A=-1.4+.2*f,B=-1.1+.3*f,C=-.5,D=1+(D-1)*f,E=E,correlation=interpolate(r,[(1,.85),(5,1)]))

if __name__=='__main__':
    import argparse,json
    p=argparse.ArgumentParser();p.add_argument('--vb0',type=float,required=True);p.add_argument('--height',type=float,required=True);p.add_argument('--terrain',default='II');p.add_argument('--profile',default='en')
    a=p.parse_args();print(json.dumps(peak(a.vb0,a.height,a.terrain,a.profile),indent=2))

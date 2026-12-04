"""Discrete bar choice and real geometry; section resistance stays in beam_sections.

Montage is an application detailing convention, not an EC2 percentage:
Automatic HA8/10/12 by longitudinal diameter, or manual HA8..HA16, at least as many bars as occupied tension columns
and stirrup legs. Structural compression is always sized from the calculation.
"""
import copy
import math
from collections import Counter
from functools import lru_cache

DIAMETERS = (8, 10, 12, 14, 16, 20, 25, 32)
MAX_DIAMETER_RATIO = 1.35


def area(phi):
    return math.pi * phi * phi / 4


def summarize(bars, required=0, mounting=False):
    bars = [dict(b, id=i) for i, b in enumerate(bars)]
    steel = sum(area(b['phi_mm']) for b in bars)
    counts = Counter(b['phi_mm'] for b in bars)
    rows = []
    for row_id in sorted({b['row'] for b in bars}):
        row = [b for b in bars if b['row'] == row_id]
        rows.append(dict(count=len(row), phi_mm=max(b['phi_mm'] for b in row),
                         offset_mm=row[0]['offset_mm'], xs_mm=[b['x_mm'] for b in row],
                         area_mm2=sum(area(b['phi_mm']) for b in row), bars=row))
    return dict(bars=bars, rows=rows, count=len(bars), phi_mm=max(counts),
                min_phi_mm=min(counts), mixed=len(counts)>1,
                groups=[dict(count=n, phi_mm=p, area_mm2=n*area(p)) for p, n in sorted(counts.items())],
                designation=' + '.join(f'{n} HA{p}' for p, n in sorted(counts.items())),
                area_mm2=steel, required_mm2=required, mounting=mounting,
                centroid_mm=sum(area(b['phi_mm'])*b['offset_mm'] for b in bars)/steel,
                max_per_row=max(r['count'] for r in rows),
                clear_min_mm=min(math.hypot(a['x_mm']-b['x_mm'],a['offset_mm']-b['offset_mm'])-(a['phi_mm']+b['phi_mm'])/2
                                 for i,a in enumerate(bars) for b in bars[i+1:]))


def physical_bars(layout):
    if 'bars' in layout:
        return copy.deepcopy(layout['bars'])
    bars = [dict(row=j, x_mm=x, offset_mm=r['offset_mm'], phi_mm=r['phi_mm'])
            for j, r in enumerate(layout['rows'])
            for x in r['xs_mm']]
    return [dict(b, id=i) for i, b in enumerate(bars)]


def _symmetric_row(counts, phis):
    if sum(c % 2 for c in counts)>1:
        return None
    half = []
    for p, c in sorted(zip(phis, counts), reverse=True):
        half.extend([p]*(c//2))
    center = [p for p, c in zip(phis, counts) if c % 2]
    return half + center + list(reversed(half))


@lru_cache(maxsize=20000)
def _pack(counts, phis, width, height, cover, stirrup, aggregate, layers, limit, mandrel):
    """Every upper row uses a symmetric subset of the first row's columns."""
    available = width-2*(cover+stirrup)
    max_cols = min(limit or 1000, int((available+max(20,aggregate+5))/(min(phis)+max(20,aggregate+5))))
    if max_cols<2:
        return None
    radius=(mandrel+stirrup)/2
    def inset(p):
        return max(cover+stirrup+p/2,cover+stirrup/2+radius-max(0,(mandrel-p)/2)/math.sqrt(2))
    options=[]
    for a in range(counts[0]+1):
        for b in range((counts[1] if len(counts)>1 else 0)+1):
            cs=(a,b) if len(counts)>1 else (a,)
            if not 2<=sum(cs)<=max_cols:
                continue
            seq=_symmetric_row(cs, phis)
            if seq:
                gaps=[max(20,aggregate+5,seq[i],seq[i+1]) for i in range(len(seq)-1)]
                used=sum(seq)+sum(gaps)
                usable=width-2*(inset(seq[0])-seq[0]/2)
                if used<=usable+1e-8:
                    options.append((sum(cs),sum(c*area(p) for c,p in zip(cs,phis)),cs,seq,gaps,used,usable))
    options.sort(key=lambda v:(-v[0],-v[1]))
    for _,_,cs,seq,gaps,used,usable in options:
        extra=(usable-used)/(len(seq)-1)
        xs=[inset(seq[0])]
        for i in range(1,len(seq)):
            xs.append(xs[-1]+(seq[i-1]+seq[i])/2+gaps[i-1]+extra)
        first_offset=inset(max(seq))
        if first_offset+max(seq)/2>height-cover-stirrup+1e-8:
            continue
        bars=[dict(row=0,x_mm=x,offset_mm=first_offset,phi_mm=p) for x,p in zip(xs,seq)]
        remaining=tuple(c-k for c,k in zip(counts,cs))

        def finish(left, row, previous_offset, previous_phi):
            if sum(left)==0:
                return []
            if row>=layers:
                return None
            row_options=[]
            for a in range(left[0]+1):
                for b in range((left[1] if len(left)>1 else 0)+1):
                    take=(a,b) if len(left)>1 else (a,)
                    k=sum(take)
                    if not 1<=k<=len(xs) or (k%2 and len(xs)%2==0):
                        continue
                    ordered=_symmetric_row(take,phis)
                    if ordered:
                        row_options.append((k,sum(c*area(p) for c,p in zip(take,phis)),take,ordered))
            row_options.sort(key=lambda v:(-v[0],-v[1]))
            for k,_,take,ordered in row_options:
                indices=list(range(k//2))
                if k%2: indices.append(len(xs)//2)
                indices.extend(range(len(xs)-k//2,len(xs)))
                xrow=[xs[i] for i in indices]
                if any(x-p/2<cover+stirrup-1e-8 or x+p/2>width-cover-stirrup+1e-8 for x,p in zip(xrow,ordered)):
                    continue
                if any(xrow[i+1]-xrow[i]-(ordered[i]+ordered[i+1])/2 < max(20,aggregate+5,ordered[i],ordered[i+1])-1e-8 for i in range(k-1)):
                    continue
                largest=max(ordered)
                y=previous_offset+previous_phi/2+max(20,aggregate+5,previous_phi,largest)+largest/2
                if y+largest/2>height-cover-stirrup:
                    continue
                tail=finish(tuple(c-t for c,t in zip(left,take)),row+1,y,largest)
                if tail is not None:
                    return [dict(row=row,x_mm=x,offset_mm=y,phi_mm=p) for x,p in zip(xrow,ordered)]+tail
            return None

        rest=finish(remaining,1,first_offset,max(seq))
        if rest is not None:
            return bars+rest
    return None


def arrangement(counts, phis, section, det, required=0, mounting=False, layers=None):
    phis=tuple(phis);counts=tuple(counts)
    bars=_pack(counts,phis,section['bw_cm']*10,section['h_cm']*10,
               det['cnom_mm'],det['phi_t_mm'],det['dg_mm'],layers or det.get('max_layers',2),det.get('max_bars_per_layer',0),max((4 if det['phi_t_mm']<=16 else 7)*det['phi_t_mm'],det.get('stirrup_mandrel_mm',0)))
    if bars is None:
        return None
    out=summarize(bars,required,mounting)
    return out


def allowed_diameters(det):
    selection=det.get('bar_selection','selected')
    choices=DIAMETERS if selection=='auto' else det.get('allowed_diameters',[det['phi_l_mm']])
    if not choices or any(p not in DIAMETERS for p in choices):
        raise ValueError('Sélectionnez au moins un diamètre longitudinal commercial HA8 à HA32.')
    choices=tuple(sorted(p for p in set(choices) if p+det.get('coverDev_mm',10)<=det['cnom_mm']+1e-8 and p<=4*det['phi_t_mm']))
    if not choices:
        raise ValueError('Les diamètres autorisés sont incompatibles avec l’enrobage ou le diamètre des cadres.')
    return choices


def mounting_diameter(tension,det):
    if det.get('montage_mode','auto')=='manual':return det.get('montage_phi_mm',12)
    phi=tension['phi_mm']
    return 12 if phi>=20 else 10 if phi>=12 else 8


def mounting_layout(tension,section,det,required=0):
    phi=mounting_diameter(tension,det)
    if phi not in (8,10,12,14,16):
        raise ValueError('Montage : choisissez HA8 à HA16.')
    if phi+det.get('coverDev_mm',10)>det['cnom_mm']+1e-8:
        raise ValueError('L’enrobage est insuffisant pour le diamètre de montage choisi.')
    count=max(2, tension['max_per_row'],det['branches'],math.ceil((required-1e-6)/area(phi)))
    out=arrangement((count,),(phi,),section,det,required,True,layers=1)
    if out is None:
        raise ValueError('Le montage ne tient pas en un lit : adaptez le diamètre de montage, la largeur ou le nombre de brins des cadres.')
    return out


@lru_cache(maxsize=3000)
def _candidates(required,phis,width,height,cover,stirrup,aggregate,layers,limit,min_count,mount_cost,mount_phi,branches,cover_dev,mount_mode,stirrup_mandrel):
    sec=dict(bw_cm=width/10,h_cm=height/10)
    det=dict(cnom_mm=cover,phi_t_mm=stirrup,dg_mm=aggregate,max_layers=layers,max_bars_per_layer=limit,branches=branches,montage_phi_mm=mount_phi,coverDev_mm=cover_dev,montage_mode=mount_mode,stirrup_mandrel_mm=stirrup_mandrel)
    max_count=layers*max(0,min(limit or 1000,int((width-2*(cover+stirrup)+max(20,aggregate+5))/(min(phis)+max(20,aggregate+5)))))
    choices={}
    def add(cs,ps):
        if not min_count<=sum(cs)<=max_count:
            return
        total=sum(c*area(p) for c,p in zip(cs,ps))
        if total<required-1e-7:
            return
        key=tuple((p,c) for p,c in zip(ps,cs) if c)
        if key not in choices:
            choices[key]=total
    for p in phis:
        start=max(min_count,math.ceil((required-1e-6)/area(p)))
        for count in range(start,min(max_count,start+2)+1):add((count,),(p,))
    for i,small in enumerate(phis):
        for large in phis[i+1:]:
            if large/small>MAX_DIAMETER_RATIO+1e-10:continue
            for nl in range(1,min(max_count,math.ceil(required/area(large))+2)+1):
                ns=max(1,min_count-nl,math.ceil((required-nl*area(large)-1e-6)/area(small)))
                for nsmall in range(ns,min(max_count-nl,ns+2)+1):add((nsmall,nl),(small,large))
    best=None;best_score=None
    for combo,total in sorted(choices.items(),key=lambda kv:kv[1]):
        if best_score and total>best_score[0]+1e-7:break
        ps,cs=zip(*combo)
        layout=arrangement(cs,ps,sec,det,required)
        if layout is None:continue
        extra=0
        if mount_cost:
            try:
                montage=mounting_layout(layout,sec,det)
                extra=montage['area_mm2']
            except ValueError:continue
            extents=[max(b['offset_mm']+b['phi_mm']/2 for b in cage['bars']) for cage in [layout,montage]]
            if height-sum(extents)<max(20,aggregate+5,layout['phi_mm'],montage['phi_mm'])-1e-8:continue
        score=(total+extra,len(layout['rows']),layout['count'],len(combo),layout['centroid_mm'])
        if best_score is None or score<best_score:
            best_score=score;best=layout
    return best


def choose_layout(required,section,det,mount_cost=False):
    phis=allowed_diameters(det)
    out=_candidates(round(required,7),phis,section['bw_cm']*10,section['h_cm']*10,
                    det['cnom_mm'],det['phi_t_mm'],det['dg_mm'],det.get('max_layers',2),
                    det.get('max_bars_per_layer',0),2,mount_cost,det.get('montage_phi_mm',12),det['branches'],det.get('coverDev_mm',10),det.get('montage_mode','auto'),det.get('stirrup_mandrel_mm',0))
    if out is None:
        raise ValueError('Aucune nomenclature ne satisfait la section d’acier et la place disponible. Adaptez les diamètres autorisés, les lits, les barres par lit ou la section de béton.')
    return copy.deepcopy(out)

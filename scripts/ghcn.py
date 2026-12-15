import csv, io, json, statistics, urllib.request, datetime as dt, sys
ST={"USW00024216":"Red Bluff Muni AP","USC00047293":"Red Bluff Trtmt Plt","USC00045131":"Los Molinos","USC00042027":"Corning Houghton Rch",
"USC00046726":"Paskenta RS","USC00049390":"Volta PH (Manton)","USC00045679":"Mineral","USC00046506":"Orland","USC00041715":"Chico Univ Farm",
"USC00048587":"Stony Gorge Rsvr","USC00046975":"Platina","USC00041907":"Coleman Fisheries"}
def q(xs,p):
    xs=sorted(xs); 
    if not xs: return None
    k=(len(xs)-1)*p; f=int(k); c=min(f+1,len(xs)-1); return xs[f]+(xs[c]-xs[f])*(k-f)
def md(doy): return (dt.date(2001,1,1)+dt.timedelta(days=round(doy)-1)).strftime('%b %d') if doy is not None else None
out={}
for sid,name in ST.items():
    try:
        raw=urllib.request.urlopen(f"https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/{sid}.csv",timeout=90).read().decode()
    except Exception as e:
        print(sid,name,"ERR",e); continue
    rows=list(csv.DictReader(io.StringIO(raw)))
    lat,lon,el=rows[0]["LATITUDE"],rows[0]["LONGITUDE"],rows[0]["ELEVATION"]
    by={}
    for r in rows:
        d=dt.date.fromisoformat(r["DATE"]); 
        if d.year<1991 or d.year>2025: continue
        tn=r.get("TMIN","").strip(); tx=r.get("TMAX","").strip(); pr=r.get("PRCP","").strip()
        by.setdefault(d.year,[]).append((d, float(tn)/10 if tn else None, float(tx)/10 if tx else None, float(pr)/10 if pr else None))
    ls32=[];ff32=[];ls28=[];ff28=[];emin=[];jx=[];jn=[];hot=[];pr=[];yrs=0
    for y,v in sorted(by.items()):
        tmin=[(d,t) for d,t,_,_ in v if t is not None]
        spring=[(d,t) for d,t in tmin if d.month<7]; fall=[(d,t) for d,t in tmin if d.month>=7]
        if len(spring)<160 or len(fall)<165: continue
        yrs+=1
        def last(th): 
            s=[d for d,t in spring if t<=th]; return (max(s).timetuple().tm_yday) if s else 1
        def first(th):
            s=[d for d,t in fall if t<=th]; return (min(s).timetuple().tm_yday) if s else 366
        ls32.append(last(0));ff32.append(first(0));ls28.append(last(-2.22));ff28.append(first(-2.22))
        emin.append(min(t for d,t in tmin)*9/5+32)
        jx+= [x*9/5+32 for d,_,x,_ in v if x is not None and d.month==7]
        jn+= [t*9/5+32 for d,t in tmin if d.month==1]
        hot.append(sum(1 for d,_,x,_ in v if x is not None and x>=37.78))
        p=[x for *_,x in v if x is not None]
        if len(p)>330: pr.append(sum(p)/25.4)
    if yrs<5: print(sid,name,"too few years",yrs); continue
    o=dict(name=name,lat=float(lat),lon=float(lon),elev_ft=round(float(el)*3.281),years=yrs,
      last32_median=md(q(ls32,.5)),last32_p90=md(q(ls32,.9)),last28_median=md(q(ls28,.5)),
      first32_median=md(q(ff32,.5)),first32_p10=md(q(ff32,.1)),first28_median=md(q(ff28,.5)),
      frost_free_days=round(q([a-b for a,b in zip(ff32,ls32)],.5)),
      avg_annual_min_F=round(statistics.mean(emin),1),jul_mean_max_F=round(statistics.mean(jx),1) if jx else None,
      jan_mean_min_F=round(statistics.mean(jn),1) if jn else None,days_100F=round(statistics.mean(hot),1),
      precip_in=round(statistics.median(pr),1) if pr else None,
      raw=dict(ls32=q(ls32,.5),ls32_90=q(ls32,.9),ff32=q(ff32,.5),ff32_10=q(ff32,.1),ls28=q(ls28,.5),ff28=q(ff28,.5)))
    out[sid]=o; print(json.dumps({k:v for k,v in o.items() if k!='raw'}))
json.dump(out,open('ghcn_frost.json','w'),indent=1)

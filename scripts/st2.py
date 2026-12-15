import csv, io, json, statistics, urllib.request, datetime as dt, sys
def q(xs,p):
    xs=sorted(xs); k=(len(xs)-1)*p; f=int(k); c=min(f+1,len(xs)-1); return xs[f]+(xs[c]-xs[f])*(k-f)
md=lambda n:(dt.date(2001,1,1)+dt.timedelta(days=round(n)-1)).strftime('%b %d')
def stats(sid,name,y0,y1,minhalf=150):
    raw=urllib.request.urlopen(f"https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/{sid}.csv",timeout=120).read().decode()
    rows=list(csv.DictReader(io.StringIO(raw))); by={}
    for r in rows:
        d=dt.date.fromisoformat(r["DATE"])
        if d.year<y0 or d.year>y1: continue
        g=lambda k:(float(r[k])/10 if r.get(k,"").strip() else None)
        by.setdefault(d.year,[]).append((d,g("TMIN"),g("TMAX"),g("PRCP")))
    L32=[];F32=[];L28=[];F28=[];EM=[];JX=[];JN=[];H=[];PR=[];Y=[]
    for y,v in sorted(by.items()):
        tn=[(d,t) for d,t,_,_ in v if t is not None]; sp=[x for x in tn if x[0].month<7]; fa=[x for x in tn if x[0].month>=7]
        if len(sp)<minhalf or len(fa)<minhalf: continue
        Y.append(y)
        L=lambda th:max([d for d,t in sp if t<=th],default=dt.date(y,1,1)).timetuple().tm_yday
        F=lambda th:min([d for d,t in fa if t<=th],default=dt.date(y,12,31)).timetuple().tm_yday
        L32.append(L(0));F32.append(F(0));L28.append(L(-2.22));F28.append(F(-2.22))
        EM.append(min(t for _,t in tn)*1.8+32)
        JX+=[x*1.8+32 for d,_,x,_ in v if x is not None and d.month==7]; JN+=[t*1.8+32 for d,t in tn if d.month==1]
        H.append(sum(1 for _,_,x,_ in v if x is not None and x>=37.78))
        p=[x for *_,x in v if x is not None]
        if len(p)>330: PR.append(sum(p)/25.4)
    if len(Y)<5: return print(name,"insufficient",len(Y))
    o=dict(id=sid,name=name,lat=float(rows[0]["LATITUDE"]),lon=float(rows[0]["LONGITUDE"]),elev_ft=round(float(rows[0]["ELEVATION"])*3.281),
      years=f"{min(Y)}-{max(Y)}",n=len(Y),last32=md(q(L32,.5)),last32_late=md(q(L32,.9)),first32=md(q(F32,.5)),first32_early=md(q(F32,.1)),
      last28=md(q(L28,.5)),first28=md(q(F28,.5)),ffd=round(q([b-a for a,b in zip(L32,F32)],.5)),annmin=round(statistics.mean(EM),1),
      julmax=round(statistics.mean(JX),1) if JX else None,janmin=round(statistics.mean(JN),1) if JN else None,d100=round(statistics.mean(H),1),
      precip=round(statistics.median(PR),1) if PR else None)
    print(json.dumps(o)); return o
res={}
for sid,name,y0,y1,mh in [("USW00024216","Red Bluff Municipal Airport",1991,2025,150),("USC00046506","Orland",1991,2025,150),
  ("USC00048587","Stony Gorge Reservoir",1991,2025,150),("USC00045679","Mineral",1950,2025,120),("USC00049390","Volta Powerhouse",1940,2025,120),
  ("USC00046685","Paradise",1991,2025,150),("USC00041715","Chico University Farm",1981,2025,120)]:
    try:
        o=stats(sid,name,y0,y1,mh)
        if o: res[sid]=o
    except Exception as e: print(sid,"ERR",e)
json.dump(res,open('stations.json','w'),indent=1)

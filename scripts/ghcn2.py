import csv, io, json, statistics, urllib.request, datetime as dt
ST={"USC00045131":"Los Molinos","USC00042027":"Corning Houghton Rch","USC00046726":"Paskenta RS","USC00049390":"Volta PH","USC00041907":"Coleman Fisheries","USC00047294":"Red Bluff #2","USC00048175":"Shingletown 2 E"}
md=lambda n:(dt.date(2001,1,1)+dt.timedelta(days=round(n)-1)).strftime('%b %d')
for sid,name in ST.items():
    try: raw=urllib.request.urlopen(f"https://www.ncei.noaa.gov/data/global-historical-climatology-network-daily/access/{sid}.csv",timeout=90).read().decode()
    except Exception as e: print(sid,name,"ERR",e); continue
    by={}
    for r in csv.DictReader(io.StringIO(raw)):
        tn=r.get("TMIN","").strip()
        if not tn: continue
        d=dt.date.fromisoformat(r["DATE"]); by.setdefault(d.year,[]).append((d,float(tn)/10))
    ls=[];ff=[];yrs=[]
    for y,v in by.items():
        sp=[x for x in v if x[0].month<7]; fa=[x for x in v if x[0].month>=7]
        if len(sp)<120 or len(fa)<120: continue
        yrs.append(y); s=[d for d,t in sp if t<=0]; f=[d for d,t in fa if t<=0]
        ls.append(max(s).timetuple().tm_yday if s else 1); ff.append(min(f).timetuple().tm_yday if f else 366)
    if len(yrs)<5: print(sid,name,"few",len(yrs)); continue
    print(f"{name}: {min(yrs)}-{max(yrs)} n={len(yrs)} last32={md(statistics.median(ls))} first32={md(statistics.median(ff))} ffd={round(statistics.median([b-a for a,b in zip(ls,ff)]))}")

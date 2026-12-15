import json, urllib.request, statistics, datetime as dt, time
P={"westfh":(40.0157,-122.4007)}
out={}
for k,(la,lo) in P.items():
    u=(f"https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date=2006-01-01&end_date=2025-12-31"
       "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,et0_fao_evapotranspiration,soil_temperature_0_to_7cm_mean"
       "&timezone=America%2FLos_Angeles&temperature_unit=fahrenheit&precipitation_unit=inch")
    for a in range(3):
        try: j=json.loads(urllib.request.urlopen(u,timeout=180).read()); break
        except Exception as e: print(k,"retry",e); time.sleep(10)
    d=j["daily"]; T=[dt.date.fromisoformat(x) for x in d["time"]]
    yrs=sorted({t.year for t in T}); ny=len(yrs)
    mon={m:{"hi":[],"lo":[]} for m in range(1,13)}; pr={};et={}
    doy={}
    for i,t in enumerate(T):
        hx,ln,p,e,s=d["temperature_2m_max"][i],d["temperature_2m_min"][i],d["precipitation_sum"][i],d["et0_fao_evapotranspiration"][i],d["soil_temperature_0_to_7cm_mean"][i]
        if hx is not None: mon[t.month]["hi"].append(hx)
        if ln is not None: mon[t.month]["lo"].append(ln)
        pr[(t.year,t.month)]=pr.get((t.year,t.month),0)+(p or 0); et[(t.year,t.month)]=et.get((t.year,t.month),0)+(e or 0)
        n=min(t.timetuple().tm_yday,365); doy.setdefault(n,{"hx":[],"s":[]})
        if hx is not None: doy[n]["hx"].append(hx)
        if s is not None: doy[n]["s"].append(s)
    def smooth(key):
        base=[statistics.mean(doy[n][key]) if doy[n][key] else None for n in range(1,366)]
        return [statistics.mean([base[(i+o)%365] for o in range(-7,8) if base[(i+o)%365] is not None]) for i in range(365)]
    hx=smooth("hx"); sl=smooth("s")
    fd=lambda i:(dt.date(2001,1,1)+dt.timedelta(days=i)).strftime('%b %d')
    def cross_up(arr,th,start=0,end=250):
        for i in range(start,end):
            if arr[i]>=th: return fd(i)
    def cross_down(arr,th,start=200):
        for i in range(start,365):
            if arr[i]<th: return fd(i)
    monthly=[dict(m=m,hi=round(statistics.mean(mon[m]["hi"]),1),lo=round(statistics.mean(mon[m]["lo"]),1),
        precip=round(statistics.mean([pr[(y,m)] for y in yrs]),2),et0=round(statistics.mean([et[(y,m)] for y in yrs]),2)) for m in range(1,13)]
    out[k]=dict(monthly=monthly,heat90_start=cross_up(hx,90,60),heat90_end=cross_down(hx,90,180),heat95_start=cross_up(hx,95,60),heat95_end=cross_down(hx,95,180),
        soil50_up=cross_up(sl,50,20),soil60_up=cross_up(sl,60,20),soil65_up=cross_up(sl,65,20),soil60_down=cross_down(sl,60,200),soil50_down=cross_down(sl,50,200),
        annual_precip=round(sum(x["precip"] for x in monthly),1),annual_et0=round(sum(x["et0"] for x in monthly),1),elev_m=j.get("elevation"))
    print(k,json.dumps({a:b for a,b in out[k].items() if a!="monthly"}),[ (x["hi"],x["lo"]) for x in monthly][:12:3])
    time.sleep(2)
old=json.load(open('normals.json')); old.update(out); json.dump(old,open('normals.json','w'),indent=1)

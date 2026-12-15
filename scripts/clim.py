import json, math, statistics, urllib.request, datetime as dt, time
P={"redbluff":(40.1785,-122.2358),"corning":(39.9277,-122.1792),"eastvalley":(40.0213,-122.1003),
   "westfoothills":(40.0157,-122.4007),"lassenfoothills":(40.4352,-121.8700),"mountains":(40.3477,-121.5950)}
def dyn(temps_c):
    E0,E1,A0,A1,slp,Tf=4153.5,12888.8,139500.0,2.567e18,1.6,277.0
    aa=A0/A1; ee=E1-E0; x=0.0; tot=0.0; prev_xi=0.0
    for T in temps_c:
        TK=T+273.0; ft=slp*Tf*(TK-Tf)/TK; sr=math.exp(min(ft,700)); xi=sr/(1+sr)
        xs=aa*math.exp(ee/TK); ak1=A1*math.exp(-E1/TK)
        S = x*(1-prev_xi) if x>=1 else x
        x = xs-(xs-S)*math.exp(-ak1)
        if x>=1: tot+=x*xi
        prev_xi=xi
    return tot
out={}
for k,(la,lo) in P.items():
    u=f"https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date=2014-11-01&end_date=2025-10-31&hourly=temperature_2m&timezone=America%2FLos_Angeles&temperature_unit=fahrenheit"
    j=json.loads(urllib.request.urlopen(u,timeout=120).read())
    ts=j["hourly"]["time"]; T=j["hourly"]["temperature_2m"]
    hrs=[(dt.datetime.fromisoformat(a),b) for a,b in zip(ts,T) if b is not None]
    ch=[];cp=[];gdd=[];d100=[];ls=[];ff=[]
    for y in range(2015,2026):
        w=[t for d,t in hrs if (d>=dt.datetime(y-1,11,1) and d<dt.datetime(y,3,1))]
        if len(w)>2800: ch.append(sum(1 for t in w if 32<=t<=45)); cp.append(dyn([(t-32)*5/9 for t in w]))
        days={}
        for d,t in hrs:
            if d.year==y: days.setdefault(d.date(),[]).append(t)
        if len(days)<300: continue
        mx={d:max(v) for d,v in days.items()}; mn={d:min(v) for d,v in days.items()}
        gdd.append(sum(max(0,(mx[d]+mn[d])/2-50) for d in days if 3<=d.month<=10))
        d100.append(sum(1 for d in days if mx[d]>=100))
        s=[d for d in days if d.month<7 and mn[d]<=32]; f=[d for d in days if d.month>=7 and mn[d]<=32]
        ls.append(max(s).timetuple().tm_yday if s else 1); ff.append(min(f).timetuple().tm_yday if f else 366)
    md=lambda n:(dt.date(2001,1,1)+dt.timedelta(days=round(n)-1)).strftime('%b %d')
    out[k]=dict(elev_m=j.get("elevation"),chill_hours_median=round(statistics.median(ch)),chill_hours_min=min(ch),chill_hours_max=max(ch),
      chill_portions_median=round(statistics.median(cp),1),gdd50_median=round(statistics.median(gdd)),days100=round(statistics.mean(d100),1),
      last32_median=md(statistics.median(ls)),first32_median=md(statistics.median(ff)),winters=len(ch))
    print(k,json.dumps(out[k])); time.sleep(1)
json.dump(out,open('om_clim.json','w'),indent=1)

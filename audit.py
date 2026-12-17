"""Seed 9031, synthetic fund-day security marks. Full run needs NumPy."""
import json, pathlib, numpy as np
R=pathlib.Path(__file__).resolve().parent
rng=np.random.default_rng(9031)
rows=[]; events=0; stale_events=0; net_sum=0
for day in range(1,241):
    sleeves=np.arange(250)%3
    qty=rng.integers(200,20001,(250,100),dtype=np.int64)
    mid=rng.integers(3000,18001,(250,100),dtype=np.int64)
    session=5 if day%20==0 else 0
    gap=np.round(rng.normal(session,5+sleeves[:,None]*4,(250,100))).astype(np.int64)
    stale=rng.random((250,100)) < (0.008+sleeves[:,None]*0.004+(day%20==0)*0.02)
    ref=qty*mid
    delta=qty*gap
    assert qty.size==25000 and (ref+delta>0).all()
    events+=ref.size; stale_events+=int(stale.sum()); net_sum+=int(delta.sum())
    net=delta.sum(1); gross=np.abs(delta).sum(1); nav=ref.sum(1)
    assert np.all(np.abs(net)<=gross)
    if day>=229:
        for f in range(18):
            # nanobasis-point fixed precision is shared by workbook, JS and audit.
            bps=lambda x: int(round(float(x)/int(nav[f])*10000*1000000))/1000000
            rows.append([day,f+1,int(sleeves[f])+1,bps(net[f]),bps(gross[f]),int(stale[f].sum()),int(nav[f])])
assert events==6_000_000 and len({(r[0],r[1]) for r in rows})==216
def decide(r,n,g,s):
    return int(abs(r[3])>n or r[4]>g or r[5]>s)
base=sum(decide(r,2,9,2) for r in rows)
tight=sum(decide(r,1,7,0) for r in rows)
assert tight>=base
print(json.dumps(dict(records=events, stale=stale_events,delta_cents=net_sum,sample=len(rows),base_holds=base,tight_holds=tight)))
(R/'docs'/'sample.js').write_text('window.MARKS='+json.dumps(rows,separators=(',',':'))+';\n')
(R/'sample.json').write_text(json.dumps(rows,separators=(',',':'))+'\n')

import sys,json
T=S=0;D=0;W=0
for f in sys.argv[1:]:
  for l in open(f):
    i,_,r=l.partition(' ')
    try:j=json.loads(r)
    except Exception:print(l[:300]);continue
    W+=j['mode']=='win';D+=j['deaths'];z=j.get('pz',[]);T+=len(z);S+=sum(z)
    if j['mode']!='win' or j['deaths']>3 or 0 in z or any(q[0]=='STUCK' for q in j['log'] if isinstance(q,list)):print(i,j['id'],j['mode'],'t',round(j['time']),'d',j['deaths'],'pz',z,json.dumps(j['log'],ensure_ascii=False)[:230],j['bl'][:7])
print('wins',W,'deaths',D,'puzzles',S,'/',T)

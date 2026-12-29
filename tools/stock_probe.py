"""Probe: which VFF model/colour/gender/sizes are on hand at K Village (store) and Office+Online (online)."""
import json,re,sys,io,collections
sys.stdout=io.TextIOWrapper(sys.stdout.buffer,encoding='utf-8')
d=json.load(open('data/zort_snapshot.json',encoding='utf-8'))
names=d['names']
SKU=re.compile(r'^(VFF\d+)\(([^,]+),\s*([A-Z])(\d+)\)?$')
NAME=re.compile(r'^(.*)\((\w+),\s*(.+)\)\s*$')
model={};colour={}
for s,n in names.items():
    ms=SKU.match(s.strip()); mn=NAME.match(n)
    if ms and mn and not re.search('sock|shirt',n,re.I):
        model.setdefault(ms.group(1),collections.Counter())[re.sub(r'^VFF\s+','',mn.group(1).strip())]+=1
        colour.setdefault((ms.group(1),re.sub(r'\s','',ms.group(2))),collections.Counter())[mn.group(3).strip()]+=1
print({k:v.most_common(2) for k,v in model.items()})
CH={('EDV','Kvillage'):'kv',('BFT','Office'):'online',('BFT','Online'):'online'}
out=collections.defaultdict(lambda: collections.defaultdict(lambda: collections.defaultdict(int)))
unk=collections.Counter()
for st in d['stores']:
    for w in st['warehouses']:
        ch=CH.get((st['store'],w['name'].strip()))
        if not ch: continue
        for s,q in w['stock'].items():
            if q<=0 or not s.startswith('VFF'): continue
            if re.search('sock|shirt',names.get(s,''),re.I): continue
            ms=SKU.match(s.strip())
            if not ms or ms.group(1) not in model: unk[s]+=q; continue
            mc,ca,g,sz=ms.groups(); ca=re.sub(r'\s','',ca)
            m=model[mc].most_common(1)[0][0]
            c=colour.get((mc,ca)); c=c.most_common(1)[0][0] if c else ca
            out[(m,c,g)][ch][int(sz)]+=q
print('UNKNOWN',dict(unk))
res=[]
for (m,c,g),chs in sorted(out.items()):
    print(f"{m:16} | {c:26} | {g} | KV {sorted(chs.get('kv',{}))} | ON {sorted(chs.get('online',{}))}")
    res.append(dict(model=m,colour=c,g=g,kv={str(k):v for k,v in sorted(chs.get('kv',{}).items())},online={str(k):v for k,v in sorted(chs.get('online',{}).items())}))
json.dump(res,open('data/stock_probe.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(res))

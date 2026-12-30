"""Real fuel stations, places to eat, banks and shops from OpenStreetMap, as one small list the game reads.
Run: python3 tools/build_places.py   (after build_data.py; same source file)"""
import json,os,re
ELS=None
def els():
    global ELS
    if ELS is None:
        ELS=json.load(open(R+'/source/abuja.json'))['elements'];h={(e['type'],e['id']) for e in ELS}
        ELS+=[e for e in json.load(open(R+'/source/west.json'))['elements'] if (e['type'],e['id']) not in h]   # Utako and Jabi
    return ELS
R=os.path.dirname(os.path.abspath(__file__));O=R+'/../public/data/'
c=json.load(open(O+'city.json'));B=c['box'];X=lambda la,lo:((lo-c['lon0'])*c['kx'],-(la-c['lat0'])*c['kz'])
A={'fuel':'fuel','fast_food':'fast','restaurant':'eat','cafe':'cafe','bar':'bar','pub':'bar','nightclub':'bar','bank':'bank','pharmacy':'pharm','cinema':'shop'}
S={k:v for v,ks in {'super':'supermarket convenience variety_store department_store beverages alcohol seafood','cloth':'clothes shoes jewelry perfumery boutique','phone':'mobile_phone electronics telecommunication electrical','beauty':'beauty hairdresser optician','shop':'yes furniture photo books pottery tiles car_repair mall'}.items() for k in ks.split()}
# banks that have changed their name since they were mapped
NEW={'Echo Bank':'Ecobank','Oceanic Bank':'Ecobank','Skye Bank':'Polaris Bank','Zenith':'Zenith Bank','Diamond Bank':'Access Bank','eterna':'Eterna','salt source':'Salt Source','poisson':'Poisson','A.A RANO':'A.A. Rano','AFDIN filling station':'Afdin','AYM SHAFFA':'AYM Shafa','GTB':'GTBank','First Bank Gwarinpa':'First Bank','The penthouse, kirmu plaza':'The Penthouse','Keeksglam beauty':'Keeksglam Beauty'}
out=[]
for e in els():
    t=e.get('tags') or {};k=A.get(t.get('amenity')) or S.get(re.split(';',t.get('shop',''))[0])
    n=(t.get('name') or (t.get('brand') if k=='fuel' else '') or '').strip()
    if not k or not n or 'hospital' in n: continue
    if e['type']=='node': x,z=X(e['lat'],e['lon'])
    else:
        g=[q for q in e.get('geometry') or [] if q]
        if not g: continue
        p=[X(q['lat'],q['lon']) for q in g];x=(min(a for a,_ in p)+max(a for a,_ in p))/2;z=(min(b for _,b in p)+max(b for _,b in p))/2
    if not(B[0]+40<x<B[1]-40 and B[2]+40<z<B[3]-40): continue
    n=re.sub(r'\s*\(.*?\)','',NEW.get(n,n));n=re.sub(r'\s+(Nigeria )?(Ltd\.?|Limited)$','',n)
    if k=='fuel': n=re.sub(r'\s+(Asokoro|(Fuel|Petrol) Station)$','',n)
    if any(q[0]==k and abs(q[2]-x)<45 and abs(q[3]-z)<45 and q[1]==n for q in out): continue
    out.append([k,n,round(x,1),round(z,1)])
# where people gather: worship, and motor parks beside the bus terminal and the big markets
for e in els():
    t=e.get('tags') or {};k={'muslim':'mosque','christian':'church'}.get(t.get('religion')) if t.get('amenity')=='place_of_worship' else 'park' if t.get('amenity') in('bus_station','marketplace') else None
    if k=='park' and t.get('building'): continue   # plazas marked as markets
    if t.get('name')=='Catholic Chirch st vincent de paul':k='church'
    if not k: continue
    g=[e] if e['type']=='node' else [q for q in e.get('geometry') or [] if q]
    if not g: continue
    x,z=X(sum(q['lat'] for q in g)/len(g),sum(q['lon'] for q in g)/len(g));n=t.get('name') or {'mosque':'Mosque','church':'Church'}.get(k)
    n={'Catholic Chirch st vincent de paul':'St Vincent de Paul Catholic Church','National Ecumenical Centre':'National Christian Centre','Christ apostolic church':'Christ Apostolic Church','Fouad Lababidi Mosque':'Fouad Lababidi Mosque','New Utako Modern Market':'Utako Market Park','God is Good':'Utako Motor Park','Utako Farmers Market':'Utako Farmers Park','House on the rock':'House on the Rock','Rhogic Church':'Rhogic Church',"The Restoration Life Assembly Int'l":'Restoration Life Assembly','Wuye Ultra Modern Market':'Wuye Park','Mabushi Bus Terminal':'Mabushi Bus Terminal','Wuse Market':'Wuse Park','GSM Village':'GSM Village Park','FCT Farmers Market':'Maitama Park'}.get(n,n)
    if not n or any(q[0]==k and abs(q[2]-x)<160 and abs(q[3]-z)<160 for q in out) or not(B[0]+40<x<B[1]-40 and B[2]+40<z<B[3]-40): continue
    out.append([k,n,round(x,1),round(z,1)])
json.dump(out,open(O+'places.json','w'),ensure_ascii=False,separators=(',',':'))
import collections;print(len(out),collections.Counter(q[0] for q in out),max(len(q[1]) for q in out))

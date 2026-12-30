# Draws the 2003-07 Corolla's paint, glass and lamps afresh, on the layout the downloaded model uses (side, back and front views; 1536 x 768 units).
#   python3 tools/corolla03_skin.py public/cars     -> corolla03.webp (colours) and corolla03-m.webp (red: paint, green: glass, blue: lamps)
import sys
from PIL import Image,ImageDraw,ImageFilter,ImageFont
OUT=sys.argv[1];Z=4;N=(1536*Z,768*Z);C=Image.new('RGB',N,(252,252,252));M=Image.new('RGB',N,(255,0,0));c=ImageDraw.Draw(C);m=ImageDraw.Draw(M)
P,G,L,X=(255,0,0),(0,255,0),(0,0,255),(0,0,0);BLK=(13,14,15);GLS=(13,13,13)
S=lambda p:[(x*Z,y*Z)for x,y in p]
def curve(p,closed=True,n=8,t=.5): # a smooth line through the points
    o=[];k=len(p)
    for i in range(k if closed else k-1):
        a,b,d,e=(p[(i+j)%k]if closed else p[min(k-1,max(0,i+j))]for j in(-1,0,1,2))
        for s in range(n):
            u=s/n;o.append(tuple(.5*(2*b[q]+(d[q]-a[q])*u+(2*a[q]-5*b[q]+4*d[q]-e[q])*u*u+(3*b[q]-a[q]-3*d[q]+e[q])*u**3)for q in(0,1)))
    return o if closed else o+[p[-1]]
def fill(p,col,mk,smooth=0):p=S(curve(p)if smooth else p);c.polygon(p,fill=col);m.polygon(p,fill=mk)
def line(p,col=(38,38,40),w=1.5,mk=None,smooth=1):
    p=S(curve(p,False)if smooth else p);c.line(p,fill=col,width=round(w*Z),joint='curve')
    if mk is not None:m.line(p,fill=mk,width=round(w*Z),joint='curve')
def oval(x,y,a,b,col,mk=None,w=0):
    q=[(x-a)*Z,(y-b)*Z,(x+a)*Z,(y+b)*Z]
    if w:c.ellipse(q,outline=col,width=round(w*Z))
    else:c.ellipse(q,fill=col)
    if mk is not None:m.ellipse(q,outline=mk,width=round(w*Z))if w else m.ellipse(q,fill=mk)
def both(f,mid,p,*a,**k):
    f(p,*a,**k);f([(2*mid-x,y)for x,y in p],*a,**k)
# ---- side ----
for x in(290,1022):oval(x,656,99,78,(6,6,6),X)
fill([(40,672),(1296,672),(1296,725),(40,725)],(6,6,6),X)
line([(395,664),(930,660)],(120,120,120),3,smooth=0) # shade under the sill
fill([(400,527),(422,511),(440,500),(480,482),(520,467),(580,448),(640,438),(700,434),(840,434),(880,439),(920,454),(955,474),(975,491),(984,508),(700,519),(420,529)],BLK,X)
fill([(474,518),(474,492),(520,474),(580,455),(640,446),(703,442),(698,515)],GLS,G)
fill([(734,513),(739,442),(838,442),(886,451),(879,509)],GLS,G)
fill([(888,509),(893,455),(925,467),(953,484),(968,499),(973,506)],GLS,G)
line([(438,502),(418,535),(410,562),(411,602),(419,637),(432,654),(480,656),(700,654),(860,650),(890,641),(912,618),(935,595),(962,573),(980,548),(985,528),(983,510)])
line([(712,519),(706,540),(702,580),(705,615),(713,644),(717,653)])
for a,b in(((424,604),(699,599)),((709,598.6),(918,594))):line([a,b],(214,214,214),7,smooth=0);line([(a[0],a[1]+4),(b[0],b[1]+4)],(70,70,72),1.6,smooth=0);line([(a[0],a[1]-4),(b[0],b[1]-4)],(150,150,150),1,smooth=0)
for x,y in((664,539),(933,531)):
    oval(x,y,15,8.5,(105,105,107));c.rounded_rectangle([(x-29)*Z,(y-4)*Z,(x+31)*Z,(y+3.4)*Z],3*Z,fill=(250,250,250),outline=(95,95,95),width=round(.8*Z))
c.rounded_rectangle([1039*Z,513*Z,1092*Z,546*Z],9*Z,outline=(60,60,62),width=round(1.3*Z))
fill([(1196,528),(1215,522),(1262,517),(1268,560),(1250,556),(1225,546)],(150,8,14),L);line([(1196,528),(1225,546),(1250,556),(1262,558)],(20,20,20),1.4,smooth=0)
line([(1100,577),(1180,576),(1262,574)]);line([(1213,549),(1214,575)]);line([(60,589),(130,588),(206,590)],w=1.2)
fill([(70,631),(120,631),(123,636),(116,645),(90,650),(70,643)],BLK,X)
# ---- front ----
f=1012
fill([(740,322),(1290,322),(1290,385),(740,385)],(7,7,8),X)
fill([(879,86),(1145,86),(1204,150),(1207,164),(1012,159),(817,164),(820,150)],BLK,X)
fill([(887,91),(1137,91),(1194,151),(1012,148),(830,151)],GLS,G)
both(line,f,[(823,160),(819,180),(822,205)],w=1.4)
both(line,f,[(895,243),(903,228),(915,219)],w=1.2);line([(915,218),(1012,216),(1109,218)],w=1.3)
def lamp(p):
    r=p[0][0]>f;q=lambda x:2*f-x if r else x;fill(p,(196,200,204),L,1);A=[(q(x),y)for x,y in((780,224),(797,207),(812,203),(815,212),(812,238),(788,234))]
    mm=Image.new('L',N,0);ImageDraw.Draw(mm).polygon(S(curve(p)),fill=255);k=Image.new('RGB',N,(196,200,204));d=ImageDraw.Draw(k);d.polygon(S(A),fill=(214,92,24))
    for x,y,a in((834,222,12),(873,233,9.5)):
        for e,cl in((1,(70,72,75)),(.86,(225,229,232)),(.55,(90,94,98)),(.36,(250,250,250))):d.ellipse([(q(x)-a*e)*Z,(y-a*e)*Z,(q(x)+a*e)*Z,(y+a*e)*Z],fill=cl)
    for i in range(5):d.line(S([(q(848+i*4),211+i*2),(q(846+i*4),241)]),fill=(168,172,176),width=Z)
    C.paste(k,(0,0),mm);line(p+[p[0]],(30,30,32),1.6)
both(lamp,f,[(787,222),(796,208),(812,203),(836,205),(860,213),(880,226),(895,241),(889,247),(868,246),(840,241),(802,237),(789,232)])
g=[(907,226),(913,220),(1111,220),(1117,226),(1105,244),(1090,253),(1070,257),(954,257),(934,253),(919,244)]
fill(g,(205,208,211),X);fill([(916,227),(1108,227),(1097,242),(1085,249),(1068,252),(956,252),(939,249),(927,242)],(9,9,10),X)
for y,a in((233,8),(239,13),(245,20)):line([(916+a,y),(1108-a,y)],(62,64,67),1.7,smooth=0)
for a,b,w in((18,9.5,2.6),(7,9,1.9)):oval(f,236,a,b,(222,225,228),X,w)
oval(f,231.5,11,4,(222,225,228),X,1.9)
fill([(852,294),(1172,294),(1156,307),(1128,314),(896,314),(868,307)],(8,8,9),X);line([(872,304),(1152,304)],(150,150,150),2.4,smooth=0);line([(880,304),(1144,304)],(44,45,47),1.2,smooth=0)
both(fill,f,[(780,289),(815,292),(846,303),(838,309),(800,307),(782,300)],BLK,X)
both(lambda p:oval(p[0][0],p[0][1],9,5,(150,153,156),L),f,[(806,299)])
line([(780,263),(860,266),(1012,268),(1164,266),(1244,263)],(205,205,205),1.6)
# ---- back ----
f=307
fill([(40,307),(565,307),(565,372),(40,372)],(7,7,8),X)
fill([(170,82),(444,82),(492,143),(488,153),(126,153),(122,143)],BLK,X);fill([(179,88),(435,88),(481,146),(133,146)],GLS,G)
for i in range(7):line([(174-i*5.2,94+i*7.4),(440+i*5.2,94+i*7.4)],(30,30,30),.7,smooth=0)
both(line,f,[(118,154),(131,172),(150,211),(160,231),(172,243),(200,245),(307,245)],w=1.7)
def tail(p):
    r=p[0][0]>f;q=lambda x:2*f-x if r else x
    for a in([(80,196),(84,178),(94,170),(130,173),(149,209),(108,209),(84,204)],[(134,174),(160,176),(182,187),(198,205),(190,212),(153,211)]):fill([(q(x),y)for x,y in a],(150,8,14),L);line([(q(x),y)for x,y in a+[a[0]]],(24,8,8),1.5,smooth=0)
    for x,y,a,cl in((120,195,12,(186,74,36)),(165,197,13,(222,196,192))):oval(q(x),y,a*1.12,a*1.0,(88,6,10));oval(q(x),y,a,a*.88,cl);oval(q(x),y,a*.5,a*.44,tuple(min(255,v+30)for v in cl))
tail([(0,0)]);tail([(600,0)])
line([(216,187),(236,205),(246,222),(307,224),(368,222),(378,205),(398,187)],(120,120,122),1.5);fill([(216,178),(398,178),(400,186),(214,186)],(246,246,246),P);line([(214,187),(400,187)],(25,25,27),2.4,smooth=0);line([(216,177.6),(398,177.6)],(130,130,130),1,smooth=0)
fill([(258,191),(356,191),(354,220),(260,220)],(150,150,152),P)
for a,b,w in((13,6.5,2),(5,6,1.5)):oval(f,170,a,b,(205,208,211),X,w)
ft=ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf',int(7.5*Z))
for d,cl in((c,(150,153,156)),(m,X)):d.text((153*Z,163*Z),'COROLLA',font=ft,fill=cl);d.text((432*Z,163*Z),'LE',font=ft,fill=cl)
line([(70,227),(150,229)],(110,110,110),1.2);line([(544,227),(464,229)],(110,110,110),1.2)
for q in([(92,129),(119,129),(119,147),(96,145)],[(495,128),(522,128),(520,143),(497,146)]):fill(q,(16,17,19),X,0) # mirror glass
for im,n in((C,''),(M,'-m')):im.resize((2048,1024),Image.LANCZOS).transpose(Image.FLIP_TOP_BOTTOM).save(f'{OUT}/corolla03{n}.webp',quality=90,method=6)

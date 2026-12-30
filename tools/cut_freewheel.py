"""Cuts single clicks out of three takes of a freewheeling bicycle wheel into public/sounds/freewheel.wav (12 clicks, 42 ms each).
The takes come from earshot, which learned them from public-domain recordings. Make them first, in the folder you run this from:
  for i in 0 1 2; do earshot make "a bicycle wheel freewheeling" --sound bicycle/freewheel --seed $i -o fw$i.wav; done"""
import wave,array,math,random
def rd(f):
    w=wave.open(f);n,c,r=w.getnframes(),w.getnchannels(),w.getframerate();b=w.readframes(n);return[sum(int.from_bytes(b[(i*c+k)*3:(i*c+k)*3+3],'little',signed=True) for k in range(c))/c/8388608 for i in range(n)],r
clips=[]
for f in('fw0.wav','fw1.wav','fw2.wav'):
    x,r=rd(f);h=48;e=[max(abs(v) for v in x[i:i+h]) for i in range(0,len(x)-h,h)];on=[]
    for i in range(4,len(e)-1):
        if e[i]>.1 and e[i]>2*max(e[i-3:i]) and(not on or i-on[-1]>9):on.append(i)
    for a,b in zip(on,on[1:]):
        s=x[a*h-24:b*h-60];q=x[max(0,a*h-240):a*h-24];noise=math.sqrt(sum(v*v for v in q)/max(1,len(q)));pk=max(map(abs,s));clips.append((noise/pk,b-a,s,pk))
clips.sort(key=lambda c:c[0]-min(c[1],40)*.004);print([(round(c[0],3),c[1]) for c in clips[:16]])
out=[];N=int(.042*48000)
for _,_,s,pk in clips[:12]:
    s=s[:N]+[0]*(N-len(s));L=min(N,len(s));out+=[v/pk*.8*min(1,i/20)*math.exp(-max(0,i-300)/420)*(1 if i<N-200 else (N-i)/200) for i,v in enumerate(s)]
import os;d=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../public/sounds');os.makedirs(d,exist_ok=True)
w=wave.open(d+'/freewheel.wav','wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(48000);w.writeframes(array.array('h',[int(max(-1,min(1,v))*32767) for v in out]).tobytes());w.close();print(os.path.getsize(d+'/freewheel.wav'),N)

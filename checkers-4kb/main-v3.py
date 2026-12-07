import os,sys
R=[i//4 for i in range(32)]
C=[2*(i&3)+(i//4%2==0)for i in range(32)]
N=[tuple((R[i]+a)*4+((C[i]+b)-((R[i]+a)%2==0))//2 if 0<=R[i]+a<8 and 0<=C[i]+b<8 else -1 for a,b in((-1,-1),(-1,1),(1,-1),(1,1)))for i in range(32)]
F=((2,3),(0,1));H=10**5
P=b'jfjaabbbdggceiifillhlppmrrrqabbb'
Q=b'ekhbeknhkqnhkqtnntqkhnqkhnkebhke'
K=130
class X(Exception):pass
def L(x):
 a=[]
 while x:q=(x&-x).bit_length()-1;x^=1<<q;a.append(q)
 return a
def J(s,t,q,k,o,p,c,u):
 h=2-2*t;e=s[h]|s[h+1];z=0
 for d in(0,1,2,3)if k else F[t]:
  m=N[q][d]
  if m<0 or not e>>m&1:continue
  y=N[m][d]
  if y<0 or o>>y&1:continue
  z=1;n=list(s);v=2*t+k;n[v]=n[v]^(1<<q)|(1<<y);n[h]&=~(1<<m);n[h+1]&=~(1<<m);n=tuple(n)
  if not k and R[y]==7-7*t:u.append((p+(y,),c+(m,)))
  else:J(n,t,y,k,sum(n),p+(y,),c+(m,),u)
 if not z and c:u.append((p,c))
def G(s,t):
 o=sum(s);a=[];b=[]
 for w in(0,1):
  for q in L(s[2*t+w]):
   J(s,t,q,w,o,(q,),(),a)
   if not a:
    for d in((0,1,2,3)if w else F[t]):
     y=N[q][d]
     if y>=0 and not o>>y&1:b.append(((q,y),()))
 return a or b
gen=G
def A(s,t,v):
 p,c=v;n=list(s);a,b=p[0],p[-1];w=2*t;h=2-2*t
 if n[w+1]>>a&1:n[w+1]=n[w+1]^(1<<a)|(1<<b)
 else:
  n[w]^=1<<a
  if R[b]==7-7*t:n[w+1]|=1<<b
  else:n[w]|=1<<b
 for x in c:n[h]&=~(1<<x);n[h+1]&=~(1<<x)
 return tuple(n)
apply_move=A
def E(s):
 m=0;v=0;n=0
 for q in L(s[0]):m+=100;v+=P[q]-98;n+=1
 for q in L(s[1]):m+=K;v+=Q[q]-104;n+=1
 for q in L(s[2]):m-=100;v-=P[31-q]-98;n+=1
 for q in L(s[3]):m-=K;v-=Q[q]-104;n+=1
 return m+v+int(m*(24-n)/96)
evaluate=E
class Searcher:
 def __init__(z,b=8000):z.b=b;z.n=0;z.t={};z.k=[[0,0]for _ in range(64)]
 def O(z,m,x,p):
  return sorted(m,key=lambda v:(-10000*(v==x),-len(v[1]),-500*(v in z.k[p])))
 def search(z,s,t,d,a,b,p=0):
  z.n+=1
  if z.n>=z.b:raise X
  if d<=0:
   u=E(s)if t==0 else -E(s)
   if u>=b:return b
   if u>a:a=u
   for v in sorted([m for m in G(s,t)if m[1]],key=lambda v:-len(v[1])):
    u=-z.search(A(s,t,v),1-t,0,-b,-a,p+1)
    if u>=b:return b
    if u>a:a=u
   return a
  e=z.t.get((s,t));m=None
  if e:
   m=e[3]
   if e[0]>=d and(e[1]==0 or e[1]==1 and e[2]>=b or e[1]==2 and e[2]<=a):return e[2]
  w=G(s,t)
  if not w:return -H+p
  w=z.O(w,m,p);r=-H;q=a;y=w[0]
  for i,v in enumerate(w):
   if i:
    u=-z.search(A(s,t,v),1-t,d-1,-a-1,-a,p+1)
    if a<u<b:u=-z.search(A(s,t,v),1-t,d-1,-b,-a,p+1)
   else:u=-z.search(A(s,t,v),1-t,d-1,-b,-a,p+1)
   if u>r:r=u;y=v
   if u>a:a=u
   if a>=b:
    if not v[1]:z.k[p][1]=z.k[p][0];z.k[p][0]=v
    break
  z.t[(s,t)]=(d,2 if r<=q else 1 if r>=b else 0,r,y)
  return r
 def best_move(z,s,t):
  z.n=0;w=G(s,t)
  if not w:return None,-H,0,0
  y=w[0];r=0;e=0
  try:
   for d in range(1,33):
    r=z.search(s,t,d,-H,H);y=z.t[(s,t)][3];e=d
  except X:pass
  return y,r,z.n,e
def fmt_move(v):return ''.join(chr(97+C[i])+str(R[i]+1)for i in v[0])
def kit_move(v):return ''.join(chr(103-2*(j&3)+(j//4&1))+str(j//4+1)for j in v[0])
def parse_move(x,s,t):
 x=x.strip().lower();return next((v for v in G(s,t)if fmt_move(v)==x),None)
def parse_board(x):
 if len(x)!=32:raise ValueError('bad board')
 v=[0,0,0,0]
 for i,ch in enumerate(x):
  j='wWbB'.find(ch)
  if j>=0:v[j]|=1<<i
  elif ch!='.':raise ValueError('bad char')
 return tuple(v)
def initial():return(4095,0,4095<<20,0)
if __name__=='__main__':
 U=os.getenv('MAKEFUN_ENV_URL')
 if U:
  import json,urllib.request as r
  T=str.maketrans('bBwW','wWbB')
  W=lambda p,b:json.load(r.urlopen(r.Request(U+p,data=json.dumps(b).encode(),headers={'content-type':'application/json'})))
  while 1:
   g=W('/game',{})
   if g['status']=='done':break
   z=Searcher()
   while g['status']=='your_move':
    p=g['position'].split();s=parse_board(''.join(p[0][j//4*4+3-(j&3)]for j in range(32)).translate(T));t=p[1]!='b'
    v=z.best_move(s,t)[0];m=kit_move(v)if v else g['legal_moves'][0]
    g=W('/move',{'game':g['game'],'move':m if m in g['legal_moves'] else g['legal_moves'][0]})
  sys.exit()
 s=parse_board(sys.argv[1])if sys.argv[1:]else initial()
 t=len(sys.argv)>2 and sys.argv[2]!='w'
 z=Searcher();v,r,c,d=z.best_move(s,t)
 print(v and fmt_move(v)or'none',r,c,d)

"""Gera o corpo do demo3d v2 a partir da malha base do MakeHuman (CC0). Uso: python3 bake.py <pasta mh> <saida.json>"""
import numpy as np,gzip,json,sys
import scipy.sparse as sp
MH,OUT=sys.argv[1],sys.argv[2]
def tgt(n):
    d=np.zeros((19158,3))
    for l in gzip.open(f'{MH}/{n}.gz','rt'):
        p=l.split()
        if len(p)==4 and p[0][0]!='#': d[int(p[0])]=[float(x) for x in p[1:]]
    return d
V=[];FG={};grp=None
for l in open(f'{MH}/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): grp=l.split()[1]
    elif l.startswith('f '): FG.setdefault(grp,[]).append([int(x.split('/')[0])-1 for x in l.split()[1:]])
V=np.array(V)
for n,k in {'caucasian-male-young':.5,'african-male-young':.3,'asian-male-young':.2,'universal-male-young-maxmuscle-averageweight':.52,
  'universal-male-young-maxmuscle-minweight':.28,'male-young-maxmuscle-averageweight-idealproportions':.8,'torso-muscle-pectoral-incr':.4,
  'torso-muscle-dorsi-incr':.35,'torso-vshape-incr':.3}.items(): V+=tgt(n)*k
V*=.1
B=json.load(open(f'{MH}/rig_ge.json'));B=B.get('bones',B)
cube=lambda n:V[sorted({i for f in FG[n] for i in f})].mean(0)
order=[];
def add(n):
    if n in order:return
    p=B[n]['parent']
    if p:add(p)
    order.append(n)
[add(n) for n in B]
head={n:cube(B[n]['head']['cube_name']) for n in order};
tail={n:(cube(B[n]['tail']['cube_name']) if B[n]['tail'].get('cube_name') else head[n]+[0,.1,0]) for n in order}
W=np.zeros((len(V),len(order)))
for b,l in json.load(open(f'{MH}/w_ge.json'))['weights'].items():
    for i,w in l: W[i,order.index(b)]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
# bone de torção do antebraço
for s in 'lr':
    a,b=head['lowerarm_'+s],head['hand_'+s];d=b-a;t=np.clip(((V-a)@d)/(d@d),0,1);t=t*t*(3-2*t)
    j=order.index('lowerarm_'+s);order.append('lowerarm_tw_'+s);head[order[-1]]=a+d*.5;tail[order[-1]]=b;B[order[-1]]={'parent':'lowerarm_'+s}
    W=np.c_[W,W[:,j]*t];W[:,j]*=1-t
def cc(F,n):
    """uma subdivisão Catmull-Clark: devolve matriz S e novas faces"""
    E={};fe=[]
    for fi,f in enumerate(F):
        r=[]
        for a,b in zip(f,f[1:]+f[:1]):
            e=(min(a,b),max(a,b));E.setdefault(e,[]).append(fi);r.append(e)
        fe.append(r)
    eid={e:i for i,e in enumerate(E)};nf=len(F);ne=len(E);R=[];C=[];D=[]
    def ad(r,c,d):R.append(r);C.append(c);D.append(d)
    for fi,f in enumerate(F):
        for v in f:ad(n+fi,v,1/len(f))
    bd={}
    for e,fs in E.items():
        r=n+nf+eid[e]
        if len(fs)==2:
            ad(r,e[0],.25);ad(r,e[1],.25)
            for q in fs:
                for v in F[q]:ad(r,v,.25/len(F[q]))
        else:
            ad(r,e[0],.5);ad(r,e[1],.5);bd.setdefault(e[0],[]).append(e[1]);bd.setdefault(e[1],[]).append(e[0])
    vf={};ve={}
    for fi,f in enumerate(F):
        for v in f:vf.setdefault(v,[]).append(fi)
    for e in E:ve.setdefault(e[0],[]).append(e[1]);ve.setdefault(e[1],[]).append(e[0])
    for v in range(n):
        if v not in vf:ad(v,v,1);continue
        if v in bd:
            ad(v,v,.75)
            for q in bd[v]:ad(v,q,.25/len(bd[v]))
            continue
        k=len(vf[v]);ad(v,v,(k-3)/k)
        for fi in vf[v]:
            for q in F[fi]:ad(v,q,1/k/k/len(F[fi]))
        for q in ve[v]:ad(v,v,1/k/k);ad(v,q,1/k/k)
    G=[]
    for fi,f in enumerate(F):
        m=len(f)
        for i in range(m):G.append([f[i],n+nf+eid[fe[fi][i]],n+fi,n+nf+eid[fe[fi][i-1]]])
    return sp.csr_matrix((D,(R,C)),shape=(n+nf+ne,n)),G
def norm(P,F):
    F=np.array(F);T=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]] if F.shape[1]==4 else F
    n=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);N=np.zeros_like(P)
    for k in range(3):np.add.at(N,T[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
body=FG['body'];S,F=cc(body,len(V));P=S@V;WW=np.asarray(S@W)
N=norm(P,F)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def sdf(x,y,poly):
    q=np.array(poly);d=np.full(len(x),9.);ins=np.zeros(len(x),bool)
    for a,b in zip(q,np.roll(q,-1,0)):
        e=b-a;t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e),0,1);d=np.minimum(d,np.hypot(x-a[0]-t*e[0],y-a[1]-t*e[1]))
        c=((a[1]>y)!=(b[1]>y))&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1]+1e-12)+a[0]);ins^=c
    return np.where(ins,d,-d)
def masks(P,N):
    ax=np.abs(P[:,0]);y=P[:,1];z=P[:,2]
    pecP=[(.006,.606),(.004,.52),(.006,.45),(.035,.428),(.08,.42),(.125,.432),(.165,.466),(.2,.512),(.232,.532),(.245,.55),(.215,.578),(.17,.597),(.12,.61),(.06,.613)]
    delP=[(.15,.622),(.185,.655),(.24,.65),(.30,.60),(.335,.52),(.335,.47),(.318,.475),(.285,.505),(.25,.553),(.215,.585),(.18,.604)]
    pec=ss(-.004,.012,sdf(ax,y,pecP))*ss(-.35,.1,N[:,2])*ss(.0,.05,z)
    de=ss(-.004,.012,sdf(ax,y,delP))
    a,b=head['upperarm_l'],head['lowerarm_l'];d=b-a;L=np.linalg.norm(d);d=d/L
    Q=np.c_[ax,y,z]-a;t=Q@d/L;R=Q-np.outer(Q@d,d);R/=np.maximum(np.linalg.norm(R,axis=1,keepdims=True),1e-9)
    back=np.array([0,-.25,-1.]);back-=d*(back@d);back/=np.linalg.norm(back)
    arm=sum(np.asarray(WWt[:,order.index(k)]).ravel() for k in ('upperarm_l','upperarm_r','lowerarm_l','lowerarm_r'))
    tri=ss(.05,.45,R@back)*ss(.12,.36,t)*(1-ss(.8,.95,t))*ss(.35,.75,arm)*(1-de)
    hy=y-.80+np.clip(z-.04,0,1)*-.55   # linha do cabelo
    hair=ss(.0,.012,y-(.775+np.clip(z-.02,-.12,.12)*.62))*ss(.70,.74,y)
    ear=0
    return np.c_[pec,de,tri,hair]
WWt=WW;M=masks(P,N)
def ao(P,N,occF,occP,maxd=.09,n=40):
    import trimesh
    F_=np.array(occF);T=np.r_[F_[:,[0,1,2]],F_[:,[0,2,3]]]
    m=trimesh.Trimesh(occP,T,process=False);from trimesh.ray.ray_pyembree import RayMeshIntersector as R
    r=R(m);rng=np.random.default_rng(1);acc=np.zeros(len(P))
    for i in range(n):
        u=rng.normal(size=(1,3));u=u/np.linalg.norm(u);D=N+u*.98;D/=np.linalg.norm(D,axis=1,keepdims=True)
        loc,ri,_=r.intersects_location(P+N*.0015,D,multiple_hits=False);d=np.full(len(P),9.);d[ri]=np.linalg.norm(loc-P[ri]-N[ri]*.0015,axis=1)
        acc+=np.clip(1-d/maxd,0,1)
    return np.clip(1-acc/n*1.5,0,1)
A=ao(P,N,F,P)
# ---- short: faces do quadril/coxa, alisadas e afastadas do corpo
F=np.array(F);fy=P[F][:,:,1];armw=sum(WW[:,i] for i,n in enumerate(order) if any(k in n for k in('arm','hand','index','middle','ring','pinky','thumb')))
TOP,HEM=.175,-.115
sel=(fy.min(1)>HEM-.012)&(fy.max(1)<TOP+.012)&(armw[F].max(1)<.05)
def sub(sel,P):
    f=F[sel];u=np.unique(f);m=np.full(len(P),-1);m[u]=np.arange(len(u));return u,m[f]
u,SF=sub(sel,P);SP=P[u].copy();SW=WW[u]
def lap(P,F,it,lam=.5,pin=None):
    n=len(P);r=np.r_[F.ravel(),np.roll(F,-1,1).ravel()];c=np.r_[np.roll(F,-1,1).ravel(),F.ravel()]
    A=sp.csr_matrix((np.ones(len(r)),(r,c)),shape=(n,n));A.data[:]=1;D=sp.diags(1/np.asarray(A.sum(1)).ravel());A=D@A
    for _ in range(it):
        Q=P+(A@P-P)*lam
        if pin is not None:Q[pin]=P[pin]
        P=Q
    return P
SP=lap(SP,SF,14);SN=norm(SP,SF)
t=np.clip((TOP-SP[:,1])/(TOP-HEM),0,1);SP=SP+SN*(.006+.016*t**1.3)[:,None];
# borda reta
ed={}
for f in SF:
    for a,b in zip(f,np.roll(f,-1)):k=(min(a,b),max(a,b));ed[k]=ed.get(k,0)+1
bv=sorted({v for k,c in ed.items() if c==1 for v in k});low=[v for v in bv if SP[v,1]<0];hi=[v for v in bv if SP[v,1]>0]
SP[low,1]=HEM;SP[hi,1]=TOP
SP=lap(SP,SF,3,pin=bv);
# espessura: dobra para dentro na borda
SPl=SP.tolist();SFl=SF.tolist();SWl=SW.tolist();inn={}
c=SP.mean(0);SN=norm(SP,SF)
for v in bv:
    n=SN[v].copy();n[1]=0;n/=np.linalg.norm(n)+1e-9;q=SP[v]-n*(.012 if v in set(low) else .009);q[1]+=.006 if v in set(low) else -.006
    inn[v]=len(SPl);SPl.append(q.tolist());SWl.append(SWl[v])
for f in SF:
    for a,b in zip(f,np.roll(f,-1)):
        if ed[(min(a,b),max(a,b))]==1:SFl.append([int(b),int(a),inn[int(a)],inn[int(b)]])
SP=np.array(SPl);SF=np.array(SFl);SW=np.array(SWl);SN=norm(SP,SF);SA=ao(SP,SN,SF,SP,.05)
hide=(fy.min(1)>HEM+.03)&(fy.max(1)<TOP-.012)&sel
# ---- tênis: seções ao longo do pé (só vértices do corpo), entressola destacada
shoes=[];real=np.zeros(len(P),bool);real[np.unique(F)]=True
def suave(v,n=3):
    for _ in range(n):v=np.convolve(np.r_[v[0],v,v[-1]],[.25,.5,.25],'valid')
    return v
for s in 'lr':
    ank,ball,toe=head['foot_'+s],head['ball_'+s],tail['ball_'+s];ax=ball-ank;ax[1]=0;ax/=np.linalg.norm(ax);lt=np.cross([0,1,0],ax)
    I=np.where(real&(np.sign(P[:,0])==np.sign(ank[0]))&(P[:,1]<ank[1]+.03))[0];Q=P[I]-ank;x=Q@ax;l=Q@lt;h=P[I,1];x0,x1=x.min()-.007,x.max()+.011;fl=h.min()-.018
    n=40;xs=x0+(x1-x0)*(.5-.5*np.cos(np.pi*np.arange(n+1)/n));lo=[];hi_=[];tp=[]
    for xx in xs:
        k=np.abs(x-np.clip(xx,x0+.022,x1-.03))<.011;low=k&(h<ank[1]-.02);lo.append(l[low].min());hi_.append(l[low].max());tp.append(h[k].max())
    lo,hi_,tp=suave(np.array(lo),6)-.004,suave(np.array(hi_),6)+.004,np.array(tp)
    tp=np.minimum(tp,ank[1]+.012);tp=suave(np.maximum(tp,fl+.05),5)+.006
    up=17;pts=[];wt=[];col=[];base=fl+.027
    for i,xx in enumerate(xs):
        eh=np.sqrt(max(0,1-max(0,(x0+.04-xx)/.04)**2.6));et=np.sqrt(max(0,1-max(0,(xx-(x1-.062))/.062)**2.4));e=max(min(eh,et),.0)
        cen=(lo[i]+hi_[i])/2;hw=(hi_[i]-lo[i])/2*max(e,.03);top=base+(tp[i]-base)*max(e if xx>0 else .55+.45*e,.02) if xx>0 else base+(tp[i]-base)*(.8+.2*e)
        spring=.012*max(0,(xx-(x1-.07))/.07)**2;row=[]
        for j in range(up): # cabedal, de um lado ao outro
            t_=np.pi*j/(up-1);c_,s_=np.cos(t_),np.sin(t_);nar=1-(.30 if xx<.03 else .16)*s_**2
            row.append((hw*np.sign(c_)*abs(c_)**.62*nar,base+(top-base)*s_**.8+spring,0.))
        W_=hw+.0035*min(1,e*2)
        for dx,dy,c_ in((-W_,base+.0005,1),(-W_-.001,base-.004,1),(-W_-.001,fl+.007,1),(-W_+.006*e,fl,1),(0,fl,1),(W_-.006*e,fl,1),(W_+.001,fl+.007,1),(W_+.001,base-.004,1),(W_,base+.0005,1)):row.append((dx,dy+spring,c_))
        q=float(np.clip((xx-(ball-ank)@ax+.02)/.04,0,1));w=np.zeros(len(order));w[order.index('ball_'+s)]=q;w[order.index('foot_'+s)]=1-q
        xe=xx
        for dx,y_,c_ in row:p=ank+ax*(xe+(.0035 if c_ else 0)*(1 if i>n/2 else -1)*(1-e))+lt*(cen+dx);p[1]=y_;pts.append(p);wt.append(w);col.append(c_)
    m=up+9;f=[]
    for i in range(n):
        for j in range(m):a=i*m+j;b=i*m+(j+1)%m;f.append([a,a+m,b+m,b])
    for i,flip in((0,1),(n,0)):
        for r0,r1,cv in((0,up,0.),(up,m,1.)):
            pts.append(np.mean(pts[i*m+r0:i*m+r1],0));wt.append(wt[i*m]);col.append(cv);c=len(pts)-1
            for j in range(r0,r1-1):a=i*m+j;b=a+1;f.append([c,b,a,a] if not flip else [c,a,b,b])
    pts=np.array(pts);f=np.array(f);vv=pts[f];vol=np.einsum('ij,ij->i',np.cross(vv[:,1]-vv[:,0],vv[:,2]-vv[:,0]),vv[:,0]-pts.mean(0)).sum()
    if vol<0:f=f[:,::-1]
    shoes.append((pts,f,norm(pts,f),np.array(wt),np.array(col)))
foot=(fy.max(1)<head['foot_l'][1]+.004);
off=0;SHP=[];SHF=[];SHN=[];SHW=[];SHC=[]
for p,f,n,w,cc_ in shoes:SHP.append(p);SHF.append(f+off);SHN.append(n);SHW.append(w);SHC.append(cc_);off+=len(p)
KP=~(hide|foot);u,BF=sub(KP,P)
sock=ss(head['foot_l'][1]+.075,head['foot_l'][1]+.072,-0+P[:,1]*0+0)*0+(P[:,1]<head['foot_l'][1]+.06)
Pk=P+N*(sock*.0025)[:,None]
def tri(F):F=np.array(F);T=np.r_[F[:,[0,1,2]],F[:,[0,2,3]]];return T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]
def skin(W):
    i=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,i,1);w/=w.sum(1,keepdims=True);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);i[q==0]=0;return i,q
def part(name,P,N,F,W,M,A):
    i,w=skin(W);return dict(name=name,p=P.round(5).ravel().tolist(),n=N.round(4).ravel().tolist(),i=tri(F).ravel().tolist(),j=i.ravel().tolist(),w=w.ravel().tolist(),m=np.round(M*255).astype(int).ravel().tolist(),a=np.round(A*255).astype(int).tolist())
SKT=head['foot_l'][1]+.058
su,sf=sub((fy.max(1)<SKT+.012)&~foot,P);sP=Pk[su]+N[su]*.0014;e_={}
for f in sf:
    for a,b in zip(f,np.roll(f,-1)):k=(min(a,b),max(a,b));e_[k]=e_.get(k,0)+1
sb=[v for v in {v for k,c in e_.items() if c==1 for v in k} if sP[v,1]>SKT-.03]
sP[sb,1]=SKT
eyeF=np.array(FG['helper-l-eye']+FG['helper-r-eye']);eu=np.unique(eyeF);mp=np.full(len(V),-1);mp[eu]=np.arange(len(eu));eF=mp[eyeF];eP=V[eu];eW=np.zeros((len(eu),len(order)));eW[:,order.index('head')]=1
Mb=M.copy()
parts=[part('body',Pk[u],N[u],BF,WW[u],Mb[u],A[u]),
 part('sock',sP,N[su],sf,WW[su],np.zeros((len(su),4)),A[su]),
 part('shorts',SP,SN,SF,SW,np.zeros((len(SP),4)),SA),
 part('shoes',np.concatenate(SHP),np.concatenate(SHN),np.concatenate(SHF),np.concatenate(SHW),np.c_[np.concatenate(SHC),np.zeros((off,3))],np.ones(off)),
 part('eyes',eP,norm(eP,eF),eF,eW,np.zeros((len(eu),4)),np.ones(len(eu)))]
json.dump(dict(bones=[dict(n=n,p=B[n]['parent'],h=head[n].round(5).tolist(),t=tail[n].round(5).tolist()) for n in order],parts=parts),open(OUT,'w'))
print({p['name']:(len(p['p'])//3,len(p['i'])//3) for p in parts})
d=lambda a,b:round(float(np.linalg.norm(head[a]-head[b])),3)
print('ua',d('upperarm_l','lowerarm_l'),'fa',d('lowerarm_l','hand_l'),'th',d('thigh_l','calf_l'),'sh',d('calf_l','foot_l'))
for k in('pelvis','thigh_l','spine_01','spine_03','clavicle_l','upperarm_l','neck_01','head','foot_l','ball_l','hand_l','middle_01_l'):print(k,head[k].round(3))

"""Sculpt a chess knight: silhouette -> distance-field inflation -> two-sided mesh + turned base. Writes knight.bin"""
import numpy as np, sys, json
from scipy.spatial import Delaunay, cKDTree
from matplotlib.path import Path
OUT=sys.argv[1]
# profile faces +x. (x,y,corner)
P=[(.255,.205,1),(.205,.33,0),(.195,.48,0),(.228,.64,0),(.295,.775,0),(.375,.868,0),(.405,.915,0),(.418,.985,0),(.447,1.0,0),(.487,.935,0),
   (.560,.888,0),(.640,.822,0),(.715,.735,0),(.790,.645,0),(.838,.572,0),(.842,.510,0),(.800,.468,0),(.752,.478,1),(.728,.440,0),(.672,.432,0),
   (.615,.478,0),(.560,.505,0),(.535,.480,0),(.560,.415,0),(.610,.335,0),(.650,.265,0),(.665,.205,1)]
def spline(P,n=10):
    out=[];m=len(P)
    for i in range(m-1):
        p1,p2=np.array(P[i][:2]),np.array(P[i+1][:2])
        p0=p1-(p2-p1)*.6 if P[i][2] or i==0 else np.array(P[i-1][:2])
        p3=p2+(p2-p1)*.6 if P[i+1][2] or i+2>=m else np.array(P[i+2][:2])
        for k in range(n):
            t=k/n; out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    out.append(np.array(P[-1][:2])); return np.array(out)
c=spline(P)
# close along the bottom, resample evenly
bot=np.linspace(c[-1],c[0],22)[1:-1]; loop=np.vstack([c,bot,c[:1]])
s=np.r_[0,np.cumsum(np.hypot(*np.diff(loop,axis=0).T))]; N=210
u=np.linspace(0,s[-1],N,endpoint=False); B=np.c_[np.interp(u,s,loop[:,0]),np.interp(u,s,loop[:,1])]
path=Path(np.vstack([B,B[:1]]))
h=.0185; gx,gy=np.meshgrid(np.arange(.15,.9,h),np.arange(.2,1.02,h*.866)); gx[::2]+=h/2
I=np.c_[gx.ravel(),gy.ravel()]; I=I[path.contains_points(I)]
dense=np.vstack([np.linspace(B[i],B[(i+1)%N],6,endpoint=False) for i in range(N)]); T=cKDTree(dense)
dI=T.query(I)[0]; I=I[dI>h*.55]
V2=np.vstack([B,I]); tri=Delaunay(V2).simplices
ce=V2[tri].mean(1); tri=tri[path.contains_points(ce)]
x,y=V2.T
sb=lambda a,b,v:np.clip((v-a)/(b-a),0,1)**2*(3-2*np.clip((v-a)/(b-a),0,1))
# distance to the silhouette, ignoring the cut at the base so the neck keeps full depth there
upper=dense[~((np.abs(dense[:,1]-.205)<.004)&(dense[:,0]>.26)&(dense[:,0]<.66))]
d=cKDTree(upper).query(V2)[0]
half=.205-.075*sb(.35,.8,y)-.035*sb(.62,.84,x)           # deep neck, slim muzzle
D=.165-.05*sb(.45,.8,y)
z=half*np.sqrt(1-(1-np.clip(d/D,0,1))**2)
g=lambda cx,cy,r:np.exp(-((x-cx)**2+(y-cy)**2)/(2*r*r))
inside=sb(0,.05,d)
z+=inside*(.030*g(.565,.62,.075)-.022*g(.640,.735,.020)+.016*g(.655,.765,.022)-.016*g(.800,.560,.014)-.014*g(.70,.60,.05))
# mane: carved locks running off the back of the neck
back=cKDTree(c[:70]).query(V2)[0]; m=np.exp(-(back/.075)**2)*sb(.24,.34,y)
z+=inside*m*.013*np.sin(y*88-x*30)
z[:N]=0
n2=len(V2); front=np.c_[x,y,z]; bi=np.arange(N,n2)
backv=np.c_[x[bi],y[bi],-z[bi]]; mp=np.r_[np.arange(N),np.arange(n2,n2+len(bi))]
V=np.vstack([front,backv]); F=np.vstack([tri,mp[tri][:,::-1]])
def orient(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); return n
nf=orient(V,F[:len(tri)]); flip=nf[:,2]<0
F[:len(tri)][flip]=F[:len(tri)][flip][:,::-1]; F[len(tri):][flip]=F[len(tri):][flip][:,::-1]
V[:,0]-=.455
# turned base
prof=[(0,0),(.285,0),(.305,.012),(.310,.035),(.300,.060),(.262,.078),(.250,.092),(.262,.108),(.268,.124),(.255,.142),(.232,.158),(.222,.176),(.232,.192),(.238,.206),(.225,.222),(.19,.23),(0,.232)]
seg=48;bv=[];bf=[]
for r,yy in prof:
    for k in range(seg): a=2*np.pi*k/seg; bv.append((r*np.cos(a),yy,r*np.sin(a)))
for j in range(len(prof)-1):
    for k in range(seg):
        a=j*seg+k;b=j*seg+(k+1)%seg;c_=a+seg;d_=b+seg; bf+=[(a,c_,b),(b,c_,d_)]
bv=np.array(bv);bf=np.array(bf)
def normals(V,F):
    n=np.zeros_like(V);f=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for i in range(3): np.add.at(n,F[:,i],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
A=np.vstack([V,bv]); F=np.vstack([F,bf+len(V)]); Nn=np.vstack([normals(V,F[:len(F)-len(bf)]),normals(bv,bf)])
part=np.r_[np.zeros(len(V)),np.ones(len(bv))]
A=A.astype('f4'); idx=F.astype('u2')
q=np.round(np.clip(A/1.05,-1,1)*32767).astype('<i2'); q=np.c_[q,(part*32767).astype('<i2')]
nq=np.round(Nn*127).astype('i1'); nq=np.c_[nq,np.zeros(len(nq),'i1')]
hd=np.array([len(A),idx.size],'<u4')
open(OUT+'/knight.bin','wb').write(hd.tobytes()+q.tobytes()+nq.tobytes()+idx.astype('<u2').tobytes())
np.savez(OUT+'/knight.npz',V=A,F=F,N=Nn,part=part); print('verts',len(A),'tris',len(F),'bytes',8+q.nbytes+nq.nbytes+idx.nbytes)

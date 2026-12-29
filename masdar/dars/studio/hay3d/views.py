"""the list of photos: orthographic cameras in game coordinates"""
import numpy as np,json,pickle
from geo import nrm,A,Y
D=pickle.load(open('/home/claude/town/town.pkl','rb'));V=[]
def add(cls,name,C,d,width,show,dist=40):
    d=nrm(d);V.append(dict(cls=cls,name=name,pos=(np.asarray(C,float)-d*dist).tolist(),dir=d.tolist(),width=float(width),show=list(show)))
top={}
for f in D['fac']:top[f['g']]=max(top.get(f['g'],0),f['base']+f['H'])
AR=dict(H=2.0,M=16/9.)
for f in D['fac']:
    if f['name'] in('A2_s','A2_e'):f=dict(f,H=f['H'])
    o,u,n=map(np.array,(f['o'],f['u'],f['n']));W=f['W'];s0,s1=0,W
    vis=[p for p in f['parts'] if p[2]]                       # parts nobody sees are filmed coarsely with the rest
    dens=[(a,b,D['CH'][D['BOARDS'][nm]['chart']]['dens']) for a,b,nm,a0 in f['parts']];keep=[(a,b) for a,b,q in dens if q>20];s0,s1=min(a for a,b in keep),max(b for a,b in keep)
    h0,h1=0,f['H']+1.7;far=max(q for a,b,q in dens)<90;t='t'+f['g'][1:];L=[]
    cuts=[(s0,s1)] if s1-s0<=23 else [(s0,(s0+s1)/2),((s0+s1)/2,s1)]
    for i,(a,b) in enumerate(cuts):
        C=o+u*(a+b)/2+Y*(h0+h1)/2;w=max(b-a+1.4,(h1-h0+.6)*2);add('H',f"{f['name']}_f{i}",C,-n,w,[f['g']])
        c=np.sqrt(.5);wo=max((b-a)*c+3.2,(h1-h0+.8)*16/9)
        for k,dv,ww in(('l',-n+u,wo),('r',-n-u,wo),('u',-n-Y,max(b-a+1.5,((h1-h0)*c+2.4)*16/9)),('d',-n+Y,max(b-a+1.5,((h1-h0)*c+2.4)*16/9))):
            if far:add('M',f"{f['name']}_{k}{i}",C,dv,ww,[f['g'],t])
            else:add('M',f"{f['name']}_{k}{i}",C,dv,ww,[f['g']]);add('M',f"{f['name']}_t{k}{i}",C+n*.6,dv,ww,[t])
        add('M' if far else 'H',f"{f['name']}_tf{i}",C+n*.6,-n,max(b-a+1.4,(h1-h0+.6)*(16/9 if far else 2)),[t])
for g in('pr','cb'):
    for k in range(8 if g=='pr' else 4):a=(k+.5)*np.pi/(4 if g=='pr' else 2);add('H',f'{g}_{k}',(-2.5,.6,0),(np.sin(a)*.86,-.5,np.cos(a)*.86),36,[g])
    add('H',f'{g}_top0',(-9,.5,0),(0,-1,-1e-4),36 if g=='cb' else 32,[g]);add('H',f'{g}_top1',(-2.5,.5,-7),(0,-1,-1e-4),32,[g]);add('H',f'{g}_top2',(-2.5,.5,7),(0,-1,-1e-4),32,[g])
for k in range(4):a=k*np.pi/2;add('H',f'pr_h{k}',(-2.5,1.0,0),(np.sin(a),-.12,np.cos(a)),32,['pr'])
for k in range(6):a=k*np.pi/3+.3;add('M',f'car_{k}',(-22.5,.8,-.6),(np.sin(a)*.93,-.36,np.cos(a)*.93),6.2,['car'])
add('M','car_top',(-22.5,.8,-.6),(0,-1,-1e-4),8.6,['car'])
for k in range(4):a=(k+.5)*np.pi/2;add('M',f'po_{k}',(-8.5,4.2,7),(np.sin(a),-.1,np.cos(a)),26,['po'])
json.dump(V,open('/home/claude/town/views.json','w'))
from collections import Counter;print(Counter(v['cls'] for v in V),len(V))

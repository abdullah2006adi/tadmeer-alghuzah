from retarget import *
import marks
S=pickle.load(open('/tmp/src.pkl','rb'));RT=pickle.load(open('/tmp/rt.pkl','rb'));OLD=pickle.load(open('old/anim.pkl','rb'))
def mul(A,B):return A[0]*B[0],A[0].apply(B[1])+A[1]
def inv(A):r=A[0].inv();return r,-r.apply(A[1])
def gunpose(w,i):d=OLD['A'][w]['gun'][i];return mul((Rot.from_quat(d[3:]),d[:3]),OLD['ID'][w])
F0={'ak':3,'deagle':8}
def solve(w,k,L,wt=.16,starts=5,ref=None,px9=9.):
    i=k-F0[w];G=gunpose(w,i);T=S[w]['p'][i] if ref is None else ref[0];h=S[w]['h'][i] if ref is None else ref[1];x0=RT[w]['x'][i] if ref is None else ref[2];R0=Rot.from_quat(h[3:]);rng=np.random.default_rng(k);best=None
    for s in range(starts):
        x=x0.copy()
        if s:x[3:6]+=rng.normal(0,.45,3);x[:3]+=rng.normal(0,.015,3);x[6:]+=rng.normal(0,8,24)
        x,c=fit(T,R0,x,None,[(G[0],G[1],L)],wt=wt,px9=px9)
        if best is None or c<best[1]:best=(x,c)
    x=best[0];R,p,ps=world(x,R0);g=mul(G,(R,p));o=points(np.r_[x[:6],np.clip(x[6:],LO,HI)][None])[0]
    from solve_hand import px
    e={m:int(np.hypot(*(px(g[0].apply(o[KEY.index('S' if m=='W' else m)])+g[1])-np.array(v[:2])))) for m,v in L.items()}
    return (g[0],g[1],np.clip(x[6:],LO,HI)),best[1],e
if __name__=='__main__':
    K={'ak':{},'deagle':{}}
    for w,M in(('ak',marks.AK),('deagle',marks.DE)):
        for k,L in M.items():
            r,c,e=solve(w,k,L);K[w][k]=r;print(w,k,'cost',round(c,1),'z',round(float(r[1][2]),3),'px',e)
    # one grip on the magazine
    a=OLD['A']['ak'];V=[];mg=lambda i:(Rot.from_quat(a['mag'][i][3:]),a['mag'][i][:3])
    for k,L in marks.HOLD.items():V.append((*mul(gunpose('ak',k-3),mg(k-3)),L))
    m=mg(15);T0=inv(m);T=T0[0].apply(S['ak']['p'][15])+T0[1];h=mul(T0,(Rot.from_quat(S['ak']['h'][15][3:]),S['ak']['h'][15][:3]));best=None;rng=np.random.default_rng(5)
    for s in range(14):
        x=RT['ak']['x'][15].copy();x[:3]=h[1]
        if s:x[3:6]+=rng.normal(0,.5,3);x[:3]+=rng.normal(0,.02,3);x[6:]+=rng.normal(0,10,24)
        x,c=fit(T,h[0],x,None,V,wt=.10)
        if best is None or c<best[1]:best=(x,c)
    x=best[0];R,p,ps=world(x,h[0]);K['mag']=(R,p,np.clip(x[6:],LO,HI));o=points(np.r_[x[:6],K['mag'][2]][None])[0]
    from solve_hand import px
    for k,(r,q,L) in zip(marks.HOLD,V):print('hold',k,{m:int(np.hypot(*(px(r.apply(R.apply(o[KEY.index('S' if m=='W' else m)])+p)+q)-np.array(v[:2])))) for m,v in L.items()})
    print('hold cost',round(best[1],1),'fing',{g:[int(q) for q in v] for g,v in ps.items()});pickle.dump(K,open('/tmp/keys.pkl','wb'))

"""large-scale colour of the field: runway, apron, sand drifts, tyre marks. 200 m square centred on (0,-16)"""
import numpy as np,math
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import gaussian_filter
src=open('tex.py').read();exec(src[:src.index("S=4096;ALB")]);_f=fn;fn=lambda *a,**k:_f(*a,**k).astype(np.float32);rng=np.random.default_rng(9)
N=2560;SZ=200.;CX,CZ=0.,-16.;px=N/SZ;yy,xx=np.mgrid[0:N,0:N].astype(np.float32);X=(xx+.5)/px-SZ/2+CX;Z=(yy+.5)/px-SZ/2+CZ   # row 0 = far side (z = -116)
n1=fn(N,N,2.6,2,200,seed=1);n2=fn(N,N,2.0,8,700,seed=2);n3=fn(N,N,1.6,40,1200,seed=3);n4=fn(N,N,2.4,3,500,seed=4)
sand=np.array([.56,.43,.29]);dark=np.array([.40,.295,.19]);pale=np.array([.66,.535,.385])
c=sand[None,None]*(1+.045*n2+.03*n3)[...,None];k=sm(n1,-.2,1.7)[...,None]*.75;c=c*(1-k)+dark*k*(1+.05*n2)[...,None]+0;k=sm(-n1+.3*n4,.4,1.9)[...,None]*.7;c=c*(1-k)+pale*k
grav=sm(n1*.8+.5*n2,.1,1.5)                     # stony patches
# paved areas: distance inside the edge, broken by drifting sand
def inside(x0,x1,z0,z1,r=0):return np.minimum(np.minimum(X-x0,x1-X),np.minimum(Z-z0,z1-Z))
run=inside(-999,999,-53,-25);taxi=np.maximum(inside(-22,-10,-74,-52),inside(-60,40,-74,-62));pad=inside(-23,23,-14.5,21);link=inside(-4.5,4.5,-26,-14)
edge=.8*n4+.55*n2+.25*n3
A=lambda d,w,amt:sm(d+edge*w,-.3,.9)*(1-amt*sm(n4*.9+.45*n2+.25*n1,.55,1.55))
a_run=A(run,.9,.80);a_pad=A(np.maximum(pad,link),1.3,.92);a_tx=A(taxi,1.0,.85);asph=np.maximum(a_run,np.maximum(a_pad,a_tx))
rc=np.array([.118,.112,.104]);pc=np.array([.27,.25,.222]);tc=np.array([.21,.197,.176])
road=np.where((run>-3)[...,None],rc[None,None],np.where((np.maximum(pad,link)>-3)[...,None],pc[None,None],tc[None,None]))*(1+.10*n2+.09*n1+.05*n3)[...,None]
# rubber on the runway, patches, slab joints, seams
road*=(1-.38*np.exp(-((Z+36)/2.6)**2)*(run>0)*(.6+.4*sm(fn(N,N,2,2,60,seed=21,ax=.05),-1,1))-.38*np.exp(-((Z+42)/2.6)**2)*(run>0)*(.6+.4*sm(fn(N,N,2,2,60,seed=22,ax=.05),-1,1)))[...,None]
for _ in range(26):
    x,z=rng.uniform(-95,95),rng.uniform(-52,-27);w,h=rng.uniform(1.5,7),rng.uniform(.8,3);m=sm(np.minimum(w/2-abs(X-x),h/2-abs(Z-z)),0,.12);road*=(1-m*rng.uniform(.12,.34))[...,None]
def joint(v,p,w):d=np.abs((v/p+.5)%1-.5)*p;return np.exp(-(d/w)**2)
j=np.maximum(joint(X+.35,4.6,.035),joint(Z-.6,4.6,.035))*(np.maximum(pad,link)>0);road*=(1-.62*j)[...,None];j=joint(X,7.5,.045)*(run>0);road*=(1-.45*j)[...,None]
# tar-filled cracks
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im);P=lambda x,z:((x-CX+SZ/2)*px,(z-CZ+SZ/2)*px)
for _ in range(150):
    x,z=(rng.uniform(-95,95),rng.uniform(-53,-25)) if rng.random()<.6 else (rng.uniform(-22,22),rng.uniform(-14,20));a=rng.uniform(0,6.28);pts=[P(x,z)]
    for _ in range(rng.integers(6,26)):a+=rng.normal(0,.42);x+=math.cos(a)*.35;z+=math.sin(a)*.35;pts.append(P(x,z))
    d.line(pts,fill=int(rng.uniform(110,230)),width=int(rng.integers(1,3)))
cr=np.asarray(im)/255.;road*=(1-.62*cr)[...,None]
# oil under where trucks stood
for _ in range(16):
    x,z,r=rng.uniform(-20,20),rng.uniform(-13,19),rng.uniform(.25,.9);m=np.exp(-(np.hypot(X-x,(Z-z)*rng.uniform(.8,1.3))/r+.18*n2)**2*1.2);road*=(1-.55*m)[...,None]
# paint
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im);R=lambda x0,z0,x1,z1,v=255:d.rectangle((*P(x0,z0),*P(x1,z1)),fill=v)
for i in range(-9,10):R(i*11-3.2,-39.35,i*11+3.2,-38.65)
R(-100,-51.9,100,-51.1);R(-100,-26.9,100,-26.1)
for i in range(4):R(-92,-50+i*3.0,-78,-48.4+i*3.0);R(-92,-37.6+i*3.0,-78,-36+i*3.0)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(13*px));t=Image.new('L',(int(26*px),int(16*px)),0);ImageDraw.Draw(t).text((t.width/2,t.height/2),'18',font=f,fill=255,anchor='mm');t=t.rotate(90,expand=True);q=P(-68,-39);im.paste(t,(int(q[0]-t.width/2),int(q[1]-t.height/2)))
wm=np.asarray(im)/255.*sm(n3+.8*n2,-1.9,-.3)*.80
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im);d.line([P(-16,-53),P(-16,-68)],fill=255,width=max(2,int(.22*px)));d.arc((*P(-34,-86),*P(-16,-68)),270,360,fill=255,width=4);pass
ym=np.asarray(im)/255.*sm(n3+.9*n2,-1.4,.3)*.66
road=road*(1-wm[...,None])+wm[...,None]*np.array([.62,.60,.55]);road=road*(1-ym[...,None])+ym[...,None]*np.array([.60,.40,.075])
# dust film on the paving, then sand over it
film=(.16+.24*sm(n1+.4*n2,-.6,1.5))[...,None];road=road*(1-film)+film*sand*.92;c=c*(1-asph[...,None])+road*asph[...,None]
# tyre tracks in the sand
im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im)
def track(p,w=1.7):
    p=np.array(p,float);t=np.linspace(0,1,120)[:,None];q=(1-t)**3*p[0]+3*(1-t)**2*t*p[1]+3*(1-t)*t*t*p[2]+t**3*p[3];g=np.gradient(q,axis=0);g/=np.linalg.norm(g,axis=1,keepdims=True);nn=np.stack([-g[:,1],g[:,0]],1)
    for s in(-1,1):d.line([P(*a) for a in q+nn*s*w/2],fill=200,width=int(.30*px))
track([(22,2),(34,0),(42,-10),(46,-26)]);track([(24,6),(38,8),(48,18),(50,40)]);track([(-22,-6),(-32,-8),(-40,-16),(-44,-26)]);track([(-20,21),(-26,32),(-30,38),(-46,40)]);track([(8,20),(10,34),(0,44),(-30,44)]);track([(-24,10),(-40,8),(-52,2),(-56,-20)]);track([(30,-24),(26,-20),(20,-17),(12,-15)])
tr=gaussian_filter(np.asarray(im)/255.,1.0)*(1-asph)*sm(n2+n3,-2,0);c*=(1-.25*tr)[...,None]
# old burn scars far from the play area
for x,z,r in((33,-20,3.2),(-30,-17,2.4),(12,-33,2.8)):m=np.exp(-((np.hypot(X-x,Z-z)/r)+.22*n2+.15*n3)**2*1.3)*.72;c*=(1-m)[...,None]
rough=np.clip(grav*(1-asph),0,1);out=np.clip(c,0,1)
out=out.astype(np.float32);Image.fromarray((srgb(out)*255+.5).astype(np.uint8)).resize((2048,2048),Image.LANCZOS).save('macro_c.png');Image.fromarray(np.stack([asph,rough,np.clip((run>-2)*1.0,0,1)],-1).clip(0,1).__mul__(255).__add__(.5).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save('macro_m.png')
Image.open('macro_c.png').resize((1400,1400),Image.LANCZOS).save('/tmp/macro.jpg',quality=85);print('mean border',out[:40].reshape(-1,3).mean(0),out[-40:].reshape(-1,3).mean(0))

"""layered explosion, cannon, falling and fire sounds — generated here from noise and tones"""
import numpy as np,subprocess,json,base64,os
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;rng=np.random.default_rng(5)
t_=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):
    if lo and hi:return sosfilt(butter(o,[lo,min(hi,SR*.49)],'band',fs=SR,output='sos'),x)
    return sosfilt(butter(o,lo or hi,'high' if lo else 'low',fs=SR,output='sos'),x)
nz=lambda n:rng.normal(0,1,n)
def sweepLP(x,f0,f1,tau):
    """noise through a closing low-pass: crossfade of fixed bands"""
    n=len(x);t=np.arange(n)/SR;fc=f1+(f0-f1)*np.exp(-t/tau);fs=np.geomspace(f1*.9,f0*1.1,9);B=[bp(x,None,f) for f in fs];B=[b/(np.sqrt((b**2).mean())+1e-9) for b in B];k=np.interp(np.log(fc),np.log(fs),np.arange(9));o=np.zeros(n)
    for i in range(9):o+=B[i]*np.clip(1-np.abs(k-i),0,1)
    return o
def sub(d,f0,f1,tau,dec):t=t_(d);f=f1+(f0-f1)*np.exp(-t/tau);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/dec)
def env(n,a,d):t=np.arange(n)/SR;return np.minimum(1,t/a)*np.exp(-t/d)
def crackle(d,rate0,tau,lo,hi):
    n=int(d*SR);t=np.arange(n)/SR;x=np.zeros(n);p=rate0*np.exp(-t/tau)/SR;h=rng.random(n)<p;x[h]=rng.normal(0,1,h.sum())*rng.exponential(1,h.sum());k=nz(260)*np.exp(-np.arange(260)/45);return bp(np.convolve(x,k)[:n],lo,hi)
def echo(x,taps,lp):
    o=x.copy();w=bp(x,None,lp)
    for d,g in taps:k=int(d*SR);o[k:]+=w[:-k]*g
    return o
def tail(x,d,dec,lp,g):
    n=int(d*SR);ir=nz(n)*np.exp(-np.arange(n)/SR/dec)*np.minimum(1,np.arange(n)/SR/.05);ir=bp(ir,60,lp);w=fftconvolve(x,ir)[:len(x)];return x+w/np.abs(w).max()*np.abs(x).max()*g
norm=lambda x,p=.97:x/np.abs(x).max()*p
def fin(x,f=.25):n=int(f*SR);x=x.copy();x[-n:]*=np.linspace(1,0,n)**1.5;return x
S={}
# airburst: sharp crack, saturated body, chest thump, falling debris
d=3.0;n=int(d*SR);t=t_(d)
crack=bp(nz(n),1800,None)*np.exp(-t/.018)*1.5;crack[:int(.0025*SR)]+=np.linspace(3,0,int(.0025*SR))
body=np.tanh(sweepLP(nz(n),7000,140,.16)*np.exp(-t/.34)*3.2)
low=np.tanh(sub(d,120,34,.11,.55)*2.6)*1.05
S['x_air']=fin(tail(echo(np.tanh((crack*.9+body*.85+low*.95)*1.35)+crackle(d,900,.5,900,7000)*.10*np.exp(-t/1.0),[(.19,.30),(.34,.22),(.55,.15)],1500),1.8,.55,1300,.42),.6)
# crash on the ground: double blow, long rumble, raining metal and soil
d=5.2;n=int(d*SR);t=t_(d);dl=int(.11*SR)
b1=np.tanh(sweepLP(nz(n),5200,90,.3)*np.exp(-t/.62)*3.6);b2=np.roll(b1,dl);b2[:dl]=0
low=np.tanh(sub(d,96,25,.2,1.15)*3.0);rum=bp(nz(n),24,120)*np.exp(-t/1.7)*np.minimum(1,t/.08)*(1+.5*np.sin(2*np.pi*3.1*t+1));rum/=np.abs(rum).max()
cr=bp(nz(n),1400,None)*np.exp(-t/.03)*1.3;cr[:int(.003*SR)]+=np.linspace(3,0,int(.003*SR))
rain=crackle(d,420,1.3,500,5200)*np.minimum(1,t/.5)*np.exp(-t/1.6)
clang=sum(np.sin(2*np.pi*f*t+p)*np.exp(-t/dc) for f,p,dc in((183,0,.5),(311,1,.4),(467,2,.32),(742,.5,.22),(1130,1.7,.16)));clang=np.roll(clang,int(.17*SR));clang[:int(.17*SR)]=0
S['x_ground']=fin(tail(echo(np.tanh((cr*.7+b1*.85+b2*.55+low*1.1)*1.35)*.95+rum*.55+rain*.16+clang*.05,[(.27,.34),(.5,.26),(.83,.17)],900),2.6,.95,800,.5),1.2)
# aircraft cannon: one round
for i,(f,s) in enumerate(((165,1.0),(150,1.07),(178,.95))):
    d=.62;n=int(d*SR);t=t_(d);x=bp(nz(n),900,6500)*np.exp(-t/.012)*1.3+np.tanh(sweepLP(nz(n),4200,220,.05)*np.exp(-t/.055)*2.6)*.9+np.tanh(sub(d,f,58,.03,.085)*2.6)*.95+bp(nz(n),200,900)*np.exp(-t/.19)*.22;S[f'x_can{i+1}']=fin(echo(np.tanh(x*1.4*s),[(.085,.22),(.16,.14)],1600),.12)
# plane falling: dying turbine, flutter and rush of air
d=3.4;n=int(d*SR);t=t_(d);f=np.interp(t,[0,.4,3.4],[620,560,190])*(1+.012*np.sin(2*np.pi*9*t));ph=2*np.pi*np.cumsum(f)/SR;wh=(np.sin(ph)+.5*np.sin(2.01*ph)+.3*np.sin(3.02*ph))*(.7+.3*np.sin(2*np.pi*13*t));air=bp(nz(n),180,1500)*(.55+.45*np.sin(2*np.pi*np.cumsum(np.interp(t,[0,3.4],[6,13]))/SR))
air/=np.abs(air).max();S['x_fall']=fin(np.minimum(1,t/.12)*np.interp(t,[0,2.4,3.4],[.5,1,1])*(wh*.17+air*.75+bp(nz(n),40,170)*.35),.2)
# metal hitting ground
d=1.1;n=int(d*SR);t=t_(d);S['x_metal']=fin(np.tanh(bp(nz(n),300,4200)*np.exp(-t/.05)*1.6+sum(a*np.sin(2*np.pi*f*t+p)*np.exp(-t/dc) for f,a,p,dc in((214,.6,0,.26),(388,.5,1,.22),(655,.42,2,.18),(1012,.3,.4,.13),(1710,.22,1.2,.09),(2630,.12,2.2,.06)))+crackle(d,260,.3,700,5000)*.16),.2)
# fire loop
d=3.0;n=int((d+.5)*SR);t=np.arange(n)/SR;x=bp(nz(n),50,420)*(1+.35*np.sin(2*np.pi*2.3*t)+.25*np.sin(2*np.pi*5.1*t+1));x=x/np.abs(x).max()*.6+crackle(d+.5,55,1e9,900,6500)*.30;k=int(.5*SR);w=np.linspace(0,1,k);y=x[:int(d*SR)].copy();y[:k]=x[:k]*np.sqrt(w)+x[-k:]*np.sqrt(1-w);S['x_fire']=np.r_[y,y[:int(.3*SR)]]
# jet loop: roar with a turbine note
d=2.6;n=int((d+.4)*SR);t=np.arange(n)/SR;x=bp(nz(n),70,900)*.9+bp(nz(n),900,3800)*.35;x=x/np.abs(x).max()*.85;x*=1+.12*np.sin(2*np.pi*17*t);w1=round(1180*d)/d;w2=round(1770*d)/d;x+=.035*np.sin(2*np.pi*w1*t)+.022*np.sin(2*np.pi*w2*t+1);k=int(.4*SR);w=np.linspace(0,1,k);y=x[:int(d*SR)].copy();y[:k]=x[:k]*np.sqrt(w)+x[-k:]*np.sqrt(1-w);S['x_jet']=np.r_[y,y[:int(.3*SR)]]
d=.3;n=int(d*SR);t=t_(d);S['x_tink']=fin(bp(nz(n),1500,6000)*np.exp(-t/.01)*.8+sum(a*np.sin(2*np.pi*f*t)*np.exp(-t/dc) for f,a,dc in((1450,.4,.05),(2380,.3,.04),(3600,.2,.03))),.05)
J=json.load(open('/home/claude/qannas/masdar/dars/assets/sounds.json'));J={k:v for k,v in J.items() if not k.startswith('x_')}
for k,x in S.items():
    x=norm(x);(x*32767).astype('<i2').tofile('x/a.raw');br='112k' if k in('x_air','x_ground') else '72k';subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','1','-i','x/a.raw','-b:a',br,'-ar','44100',f'x/{k}.mp3'],check=True);b=open(f'x/{k}.mp3','rb').read();J[k]=base64.b64encode(b).decode();print(k,round(len(x)/SR,2),'s',len(b)//1024,'KB','rms',round(float(np.sqrt((x[:int(.4*SR)]**2).mean())),2))
json.dump(J,open('/home/claude/qannas/masdar/dars/assets/sounds.json','w'));print(os.path.getsize('/home/claude/qannas/masdar/dars/assets/sounds.json')//1024,'KB',list(J))

"""the owner's six sounds, only trimmed of the silence at the start (30 Dec 2026).  The burst is cut in two: the shots, and the echo after the last one."""
import numpy as np,subprocess,json,base64
from scipy.signal import correlate
sr=44100;D='/tmp/snd/';O='/home/claude/snd/k/'
def save(n,a,br):
    a=np.clip(a,-1,1);k=int(.05*sr);a[-k:]*=np.linspace(1,0,k)[:,None];subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',br,O+n+'.mp3'],input=a.astype(np.float32).tobytes(),check=True);print(n,round(len(a)/sr,2),'s')
def onset(a,th):return max(0,int(np.argmax(np.abs(a).max(1)>th))-int(.002*sr))
def tail(a,th=.004):
    m=np.abs(a).max(1);i=len(m)-np.argmax(m[::-1]>th);return min(len(a),i+int(.1*sr))
s=np.load(D+'single.npy').copy();s=s[onset(s,.05):tail(s)];save('k_ak1',s,'112k')
b=np.load(D+'auto.npy').copy();b=b/max(1,np.abs(b).max());i0=onset(b,.05);T0=i0/sr;LAST=1.86;print('burst starts',round(T0,3))
# the recording holds 17 shots; a magazine needs 30: the steady part is repeated where the wave fits best
end=int(1.80*sr);w=int(.03*sr);ref=b[end-w:end].mean(1);best=[]
for p in range(int(.62*sr),int(1.05*sr),2):
    seg=b[p-w:p].mean(1);c=(ref*seg).sum()/np.sqrt((ref**2).sum()*(seg**2).sum());best.append((c,p))
best.sort(reverse=True);c,p=best[0];print('joint',round(p/sr,3),'fit',round(float(c),2))
def join(a,q):
    f=np.sqrt(np.linspace(0,1,w))[:,None];g=np.sqrt(np.linspace(1,0,w))[:,None];k=1 if c<.5 else None
    x=a.copy();x[-w:]=x[-w:]*g+q[:w]*f;return np.concatenate([x,q[w:]])
body=b[i0:end]
for _ in range(2):body=join(body,b[p-w:end])
P=(end-p)/sr;L=len(body)/sr;print('loop',round(L-.06-P,4),round(L-.06,4),'period',round(P,4),'same wave there:',round(float(np.abs(body[int((L-.06)*sr)-2000:int((L-.06)*sr)]-body[int(round((L-.06)*sr))-(end-p)-2000:int(round((L-.06)*sr))-(end-p)]).max()),5));save('k_akn',body,'112k');t=b[int((LAST+.05)*sr):tail(b)];save('k_akt',t,'112k')
n=np.load(D+'nade.npy').copy();save('k_nade',n[onset(n,.03):tail(n)],'128k')
for i in(1,2,3):
    a=np.load(D+f'plane{i}.npy').copy();save(f'k_jet{i}',a[onset(a,.03):tail(a)],'112k')
import os
P='/home/claude/asilat-strike/masdar/dars/assets/sounds.json';J=json.load(open(P))
for k in('u_s_ak','u_b_ak','u_boom','x_ground','far_1','far_2'):J.pop(k,None)
for f in sorted(os.listdir(O)):J[f[:-4]]=base64.b64encode(open(O+f,'rb').read()).decode()
json.dump(J,open(P,'w'),separators=(',',':'));print(round(os.path.getsize(P)/1e6,2),'MB',list(J))

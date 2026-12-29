import numpy as np,glob
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from fontTools.ttLib import TTFont
from scipy.ndimage import gaussian_filter as G
F={}
def font(n,s):
    k=glob.glob(f'fonts/x_*/files/{n}.woff2')[0];o=f'/tmp/{n}.ttf'
    if n not in F:t=TTFont(k);t.flavor=None;t.save(o);F[n]=1
    return ImageFont.truetype(o,s,layout_engine=ImageFont.Layout.RAQM)
r=np.random.default_rng(4)
def fbm(h,w,s0=120,oct=6):
    a=np.zeros((h,w))
    for k in range(oct):a+=G(r.normal(size=(h,w)),s0/2**k,mode='wrap')*(s0/2**k)*.62**k
    a-=a.mean();return a/a.std()
W,H=4096,2048;S=Image.new('RGBA',(W,H),(0,0,0,0))
def text(d,xy,t,f,fill,maxw=None,anchor='mm',**k):d.text(xy,t,font=f,fill=fill,anchor=anchor,direction='rtl',language='ar',**k)
def fit(n,t,w,h):
    s=400
    while s>20:
        f=font(n,s);b=f.getbbox(t,direction='rtl',language='ar')
        if b[2]-b[0]<=w and b[3]-b[1]<=h:return f,b
        s=int(s*.95)
def put(d,box,t,n,fill,**k):
    x,y,w,h=box;f,b=fit(n,t,w,h);d.text((x+w/2-(b[0]+b[2])/2,y+h/2-(b[1]+b[3])/2),t,font=f,fill=fill,direction='rtl',language='ar',**k)
def worn(im,amt=.5,rust=True,seed=0):
    a=np.asarray(im.convert('RGB')).astype(float)/255;h,w=a.shape[:2];n=fbm(h,w);n2=fbm(h,w,30,5);yy,xx=np.mgrid[0:h,0:w];ed=np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy))/60.
    a=a*(1-.16*amt*np.clip(n,-1,1.5)[...,None]*np.array([.8,1,1.2]));m=np.clip((n2+np.clip(1-ed,0,1)*1.7-2.35+amt*.5)*3,0,1)
    if rust:a=a*(1-m[...,None])+m[...,None]*np.array([.33,.17,.08])*(1+.3*n2[...,None])
    st=G(r.normal(size=(h,w)),(60,1.6));st=np.clip(st/st.std()-1.1,0,2)*(yy/h);a=a*(1-.18*amt*st[...,None]);sc=r.random((h,w))<.00025*amt;sc=np.clip(G(sc.astype(float),(.8,6))*60,0,1);a=a*(1-sc[...,None]*.5)+sc[...,None]*.5*.8;a=a*.93+.07*np.array([.62,.52,.38])
    return Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
def board(cell,bg,fg,t,fn,line,pad=.1,shadow=None):
    x,y,w,h=cell;im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);p=int(h*.055);d.rectangle((p,p,w-p,h-p),outline=line,width=int(h*.018));d.rectangle((p*1.9,p*1.9,w-p*1.9,h-p*1.9),outline=line,width=max(2,int(h*.006)))
    b=(w*pad,h*.15,w*(1-2*pad),h*.7)
    if shadow:put(d,(b[0]+h*.018,b[1]+h*.02,b[2],b[3]),t,fn,shadow)
    put(d,b,t,fn,fg);S.paste(worn(im).convert('RGBA'),(x,y))
exec([l for l in open('build.py') if l.startswith('DECPX')][0])
board(DECPX['s_lib'],'#efe7d2','#17386f','مكتبة المعرفة','aref-ruqaa-arabic-700-normal','#b48a35',shadow='#cbbd98')
board(DECPX['s_souq'],'#a3241c','#f9e9c8','سوق السلام','lalezar-arabic-400-normal','#e7c06a',shadow='#5f110d')
board(DECPX['s_bak'],'#1f5a41','#f6f1df','مخبز الحي','rakkas-arabic-400-normal','#d9b660',shadow='#0d3022')
board(DECPX['s_groc'],'#ecdcb6','#7a1d1b','بقالة النور','lalezar-arabic-400-normal','#2f6d63',shadow='#d0b98a')
def spray(cell,t,col,fn):
    x,y,w,h=cell;m=Image.new('L',(w,h),0);put(ImageDraw.Draw(m),(w*.08,h*.1,w*.84,h*.72),t,fn,255);a=np.asarray(m).astype(float)/255;b=G(a,3.2);o=np.clip((b-.30)*3,0,1);halo=G(a,26)*.45;dots=(r.random((h,w))<halo*.10);o=np.maximum(o,G(dots.astype(float),1.1)*3.2);o=np.maximum(o,halo*.35)
    for _ in range(9):
        c=np.argwhere(b>.6);yy,xx=c[r.integers(len(c))];L=int(r.uniform(.08,.26)*h);wd=r.uniform(2.2,4.5);g=np.arange(L);xs=np.arange(max(0,xx-9),min(w,xx+9))
        for k in g:
            if yy+k<h:o[yy+k,xs]=np.maximum(o[yy+k,xs],np.exp(-((xs-xx)/wd)**2)*(1-k/L*.4))
    n=fbm(h,w,60);o=np.clip(o*(1-.28*np.clip(n,0,2)),0,1);c=np.zeros((h,w,4));c[...,:3]=np.array(col);c[...,3]=o;S.paste(Image.fromarray((c*255).astype(np.uint8),'RGBA'),(x,y))
spray(DECPX['g_ilm'],'العلم نور',(.55,.07,.05),'aref-ruqaa-arabic-700-normal');spray(DECPX['g_iqra'],'اقرأ',(.05,.17,.42),'lalezar-arabic-400-normal')
def poster(cell,bg,ac,t1,t2,t3,seed):
    x,y,w,h=cell;im=Image.new('RGB',(w,h),bg);d=ImageDraw.Draw(im);d.rectangle((0,0,w,h*.36),fill=ac);put(d,(w*.08,h*.05,w*.84,h*.24),t1,'lalezar-arabic-400-normal','#fff6e0');put(d,(w*.1,h*.44,w*.8,h*.13),t2,'cairo-arabic-800-normal','#2a2622')
    for i in range(4):d.rectangle((w*.14,h*(.64+i*.055),w*(.86-.1*((i*7+seed)%3)),h*(.655+i*.055)),fill='#6d655a')
    put(d,(w*.2,h*.87,w*.6,h*.08),t3,'cairo-arabic-700-normal',ac);a=np.asarray(worn(im,.8,False)).astype(float)/255;n=fbm(h,w,40);yy,xx=np.mgrid[0:h,0:w];ed=np.minimum(np.minimum(xx,w-1-xx),np.minimum(yy,h-1-yy));al=(ed+n*4.5>3.5);cn=((xx/w-(1 if seed%2 else 0))**2+(yy/h-(1 if seed%3 else 0))**2)**.5+n*.018>.17;al&=cn;cr=np.abs(fbm(h,w,90,3))<.02;a=a*(1-.25*cr[...,None]);a=a*.8+.2*np.array([.74,.66,.5])
    S.paste(Image.fromarray((np.dstack([np.clip(a,0,1),al])*255).astype(np.uint8),'RGBA'),(x,y))
poster(DECPX['p0'],'#eadfc4','#9c2f22','معرض الكتاب','من السبت إلى الخميس','قاعة المدرسة',1);poster(DECPX['p1'],'#e6e2d2','#1f5f86','مسابقة القراءة','اقرأ واربح','للطلاب',2);poster(DECPX['p2'],'#efe6cf','#2c6a49','نظافة الحي','حيّنا نظيف بأيدينا','الجمعة صباحًا',3);poster(DECPX['p3'],'#ebe2ca','#94681a','دروس تقوية','رياضيات وعلوم','بعد العصر',4)
for c,t in(('n1','١٢'),('n2','٧')):
    x,y,w,h=DECPX[c];im=Image.new('RGB',(w,h),'#1c3f7a');d=ImageDraw.Draw(im);d.rectangle((6,6,w-6,h-6),outline='#f2efe4',width=5);put(d,(w*.2,h*.14,w*.6,h*.7),t,'cairo-arabic-800-normal','#f7f5ee');S.paste(worn(im,.6).convert('RGBA'),(x,y))
# colour under transparent paint stays the paint colour
S.save('/mnt/user-data/outputs/studio/decals.png');bg=Image.new('RGBA',S.size,(196,176,140,255));bg.alpha_composite(S);bg.convert('RGB').resize((1365,683)).save('/tmp/decals.jpg',quality=85)

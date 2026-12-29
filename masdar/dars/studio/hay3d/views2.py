import json,math,numpy as np
pl=json.load(open('plants.json'));V=[];cx,cz=1.5,2.0
for i,(a,b) in enumerate(((-26,-45),(10,-45),(-26,-3),(10,-3))):V.append(dict(cls='G',name=f'g{i}',pos=[a,60,b],dir=[0,-1,-1e-4],width=42.2,show=['gnd']))
for i,p in enumerate(pl['palms']):
    x,z,H=p[:3];d=np.array([x-cx,0,z-cz]);d/=np.linalg.norm(d);V.append(dict(cls='B',name=f'pm{i}',pos=[x-d[0]*30,7.6 if H<11 else 8.9,z-d[2]*30],dir=d.tolist(),width=10.8 if H<11 else 12.0,show=[f'pm{i}'],base=[x,z]))
for i,(x,z) in enumerate(pl['weeds']):
    d=np.array([x-cx,0,z-cz]);d/=np.linalg.norm(d);d=np.array([d[0]*math.cos(.2),-math.sin(.2),d[2]*math.cos(.2)]);c=np.array([x,.62,z]);V.append(dict(cls='B',name=f'wd{i}',pos=(c-d*12).tolist(),dir=d.tolist(),width=1.7,show=[f'wd{i}'],base=[x,z]))
for k in range(10):
    y=k*2*math.pi/10;d=[math.cos(y)*math.cos(.105),math.sin(.105),math.sin(y)*math.cos(.105)];V.append(dict(cls='C',name=f'c{k}',pos=[1.5,1.7,2.0],dir=d,fov=40.0,show=['far','gnd']))
json.dump(V,open('views2.json','w'));print(len(V))

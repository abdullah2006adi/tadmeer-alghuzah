"""three free poses of the hand (grenade, open, pinch) → vm.json"""
import json,rig
def q(p):
    l=rig.local(p);return [[round(float(x),4) for x in l[n].as_quat()] for n in rig.BONES]
def m(b):return [[x[0],-x[1],-x[2],x[3]] for x in b]
nade=q(dict(thumb=(18,-14,10,18,28),index=(3,34,46,26),middle=(0,38,50,28),ring=(-2,42,52,30),pinky=(-5,46,52,30)))
opn=q(dict(thumb=(0,8,-14,4,6),index=(4,4,8,4),middle=(0,6,10,6),ring=(-3,10,14,8),pinky=(-7,14,16,8)))
pinch=q(dict(thumb=(22,-6,12,22,30),index=(2,42,52,28),middle=(0,52,64,34),ring=(-2,60,68,36),pinky=(-4,64,68,36)))
M=json.load(open('vm.json'));M['poses']=dict(nade=m(nade),open=m(opn),pinch=pinch);json.dump(M,open('vm.json','w'),separators=(',',':'))

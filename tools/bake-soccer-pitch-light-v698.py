"""Bake Soccer material, light and reflection into each existing field bitmap.
Usage: python grade.py OLD_PITCH_DIR MATERIAL_ATLAS.webp OUTPUT_DIR
Requires Pillow and numpy. No rendering or lighting computation at runtime.
"""
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

source, atlas, out = map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
atlas=Image.open(atlas).convert('RGB')
W,H=960,1520
X0,Y0,X1,Y1=88,120,871,1401
w,h=X1-X0,Y1-Y0
y,x=np.mgrid[:h,:w].astype('float32')
edge=np.minimum.reduce((x,w-1-x,y,h-1-y))
cx,cy=x/w,y/h
# Base RGB, texture repeat width/height, diffuse strength, gloss, practical lights
# Each practical: side, height %, tint, energy. Diffuse and specular are separate.
specs=[
 ('junkyard',(82,53,42),310,269,.66,.62,[(0,.18,(255,179,91),1.04),(1,.42,(158,195,222),.86),(0,.76,(249,132,52),.94),(1,.92,(237,200,136),.8)]),
 ('rooftop',(40,51,72),245,245,.75,.54,[(0,.17,(93,209,253),1.02),(1,.36,(255,151,81),.96),(0,.63,(129,161,255),1.08),(1,.83,(246,152,86),.95)]),
 ('frost',(47,77,104),294,318,.63,.95,[(0,.16,(136,227,255),.99),(1,.29,(192,220,255),.93),(0,.63,(111,178,255),.99),(1,.79,(156,237,250),.95)]),
 ('desert',(110,71,47),236,255,.67,.13,[(0,.20,(255,215,151),1.08),(1,.70,(255,153,77),1.22),(0,.90,(240,171,98),.64)]),
 ('sewer',(46,63,49),262,245,.60,.79,[(0,.14,(196,237,109),.95),(1,.34,(108,207,176),.88),(0,.61,(193,248,91),1.02),(1,.85,(255,196,98),.9)]),
 ('temple',(49,64,52),318,294,.67,.32,[(0,.17,(255,196,99),1.07),(1,.32,(166,222,136),.89),(0,.69,(166,231,142),.89),(1,.83,(255,188,92),1.09)]),
 ('neon',(54,40,79),268,302,.58,1.16,[(0,.12,(255,83,204),1.05),(1,.22,(76,218,255),1.12),(0,.41,(79,228,236),1.04),(1,.58,(252,70,173),1.05),(0,.74,(246,78,179),1.09),(1,.86,(102,208,255),1.12)]),
 ('moon',(56,60,75),248,279,.71,.11,[(0,.15,(158,197,245),1.16),(1,.3,(255,210,128),.86),(0,.73,(148,189,249),1.1),(1,.85,(255,208,115),.92)]),
 ('harbor',(37,62,63),305,232,.67,.82,[(0,.13,(236,158,96),1.04),(1,.27,(107,211,229),1.0),(0,.55,(112,199,230),.91),(1,.73,(247,170,102),1.14),(0,.89,(134,202,230),.92)]),
 ('park',(78,103,47),0,0,.76,.18,[(0,.11,(255,211,130),.93),(1,.29,(190,238,192),.81),(0,.68,(250,211,133),.89),(1,.89,(228,237,165),.87)])
]
def noise(rng,sx,sy):
    z=Image.fromarray(np.uint8(rng.integers(0,256,(sy,sx))))
    return np.asarray(z.resize((w,h),Image.Resampling.BICUBIC),dtype='float32')/127.5-1
def reflect(v,s):
    v=np.abs(v%(2*s-2));return np.minimum(v,2*s-2-v).astype(int)
def surface(i, tw, th, rng, macro):
    if not tw:
        grain=noise(rng,370,421)
        blades=.5*np.roll(grain,2,axis=0)+grain
        lanes=3*np.cos(y/61)+1.2*np.sin((y+x*.04)/6)
        return 6*noise(rng,35,31)+3.0*macro+5.4*blades+lanes, np.zeros((h,w,3),dtype='float32')
    col,row=i%3,i//3
    s=atlas.crop((300*col+4,300*row+4,300*(col+1)-4,300*(row+1)-4))
    t=np.asarray(s.resize((tw,th),Image.Resampling.LANCZOS),dtype='float32')
    # Alternate crops with unaligned repeats and patch masks; preserve the small
    # material joins and eliminate obvious grid-like repetitions in rough floors.
    granular=i in (1,2,3,7)
    xx=x+.11*y*(i in (1,7))+np.sin(y/79)*(9 if granular else 1.4)
    yy=y+np.sin(x/62)*(7 if granular else 1.3)
    a=t[reflect(yy+int(rng.integers(th)),th),reflect(xx+int(rng.integers(tw)),tw)]
    b=t[reflect(yy*.81+th*.77,th),reflect(xx*.91+tw*.88,tw)]
    mix=((.18+(.32 if i in (3,7) else .21)*((macro+1)/2)) if granular else (.06+.08*((macro+1)/2)))[:,:,None]
    a=a*(1-mix)+b*mix
    lum=a@np.float32([.2126,.7152,.0722])
    chroma=a-lum[:,:,None]
    return np.clip(lum-np.median(lum),-46,48),np.clip(chroma-np.median(chroma,axis=(0,1)),-27,27)
def markings():
    m=Image.new('L',(W*2,H*2));d=ImageDraw.Draw(m)
    def line(points,v=9):d.line([(a*2,b*2) for a,b in points],fill=255,width=2*v,joint='curve')
    d.rectangle((88*2,148*2,870*2,1389*2),outline=255,width=18)
    line([(88,761),(870,761)],10)
    d.ellipse((342*2,629*2,621*2,898*2),outline=255,width=18)
    d.ellipse((474*2,753*2,488*2,767*2),fill=255)
    line([(279,123),(279,263),(686,263),(686,123)])
    line([(279,1397),(279,1263),(686,1263),(686,1397)])
    return np.asarray(m.resize((W,H),Image.Resampling.LANCZOS).crop((X0,Y0,X1,Y1)),dtype='float32')/255

lines=markings()
sheet=Image.new('RGB',(1100,890),(18,23,30));d=ImageDraw.Draw(sheet)
for i,(name,tint,tw,th,contrast,gloss,lights) in enumerate(specs):
    rng=np.random.default_rng(69800+i)
    macro=noise(rng,6,8)
    mids=noise(rng,35,57)
    micro=noise(rng,405,607)
    lm,chroma=surface(i,tw,th,rng,macro)
    # Low-amplitude material relief keeps floor detail from competing with motion.
    ground=np.array(tint)+(lm*contrast+5.8*macro+3.4*mids+2.65*micro)[:,:,None]+.24*chroma
    broad=.90+.12*np.sin(1.35*np.pi*(cy+.07*cx))+.06*np.cos(2*np.pi*(cx*.73+.15*cy+i*.12))
    occlusion=13*np.exp(-edge/13)+4*np.exp(-edge/55)
    relief=np.clip((lm-np.roll(lm,2,axis=0))*.17+(lm-np.roll(lm,2,axis=1))*.12,-6,6)
    ground=ground*broad[:,:,None]+(relief-occlusion)[:,:,None]
    returns=np.zeros_like(ground)
    wet=np.clip(.62+.31*mids+.29*macro+.20*micro,.15,1.04)
    for side,pos,tone,power in lights:
        distance=np.maximum(0,(w-x if side else x)-2)
        delta=y-h*pos-((1 if side else -1)*.22*distance)
        tintLight=np.array(tone)/255
        diffuse=(.72*np.exp(-((distance-36)/176)**2-(delta/170)**2)
                +.33*np.exp(-(distance/338)**2-(delta/273)**2))
        rough=.065+.135*(1-min(1,gloss))
        specular=np.exp(-((distance-54)/148)**2-(delta/(19+distance*rough))**2)
        specular*=np.clip(.45+.45*wet+.08*np.sin((delta*.45+distance*.23)),.14,1)
        glints=np.exp(-((distance-36)/43)**2-(delta/11)**2)*np.clip(mids+.44,0,1)
        # A sharper streak on both sides of damp materials is restrained to
        # graded patches. Sand and turf scatter light instead of mirroring it.
        streak=np.exp(-((distance-60)/100)**2-((delta+np.sin(distance*.07)*3)/10)**2)
        streak*=np.clip((macro*.53+mids*.46+.48)*1.4,0,1)*(.70+.30*np.cos(distance*.20))
        returns+=(power*(25*diffuse+gloss*(38*specular+15*glints+22*streak)))[:,:,None]*tintLight
    if name in ('frost','rooftop','harbor','neon','sewer'):
        # Glancing light catches fractures, grain, or puddled seams, not floating decals.
        puddle=np.clip((macro+.11)*2.7,0,1)*wet
        returns+=(np.maximum(0,relief)*gloss*1.16*puddle)[:,:,None]*np.array([.66,.86,1])
    if name in ('park','desert','temple'):
        sunx=(cx-(.32 if name=='park' else .44))+(cy-.45)*.43
        bounced=np.exp(-((sunx/.23)**2+((cy-.44)/.74)**2))*np.clip(.67+.17*macro+.1*mids,.35,1.)
        ground+=(bounced*7.5)[:,:,None]*np.array([1.,.77,.48])
    ground+=returns
    old=Image.open(source/(name+'.webp')).convert('RGB')
    oldpix=np.asarray(old.crop((X0,Y0,X1,Y1)),dtype='float32')
    # Make the floor meet the original rails and inset goals; never move their geometry.
    m=np.minimum(1,edge/12)
    m=m*m*(3-2*m)
    ground=oldpix*(1-m[:,:,None])+ground*m[:,:,None]
    line=np.clip(lines*(.88+.05*micro+.035*mids),0,1)
    chalk=np.array((222,217,192) if name in ('park','desert','junkyard','temple') else (215,230,226))
    lit=np.clip(chalk+returns*.17,0,242)
    p=np.where(m>0,1.,0.)*line*m
    ground=ground*(1-p[:,:,None])+lit*p[:,:,None]
    old.paste(Image.fromarray(np.uint8(np.clip(ground,0,255))),(X0,Y0))
    # Tiny inlaid practical lights at the origin of the reflection, all inside
    # the existing rail silhouettes. Field lines and openings remain untouched.
    if name not in ('park','desert','moon'):
        dlight=ImageDraw.Draw(old)
        for side,pos,tone,power in lights:
            px=X1+8 if side else X0-9
            py=round(Y0+h*pos)
            dlight.rounded_rectangle((px-4,py-12,px+4,py+12),radius=2,fill=(18,23,29))
            dlight.line((px,py-8,px,py+8),fill=tuple(round(c*.79) for c in tone),width=4)
            dlight.line((px,py-5,px,py+5),fill=tuple(round(.65*c+.35*255) for c in tone),width=1)
    q=91
    target=out/(name+'.webp')
    while True:
        old.save(target,quality=q,method=5)
        if target.stat().st_size<235000 or q<=77:break
        q-=2
    px,py=(i%5)*220,(i//5)*445
    sheet.paste(old.resize((200,317),Image.Resampling.LANCZOS),(px+10,py+6))
    sheet.paste(old.crop((88,int(120+h*lights[0][1])-42,320,int(120+h*lights[0][1])+72)).resize((200,98),Image.Resampling.LANCZOS),(px+10,py+325))
    d.text((px+10,py+425),name.upper(),fill=(234,239,241))
    print(name,q,target.stat().st_size,flush=True)
sheet.save(out.parent/'pitch-comparison.jpg',quality=94)

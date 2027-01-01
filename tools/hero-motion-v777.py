"""Build 16-cell supplementary motion atlases from the approved v759 hand-painted sprites.

Upper body, held object and chassis are posed independently; face landmarks are
hand-authored per hero. The original attack, portrait, ball and collision geometry
are untouched. Source pixels are resampled premultiplied to avoid dark fringes.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
from scipy.ndimage import map_coordinates
from math import sin, pi
ROOT=Path(__file__).resolve().parents[1]/'dist/assets/ip/hero-expansion-v759'
# Each face's left/right eye centres and radii; mouth centre and radius;
# torso-to-chassis boundary. Measured on the original 192px ready cel.
LANDMARKS={
'bloom':((85,89,5,7),(101,88,5,7),(95,101,6,4),125),
'coral':((89,68,5,7),(110,67,5,7),(101,79,7,5),109),
'dune':((91,80,5,6),(110,76,5,6),(103,86,6,4),113),
'fable':((93,81,5,7),(110,81,6,7),(101,91,7,5),116),
'glint':((86,89,5,7),(103,87,5,7),(97,99,6,5),124),
'jest':((91,84,5,7),(111,83,6,3),(103,92,6,4),124),
'kite':((85,88,5,6),(106,88,5,6),(98,99,6,4),128),
'medi':((83,89,5,7),(100,89,6,7),(95,100,7,4),124),
'miso':((85,77,5,7),(102,76,5,7),(96,88,6,4),116),
'mochi':((94,80,5,7),(112,79,6,7),(103,91,7,5),126),
'nib':((88,84,5,6),(109,82,6,7),(100,92,5,4),123),
'orbit':((92,76,5,7),(112,74,6,7),(103,88,7,5),117),
'panda':((95,82,5,7),(111,81,6,7),(106,92,6,4),119),
'patch':((88,85,5,6),(107,80,6,7),(97,90,6,4),123),
'pix':((89,69,4,6),(107,66,5,7),(99,81,6,4),111),
'punch':((89,77,5,7),(109,74,5,7),(103,86,7,5),119),
'reef':((86,72,5,6),(104,71,6,7),(96,83,6,4),116),
'scout':((83,90,5,6),(101,88,6,7),(95,99,6,4),125),
'shade':((90,95,5,7),(109,93,6,7),None,127),
'siren':((85,88,5,6),(101,85,5,6),(94,96,7,4),121),
'tango':((87,88,5,6),(109,84,6,7),(98,98,6,4),128),
'tink':((92,95,4,6),(109,94,4,6),None,130),
'volt':((87,77,5,6),(105,75,5,6),(98,86,6,4),122),
'yeti':((89,75,6,3),(111,75,6,3),(102,83,8,7),118),
}
S=192; YY,XX=np.indices((S,S),dtype=float)
def smooth(a): a=np.clip(a,0,1); return a*a*(3-2*a)
def premul(im):
 a=np.asarray(im,dtype=float)/255
 a[:,:,:3]*=a[:,:,3:4]
 return a
def unpremul(a):
 a[:,:,:3]=np.divide(a[:,:,:3],a[:,:,3:4],out=np.zeros_like(a[:,:,:3]),where=a[:,:,3:4]>1e-6)
 return Image.fromarray(np.uint8(np.clip(a,0,1)*255+.5),'RGBA')
def sample(a,x,y):
 return np.stack([map_coordinates(a[:,:,i],[y,x],order=3,mode='constant',cval=0) for i in range(4)],2)
def eye(im, box, amount, ident):
 # Retain the original iris, highlight, lash and outline; no painted black
 # arcs. The lower eye/cheek lifts very slightly within a feathered interior.
 if amount<=0 or ident=='yeti' or (ident=='jest' and box[1]==83): return im
 x,y,rx,ry=box
 if ident=='nib': rx*=.71;ry*=.83 # never distort the spectacle rims
 if ident=='tink': rx*=.85;ry*=.90 # preserve the cyan LED rectangles
 a=premul(im)
 local=smooth((1-((XX-x)/(rx+1.7))**2-((YY-y)/(ry+1.5))**2)*2.4)
 lower=smooth((YY-y+ry*.8)/(ry*1.5))
 # Upper lid and pupil highlights are anchored; lower lid follows cheeks.
 shift=(1.55 if ident not in ('tink','nib') else 1.0)*amount*local*lower
 return unpremul(sample(a,XX,YY+shift))
def soften_brow(im,box,is_left,amount,ident):
 # Preserve the original eyebrow's ink and texture. Ease the inward,
 # downward-pointing endpoints of naturally intense / determined heroes.
 if ident not in ('punch','shade','miso','panda','volt','siren','patch','bloom') or not amount:return im
 x,y,rx,ry=box;by=y-ry-3
 inner=smooth(((XX-x)*(1 if is_left else -1)+rx*.35)/(rx*1.4))
 soft=smooth((1-((XX-x)/(rx+3.0))**2-((YY-by)/(ry*.72+1.6))**2)*2.5)
 # Pull only the inside eyebrow upward, leaving lash and hair boundaries.
 return unpremul(sample(premul(im),XX,YY+3.15*amount*inner*soft))
def laugh(im,box,amount,ident=None):
 if not box:return im
 x,y,rx,ry=box
 # Repaint the laugh using the hero's own mouth material; the face shape never
 # changes. Animate lower jaw opening with a localized remap and blend edge.
 a=premul(im)
 mask=smooth((1-((XX-x)/(rx+3))**2-((YY-y)/(ry+3))**2)*3)
 sx=XX-(XX-x)*((.32 if ident=='nib' else .18)*amount)*mask
 sy=YY-(YY-y)*((.32 if ident=='nib' else .24)*amount)*mask
 return unpremul(sample(a,sx,sy))
def robot_celebration(im,left,right,amount):
 # Preserve both original cyan LED shapes and beveled dark faceplate. Their
 # existing bright pixel gradients pulse in phase with the triumphant pose.
 p=np.asarray(im).astype(float)
 mask=np.zeros((S,S))
 for x,y,rx,ry in (left,right):
  mask=np.maximum(mask,smooth((1-((XX-x)/(rx+2.2))**2-((YY-y)/(ry+2.2))**2)*2))
 cyan=(p[:,:,2]>p[:,:,0]+20)&(p[:,:,1]>p[:,:,0]+18)
 f=(mask*cyan*amount)[:,:,None]
 p[:,:,:3]=p[:,:,:3]*(1-f*.35)+np.array([165,250,255])*f*.35
 return Image.fromarray(np.uint8(np.clip(p,0,255)),'RGBA')
def pose(im,cut,phase,victory):
 p=2*pi*phase
 # Keep chassis pixels below the steering column wholly static. Movement above
 # the torso boundary is translation, not scale; motion bends only at the joint.
 top=smooth((cut-YY)/19)
 # Held-object motion has its own rhythm around the character's wrist.
 hand=smooth((77-XX)/21)*smooth((cut+1-YY)/31)
 if victory:
  lift=(1.4+2.9*(1+sin(p))/2)
  cheer=(2.5+4.0*(1+sin(p+.4))/2)
  dx=.7*sin(p)*top-1.5*sin(p+.4)*hand
  dy=-lift*top-cheer*hand
 else:
  dx=.7*sin(p)*top+.7*sin(p+.8)*hand
  dy=-1.8*(1-sin(p))/2*top+1.5*sin(p+.7)*hand
 return unpremul(sample(premul(im),XX-dx,YY-dy))
def main():
 for ident,(l,r,m,cut) in LANDMARKS.items():
  im=Image.open(ROOT/f'{ident}-poses.webp').convert('RGBA').crop((0,0,S,S))
  atlas=Image.new('RGBA',(S*4,S*4))
  for f in range(16):
   n=f%8; win=f>=8
   # Subtle eyelid movement in idle; natural open-eyed smile in cheers.
   amount=(0,.0,0,.0,.0,.0,.8,0)[n] if not win else (0.5,1,1,1,1,1,1,.5)[n]
   face=eye(eye(im,l,amount,ident),r,amount,ident)
   if win:
    face=soften_brow(soften_brow(face,l,True,amount,ident),r,False,amount,ident)
    face=laugh(face,m,.7+.3*sin(n*pi/4),ident)
    if ident=='tink':face=robot_celebration(face,l,r,.5+.5*sin(n*pi/4))
   frame=pose(face,cut,n/8,win)
   atlas.paste(frame,((f%4)*S,(f//4)*S))
  atlas.save(ROOT/f'{ident}-motions.webp',lossless=True,method=6)
if __name__=='__main__':main()

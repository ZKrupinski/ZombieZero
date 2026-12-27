"""Offline square hair-only palette variants, preserving H01 silhouette and alpha."""
from PIL import Image
import numpy as np
# All remain low-saturation, recognizable square lid. Larger tonal variants unlock later.
HAIR_COLORS={13:'44352E',14:'4B4A46',15:'6A4532',16:'5E3641',17:'806746',18:'3E5058'}
BASE='28221F'
def variant(img,index):
 def rgb(h):return np.array([int(h[n:n+2],16) for n in (0,2,4)],dtype=np.float32)
 a=np.array(img.convert('RGBA'),dtype=np.uint8)
 source=a[:,:,:3].astype(np.float32);r=rgb(HAIR_COLORS[index])/rgb(BASE)
 # Preserve shading and local detail rather than fill/recolor outside hair-only layer.
 a[:,:,:3]=np.minimum(255,source*r+.5).astype(np.uint8)
 a[a[:,:,3]==0,:3]=0
 return Image.fromarray(a,'RGBA')

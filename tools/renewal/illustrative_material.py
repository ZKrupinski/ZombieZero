"""Shared offline source-level illustrative NPR material authoring.
Enabled with ZZ_ILLUSTRATIVE_NPR=1; original approved geometry, camera, poses,
skin masks and atlas layout remain unchanged. No runtime shader.
"""
import bpy, math, os
ENABLED=os.environ.get('ZZ_ILLUSTRATIVE_NPR')=='1'
def lin(x):
 x=max(0,min(1,x));return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
def srgb(x):return 12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055
def color(rgb,gain,lift,shift=(0,0,0)):
 sr=tuple(srgb(v) for v in rgb);maxv=max(sr);mean=sum(sr)/3
 sat=maxv-min(sr);satboost=1+.035*min(1,sat*2.5)
 if gain>1:
  shoulder=max(0,min(1,(maxv-.75)/.25));gain=1+(gain-1)*(1-.76*shoulder);lift*=1-.72*shoulder
 return tuple(lin((mean+(v-mean)*satboost)*gain+lift+s) for v,s in zip(sr,shift))+(1,)
def npr(material,base,rough=.65,metal=0,emissive=0):
 if not ENABLED:return
 nodes=material.node_tree.nodes;links=material.node_tree.links;nodes.clear()
 geo=nodes.new('ShaderNodeNewGeometry');geo.label='Approved geometry normal'
 dot=nodes.new('ShaderNodeVectorMath');dot.operation='DOT_PRODUCT';dot.inputs[1].default_value=(-.40,-.38,.834);links.new(geo.outputs['Normal'],dot.inputs[0])
 value=nodes.new('ShaderNodeMath');value.operation='MULTIPLY_ADD';value.inputs[1].default_value=.5;value.inputs[2].default_value=.5;links.new(dot.outputs['Value'],value.inputs[0])
 ramp=nodes.new('ShaderNodeValToRGB');ramp.label='Painted five-step light planes';links.new(value.outputs[0],ramp.inputs[0]);r=ramp.color_ramp;r.interpolation='LINEAR'
 ss=tuple(srgb(v) for v in base[:3]);sat=max(ss)-min(ss);clamp=min(1,sat*2.2)
 cool=(-.036*clamp,-.019*clamp,.055*clamp);darkratio=max(0,1-max(ss)/.50)
 warm=(.027*clamp+.022*darkratio,.022*clamp+.015*darkratio,-.017*clamp+.046*darkratio);darklift=.19*darkratio
 table=[(0.0,.36,.013,cool),(.32,.47,.015,cool),(.40,.62,.012,cool),(.54,.68,.009,cool),
 (.59,.88,.005,(0,0,0)),(.765,.98,.008,(0,0,0)),(.800,1.09,.018+darklift,warm),(.920,1.16,.023+darklift,warm),(.950,1.23,.035+darklift,warm),(1,1.25,.04+darklift,warm)]
 if metal>.10:table=[(p,g*(1.065 if p>.827 else .98),e,s) for p,g,e,s in table]
 r.elements[0].position=table[0][0];r.elements[0].color=color(base,*table[0][1:])
 r.elements[1].position=table[-1][0];r.elements[1].color=color(base,*table[-1][1:])
 for p,g,l,s in table[1:-1]:e=r.elements.new(p);e.color=color(base,g,l,s)
 # Lit convex bevel accents follow the actual object-local normal. No screen-space contour.
 obj=nodes.new('ShaderNodeVectorTransform');obj.vector_type='NORMAL';obj.convert_from='WORLD';obj.convert_to='OBJECT';links.new(geo.outputs['Normal'],obj.inputs[0])
 ab=nodes.new('ShaderNodeVectorMath');ab.operation='ABSOLUTE';links.new(obj.outputs['Vector'],ab.inputs[0])
 sep=nodes.new('ShaderNodeSeparateXYZ');links.new(ab.outputs[0],sep.inputs[0])
 ma=nodes.new('ShaderNodeMath');ma.operation='MAXIMUM';links.new(sep.outputs[0],ma.inputs[0]);links.new(sep.outputs[1],ma.inputs[1])
 mb=nodes.new('ShaderNodeMath');mb.operation='MAXIMUM';links.new(ma.outputs[0],mb.inputs[0]);links.new(sep.outputs[2],mb.inputs[1])
 edge=nodes.new('ShaderNodeMapRange');edge.clamp=True;edge.interpolation_type='SMOOTHERSTEP';edge.inputs['From Min'].default_value=.80;edge.inputs['From Max'].default_value=.995;edge.inputs['To Min'].default_value=1;edge.inputs['To Max'].default_value=0;links.new(mb.outputs[0],edge.inputs['Value'])
 lit=nodes.new('ShaderNodeMapRange');lit.clamp=True;lit.inputs['From Min'].default_value=.68;lit.inputs['From Max'].default_value=.88;links.new(value.outputs[0],lit.inputs['Value'])
 eweight=nodes.new('ShaderNodeMath');eweight.operation='MULTIPLY';links.new(edge.outputs[0],eweight.inputs[0]);links.new(lit.outputs[0],eweight.inputs[1])
 strength=nodes.new('ShaderNodeMath');strength.operation='MULTIPLY';strength.inputs[1].default_value=.90;links.new(eweight.outputs[0],strength.inputs[0])
 edgecol=nodes.new('ShaderNodeMixRGB');links.new(strength.outputs[0],edgecol.inputs[0]);links.new(ramp.outputs[0],edgecol.inputs[1]);edgecol.inputs[2].default_value=color(base,1.42,.145+darklift,warm)
 # Colored contact creases only; no reflected studio lighting, noise texture, or thick outline.
 ao=nodes.new('ShaderNodeAmbientOcclusion');ao.samples=12;ao.inputs['Distance'].default_value=.16
 weights=nodes.new('ShaderNodeMath');weights.operation='MULTIPLY_ADD';weights.inputs[1].default_value=.41;weights.inputs[2].default_value=.59;links.new(ao.outputs['AO'],weights.inputs[0])
 mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;links.new(edgecol.outputs[0],mix.inputs[1]);links.new(weights.outputs[0],mix.inputs[2])
 emi=nodes.new('ShaderNodeEmission');emi.inputs['Strength'].default_value=1;links.new(mix.outputs[0],emi.inputs['Color'])
 out=nodes.new('ShaderNodeOutputMaterial');links.new(emi.outputs[0],out.inputs['Surface'])

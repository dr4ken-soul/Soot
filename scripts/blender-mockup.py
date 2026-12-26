"""Build a device mockup in Blender from a capture PNG.

Run:  blender -b -P scripts/blender-mockup.py -- <capture.png> <out.png> <phone|laptop>
Scene: dark #0E1110 world, emissive screen texture, area key/fill lights,
50mm camera front-on, Cycles 64 samples with denoise, Standard colour view.
"""
import bpy
import sys
import math

argv = sys.argv
args = argv[argv.index('--') + 1:] if '--' in argv else []
capture = args[0] if len(args) > 0 else 'design/captures/m1.png'
out = args[1] if len(args) > 1 else 'design/mockups/m1-phone-map.png'
kind = args[2] if len(args) > 2 else 'phone'

# Clear the default scene.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

if kind == 'laptop':
    W, H, D = 1.6, 1.0, 0.05
    res_x, res_y = 1500, 938
else:
    W, H, D = 0.39 * 2.0, 0.844 * 2.0, 0.045
    res_x, res_y = 1200, 1500

# Device body.
bpy.ops.mesh.primitive_cube_add(size=1)
body = bpy.context.active_object
body.name = 'device'
body.scale = (W, D, H)
bpy.ops.object.transform_apply(scale=True)

mat_body = bpy.data.materials.new('body')
mat_body.use_nodes = True
bsdf = mat_body.node_tree.nodes['Principled BSDF']
bsdf.inputs['Base Color'].default_value = (0.02, 0.022, 0.02, 1)
bsdf.inputs['Roughness'].default_value = 0.35
body.data.materials.append(mat_body)

# Screen plane in front of the body, mapped to the capture.
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, -D / 2 - 0.001, 0))
screen = bpy.context.active_object
screen.name = 'screen'
screen.rotation_euler = (math.radians(90), 0, 0)
screen.scale = (W * 0.94, H * 0.94, 1)
bpy.ops.object.transform_apply(scale=True)

mat = bpy.data.materials.new('screen')
mat.use_nodes = True
nt = mat.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
out_node = nt.nodes.new('ShaderNodeOutputMaterial')
emit = nt.nodes.new('ShaderNodeEmission')
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(capture)
tex.interpolation = 'Closest'
tex.image.colorspace_settings.name = 'sRGB'
emit.inputs['Strength'].default_value = 1.0
nt.links.new(tex.outputs['Color'], emit.inputs['Color'])
nt.links.new(emit.outputs['Emission'], out_node.inputs['Surface'])
screen.data.materials.append(mat)

# Dark ground and a floor plane.
world = bpy.data.worlds.new('soot')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0068, 0.0086, 0.0077, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
bpy.context.scene.world = world

bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, -H / 2 - 0.001))
floor = bpy.context.active_object
mat_floor = bpy.data.materials.new('floor')
mat_floor.use_nodes = True
fb = mat_floor.node_tree.nodes['Principled BSDF']
fb.inputs['Base Color'].default_value = (0.0068, 0.0086, 0.0077, 1)
fb.inputs['Roughness'].default_value = 0.9
floor.data.materials.append(mat_floor)

# Key and fill area lights.
bpy.ops.object.light_add(type='AREA', location=(-W * 1.5, -H * 1.6, H * 0.7))
key = bpy.context.active_object
key.data.energy = 60
key.data.size = W
key.rotation_euler = (math.radians(55), 0, math.radians(-35))

bpy.ops.object.light_add(type='AREA', location=(W * 1.6, -H * 1.2, 0.2))
fill = bpy.context.active_object
fill.data.energy = 18
fill.data.size = W * 1.5

# Camera: 50mm, straight on, slight margin.
bpy.ops.object.camera_add(location=(0, -H * 2.2, 0))
cam = bpy.context.active_object
cam.data.lens = 50
cam.rotation_euler = (math.radians(90), 0, 0)
bpy.context.scene.camera = cam

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.render.resolution_x = res_x
scene.render.resolution_y = res_y
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.film_transparent = False
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print('rendered', out)

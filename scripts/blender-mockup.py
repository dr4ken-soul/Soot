"""Build a device mockup in Blender from a capture PNG.

Run:  blender -b -P scripts/blender-mockup.py -- <capture.png> <out.png> <phone|laptop>
Scene: dark #0E1110 world and floor, emissive screen texture, area key/fill lights,
50mm camera with margin, Cycles, Standard colour view.
"""
import bpy
import sys
import math
from mathutils import Vector, Matrix

argv = sys.argv
args = argv[argv.index('--') + 1:] if '--' in argv else []
capture = args[0] if len(args) > 0 else 'design/captures/m1.png'
out = args[1] if len(args) > 1 else 'design/mockups/m1-phone-map.png'
kind = args[2] if len(args) > 2 else 'phone'

# Clear the default scene.
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)


def make_material(name, color, roughness=0.45, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    return mat


def cube(name, dims, location=(0, 0, 0), material=None):
    bpy.ops.mesh.primitive_cube_add(size=1)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = dims
    bpy.ops.object.transform_apply(scale=True)
    obj.location = location
    if material:
        obj.data.materials.append(material)
    return obj


body_mat = make_material('body', (0.018, 0.020, 0.019), roughness=0.38, metallic=0.55)
dark_mat = make_material('deck', (0.007, 0.008, 0.008), roughness=0.6)

if kind == 'laptop':
    W = 1.55
    H = 0.96
    T = 0.014
    base_depth = 1.0
    open_angle = math.radians(100)
    res_x, res_y = 1500, 938
    cam_dist = 3.7
else:
    W = 0.76
    H = 1.62
    T = 0.05
    res_x, res_y = 1200, 1500
    cam_dist = 3.3

if kind == 'laptop':
    # Deck on the floor, hinge at the rear edge.
    cube('base', (W, base_depth, 0.026), (0, 0, 0.013), body_mat)
    cube('keyboard', (W * 0.86, base_depth * 0.6, 0.004), (0, -0.1, 0.0272), dark_mat)

    hinge = Vector((0, base_depth / 2, 0.024))
    bpy.ops.object.empty_add(location=hinge)
    pivot = bpy.context.active_object
    pivot.name = 'hinge'

    # Lid: thin box, bottom edge at the hinge.
    lid = cube('lid', (W, T, H), (0, 0, 0), body_mat)
    lid.data.transform(Matrix.Translation(Vector((0, 0, H / 2))))
    lid.parent = pivot

    # Screen plane on the lid's front face, inset for a bezel.
    # Match plane aspect to the capture (2880x1800 = 1.6) so the capture
    # fills the plane edge-to-edge with no letterboxing.
    cap_ratio = 1440 / 900
    sh = H * 0.93
    sw = sh * cap_ratio
    bpy.ops.mesh.primitive_plane_add(size=1)
    screen = bpy.context.active_object
    screen.name = 'screen'
    screen.scale = (sw, sh, 1)
    bpy.ops.object.transform_apply(scale=True)
    screen.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    screen.data.transform(Matrix.Translation(Vector((0, 0, H / 2))))
    screen.location = (0, -T / 2 - 0.0015, 0)
    screen.parent = pivot

    # Lid near vertical, leaning slightly back from the camera.
    pivot.rotation_euler = (math.radians(-12), 0, 0)
    cam_target = Vector((0, base_depth * 0.05, H * 0.52))
else:
    cube('body', (W, T, H), (0, 0, H / 2 + 0.002), body_mat)
    bpy.ops.mesh.primitive_plane_add(size=1)
    screen = bpy.context.active_object
    screen.name = 'screen'
    screen.scale = (W * 0.945, H * 0.955, 1)
    bpy.ops.object.transform_apply(scale=True)
    screen.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
    screen.location = (0, -T / 2 - 0.0015, H / 2 + 0.002)
    cam_target = Vector((0, 0, H * 0.52))

# Emissive capture on the screen.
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

# Dark world and floor.
world = bpy.data.worlds.new('soot')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.0068, 0.0086, 0.0077, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
bpy.context.scene.world = world

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
floor = bpy.context.active_object
floor.name = 'floor'
floor.data.materials.append(make_material('floor', (0.0068, 0.0086, 0.0077), roughness=0.92))

# Key and fill area lights.
bpy.ops.object.light_add(type='AREA', location=(-2.4, -2.6, 2.4))
key = bpy.context.active_object
key.data.energy = 170
key.data.size = 2.2
key.rotation_euler = (math.radians(58), 0, math.radians(-32))

bpy.ops.object.light_add(type='AREA', location=(2.6, -1.8, 1.1))
fill = bpy.context.active_object
fill.data.energy = 60
fill.data.size = 3.0
fill.rotation_euler = (math.radians(75), 0, math.radians(38))

# Camera: slightly above, looking at the device, with margin.
bpy.ops.object.camera_add(location=(0, -cam_dist, cam_target.z + cam_dist * 0.12))
cam = bpy.context.active_object
cam.data.lens = 50
direction = cam_target - cam.location
cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
bpy.context.scene.camera = cam

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.cycles.use_denoising = False
scene.render.resolution_x = res_x
scene.render.resolution_y = res_y
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
try:
    scene.view_settings.view_transform = 'Standard'
except Exception:
    pass

scene.render.filepath = out
bpy.ops.render.render(write_still=True)
print('rendered', out)

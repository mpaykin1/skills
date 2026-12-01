"""Shared render setup for NOCTURNE sprites: orthographic camera, moonlit key + rim, Cycles CPU."""
import bpy, math
from mathutils import Vector

def setup(res=(148, 180), ortho=2.3, samples=24, target_z=0.95):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 3
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.filter_size = 0.8
    w = bpy.data.worlds.new("night"); sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.013, 0.011, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.0
    cam_d = bpy.data.cameras.new("cam"); cam_d.type = "ORTHO"; cam_d.ortho_scale = ortho
    cam = bpy.data.objects.new("cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam
    def light(name, kind, energy, rot, color, size=0.3):
        d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
        if kind == "SUN": d.angle = math.radians(size * 20)
        o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.rotation_euler = rot; return o
    # moonlight key from upper-left-front, warm lamp rim from behind-right, faint fill
    light("moon_key", "SUN", 2.4, (math.radians(52), 0, math.radians(-38)), (0.93, 0.90, 0.80))
    light("lamp_rim", "SUN", 2.6, (math.radians(70), 0, math.radians(150)), (1.0, 0.82, 0.55))
    light("fill", "SUN", 0.3, (math.radians(100), 0, math.radians(60)), (0.75, 0.78, 0.82))
    return cam

def aim(cam, yaw_deg, target_z=0.95, elev=8, dist=6):
    """Camera orbit: yaw 0 = looking at character's front (character faces -Y)."""
    y = math.radians(yaw_deg); e = math.radians(elev)
    cam.location = Vector((math.sin(y) * dist * math.cos(e), -math.cos(y) * dist * math.cos(e), target_z + dist * math.sin(e)))
    d = Vector((0, 0, target_z)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()

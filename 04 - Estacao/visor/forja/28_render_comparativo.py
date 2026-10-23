import bpy
import json
import os
import math
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mestre.blend")
OUT_DIR = os.path.join(WORK, "renders_comparativo")
os.makedirs(OUT_DIR, exist_ok=True)

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    face = next(o for o in bpy.data.objects if o.type == "MESH" and "Face-1.003" in [m.name for m in o.data.materials if m])
    skeys = face.data.shape_keys.key_blocks
    
    # Configurar camera de close-up no rosto
    cam = bpy.data.cameras.new("CamFace")
    cam.lens = 85 # lente de retrato
    cam_obj = bpy.data.objects.new("CamFaceObj", cam)
    bpy.context.scene.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj
    
    # Posicionar camera na frente da face (Y anterior, Z altura da face)
    # Face no mundo esta em Z ~ 1.70, Y ~ -0.06
    cam_obj.location = Vector((0.0, -0.65, 1.70))
    cam_obj.rotation_euler = (math.radians(90), 0, 0)
    
    # Luz
    light_data = bpy.data.lights.new(name="LuzFace", type='POINT')
    light_data.energy = 250.0
    light_obj = bpy.data.objects.new(name="LuzFaceObj", object_data=light_data)
    bpy.context.scene.collection.objects.link(light_obj)
    light_obj.location = Vector((0.2, -0.5, 1.85))
    
    # Renderer
    bpy.context.scene.render.resolution_x = 512
    bpy.context.scene.render.resolution_y = 512
    bpy.context.scene.render.image_settings.file_format = 'PNG'
    
    def zerar_tudo():
        for kb in skeys:
            kb.value = 0.0
        pb_jaw = rig.pose.bones.get("mixamorig:Jaw")
        if pb_jaw:
            pb_jaw.rotation_mode = "XYZ"
            pb_jaw.rotation_euler = (0,0,0)
        bpy.context.view_layer.update()
        
    pb_jaw = rig.pose.bones.get("mixamorig:Jaw")
    pb_jaw.rotation_mode = "XYZ"
    
    # 1. Neutro
    zerar_tudo()
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, "01_neutro.png")
    bpy.ops.render.render(write_still=True)
    
    # 2. Alegria
    zerar_tudo()
    if "eJCMSmileFullFace_HD_div2" in skeys: skeys["eJCMSmileFullFace_HD_div2"].value = 1.0
    if "eJCMSmileOpenFullFace_HD_div2" in skeys: skeys["eJCMSmileOpenFullFace_HD_div2"].value = 0.8
    if "ePHMCheekCreaseL" in skeys: skeys["ePHMCheekCreaseL"].value = 0.6
    if "ePHMCheekCreaseR" in skeys: skeys["ePHMCheekCreaseR"].value = 0.6
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, "02_alegria.png")
    bpy.ops.render.render(write_still=True)
    
    # 3. Tristeza
    zerar_tudo()
    if "eJCMFrown_HD_div2" in skeys: skeys["eJCMFrown_HD_div2"].value = 1.0
    if "PHMBrowCompression_HD_div2" in skeys: skeys["PHMBrowCompression_HD_div2"].value = 0.8
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, "03_tristeza.png")
    bpy.ops.render.render(write_still=True)
    
    # 4. Mandíbula -8 graus (Blender)
    zerar_tudo()
    pb_jaw.rotation_euler.x = math.radians(-8.0)
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, "04_mandibula_neg8.png")
    bpy.ops.render.render(write_still=True)
    
    # 5. Mandíbula +8 graus (Blender)
    zerar_tudo()
    pb_jaw.rotation_euler.x = math.radians(+8.0)
    bpy.context.view_layer.update()
    bpy.context.scene.render.filepath = os.path.join(OUT_DIR, "05_mandibula_pos8.png")
    bpy.ops.render.render(write_still=True)
    
    print("RENDERS_CONCLUIDOS", OUT_DIR)

except Exception as e:
    import traceback
    print("ERRO_RENDER", str(e), traceback.format_exc())

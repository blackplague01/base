import bpy
import math

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

serena = bpy.data.objects.get("Serena Mesh")
mouth = bpy.data.objects.get("Mouth")
rig = bpy.data.objects.get("Rig")

# Usar Workbench para render instantâneo (< 0.2s por quadro)
bpy.context.scene.render.engine = 'BLENDER_WORKBENCH'
bpy.context.scene.display.shading.light = 'STUDIO'
bpy.context.scene.display.shading.color_type = 'MATERIAL'

# Configurar câmera focada na boca
cam_data = bpy.data.cameras.new("CamTest")
cam_obj = bpy.data.objects.new("CamTest", cam_data)
bpy.context.scene.collection.objects.link(cam_obj)
bpy.context.scene.camera = cam_obj

cam_obj.location = (0.0, -0.42, 1.48)
cam_obj.rotation_euler = (math.radians(90), 0, 0)
cam_data.lens = 85

bpy.context.scene.render.resolution_x = 512
bpy.context.scene.render.resolution_y = 512
bpy.context.scene.render.film_transparent = False

output_dir = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\retratos"

# Teste 1: Estado Neutro
bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_1_neutro.png"
bpy.ops.render.render(write_still=True)
print("Render 1 Neutro pronto!")

# Teste 2: Somente Shape Key facs_bs_JawOpen = 1.0
kb = serena.data.shape_keys.key_blocks.get("facs_bs_JawOpen")
if kb:
    kb.value = 1.0
bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_2_shapekey_only.png"
bpy.ops.render.render(write_still=True)
print("Render 2 ShapeKey only pronto!")
if kb:
    kb.value = 0.0

# Teste 3: Somente Shape Key facs_bs_JawOpenWide = 1.0
kb_wide = serena.data.shape_keys.key_blocks.get("facs_bs_JawOpenWide")
if kb_wide:
    kb_wide.value = 1.0
bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_3_shapekey_wide.png"
bpy.ops.render.render(write_still=True)
print("Render 3 ShapeKey wide pronto!")
if kb_wide:
    kb_wide.value = 0.0

# Teste 4: Rotacionar osso lowerjaw em X na Pose Mode (testar vários ângulos e eixos)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='POSE')
p_jaw = rig.pose.bones.get('lowerjaw')

for ang in [10, -10, 20, -20]:
    p_jaw.rotation_mode = 'XYZ'
    p_jaw.rotation_euler = (math.radians(ang), 0, 0)
    bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_4_bone_rotX_{ang}.png"
    bpy.ops.render.render(write_still=True)
    print(f"Render 4 Bone rotX {ang} pronto!")

# Teste 5: Bone lowerjaw rotX -10 E shape key jawOpen = 1.0 simultaneamente
if kb:
    kb.value = 1.0
p_jaw.rotation_euler = (math.radians(-10), 0, 0)
bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_5_combo_jaw_rot_neg10.png"
bpy.ops.render.render(write_still=True)

p_jaw.rotation_euler = (math.radians(10), 0, 0)
bpy.context.scene.render.filepath = f"{output_dir}\\teste_mouth_5_combo_jaw_rot_pos10.png"
bpy.ops.render.render(write_still=True)

print("=== TODOS OS RENDERS DE TESTE CONCLUÍDOS ===")

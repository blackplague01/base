import bpy
import os

def testar_shapekey_puro(caminho_blend, caminho_saida_png):
    print(f"[ARQUITETO] Libertando Shape Keys dos drivers em {caminho_blend}...")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    serena = bpy.data.objects.get("Serena Mesh")
    if not serena or not serena.data.shape_keys:
        print("[ERRO] Malha não encontrada!")
        return

    # Libertar as shape keys destruindo a prisão dos drivers
    if serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()
        print("  * Drivers de Shape Keys purificados e eliminados com sucesso.")

    kb = serena.data.shape_keys.key_blocks
    
    # Ativar expressões puras FACS
    expressões = {
        "facs_bs_JawOpen": 0.7,
        "facs_bs_MouthSmileLeft": 0.7,
        "facs_bs_MouthSmileRight": 0.7,
        "facs_bs_BrowInnerUpLeft": 0.5,
        "facs_bs_BrowInnerUpRight": 0.5,
        "facs_bs_EyeSquintLeft": 0.3,
        "facs_bs_EyeSquintRight": 0.3
    }

    for k, v in expressões.items():
        if k in kb:
            kb[k].value = v
            print(f"  + Shape Key pura ativada: {k} = {v}")
        else:
            print(f"  ! {k} não encontrada.")

    # Configurar render
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if hasattr(bpy.types, 'RenderSettings') and 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items else 'BLENDER_EEVEE'
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.filepath = caminho_saida_png
    scene.render.image_settings.file_format = 'PNG'

    cam_data = bpy.data.cameras.new("Cam_Expressao_Pura")
    cam_data.lens = 85
    cam_obj = bpy.data.objects.new("Cam_Expressao_Pura", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -1.05, 1.62)
    cam_obj.rotation_euler = (1.5708, 0.0, 0.0)
    scene.camera = cam_obj

    # Luzes
    luz_key_data = bpy.data.lights.new(name="Luz_Key4", type='POINT')
    luz_key_data.energy = 250
    luz_key = bpy.data.objects.new(name="Luz_Key4", object_data=luz_key_data)
    luz_key.location = (0.5, -0.9, 1.9)
    bpy.context.collection.objects.link(luz_key)

    luz_fill_data = bpy.data.lights.new(name="Luz_Fill4", type='POINT')
    luz_fill_data.energy = 80
    luz_fill = bpy.data.objects.new(name="Luz_Fill4", object_data=luz_fill_data)
    luz_fill.location = (-0.7, -0.9, 1.5)
    bpy.context.collection.objects.link(luz_fill)

    for obj in bpy.data.objects:
        if obj.name.startswith("WGT-"):
            obj.hide_render = True

    os.makedirs(os.path.dirname(caminho_saida_png), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[ARQUITETO] Retrato com Shape Keys puras concluído: {caminho_saida_png}")

if __name__ == "__main__":
    blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    out_png = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\retratos\serena_expressao_pura.png"
    testar_shapekey_puro(blend, out_png)

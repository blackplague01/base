import bpy
import os

def testar_propriedades_rig(caminho_blend, caminho_saida_png):
    print(f"[ARQUITETO] Ativando propriedades customizadas do Rig em {caminho_blend}...")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    rig = bpy.data.objects.get("Rig")
    arm_data = rig.data

    # Listar algumas propriedades customizadas da armature
    print(f"Total de chaves customizadas no arm_data: {len(arm_data.keys())}")
    
    # Definir valores de sorriso e boca aberta
    props = {
        "facs_bs_JawOpen(fin)": 0.8,
        "facs_bs_MouthSmileLeft(fin)": 0.7,
        "facs_bs_MouthSmileRight(fin)": 0.7,
        "facs_bs_CheekSquintLeft(fin)": 0.5,
        "facs_bs_CheekSquintRight(fin)": 0.5,
        "facs_bs_BrowInnerUpLeft(fin)": 0.6,
        "facs_bs_BrowInnerUpRight(fin)": 0.6
    }

    for p, v in props.items():
        if p in arm_data:
            arm_data[p] = v
            print(f"  * Definido {p} = {v}")
        else:
            print(f"  ! Propriedade {p} não encontrada diretamente.")

    # Atualizar o grafo de avaliação de dependências (Depsgraph)
    bpy.context.view_layer.update()

    # Checar se o shape_key da Serena Mesh atualizou
    serena = bpy.data.objects.get("Serena Mesh")
    kb = serena.data.shape_keys.key_blocks
    print(f"Verificação do Shape Key facs_bs_JawOpen após update: {kb['facs_bs_JawOpen'].value}")
    print(f"Verificação do Shape Key facs_bs_MouthSmileLeft após update: {kb['facs_bs_MouthSmileLeft'].value}")

    # Configurar câmera e luz
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if hasattr(bpy.types, 'RenderSettings') and 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items else 'BLENDER_EEVEE'
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.filepath = caminho_saida_png
    scene.render.image_settings.file_format = 'PNG'

    cam_data = bpy.data.cameras.new("Cam_Expressao_Rig")
    cam_data.lens = 85
    cam_obj = bpy.data.objects.new("Cam_Expressao_Rig", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -1.05, 1.62)
    cam_obj.rotation_euler = (1.5708, 0.0, 0.0)
    scene.camera = cam_obj

    # Luzes
    luz_key_data = bpy.data.lights.new(name="Luz_Key3", type='POINT')
    luz_key_data.energy = 250
    luz_key = bpy.data.objects.new(name="Luz_Key3", object_data=luz_key_data)
    luz_key.location = (0.5, -0.9, 1.9)
    bpy.context.collection.objects.link(luz_key)

    luz_fill_data = bpy.data.lights.new(name="Luz_Fill3", type='POINT')
    luz_fill_data.energy = 80
    luz_fill = bpy.data.objects.new(name="Luz_Fill3", object_data=luz_fill_data)
    luz_fill.location = (-0.7, -0.9, 1.5)
    bpy.context.collection.objects.link(luz_fill)

    for obj in bpy.data.objects:
        if obj.name.startswith("WGT-"):
            obj.hide_render = True

    os.makedirs(os.path.dirname(caminho_saida_png), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[ARQUITETO] Retrato com propriedades do rig concluído: {caminho_saida_png}")

if __name__ == "__main__":
    blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    out_png = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\retratos\serena_expressao_rig.png"
    testar_propriedades_rig(blend, out_png)

import bpy
import os

def testar_expressoes(caminho_blend, caminho_saida_png):
    print(f"[ARQUITETO] Testando deformação facial visceral de Serena em {caminho_blend}...")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    serena_mesh = bpy.data.objects.get("Serena Mesh")
    if not serena_mesh or not serena_mesh.data.shape_keys:
        print("[ERRO] Serena Mesh ou shape keys não encontrados!")
        return

    key_blocks = serena_mesh.data.shape_keys.key_blocks

    # Aplicar uma expressão de fala / sorriso inteligente
    # Procurar chaves FACS de sorriso e abertura de boca
    chaves_para_ativar = {
        "facs_bs_JawOpen": 0.45,
        "facs_bs_MouthSmileLeft": 0.6,
        "facs_bs_MouthSmileRight": 0.6,
        "facs_bs_CheekSquintLeft": 0.4,
        "facs_bs_CheekSquintRight": 0.4,
        "facs_bs_BrowInnerUpLeft": 0.3,
        "facs_bs_BrowInnerUpRight": 0.3
    }

    # Ativar as que existirem
    for nome, val in chaves_para_ativar.items():
        if nome in key_blocks:
            key_blocks[nome].value = val
            print(f"  + Ativado: {nome} = {val}")
        else:
            # Tentar achar por aproximação case-insensitive
            match = [k for k in key_blocks.keys() if nome.lower() in k.lower()]
            if match:
                key_blocks[match[0]].value = val
                print(f"  + Ativado (aproximado): {match[0]} = {val}")

    # Configurar câmera e luz
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if hasattr(bpy.types, 'RenderSettings') and 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items else 'BLENDER_EEVEE'
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.filepath = caminho_saida_png
    scene.render.image_settings.file_format = 'PNG'

    cam_data = bpy.data.cameras.new("Cam_Expressao")
    cam_data.lens = 85
    cam_obj = bpy.data.objects.new("Cam_Expressao", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -1.1, 1.62)
    cam_obj.rotation_euler = (1.5708, 0.0, 0.0)
    scene.camera = cam_obj

    # Luzes
    luz_key_data = bpy.data.lights.new(name="Luz_Key2", type='POINT')
    luz_key_data.energy = 250
    luz_key = bpy.data.objects.new(name="Luz_Key2", object_data=luz_key_data)
    luz_key.location = (0.5, -0.9, 1.9)
    bpy.context.collection.objects.link(luz_key)

    luz_fill_data = bpy.data.lights.new(name="Luz_Fill2", type='POINT')
    luz_fill_data.energy = 80
    luz_fill = bpy.data.objects.new(name="Luz_Fill2", object_data=luz_fill_data)
    luz_fill.location = (-0.7, -0.9, 1.5)
    bpy.context.collection.objects.link(luz_fill)

    for obj in bpy.data.objects:
        if obj.name.startswith("WGT-"):
            obj.hide_render = True

    os.makedirs(os.path.dirname(caminho_saida_png), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[ARQUITETO] Render de expressão concluído: {caminho_saida_png}")

if __name__ == "__main__":
    blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    out_png = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\retratos\serena_expressao.png"
    testar_expressoes(blend, out_png)

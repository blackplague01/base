import bpy
import os

def renderizar_preview_serena(caminho_blend, caminho_saida_png):
    print(f"[ARQUITETO] Abrindo {caminho_blend} para renderizar retrato da Serena...")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # Configurar renderizador
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if hasattr(bpy.types, 'RenderSettings') and 'BLENDER_EEVEE_NEXT' in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items else 'BLENDER_EEVEE'
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.filepath = caminho_saida_png
    scene.render.image_settings.file_format = 'PNG'

    # Criar câmera focada no rosto
    # A cabeça fica em torno de Z = 1.60 a 1.70m
    cam_data = bpy.data.cameras.new("Cam_Rosto_Serena")
    cam_data.lens = 85 # Teleobjetiva de retrato para evitar distorção
    cam_obj = bpy.data.objects.new("Cam_Rosto_Serena", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    
    # Posicionar câmera na frente do rosto
    cam_obj.location = (0.0, -1.2, 1.62)
    cam_obj.rotation_euler = (1.5708, 0.0, 0.0) # 90 graus para frente
    scene.camera = cam_obj

    # Criar iluminação cinematográfica de três pontos
    luz_key_data = bpy.data.lights.new(name="Luz_Key", type='POINT')
    luz_key_data.energy = 250
    luz_key_data.color = (1.0, 0.95, 0.9)
    luz_key = bpy.data.objects.new(name="Luz_Key", object_data=luz_key_data)
    luz_key.location = (0.6, -1.0, 1.9)
    bpy.context.collection.objects.link(luz_key)

    luz_fill_data = bpy.data.lights.new(name="Luz_Fill", type='POINT')
    luz_fill_data.energy = 80
    luz_fill_data.color = (0.7, 0.8, 1.0)
    luz_fill = bpy.data.objects.new(name="Luz_Fill", object_data=luz_fill_data)
    luz_fill.location = (-0.8, -0.9, 1.5)
    bpy.context.collection.objects.link(luz_fill)

    luz_rim_data = bpy.data.lights.new(name="Luz_Rim", type='POINT')
    luz_rim_data.energy = 300
    luz_rim_data.color = (0.9, 0.8, 1.0)
    luz_rim = bpy.data.objects.new(name="Luz_Rim", object_data=luz_rim_data)
    luz_rim.location = (0.0, 1.0, 2.0)
    bpy.context.collection.objects.link(luz_rim)

    # Ocultar widgets Rigify no render
    for obj in bpy.data.objects:
        if obj.name.startswith("WGT-"):
            obj.hide_render = True

    # Renderizar
    os.makedirs(os.path.dirname(caminho_saida_png), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    print(f"[ARQUITETO] Retrato renderizado com sucesso em: {caminho_saida_png}")

if __name__ == "__main__":
    blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    out_png = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\retratos\serena_retrato.png"
    renderizar_preview_serena(blend, out_png)

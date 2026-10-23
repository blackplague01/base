import bpy
import os
import shutil

def forjar_cabelo_visivel():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v3_temp.glb"
    pasta_texturas = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\textures"

    print("=" * 60)
    print("  [FORJA DO VAZIO] RAVEN V3: CABELO E CORPO 100% DESOCULTOS  ")
    print("=" * 60)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # 1. Objetos a manter
    objetos_manter = {
        "Rig",
        "Serena_HaIR",
        "Serena_HaIR Mesh",
        "Serena Mesh",
        "Mouth",
        "Eyes",
        "Tear",
        "EyeBrows",
        "EyeLashes",
        "Serena_Lace Mesh",
        "Serena_Neck Mesh",
        "Serena_Chest Mesh",
        "Serena_Shoulder Mesh"
    }

    # Purgar o restante
    for obj in list(bpy.data.objects):
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    # 2. CRÍTICO: Desocultar absolutamente todos os objetos e suas coleções
    print("\n[1/5] Desocultando todas as geometrias e armatures...")
    for obj in bpy.data.objects:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)
        print(f"  * {obj.name}: visível={obj.visible_get()}, hide_viewport={obj.hide_viewport}")

    # 3. Remover modificadores não-Armature
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mods_remover = [m for m in obj.modifiers if m.type != 'ARMATURE']
            for m in mods_remover:
                obj.modifiers.remove(m)

    # 4. Purificar drivers e mapear chaves FACS
    serena = bpy.data.objects.get("Serena Mesh")
    if serena.data.shape_keys and serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()

    key_blocks = serena.data.shape_keys.key_blocks
    chaves_faciais = set()
    termos_faciais = ['facs', 'jaw', 'mouth', 'eye', 'brow', 'lip', 'cheek', 'nose', 'tongue', 'viseme', 'smile', 'frown', 'blink', 'chin']

    for kb in key_blocks:
        kb_lower = kb.name.lower()
        if kb.name == key_blocks[0].name:
            continue
        if any(t in kb_lower for t in termos_faciais):
            if not any(c in kb_lower for c in ['butt', 'breast', 'glute', 'anus', 'vagina', 'rectum', 'elbow', 'shin', 'thigh']):
                chaves_faciais.add(kb.name)

    chaves_para_remover = [kb.name for kb in key_blocks if kb.name != key_blocks[0].name and kb.name not in chaves_faciais]
    for nome in chaves_para_remover:
        serena.shape_key_remove(key_blocks[nome])

    mapeamento_arkit = {
        "jawOpen": "facs_bs_JawOpen",
        "jawOpenWide": "facs_bs_JawOpenWide",
        "jawLeft": "facs_bs_JawLeft",
        "jawRight": "facs_bs_JawRight",
        "mouthSmileLeft": "facs_bs_MouthSmileLeft",
        "mouthSmileRight": "facs_bs_MouthSmileRight",
        "mouthFrownLeft": "facs_bs_MouthFrownLeft",
        "mouthFrownRight": "facs_bs_MouthFrownRight",
        "mouthClose": "facs_bs_MouthCloseLowerLeft",
        "mouthDimpleLeft": "facs_bs_MouthDimpleLeft",
        "mouthDimpleRight": "facs_bs_MouthDimpleRight",
        "mouthStretchLeft": "facs_bs_MouthStretchLeft",
        "mouthStretchRight": "facs_bs_MouthStretchRight",
        "eyeBlinkLeft": "facs_bs_EyeBlinkLeft",
        "eyeBlinkRight": "facs_bs_EyeBlinkRight",
        "eyeSquintLeft": "facs_bs_EyeSquintLeft",
        "eyeSquintRight": "facs_bs_EyeSquintRight",
        "eyeWideLeft": "facs_bs_EyeWideLeft",
        "eyeWideRight": "facs_bs_EyeWideRight",
        "browInnerUp": "facs_bs_BrowInnerUpLeft",
        "browInnerUpLeft": "facs_bs_BrowInnerUpLeft",
        "browInnerUpRight": "facs_bs_BrowInnerUpRight",
        "browDownLeft": "facs_BrowDownLeft",
        "browDownRight": "facs_BrowDownRight",
        "browOuterUpLeft": "facs_BrowOuterUpLeft",
        "browOuterUpRight": "facs_BrowOuterUpRight",
        "cheekSquintLeft": "facs_bs_CheekSquintLeft",
        "cheekSquintRight": "facs_bs_CheekSquintRight",
        "cheekPuff": "facs_bs_CheekInflateLeft",
        "noseSneerLeft": "facs_bs_NasalFlareLeft",
        "noseSneerRight": "facs_bs_NasalFlareRight",
    }

    kb_dict = serena.data.shape_keys.key_blocks
    for arkit, orig in mapeamento_arkit.items():
        if orig in kb_dict and arkit not in kb_dict:
            kb_dict[orig].name = arkit

    # 5. Carregar imagens e reconstruir nós
    def obter_imagem(nome_arquivo):
        for img in bpy.data.images:
            if img.name.lower() == nome_arquivo.lower() or os.path.basename(img.filepath).lower() == nome_arquivo.lower():
                return img
        caminho_disco = os.path.join(pasta_texturas, nome_arquivo)
        if os.path.exists(caminho_disco):
            return bpy.data.images.load(caminho_disco)
        return None

    img_head_d = obter_imagem("Serena-G9-Malimali_Head_D 1.png") or obter_imagem("G9Feminine01_Head_D_1001.jpg")
    img_head_n = obter_imagem("Serena-G9-Malimali_Head_N.png") or obter_imagem("G9Feminine01_Head_NM_1001.jpg")
    img_head_r = obter_imagem("G9Feminine01_Head_R_1001.jpg")
    img_hair_o = obter_imagem("PC_019_A0101_Hair_P_o.png")

    mat_head = bpy.data.materials.get("Head-2")
    if mat_head:
        mat_head.use_nodes = True
        tree = mat_head.node_tree
        tree.nodes.clear()
        node_out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        node_bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(node_bsdf.outputs['BSDF'], node_out.inputs['Surface'])

        if img_head_d:
            tex_d = tree.nodes.new(type='ShaderNodeTexImage')
            tex_d.image = img_head_d
            tree.links.new(tex_d.outputs['Color'], node_bsdf.inputs['Base Color'])
        if img_head_n:
            tex_n = tree.nodes.new(type='ShaderNodeTexImage')
            tex_n.image = img_head_n
            tex_n.image.colorspace_settings.name = 'Non-Color'
            node_norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex_n.outputs['Color'], node_norm.inputs['Color'])
            tree.links.new(node_norm.outputs['Normal'], node_bsdf.inputs['Normal'])
        if img_head_r:
            tex_r = tree.nodes.new(type='ShaderNodeTexImage')
            tex_r.image = img_head_r
            tex_r.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex_r.outputs['Color'], node_bsdf.inputs['Roughness'])
        else:
            node_bsdf.inputs['Roughness'].default_value = 0.45

    # Cabelo
    for mat_name in ["PC_019_A_VAR_HEAD_000_Hair_MI-2", "PC_019_A_VAR_HEAD_000_Hair_MI-3"]:
        mat_hair = bpy.data.materials.get(mat_name)
        if mat_hair:
            mat_hair.use_nodes = True
            tree = mat_hair.node_tree
            tree.nodes.clear()
            node_out = tree.nodes.new(type='ShaderNodeOutputMaterial')
            node_bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
            tree.links.new(node_bsdf.outputs['BSDF'], node_out.inputs['Surface'])

            node_bsdf.inputs['Base Color'].default_value = (0.90, 0.90, 0.95, 1.0)
            node_bsdf.inputs['Roughness'].default_value = 0.35

            if img_hair_o:
                tex_o = tree.nodes.new(type='ShaderNodeTexImage')
                tex_o.image = img_hair_o
                tex_o.image.colorspace_settings.name = 'Non-Color'
                tree.links.new(tex_o.outputs['Color'], node_bsdf.inputs['Alpha'])

    # 6. Exportação GLB com use_selection=True mas garantindo seleção de tudo
    print("\n[5/5] Exportando Raven V3 com cabelo e PBR...")
    os.makedirs(os.path.dirname(caminho_saida_glb), exist_ok=True)
    os.makedirs(os.path.dirname(caminho_temp_glb), exist_ok=True)

    bpy.ops.object.select_all(action='SELECT')

    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        k: v for k, v in {
            "filepath": caminho_temp_glb,
            "export_format": "GLB",
            "use_selection": False,      # Exportar toda a cena limpa para nada ser omitido!
            "export_morph": True,
            "export_morph_normal": True,
            "export_morph_animation": False,
            "export_skins": True,
            "export_animations": False,
            "export_apply": False,
            "export_yup": True
        }.items() if k in props
    }
    
    op(**kw)

    shutil.copy2(caminho_temp_glb, caminho_saida_glb)
    tamanho_mb = round(os.path.getsize(caminho_saida_glb) / (1024 * 1024), 2)
    print(f"\n[SUCESSO] Raven V3 Master exportada com {tamanho_mb} MB em {caminho_saida_glb}")

if __name__ == "__main__":
    forjar_cabelo_visivel()

import bpy
import os
import shutil

def forjar_raven_v3_lite():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v3_lite.glb"
    pasta_texturas_opt = r"C:\Users\marcu\AppData\Local\Temp\opencode\tex_opt"

    print("=" * 60)
    print("  [FORJA DO VAZIO] RAVEN V3 LITE: BUSTO OTIMIZADO & FACS PURO  ")
    print("=" * 60)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # 1. Manter objetos essenciais do busto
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
        "Serena_Chest Mesh"
    }

    print("\n[1/5] Purgando objetos fora do enquadramento...")
    for obj in list(bpy.data.objects):
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    # 2. Desocultar e garantir visibilidade 100%
    for obj in bpy.data.objects:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)

    # 3. Remover modificadores pesados
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mods_remover = [m for m in obj.modifiers if m.type != 'ARMATURE']
            for m in mods_remover:
                obj.modifiers.remove(m)

    # 4. CIRURGIA DE VÉRTICES: Cortar o corpo abaixo do busto (Z < 1.25m)
    print("\n[2/5] Recortando busto cinematográfico...")
    serena = bpy.data.objects.get("Serena Mesh")
    bpy.context.view_layer.objects.active = serena
    bpy.ops.object.mode_set(mode='EDIT')
    import bmesh
    bm = bmesh.from_edit_mesh(serena.data)
    
    verts_antes = len(bm.verts)
    verts_remover = [v for v in bm.verts if v.co.z < 1.22]
    bmesh.ops.delete(bm, geom=verts_remover, context='VERTS')
    bmesh.update_edit_mesh(serena.data)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    verts_depois = len(serena.data.vertices)
    print(f"  * Serena Mesh: reduzida de {verts_antes} para {verts_depois} vértices!")

    # 5. FILTRANDO AS 26 SHAPE KEYS FACS ESSENCIAIS
    print("\n[3/5] Purificando drivers e filtrando as 26 Shape Keys FACS...")
    if serena.data.shape_keys and serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()

    key_blocks = serena.data.shape_keys.key_blocks
    
    mapeamento_essencial = {
        # Mandíbula & Fala
        "jawOpen": "facs_bs_JawOpen",
        "jawOpenWide": "facs_bs_JawOpenWide",
        # Sorriso & Prazer
        "mouthSmileLeft": "facs_bs_MouthSmileLeft",
        "mouthSmileRight": "facs_bs_MouthSmileRight",
        "mouthDimpleLeft": "facs_bs_MouthDimpleLeft",
        "mouthDimpleRight": "facs_bs_MouthDimpleRight",
        "cheekSquintLeft": "facs_bs_CheekSquintLeft",
        "cheekSquintRight": "facs_bs_CheekSquintRight",
        # Tristeza & Dor
        "mouthFrownLeft": "facs_bs_MouthFrownLeft",
        "mouthFrownRight": "facs_bs_MouthFrownRight",
        "browInnerUp": "facs_bs_BrowInnerUpLeft",
        "browDownLeft": "facs_BrowDownLeft",
        "browDownRight": "facs_BrowDownRight",
        # Desejo / Biquinho / Sensualidade / Fonética
        "mouthClose": "facs_bs_MouthCloseLowerLeft",
        "mouthPucker": "facs_bs_MouthPucker",
        "mouthFunnel": "facs_bs_MouthFunnel",
        "mouthStretchLeft": "facs_bs_MouthStretchLeft",
        "mouthStretchRight": "facs_bs_MouthStretchRight",
        # Olhar & Pálpebras
        "eyeBlinkLeft": "facs_bs_EyeBlinkLeft",
        "eyeBlinkRight": "facs_bs_EyeBlinkRight",
        "eyeSquintLeft": "facs_bs_EyeSquintLeft",
        "eyeSquintRight": "facs_bs_EyeSquintRight",
        "eyeWideLeft": "facs_bs_EyeWideLeft",
        "eyeWideRight": "facs_bs_EyeWideRight",
        # Curiosidade / Desdém
        "browOuterUpLeft": "facs_BrowOuterUpLeft",
        "browOuterUpRight": "facs_BrowOuterUpRight",
        "noseSneerLeft": "facs_bs_NasalFlareLeft",
        "cheekPuff": "facs_bs_CheekInflateLeft"
    }

    chaves_preservar = set()
    for arkit, orig in mapeamento_essencial.items():
        if orig in key_blocks:
            kb = key_blocks[orig]
            kb.name = arkit
            chaves_preservar.add(arkit)
        elif arkit in key_blocks:
            chaves_preservar.add(arkit)

    todas_chaves = [kb.name for kb in key_blocks if kb.name != key_blocks[0].name]
    removidas = 0
    for nome in todas_chaves:
        if nome not in chaves_preservar:
            serena.shape_key_remove(key_blocks[nome])
            removidas += 1

    print(f"  * Purgadas {removidas} shape keys irrelevantes. Restaram {len(serena.data.shape_keys.key_blocks)} chaves essenciais.")

    # 6. VINCULAR TEXTURAS OTIMIZADAS
    print("\n[4/5] Ancorando materiais com texturas leves...")
    c_head_d = os.path.join(pasta_texturas_opt, "head_d_opt.jpg")
    c_head_n = os.path.join(pasta_texturas_opt, "head_n_opt.jpg")
    c_head_r = os.path.join(pasta_texturas_opt, "head_r_opt.jpg")
    c_hair_a = os.path.join(pasta_texturas_opt, "hair_alpha_opt.png")

    img_d = bpy.data.images.load(c_head_d)
    img_n = bpy.data.images.load(c_head_n)
    img_r = bpy.data.images.load(c_head_r)
    img_a = bpy.data.images.load(c_hair_a)

    mat_head = bpy.data.materials.get("Head-2")
    if mat_head:
        mat_head.use_nodes = True
        tree = mat_head.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

        tex_d = tree.nodes.new(type='ShaderNodeTexImage')
        tex_d.image = img_d
        tree.links.new(tex_d.outputs['Color'], bsdf.inputs['Base Color'])

        tex_n = tree.nodes.new(type='ShaderNodeTexImage')
        tex_n.image = img_n
        tex_n.image.colorspace_settings.name = 'Non-Color'
        norm = tree.nodes.new(type='ShaderNodeNormalMap')
        tree.links.new(tex_n.outputs['Color'], norm.inputs['Color'])
        tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])

        tex_r = tree.nodes.new(type='ShaderNodeTexImage')
        tex_r.image = img_r
        tex_r.image.colorspace_settings.name = 'Non-Color'
        tree.links.new(tex_r.outputs['Color'], bsdf.inputs['Roughness'])

    for hmat_name in ["PC_019_A_VAR_HEAD_000_Hair_MI-2", "PC_019_A_VAR_HEAD_000_Hair_MI-3"]:
        mat_hair = bpy.data.materials.get(hmat_name)
        if mat_hair:
            mat_hair.use_nodes = True
            tree = mat_hair.node_tree
            tree.nodes.clear()
            out = tree.nodes.new(type='ShaderNodeOutputMaterial')
            bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
            tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

            bsdf.inputs['Base Color'].default_value = (0.92, 0.92, 0.96, 1.0)
            bsdf.inputs['Roughness'].default_value = 0.35

            tex_a = tree.nodes.new(type='ShaderNodeTexImage')
            tex_a.image = img_a
            tex_a.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex_a.outputs['Color'], bsdf.inputs['Alpha'])

    # 7. EXPORTAÇÃO MASTER LITE
    print("\n[5/5] Exportando Raven V3 Lite GLB...")
    os.makedirs(os.path.dirname(caminho_saida_glb), exist_ok=True)
    os.makedirs(os.path.dirname(caminho_temp_glb), exist_ok=True)

    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        k: v for k, v in {
            "filepath": caminho_temp_glb,
            "export_format": "GLB",
            "use_selection": False,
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
    
    tam_mb = round(os.path.getsize(caminho_saida_glb) / (1024 * 1024), 2)
    print("\n" + "=" * 60)
    print(f"  [ALQUIMIA PERFEITA CONCLUÍDA] RAVEN V3 LITE: {tam_mb} MB")
    print(f"  Arquivo: {caminho_saida_glb}")
    print("=" * 60)

if __name__ == "__main__":
    forjar_raven_v3_lite()

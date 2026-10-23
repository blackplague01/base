import bpy
import bmesh
import os
import shutil

def forjar_raven_v3_titanium():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v3_titanium.glb"
    pasta_tex = r"C:\Users\marcu\AppData\Local\Temp\opencode\tex_titanium"

    print("=" * 60)
    print("  [FORJA DO VAZIO] RAVEN V3 TITANIUM PURIFIED (< 10 MB)  ")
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

    print("\n[1/6] Purgando objetos secundários fora do busto...")
    for obj in list(bpy.data.objects):
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    # 2. Desocultar e garantir visibilidade total
    for obj in bpy.data.objects:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)

    # 3. Remover modificadores pesados (mantendo apenas ARMATURE)
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mods_remover = [m for m in obj.modifiers if m.type != 'ARMATURE']
            for m in mods_remover:
                obj.modifiers.remove(m)

    # 4. CIRURGIA DE VÉRTICES: Cortar o corpo abaixo do busto (Z < 1.22m)
    print("\n[2/6] Recortando busto cinematográfico...")
    serena = bpy.data.objects.get("Serena Mesh")
    bpy.context.view_layer.objects.active = serena
    bpy.ops.object.mode_set(mode='EDIT')
    bm = bmesh.from_edit_mesh(serena.data)
    
    verts_antes = len(bm.verts)
    verts_remover = [v for v in bm.verts if v.co.z < 1.22]
    bmesh.ops.delete(bm, geom=verts_remover, context='VERTS')
    bmesh.update_edit_mesh(serena.data)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    verts_depois = len(serena.data.vertices)
    print(f"  * Serena Mesh: reduzida de {verts_antes} para {verts_depois} vértices!")

    # Reatribuir todas as faces restantes da Serena Mesh para o material Head-2
    idx_head = -1
    for i, slot in enumerate(serena.material_slots):
        if slot.material and slot.material.name == "Head-2":
            idx_head = i
            break
    
    if idx_head != -1:
        for poly in serena.data.polygons:
            poly.material_index = idx_head

    # Purgar todos os slots de material da Serena Mesh, exceto Head-2
    slots_remover = []
    for i, slot in enumerate(serena.material_slots):
        if not slot.material or slot.material.name != "Head-2":
            slots_remover.append(i)
    
    for i in reversed(slots_remover):
        serena.active_material_index = i
        bpy.ops.object.material_slot_remove()
    print(f"  * Serena Mesh agora possui estritamente: {[s.material.name for s in serena.material_slots]}")

    # Purgar dados de materiais não utilizados da memória do Blender
    materiais_pesados = ["Arms-2", "Body-2", "GP_Torso", "GP_Vagina", "GP_Rectum", "GP_Urethra", "GP_Labia Minora", "Legs-2", "Fingernails-2", "Toenails-2"]
    for mat_name in materiais_pesados:
        m = bpy.data.materials.get(mat_name)
        if m:
            bpy.data.materials.remove(m, do_unlink=True)

    # Remover concha opaca EyeMoisture do objeto Eyes
    eyes = bpy.data.objects.get("Eyes")
    if eyes:
        bpy.context.view_layer.objects.active = eyes
        bpy.ops.object.mode_set(mode='EDIT')
        bm_e = bmesh.from_edit_mesh(eyes.data)
        moist_faces = [f for f in bm_e.faces if f.material_index == 0]
        bmesh.ops.delete(bm_e, geom=moist_faces, context='FACES')
        bmesh.update_edit_mesh(eyes.data)
        bpy.ops.object.mode_set(mode='OBJECT')
        eyes.active_material_index = 0
        bpy.ops.object.material_slot_remove()
        print("  * Concha EyeMoisture removida! Olhos 100% limpos e límpidos.")

    # 5. FILTRANDO AS 26 SHAPE KEYS FACS ESSENCIAIS NA CABEÇA
    print("\n[3/6] Purificando drivers e preservando as 26 Shape Keys FACS...")
    if serena.data.shape_keys and serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()

    key_blocks = serena.data.shape_keys.key_blocks
    
    mapeamento_essencial = {
        # Mandíbula & Fala
        "jawOpen": "facs_bs_JawOpen",
        "jawOpenWide": "facs_bs_JawOpenWide",
        # Sorriso, Prazer & Desejo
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
        # Sensualidade / Biquinho / Fonética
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
        # Expressões compostas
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
    print(f"  * Purgadas {removidas} shape keys irrelevantes da Serena Mesh. Restaram {len(serena.data.shape_keys.key_blocks)} chaves.")

    # Purgar shape keys das roupas secundárias
    for nome_roupa in ["Serena_Chest Mesh", "Serena_Neck Mesh", "Serena_Lace Mesh"]:
        obj_r = bpy.data.objects.get(nome_roupa)
        if obj_r and obj_r.data.shape_keys:
            if obj_r.data.shape_keys.animation_data:
                obj_r.data.shape_keys.animation_data_clear()
            kb_list = [k for k in obj_r.data.shape_keys.key_blocks if k.name != obj_r.data.shape_keys.key_blocks[0].name]
            for kb in kb_list:
                obj_r.shape_key_remove(kb)
            print(f"  * Purgadas todas as shape keys corporais de {nome_roupa}!")

    # 6. VINCULAR TEXTURAS OTIMIZADAS TITANIUM
    print("\n[4/6] Conectando materiais fotorealistas ultra-leves...")

    def carregar_img(nome_arquivo):
        p = os.path.join(pasta_tex, nome_arquivo)
        if os.path.exists(p):
            return bpy.data.images.load(p)
        return None

    img_head_d = carregar_img("head_d.jpg")
    img_head_n = carregar_img("head_n.jpg")
    img_head_r = carregar_img("head_r.jpg")
    img_hair_a = carregar_img("hair_alpha.png")
    img_eyebrow_d = carregar_img("eyebrow_d.png")
    img_mouth_d = carregar_img("mouth_d.jpg")
    img_mouth_n = carregar_img("mouth_nm.jpg")
    img_mouth_r = carregar_img("mouth_r.jpg")
    img_eyes_d = carregar_img("eyes_iris.jpg")
    img_eyes_n = carregar_img("eyes_iris_nm.jpg")
    img_eyes_slw = carregar_img("eyes_slw.jpg")
    img_parta_c = carregar_img("parta_c.jpg")
    img_parta_n = carregar_img("parta_n.jpg")
    img_partb_c = carregar_img("partb_c.jpg")
    img_partb_n = carregar_img("partb_n.jpg")
    img_lace_a = carregar_img("lace_alpha.png")
    img_lace_c = carregar_img("lace_c.jpg")
    img_lace_n = carregar_img("lace_n.jpg")
    img_tear_n = carregar_img("tear_n.png")

    # A) Cabeça (Head-2)
    mat_head = bpy.data.materials.get("Head-2")
    if mat_head:
        mat_head.use_nodes = True
        tree = mat_head.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

        if img_head_d:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_head_d
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        if img_head_n:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_head_n
            tex.image.colorspace_settings.name = 'Non-Color'
            norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex.outputs['Color'], norm.inputs['Color'])
            tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])
        if img_head_r:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_head_r
            tex.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Roughness'])

    # B) Cabelo Platinado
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
            if img_hair_a:
                tex = tree.nodes.new(type='ShaderNodeTexImage')
                tex.image = img_hair_a
                tex.image.colorspace_settings.name = 'Non-Color'
                tree.links.new(tex.outputs['Color'], bsdf.inputs['Alpha'])

    # C) Sobrancelhas & Cílios
    mat_eb = bpy.data.materials.get("PC_019_A0101_Eyebrow_MI-1")
    if mat_eb:
        mat_eb.use_nodes = True
        tree = mat_eb.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        bsdf.inputs['Base Color'].default_value = (0.09, 0.08, 0.08, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.70
        if img_eyebrow_d:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_eyebrow_d
            tex.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Alpha'])

    mat_el = bpy.data.materials.get("PC_019_A0101_Eyelash_MI-1")
    if mat_el:
        mat_el.use_nodes = True
        tree = mat_el.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        bsdf.inputs['Base Color'].default_value = (0.05, 0.05, 0.06, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.80

    # D) Boca & Dentes (Mouth & Teeth)
    for mname in ["Mouth", "Teeth", "Mouth Cavity-2"]:
        mat_m = bpy.data.materials.get(mname)
        if mat_m:
            mat_m.use_nodes = True
            tree = mat_m.node_tree
            tree.nodes.clear()
            out = tree.nodes.new(type='ShaderNodeOutputMaterial')
            bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
            tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
            if img_mouth_d:
                tex = tree.nodes.new(type='ShaderNodeTexImage')
                tex.image = img_mouth_d
                tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
            if img_mouth_n:
                tex = tree.nodes.new(type='ShaderNodeTexImage')
                tex.image = img_mouth_n
                tex.image.colorspace_settings.name = 'Non-Color'
                norm = tree.nodes.new(type='ShaderNodeNormalMap')
                tree.links.new(tex.outputs['Color'], norm.inputs['Color'])
                tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])
            if img_mouth_r:
                tex = tree.nodes.new(type='ShaderNodeTexImage')
                tex.image = img_mouth_r
                tex.image.colorspace_settings.name = 'Non-Color'
                tree.links.new(tex.outputs['Color'], bsdf.inputs['Roughness'])

    # E) Olhos (Eye Left)
    img_eyes_perfect = carregar_img("eye_diffuse_perfect.jpg")
    mat_eye = bpy.data.materials.get("Eye Left")
    if mat_eye:
        mat_eye.use_nodes = True
        tree = mat_eye.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        bsdf.inputs['Roughness'].default_value = 0.04
        if img_eyes_perfect:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_eyes_perfect
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])

    # F) Traje: Colarinho e Peito
    mat_parta = bpy.data.materials.get("Serena_PartA_Serena_Neck-1")
    if mat_parta:
        mat_parta.use_nodes = True
        tree = mat_parta.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        if img_parta_c:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_parta_c
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        if img_parta_n:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_parta_n
            tex.image.colorspace_settings.name = 'Non-Color'
            norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex.outputs['Color'], norm.inputs['Color'])
            tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])

    mat_partb = bpy.data.materials.get("Serena_PartB_Serena_Chest-1")
    if mat_partb:
        mat_partb.use_nodes = True
        tree = mat_partb.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        if img_partb_c:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_partb_c
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        if img_partb_n:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_partb_n
            tex.image.colorspace_settings.name = 'Non-Color'
            norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex.outputs['Color'], norm.inputs['Color'])
            tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])

    # G) Renda / Lace
    mat_lace_cov = bpy.data.materials.get("Serena_Lace_Cover-1")
    if mat_lace_cov:
        mat_lace_cov.use_nodes = True
        tree = mat_lace_cov.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        if img_lace_c:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_lace_c
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
        if img_lace_n:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_lace_n
            tex.image.colorspace_settings.name = 'Non-Color'
            norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex.outputs['Color'], norm.inputs['Color'])
            tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])

    mat_lace = bpy.data.materials.get("Serena_Lace-3")
    if mat_lace:
        mat_lace.use_nodes = True
        tree = mat_lace.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
        bsdf.inputs['Base Color'].default_value = (0.08, 0.08, 0.10, 1.0)
        bsdf.inputs['Roughness'].default_value = 0.60
        if img_lace_a:
            tex = tree.nodes.new(type='ShaderNodeTexImage')
            tex.image = img_lace_a
            tex.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex.outputs['Color'], bsdf.inputs['Alpha'])

    # 7. EXPORTAÇÃO TITANIUM PURIFIED GLB
    print("\n[5/6] Exportando Raven V3 Titanium Purified GLB...")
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
    print(f"  [FORJA TITANIUM PURIFIED CONCLUÍDA] TAMANHO FINAL: {tam_mb} MB")
    print(f"  Arquivo Mestre: {caminho_saida_glb}")
    print("=" * 60)

if __name__ == "__main__":
    forjar_raven_v3_titanium()

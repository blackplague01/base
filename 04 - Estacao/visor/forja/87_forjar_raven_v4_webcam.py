import bpy
import bmesh
import os
import shutil

def forjar_raven_v4_webcam():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    pasta_tex = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\texturas_pbr_v4"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v4.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v4_webcam.glb"

    print("=" * 70)
    print("  [FORJA DO VAZIO] RAVEN V4 WEBCAM & MODULAR WARDROBE  ")
    print("  Anatomia Íntegra | PBR Refinado | Roupas Removíveis | Câmera Webcam")
    print("=" * 70)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # 1. Manter objetos essenciais da cintura para cima
    objetos_manter = {
        "Rig",
        "Serena_HaIR",
        "Serena_HaIR Mesh",
        "Serena Mesh",
        "Mouth",
        "Genesis9Mouth",
        "Genesis9Mouth.001",
        "Teeth",
        "Teeth.001",
        "Eyes",
        "Tear",
        "EyeBrows",
        "EyeLashes",
        "Serena_Lace Mesh",
        "Serena_Neck Mesh",
        "Serena_Chest Mesh"
    }

    print("\n[1/6] Filtrando malhas essenciais...")
    for obj in list(bpy.data.objects):
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    # Garantir visibilidade
    for obj in bpy.data.objects:
        obj.hide_viewport = False
        obj.hide_render = False
        obj.hide_set(False)

    # Remover modificadores pesados (mantendo apenas ARMATURE)
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mods_remover = [m for m in obj.modifiers if m.type != 'ARMATURE']
            for m in mods_remover:
                obj.modifiers.remove(m)

    # 2. CIRURGIA DE VÉRTICES: Cortar o corpo na linha do quadril/cintura (Z < 0.75m)
    print("\n[2/6] Incisão anatômica na cintura (Z < 0.75m)...")
    serena = bpy.data.objects.get("Serena Mesh")
    bpy.context.view_layer.objects.active = serena
    bpy.ops.object.mode_set(mode='EDIT')
    bm = bmesh.from_edit_mesh(serena.data)
    
    verts_antes = len(bm.verts)
    verts_remover = [v for v in bm.verts if v.co.z < 0.75]
    bmesh.ops.delete(bm, geom=verts_remover, context='VERTS')
    bmesh.update_edit_mesh(serena.data)
    bpy.ops.object.mode_set(mode='OBJECT')
    
    verts_depois = len(serena.data.vertices)
    print(f"  * Serena Mesh: de {verts_antes} para {verts_depois} vértices.")

    # Remover slots de material que ficaram vazios ou pertenciam às pernas/pés
    slots_manter_nomes = {"Head-2", "Body-2", "Arms-2", "Fingernails-2", "Mouth Cavity-2"}
    slots_remover = []
    for i, slot in enumerate(serena.material_slots):
        nome_slot = slot.material.name if slot.material else ""
        polys = [p for p in serena.data.polygons if p.material_index == i]
        if nome_slot not in slots_manter_nomes or len(polys) == 0:
            slots_remover.append(i)

    # Reatribuir polígonos que apontavam para slots removidos ou purgar
    for i in reversed(slots_remover):
        serena.active_material_index = i
        bpy.ops.object.material_slot_remove()

    print(f"  * Slots ativos na Serena Mesh: {[s.material.name for s in serena.material_slots if s.material]}")

    # Limpar concha EyeMoisture dos olhos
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
        print("  * Olhos purificados (EyeMoisture removido).")

    # 3. PRESERVAR SHAPE KEYS FACS NA CABEÇA
    print("\n[3/6] Filtrando Shape Keys FACS...")
    if serena.data.shape_keys and serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()

    key_blocks = serena.data.shape_keys.key_blocks
    mapeamento_essencial = {
        "jawOpen": "facs_bs_JawOpen",
        "jawOpenWide": "facs_bs_JawOpenWide",
        "mouthSmileLeft": "facs_bs_MouthSmileLeft",
        "mouthSmileRight": "facs_bs_MouthSmileRight",
        "mouthDimpleLeft": "facs_bs_MouthDimpleLeft",
        "mouthDimpleRight": "facs_bs_MouthDimpleRight",
        "cheekSquintLeft": "facs_bs_CheekSquintLeft",
        "cheekSquintRight": "facs_bs_CheekSquintRight",
        "mouthFrownLeft": "facs_bs_MouthFrownLeft",
        "mouthFrownRight": "facs_bs_MouthFrownRight",
        "browInnerUp": "facs_bs_BrowInnerUpLeft",
        "browDownLeft": "facs_BrowDownLeft",
        "browDownRight": "facs_BrowDownRight",
        "mouthClose": "facs_bs_MouthCloseLowerLeft",
        "mouthPucker": "facs_bs_MouthPucker",
        "mouthFunnel": "facs_bs_MouthFunnel",
        "mouthStretchLeft": "facs_bs_MouthStretchLeft",
        "mouthStretchRight": "facs_bs_MouthStretchRight",
        "eyeBlinkLeft": "facs_bs_EyeBlinkLeft",
        "eyeBlinkRight": "facs_bs_EyeBlinkRight",
        "eyeSquintLeft": "facs_bs_EyeSquintLeft",
        "eyeSquintRight": "facs_bs_EyeSquintRight",
        "eyeWideLeft": "facs_bs_EyeWideLeft",
        "eyeWideRight": "facs_bs_EyeWideRight",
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
    print(f"  * Serena Mesh: {len(serena.data.shape_keys.key_blocks)} shape keys ativas.")

    # Purgar shape keys das roupas para poupar memória e bugs de sincronização
    for nome_roupa in ["Serena_Chest Mesh", "Serena_Neck Mesh", "Serena_Lace Mesh"]:
        obj_r = bpy.data.objects.get(nome_roupa)
        if obj_r and obj_r.data.shape_keys:
            if obj_r.data.shape_keys.animation_data:
                obj_r.data.shape_keys.animation_data_clear()
            kb_list = [k for k in obj_r.data.shape_keys.key_blocks if k.name != obj_r.data.shape_keys.key_blocks[0].name]
            for kb in kb_list:
                obj_r.shape_key_remove(kb)

    # 4. CONECTAR MATERIAIS PRINCIPLED BSDF PBR V4
    print("\n[4/6] Reconstruindo nós PBR dos materiais com texturas otimizadas...")

    def carregar_img(nome_arquivo):
        p = os.path.join(pasta_tex, nome_arquivo)
        if os.path.exists(p):
            return bpy.data.images.load(p)
        return None

    # Texturas em memória
    img_head_d = carregar_img("head_d.jpg")
    img_head_n = carregar_img("head_n.jpg")
    img_head_r = carregar_img("head_r.jpg")
    img_body_d = carregar_img("body_d.jpg")
    img_body_n = carregar_img("body_n.jpg")
    img_body_r = carregar_img("body_r.jpg")
    img_arms_d = carregar_img("arms_d.jpg")
    img_arms_n = carregar_img("arms_n.jpg")
    img_arms_r = carregar_img("arms_r.jpg")
    img_hair_a = carregar_img("hair_a.png")
    img_eyebrow_d = carregar_img("eyebrow_d.png")
    img_eyes_d = carregar_img("eyes_d.png")
    img_eyes_n = carregar_img("eyes_n.png")
    img_mouth_d = carregar_img("mouth_d.jpg")
    img_mouth_n = carregar_img("mouth_n.jpg")
    img_mouth_r = carregar_img("mouth_r.jpg")
    img_parta_c = carregar_img("parta_c.jpg")
    img_parta_n = carregar_img("parta_n.jpg")
    img_parta_p = carregar_img("parta_p.jpg")
    img_partb_c = carregar_img("partb_c.jpg")
    img_partb_n = carregar_img("partb_n.jpg")
    img_partb_p = carregar_img("partb_p.jpg")
    img_lace_a = carregar_img("lace_a.png")
    img_lace_c = carregar_img("lace_c.png")
    img_lace_n = carregar_img("lace_n.jpg")

    def configurar_pbr_basico(mat_nome, img_d, img_n=None, img_r=None, img_a=None, cor_base=None, roughness_val=0.5):
        mat = bpy.data.materials.get(mat_nome)
        if not mat:
            return
        mat.use_nodes = True
        tree = mat.node_tree
        tree.nodes.clear()
        out = tree.nodes.new(type='ShaderNodeOutputMaterial')
        bsdf = tree.nodes.new(type='ShaderNodeBsdfPrincipled')
        tree.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])

        if cor_base:
            bsdf.inputs['Base Color'].default_value = cor_base
        elif img_d:
            tex_d = tree.nodes.new(type='ShaderNodeTexImage')
            tex_d.image = img_d
            tree.links.new(tex_d.outputs['Color'], bsdf.inputs['Base Color'])

        if img_n:
            tex_n = tree.nodes.new(type='ShaderNodeTexImage')
            tex_n.image = img_n
            tex_n.image.colorspace_settings.name = 'Non-Color'
            norm = tree.nodes.new(type='ShaderNodeNormalMap')
            tree.links.new(tex_n.outputs['Color'], norm.inputs['Color'])
            tree.links.new(norm.outputs['Normal'], bsdf.inputs['Normal'])

        if img_r:
            tex_r = tree.nodes.new(type='ShaderNodeTexImage')
            tex_r.image = img_r
            tex_r.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex_r.outputs['Color'], bsdf.inputs['Roughness'])
        else:
            bsdf.inputs['Roughness'].default_value = roughness_val

        if img_a:
            tex_a = tree.nodes.new(type='ShaderNodeTexImage')
            tex_a.image = img_a
            tex_a.image.colorspace_settings.name = 'Non-Color'
            tree.links.new(tex_a.outputs['Color'], bsdf.inputs['Alpha'])

    # Configuração dos Materiais da Anatomia (Pele PBR)
    print("  * Vinculando pele do Rosto (Head-2)...")
    configurar_pbr_basico("Head-2", img_head_d, img_head_n, img_head_r)

    print("  * Vinculando pele do Tronco / Busto / Cintura (Body-2)...")
    configurar_pbr_basico("Body-2", img_body_d, img_body_n, img_body_r)

    print("  * Vinculando pele dos Braços e Ombros (Arms-2)...")
    configurar_pbr_basico("Arms-2", img_arms_d, img_arms_n, img_arms_r)

    print("  * Vinculando unhas (Fingernails-2)...")
    configurar_pbr_basico("Fingernails-2", img_arms_d, roughness_val=0.3)

    # Cabelo
    for hmat in ["PC_019_A_VAR_HEAD_000_Hair_MI-2", "PC_019_A_VAR_HEAD_000_Hair_MI-3"]:
        configurar_pbr_basico(hmat, None, img_a=img_hair_a, cor_base=(0.92, 0.92, 0.96, 1.0), roughness_val=0.35)

    # Sobrancelhas e Cílios
    configurar_pbr_basico("PC_019_A0101_Eyebrow_MI-1", None, img_a=img_eyebrow_d, cor_base=(0.09, 0.08, 0.08, 1.0), roughness_val=0.7)
    configurar_pbr_basico("PC_019_A0101_Eyelash_MI-1", None, cor_base=(0.05, 0.05, 0.06, 1.0), roughness_val=0.8)

    # Olhos & Lágrimas
    configurar_pbr_basico("Eye Left", img_eyes_d, img_n=img_eyes_n, roughness_val=0.04)

    # Boca & Dentes
    for mm in ["Mouth", "Teeth", "Mouth Cavity-2"]:
        configurar_pbr_basico(mm, img_mouth_d, img_mouth_n, img_mouth_r)

    # Roupas (Peitoral, Gargantilha, Renda)
    print("  * Vinculando traje: Corpete Serena_Chest...")
    configurar_pbr_basico("Serena_PartB_Serena_Chest-1", img_partb_c, img_partb_n, img_partb_p)

    print("  * Vinculando traje: Colarinho Serena_Neck...")
    configurar_pbr_basico("Serena_PartA_Serena_Neck-1", img_parta_c, img_parta_n, img_parta_p)

    print("  * Vinculando traje: Renda Serena_Lace...")
    configurar_pbr_basico("Serena_Lace_Cover-1", img_lace_c, img_lace_n, img_a=img_lace_a, roughness_val=0.5)
    configurar_pbr_basico("Serena_Lace-3", img_lace_c, img_lace_n, img_a=img_lace_a, roughness_val=0.6)

    # 5. EXPORTAÇÃO GLB V4
    print("\n[5/6] Exportando Raven V4 Webcam GLB...")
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
    print("\n" + "=" * 70)
    print(f"  [FORJA V4 CONCLUÍDA] MODELO RAVEN V4: {tam_mb} MB")
    print(f"  Caminho: {caminho_saida_glb}")
    print("=" * 70)

if __name__ == "__main__":
    forjar_raven_v4_webcam()

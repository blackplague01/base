import bpy
import os
import shutil

def forjar_raven_v3_otimizada():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v3_temp.glb"

    print("=" * 60)
    print("  [FORJA DO VAZIO] RAVEN V3: ALQUIMIA FACS DE ALTA PERFORMANCE  ")
    print("=" * 60)

    # 1. Carregar arquivo base
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # 2. Objetos essenciais do Busto
    objetos_manter = {
        "Rig",
        "Serena Mesh",
        "Mouth",
        "Eyes",
        "Tear",
        "EyeBrows",
        "EyeLashes",
        "Serena_HaIR Mesh",
        "Serena_Lace Mesh",
        "Serena_Neck Mesh",
        "Serena_Chest Mesh",
        "Serena_Shoulder Mesh"
    }

    print("\n[1/5] Purgando objetos supérfluos...")
    for obj in list(bpy.data.objects):
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception:
                pass

    # 3. CRÍTICO: Remover modificadores não-Armature para liberar export_morph no glTF!
    print("\n[2/5] Removendo modificadores não-Armature (Subsurf, etc.)...")
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mods_remover = [m for m in obj.modifiers if m.type != 'ARMATURE']
            for m in mods_remover:
                print(f"  * Removendo modificador {m.name} ({m.type}) de {obj.name}")
                obj.modifiers.remove(m)

    # 4. Purificar e Filtrar Shape Keys em Serena Mesh
    serena = bpy.data.objects.get("Serena Mesh")
    if not serena or not serena.data.shape_keys:
        raise RuntimeError("Serena Mesh não encontrada!")

    print("\n[3/5] Purificando drivers e filtrando Shape Keys para Face / FACS pura...")
    if serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()

    key_blocks = serena.data.shape_keys.key_blocks
    total_antes = len(key_blocks)

    # Identificar quais chaves devem ser preservadas: apenas faciais
    chaves_faciais = set()
    termos_faciais = ['facs', 'jaw', 'mouth', 'eye', 'brow', 'lip', 'cheek', 'nose', 'tongue', 'viseme', 'smile', 'frown', 'blink', 'chin']

    for kb in key_blocks:
        kb_lower = kb.name.lower()
        if kb.name == key_blocks[0].name: # Base shape
            continue
        if any(t in kb_lower for t in termos_faciais):
            # Excluir explicitamente termos corporais se houver overlap
            if not any(c in kb_lower for c in ['butt', 'breast', 'glute', 'anus', 'vagina', 'rectum', 'elbow', 'shin', 'thigh']):
                chaves_faciais.add(kb.name)

    print(f"  * Chaves Faciais identificadas para preservação: {len(chaves_faciais)} de {total_antes}")

    # Remover todas as chaves corporais desnecessárias para o visor
    chaves_para_remover = [kb.name for kb in key_blocks if kb.name != key_blocks[0].name and kb.name not in chaves_faciais]
    for nome in chaves_para_remover:
        serena.shape_key_remove(key_blocks[nome])

    print(f"  * Shape keys após poda visceral: {len(serena.data.shape_keys.key_blocks)}")

    # 5. Mapear para padrão universal ARKit
    print("\n[4/5] Padronizando chaves canônicas ARKit...")
    mapeamento_arkit = {
        "jawOpen": "facs_bs_JawOpen",
        "jawOpenWide": "facs_bs_JawOpenWide",
        "jawForward": "facs_bs_JawForward",
        "jawLeft": "facs_bs_JawLeft",
        "jawRight": "facs_bs_JawRight",
        "mouthSmileLeft": "facs_bs_MouthSmileLeft",
        "mouthSmileRight": "facs_bs_MouthSmileRight",
        "mouthFrownLeft": "facs_bs_MouthFrownLeft",
        "mouthFrownRight": "facs_bs_MouthFrownRight",
        "mouthPucker": "facs_bs_MouthPucker",
        "mouthFunnel": "facs_bs_MouthFunnel",
        "mouthRollUpper": "facs_bs_MouthRollUpper",
        "mouthRollLower": "facs_bs_MouthRollLower",
        "mouthShrugUpper": "facs_bs_MouthShrugUpper",
        "mouthShrugLower": "facs_bs_MouthShrugLower",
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
        "eyeLookUpLeft": "facs_bs_EyeLookUpLeft",
        "eyeLookUpRight": "facs_bs_EyeLookUpRight",
        "eyeLookDownLeft": "facs_bs_EyeLookDownLeft",
        "eyeLookDownRight": "facs_bs_EyeLookDownRight",
        "eyeLookInLeft": "facs_bs_EyeLookInLeft",
        "eyeLookInRight": "facs_bs_EyeLookInRight",
        "eyeLookOutLeft": "facs_bs_EyeLookOutLeft",
        "eyeLookOutRight": "facs_bs_EyeLookOutRight",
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
        "viseme_aa": "facs_bs_JawOpen",
        "viseme_oh": "facs_bs_MouthFunnel",
        "viseme_ee": "facs_bs_MouthSmileLeft"
    }

    chaves_renomeadas = 0
    kb_dict = serena.data.shape_keys.key_blocks
    for arkit, orig in mapeamento_arkit.items():
        if orig in kb_dict and arkit not in kb_dict:
            kb_dict[orig].name = arkit
            chaves_renomeadas += 1

    print(f"  * Chaves canônicas ARKit mapeadas: {chaves_renomeadas}")

    # 6. Exportação GLTF
    print("\n[5/5] Exportando GLB Master de alta performance...")
    os.makedirs(os.path.dirname(caminho_saida_glb), exist_ok=True)
    os.makedirs(os.path.dirname(caminho_temp_glb), exist_ok=True)

    bpy.ops.object.select_all(action='DESELECT')
    for obj_name in objetos_manter:
        obj = bpy.data.objects.get(obj_name)
        if obj:
            obj.select_set(True)

    op = bpy.ops.export_scene.gltf
    props = set(op.get_rna_type().properties.keys())
    kw = {
        k: v for k, v in {
            "filepath": caminho_temp_glb,
            "export_format": "GLB",
            "use_selection": True,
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
    print("\n" + "=" * 60)
    print(f"   [FORJA CONCLUÍDA] RAVEN V3 ALTA PERFORMANCE ANCORADA!   ")
    print(f"   Arquivo: {caminho_saida_glb}")
    print(f"   Tamanho: {tamanho_mb} MB")
    print("=" * 60)

if __name__ == "__main__":
    forjar_raven_v3_otimizada()

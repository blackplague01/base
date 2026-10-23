import bpy
import os
import shutil

def forjar_raven_v3():
    caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    caminho_saida_glb = r"C:\Users\marcu\Raven/04 - Estacao\visor\assets\raven_v3.glb"
    caminho_temp_glb = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_v3_temp.glb"

    print("=" * 60)
    print("      [FORJA DO VAZIO] INICIANDO A METAMORFOSE: RAVEN V3      ")
    print("=" * 60)

    # 1. Carregar arquivo base
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    # 2. Objetos que compõem o Busto Definitivo da Raven
    objetos_manter = {
        "Rig",                      # Armature principal
        "Serena Mesh",              # Cabeça, rosto e corpo unificado
        "Mouth",                    # Dentes e língua
        "Eyes",                     # Olhos (esclera, córnea, íris)
        "Tear",                     # Camada de menisco lacrimal (olhos vivos)
        "EyeBrows",                 # Sobrancelhas 3D
        "EyeLashes",                # Cílios 3D
        "Serena_HaIR Mesh",         # Cabelo platinado estilizado
        "Serena_Lace Mesh",         # Gargantilha de renda gótica
        "Serena_Neck Mesh",         # Colar/adorno cervical
        "Serena_Chest Mesh",        # Couraça superior de busto
        "Serena_Shoulder Mesh"      # Ombreiras góticas
    }

    # 3. Eliminar todos os objetos supérfluos (widgets, roupas inferiores, asas, pernas)
    print("\n[1/5] Purgando geometrias e widgets supérfluos do Vazio...")
    todos_objetos = list(bpy.data.objects)
    for obj in todos_objetos:
        if obj.name not in objetos_manter:
            try:
                bpy.data.objects.remove(obj, do_unlink=True)
            except Exception as e:
                pass

    print(f"  * Geometrias mantidas no busto: {[o.name for o in bpy.data.objects]}")

    # 4. Purificar Shape Keys em Serena Mesh
    serena = bpy.data.objects.get("Serena Mesh")
    if not serena or not serena.data.shape_keys:
        raise RuntimeError("Serena Mesh não encontrada ou sem shape keys!")

    print("\n[2/5] Purificando a prisão dos drivers em Serena Mesh...")
    # Limpar drivers que travavam as expressões
    if serena.data.shape_keys.animation_data:
        serena.data.shape_keys.animation_data_clear()
        print("  * Drivers purificados com sucesso.")

    key_blocks = serena.data.shape_keys.key_blocks
    print(f"  * Total de shape keys originais: {len(key_blocks)}")

    # 5. Mapear e Criar Chaves Canônicas ARKit/FACS
    print("\n[3/5] Padronizando o sistema universal ARKit / FACS...")
    
    mapeamento_arkit = {
        # Mandíbula e Boca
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

        # Olhos e Pálpebras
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

        # Sobrancelhas
        "browInnerUp": "facs_bs_BrowInnerUpLeft",
        "browInnerUpLeft": "facs_bs_BrowInnerUpLeft",
        "browInnerUpRight": "facs_bs_BrowInnerUpRight",
        "browDownLeft": "facs_BrowDownLeft",
        "browDownRight": "facs_BrowDownRight",
        "browOuterUpLeft": "facs_BrowOuterUpLeft",
        "browOuterUpRight": "facs_BrowOuterUpRight",

        # Bochechas e Nariz
        "cheekSquintLeft": "facs_bs_CheekSquintLeft",
        "cheekSquintRight": "facs_bs_CheekSquintRight",
        "cheekPuff": "facs_bs_CheekInflateLeft",
        "noseSneerLeft": "facs_bs_NasalFlareLeft",
        "noseSneerRight": "facs_bs_NasalFlareRight",

        # Visemas fonéticos diretos para lipsync fluido
        "viseme_aa": "facs_bs_JawOpen",
        "viseme_oh": "facs_bs_MouthFunnel",
        "viseme_ee": "facs_bs_MouthSmileLeft"
    }

    chaves_renomeadas = 0
    for nome_arkit, nome_original in mapeamento_arkit.items():
        if nome_original in key_blocks:
            if nome_arkit not in key_blocks:
                kb = key_blocks[nome_original]
                kb.name = nome_arkit
                chaves_renomeadas += 1
                print(f"  + Mapeado: {nome_original} -> {nome_arkit}")

    print(f"  * Total de chaves canônicas ARKit mapeadas: {chaves_renomeadas}")

    # 6. Sincronização e Ajuste de Materiais PBR
    print("\n[4/5] Ancorando materiais e nós PBR...")
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        
        # Ajustar shaders de vidro / olhos / lágrimas
        if "Tear" in mat.name or "EyeMoisture" in mat.name:
            for n in mat.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    if 'Roughness' in n.inputs:
                        n.inputs['Roughness'].default_value = 0.05
                    if 'Transmission Weight' in n.inputs:
                        n.inputs['Transmission Weight'].default_value = 0.95
                    elif 'Transmission' in n.inputs:
                        n.inputs['Transmission'].default_value = 0.95

        elif "Hair" in mat.name:
            for n in mat.node_tree.nodes:
                if n.type == 'BSDF_PRINCIPLED':
                    if 'Roughness' in n.inputs:
                        n.inputs['Roughness'].default_value = 0.45

    # 7. Otimização de Modificadores (Desativar Subsurf para leveza WebGL)
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            for mod in obj.modifiers:
                if mod.type == 'SUBSURF':
                    mod.show_viewport = False
                    mod.show_render = False
                    print(f"  * Modificador Subsurf suprimido em {obj.name} para performance fluida.")

    # 8. Exportação Master GLB via RNA dinâmico
    print("\n[5/5] Exportando Raven V3 Master GLB para o Visor...")
    os.makedirs(os.path.dirname(caminho_saida_glb), exist_ok=True)
    os.makedirs(os.path.dirname(caminho_temp_glb), exist_ok=True)

    # Selecionar todos os objetos mantidos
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
    
    print(f"  * Invocando exportador com parâmetros suportados: {list(kw.keys())}")
    op(**kw)

    # Copiar atomicamente para produção
    shutil.copy2(caminho_temp_glb, caminho_saida_glb)
    tamanho_mb = round(os.path.getsize(caminho_saida_glb) / (1024 * 1024), 2)
    print("\n" + "=" * 60)
    print(f"   [FORJA CONCLUÍDA] RAVEN V3 MASTER ANCORADA COM SUCESSO!   ")
    print(f"   Arquivo: {caminho_saida_glb}")
    print(f"   Tamanho: {tamanho_mb} MB")
    print("=" * 60)

if __name__ == "__main__":
    forjar_raven_v3()

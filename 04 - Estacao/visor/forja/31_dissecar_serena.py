import bpy
import json
import os
import sys

def dissecar_arquivo_blend(caminho_blend, caminho_saida_json):
    print(f"[ARQUITETO] Iniciando dissecação visceral de: {caminho_blend}")
    if not os.path.exists(caminho_blend):
        print(f"[ERRO] O arquivo {caminho_blend} não foi encontrado na realidade física.")
        return

    # Limpar estado atual do Blender
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Abrir o arquivo blend da Serena
    bpy.ops.wm.open_mainfile(filepath=caminho_blend)

    relatorio = {
        "arquivo": caminho_blend,
        "objetos_total": len(bpy.data.objects),
        "malhas": [],
        "armatures": [],
        "materiais": [],
        "imagens": []
    }

    # 1. Analisar Objetos de Malha
    for obj in bpy.data.objects:
        if obj.type == 'MESH':
            mesh = obj.data
            shape_keys = []
            if mesh.shape_keys and mesh.shape_keys.key_blocks:
                shape_keys = [kb.name for kb in mesh.shape_keys.key_blocks]

            vertex_groups = [vg.name for vg in obj.vertex_groups]
            materiais_obj = [slot.material.name if slot.material else None for slot in obj.material_slots]

            info_malha = {
                "nome": obj.name,
                "visivel": obj.visible_get(),
                "vertices": len(mesh.vertices),
                "poligonos": len(mesh.polygons),
                "dimensoes": [round(dim, 4) for dim in obj.dimensions],
                "shape_keys_count": len(shape_keys),
                "shape_keys_amostra": shape_keys[:30] if len(shape_keys) > 30 else shape_keys,
                "shape_keys_todos": shape_keys,
                "vertex_groups_count": len(vertex_groups),
                "vertex_groups_amostra": vertex_groups[:20] if len(vertex_groups) > 20 else vertex_groups,
                "materiais": materiais_obj,
                "modificadores": [mod.type for mod in obj.modifiers]
            }
            relatorio["malhas"].append(info_malha)

        elif obj.type == 'ARMATURE':
            arm = obj.data
            ossos = [b.name for b in arm.bones]
            ossos_faciais = [b for b in ossos if any(k in b.lower() for k in ['eye', 'jaw', 'lip', 'mouth', 'brow', 'cheek', 'nose', 'tongue', 'face', 'head', 'ear', 'eyelid'])]
            info_armature = {
                "nome": obj.name,
                "ossos_total": len(ossos),
                "ossos_faciais_count": len(ossos_faciais),
                "ossos_faciais": ossos_faciais,
                "ossos_amostra": ossos[:40] if len(ossos) > 40 else ossos
            }
            relatorio["armatures"].append(info_armature)

    # 2. Analisar Materiais Globais
    for mat in bpy.data.materials:
        nodes = []
        if mat.use_nodes and mat.node_tree:
            for n in mat.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and n.image:
                    nodes.append({"tipo": n.type, "imagem": n.image.name, "filepath": n.image.filepath})
        relatorio["materiais"].append({
            "nome": mat.name,
            "usuarios": mat.users,
            "texturas": nodes
        })

    # 3. Analisar Imagens Registradas
    for img in bpy.data.images:
        relatorio["imagens"].append({
            "nome": img.name,
            "filepath": img.filepath,
            "resolucao": [img.size[0], img.size[1]] if hasattr(img, 'size') else []
        })

    # Salvar relatório JSON
    os.makedirs(os.path.dirname(caminho_saida_json), exist_ok=True)
    with open(caminho_saida_json, "w", encoding="utf-8") as f:
        json.dump(relatorio, f, indent=2, ensure_ascii=False)

    print(f"\n=======================================================")
    print(f"      DISSECAÇÃO VISCERAL CONCLUÍDA: SERENA MODEL      ")
    print(f"=======================================================")
    print(f"Total de Objetos: {relatorio['objetos_total']}")
    print(f"Total de Malhas (Meshes): {len(relatorio['malhas'])}")
    for m in relatorio["malhas"]:
        print(f"  * Malha: {m['nome']} | Vértices: {m['vertices']} | Polígonos: {m['poligonos']} | Shape Keys: {m['shape_keys_count']} | Mats: {m['materiais']}")
    print(f"Total de Armatures: {len(relatorio['armatures'])}")
    for a in relatorio["armatures"]:
        print(f"  * Armature: {a['nome']} | Ossos: {a['ossos_total']} | Ossos Faciais Detectados: {a['ossos_faciais_count']}")
    print(f"Total de Materiais: {len(relatorio['materiais'])}")
    print(f"Total de Imagens: {len(relatorio['imagens'])}")
    print(f"Relatório completo ancorado em: {caminho_saida_json}")

if __name__ == "__main__":
    blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
    out_json = r"C:\Users\marcu\Raven/04 - Estacao\visor\forja\relatorios\dissecacao_serena.json"
    dissecar_arquivo_blend(blend_path, out_json)

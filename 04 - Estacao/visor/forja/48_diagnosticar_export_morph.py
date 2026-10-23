import bpy
import os

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

serena = bpy.data.objects.get("Serena Mesh")
print("=== DIAGNÓSTICO DE EXPORT_MORPH EM SERENA MESH ===")
print(f"Tipo: {serena.type}")
print(f"Shape keys: {serena.data.shape_keys}")
if serena.data.shape_keys:
    print(f"Key blocks: {len(serena.data.shape_keys.key_blocks)}")
    print(f"Base name: {serena.data.shape_keys.key_blocks[0].name}")
    print(f"Use relative: {serena.data.shape_keys.use_relative}")

print(f"Modificadores: {[m.name + ' (' + m.type + ')' for m in serena.modifiers]}")

# Testar exportar APENAS Serena Mesh isolada para um arquivo de teste
caminho_teste = r"C:\Users\marcu\AppData\Local\Temp\opencode\teste_serena_morph.glb"
os.makedirs(os.path.dirname(caminho_teste), exist_ok=True)

# Remover modificadores não-armature
for m in list(serena.modifiers):
    if m.type != 'ARMATURE':
        serena.modifiers.remove(m)

# Limpar drivers
if serena.data.shape_keys.animation_data:
    serena.data.shape_keys.animation_data_clear()

# Desmarcar tudo e selecionar apenas serena
bpy.ops.object.select_all(action='DESELECT')
serena.select_set(True)
bpy.context.view_layer.objects.active = serena

print("\nExportando teste com export_morph=True, use_selection=True...")
bpy.ops.export_scene.gltf(
    filepath=caminho_teste,
    export_format='GLB',
    use_selection=True,
    export_morph=True,
    export_morph_normal=True,
    export_skins=True
)

# Inspecionar o GLB gerado
import json
with open(caminho_teste, "rb") as f:
    f.read(12)
    chunk_len = int.from_bytes(f.read(4), "little")
    f.read(4)
    data = json.loads(f.read(chunk_len).decode("utf-8"))

for m in data.get("meshes", []):
    print(f"Mesh no teste: {m.get('name')}")
    for p in m.get("primitives", []):
        print(f"  Targets no prim: {len(p.get('targets', []))}")
        print(f"  TargetNames no extras: {p.get('extras', {}).get('targetNames', [])[:10]}")

import bpy

op = bpy.ops.export_scene.gltf
props = op.get_rna_type().properties

print("=== PROPRIEDADES DE EXPORTAÇÃO GLTF NO BLENDER 5.1 ===")
for p in sorted(props.keys()):
    if any(k in p.lower() for k in ['morph', 'shape', 'target', 'skin', 'anim', 'mod']):
        print(f"  * {p} ({props[p].type})")

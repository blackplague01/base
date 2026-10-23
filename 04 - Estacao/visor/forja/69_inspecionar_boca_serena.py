import bpy

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

print("=== INSPEÇÃO DE OBJETOS DA BOCA ===")
for name in ["Mouth", "Serena Mesh"]:
    obj = bpy.data.objects.get(name)
    if not obj:
        print(f"Objeto {name} NÃO encontrado!")
        continue
    print(f"\n--- {name} ---")
    print(f"Tipo: {obj.type}, Parent: {obj.parent.name if obj.parent else 'Nenhum'}")
    
    # Armature modifiers
    arm_mods = [m for m in obj.modifiers if m.type == 'ARMATURE']
    print(f"Modifiers Armature: {[m.name + ' -> ' + (m.object.name if m.object else 'None') for m in arm_mods]}")
    
    # Vertex groups (ossos com peso)
    vgroups = [vg.name for vg in obj.vertex_groups]
    vgroups_jaw = [vg for vg in vgroups if any(k in vg.lower() for k in ['jaw', 'teeth', 'mouth', 'tongue', 'lip', 'chin', 'head'])]
    print(f"Grupos de vértices relevantes ({len(vgroups_jaw)} de {len(vgroups)}): {vgroups_jaw}")

    # Shape keys
    if obj.data.shape_keys:
        sks = [kb.name for kb in obj.data.shape_keys.key_blocks]
        print(f"Total Shape Keys: {len(sks)}")
        sks_mouth = [k for k in sks if any(x in k.lower() for x in ['jaw', 'mouth', 'lip', 'open', 'teeth', 'tongue'])]
        print(f"Shape keys de boca/mandíbula ({len(sks_mouth)}): {sks_mouth[:30]}")
    else:
        print("SEM SHAPE KEYS!")

# Verificar ossos da Armature Rig
rig = bpy.data.objects.get("Rig")
if rig:
    print("\n--- OSSOS DA RIG RELACIONADOS A JAW / MOUTH ---")
    jaw_bones = [b.name for b in rig.data.bones if any(x in b.name.lower() for x in ['jaw', 'mouth', 'teeth', 'tongue', 'chin', 'lip'])]
    print(f"Ossos encontrados: {jaw_bones}")

print("\n=== FIM DA INSPEÇÃO ===")

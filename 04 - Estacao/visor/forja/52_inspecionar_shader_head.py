import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

mat = bpy.data.materials.get("Head-2")
print("=== NÓS DO MATERIAL HEAD-2 ===")
if mat and mat.node_tree:
    for n in mat.node_tree.nodes:
        print(f"Nó: {n.name} (tipo: {n.type})")
        for inp in n.inputs:
            if inp.is_linked:
                links = [l.from_node.name + '.' + l.from_socket.name for l in inp.links]
                print(f"    <- {inp.name} ligado a: {links}")

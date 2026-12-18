import bpy
import bmesh

input_glb = r"C:\Users\marcu\Downloads\tripo_convert_b655feeb-d65a-4ce6-9e26-985c84d7c4c3.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=input_glb)

obj = [o for o in bpy.data.objects if o.type == 'MESH'][0]

bm = bmesh.new()
bm.from_mesh(obj.data)

print(f"Total Verts: {len(bm.verts)}")
print(f"Total Edges: {len(bm.edges)}")
print(f"Total Faces: {len(bm.faces)}")

# Análise de Manifoldness
boundary_edges = [e for e in bm.edges if e.is_boundary]
non_manifold_edges = [e for e in bm.edges if not e.is_manifold]
print(f"Bordas abertas (Boundary): {len(boundary_edges)}")
print(f"Bordas não-manifold: {len(non_manifold_edges)}")

# Verifica ilhas de malha conectadas (loose parts)
# Mixamo aceita modelos de múltiplas partes (roupas, chapéu, corpo, máscara)
loose_parts = 0
visited = set()
for v in bm.verts:
    if v not in visited:
        loose_parts += 1
        stack = [v]
        visited.add(v)
        while stack:
            curr = stack.pop()
            for edge in curr.link_edges:
                other = edge.other_vert(curr)
                if other not in visited:
                    visited.add(other)
                    stack.append(other)

print(f"Total de partes/ilhas separadas (roupas, chapéu, máscara, botões): {loose_parts}")

# Verifica se a pose é simétrica / se está em T-Pose / A-Pose
bbox = obj.bound_box
xs = [corner[0] for corner in bbox]
ys = [corner[1] for corner in bbox]
zs = [corner[2] for corner in bbox]
print(f"Dimensões Bounding Box: X={max(xs)-min(xs):.3f}m, Y={max(ys)-min(ys):.3f}m, Z={max(zs)-min(zs):.3f}m")

bm.free()

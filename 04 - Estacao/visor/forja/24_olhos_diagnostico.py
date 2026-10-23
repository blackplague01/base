import bpy
import json
import os
from mathutils import Vector

WORK = r"C:\Users\marcu\AppData\Local\Temp\opencode\raven_face"
BLEND_IN = os.path.join(WORK, "work_mandibula.blend")
REPORT = os.path.join(WORK, "report_24_diagnostico.json")

rep = {"ok": False}

try:
    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    rig = next((o for o in bpy.data.objects if o.type == "ARMATURE"), None)
    
    # Listar todos os objetos tipo MESH e seus materiais e shape keys
    malhas = []
    olho_materiais = ["Pupils-1.003", "Irises-1.003", "Sclera-1.003", "Cornea-1.003", "EyeMoisture-1.003"]
    olhos_info = {}
    
    dg = bpy.context.evaluated_depsgraph_get()
    
    for o in bpy.data.objects:
        if o.type != "MESH":
            continue
        mats = [m.name for m in o.data.materials if m]
        skeys = []
        if o.data.shape_keys and o.data.shape_keys.key_blocks:
            skeys = [kb.name for kb in o.data.shape_keys.key_blocks]
        
        vgroups = [vg.name for vg in o.vertex_groups]
        
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        world_verts = [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
        
        bbox_min = Vector((min(v.x for v in world_verts), min(v.y for v in world_verts), min(v.z for v in world_verts)))
        bbox_max = Vector((max(v.x for v in world_verts), max(v.y for v in world_verts), max(v.z for v in world_verts)))
        centro = (bbox_min + bbox_max) * 0.5
        
        info = {
            "name": o.name,
            "materiais": mats,
            "num_verts": len(o.data.vertices),
            "num_shape_keys": len(skeys),
            "shape_keys_sample": skeys[:15],
            "vertex_groups": vgroups[:15],
            "centro": [round(centro.x, 4), round(centro.y, 4), round(centro.z, 4)],
            "dimensoes": [round(bbox_max.x - bbox_min.x, 4), round(bbox_max.y - bbox_min.y, 4), round(bbox_max.z - bbox_min.z, 4)]
        }
        malhas.append(info)
        
        # Separar lado esquerdo (X > 0) e direito (X < 0) para os olhos
        for mat in mats:
            if mat in olho_materiais:
                # Calcular centro de cada olho (X positivo vs X negativo)
                verts_l = [v for v in world_verts if v.x > 0.001]
                verts_r = [v for v in world_verts if v.x < -0.001]
                
                cl = sum(verts_l, Vector((0,0,0))) / max(1, len(verts_l)) if verts_l else Vector((0,0,0))
                cr = sum(verts_r, Vector((0,0,0))) / max(1, len(verts_r)) if verts_r else Vector((0,0,0))
                
                olhos_info[f"{o.name} ({mat})"] = {
                    "total_verts": len(world_verts),
                    "verts_l": len(verts_l),
                    "verts_r": len(verts_r),
                    "centro_l": [round(cl.x, 4), round(cl.y, 4), round(cl.z, 4)],
                    "centro_r": [round(cr.x, 4), round(cr.y, 4), round(cr.z, 4)]
                }
    
    # Ossos existentes no rig
    ossos_rig = []
    if rig:
        ossos_rig = [b.name for b in rig.data.bones]
        
    rep["malhas"] = malhas
    rep["olhos_info"] = olhos_info
    rep["ossos_rig"] = ossos_rig
    rep["has_mixamorig_head"] = "mixamorig:Head" in ossos_rig
    rep["has_mixamorig_jaw"] = "mixamorig:Jaw" in ossos_rig
    rep["ok"] = True

except Exception as e:
    import traceback
    rep["erro"] = str(e)
    rep["traceback"] = traceback.format_exc()

with open(REPORT, "w", encoding="utf-8") as f:
    json.dump(rep, f, ensure_ascii=False, indent=2)

print("DIAGNOSTICO_WRITTEN", REPORT)

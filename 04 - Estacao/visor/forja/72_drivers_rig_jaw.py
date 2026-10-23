import bpy

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

rig = bpy.data.objects.get("Rig")
print("=== DRIVERS NO RIG RELACIONADOS A JAW / TEETH / MOUTH ===")
if rig.animation_data:
    for d in rig.animation_data.drivers:
        dp = d.data_path
        if any(x in dp.lower() for x in ["jaw", "teeth", "mouth", "lip", "chin"]):
            print(f"\nDriver: {dp}")
            print(f"  Expr: {d.driver.expression}")
            for v in d.driver.variables:
                print(f"    Var {v.name}: type={v.type}")
                for tgt in v.targets:
                    print(f"      Target: id={tgt.id.name if tgt.id else 'None'}, path={tgt.data_path}, bone={tgt.bone_target}, transform={tgt.transform_type}")

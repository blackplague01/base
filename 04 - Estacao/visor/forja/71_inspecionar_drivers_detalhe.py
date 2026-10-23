import bpy

blend_path = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.open_mainfile(filepath=blend_path)

serena = bpy.data.objects.get("Serena Mesh")
if serena.data.shape_keys and serena.data.shape_keys.animation_data:
    for d in serena.data.shape_keys.animation_data.drivers:
        if any(x in d.data_path for x in ["JawOpen", "MouthSmile", "EyeBlink"]):
            print(f"\n--- DRIVER: {d.data_path} ---")
            print(f"Expression: {d.driver.expression}, Type: {d.driver.type}")
            for v in d.driver.variables:
                print(f"  Var '{v.name}': type={v.type}")
                for target in v.targets:
                    print(f"    Target: id={target.id.name if target.id else 'None'}, data_path={target.data_path}, bone_target={target.bone_target}, transform_type={target.transform_type}")

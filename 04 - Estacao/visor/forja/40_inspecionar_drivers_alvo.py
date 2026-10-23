import bpy

caminho_blend = r"C:\Users\marcu\Downloads\Serena_The_First_Descendant\Serena Model.blend"
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.wm.open_mainfile(filepath=caminho_blend)

serena = bpy.data.objects.get("Serena Mesh")
anim = serena.data.shape_keys.animation_data

for d in anim.drivers:
    if "JawOpen" in d.data_path or "Smile" in d.data_path:
        print(f"\n[DRIVER]: {d.data_path}")
        print(f"  Expressão: {d.driver.expression}")
        for var in d.driver.variables:
            print(f"  Var '{var.name}' tipo={var.type}:")
            for target in var.targets:
                print(f"    id={target.id}, bone_target={target.bone_target}, data_path={target.data_path}, transform_type={target.transform_type}")

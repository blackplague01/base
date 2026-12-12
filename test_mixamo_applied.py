import bpy

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()

fbx_path = r"C:\Users\marcu\Raven\denki_motion\Bashful.fbx"
bpy.ops.import_scene.fbx(filepath=fbx_path)
arm = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE'][0]

bpy.context.view_layer.objects.active = arm
arm.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

print("Applied transform. New rotation:", arm.rotation_euler)
hips = arm.pose.bones['mixamorig:Hips']

for f in [1, 30, 60, 90, 120, 180, 240, 300, 331]:
    bpy.context.scene.frame_set(f)
    print(f"Frame {f:3}: world_loc={arm.matrix_world @ hips.matrix.to_translation()}, world_rot={([round(x*57.3, 1) for x in (arm.matrix_world @ hips.matrix).to_euler()])}")

import bpy
import math
import re
from mathutils import Euler, Quaternion, Vector, Matrix

# Enable VRM Addon
bpy.ops.preferences.addon_enable(module="VRM_Addon_for_Blender-release")

# Clear existing scene
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete()

# Import Raven official VRM model
vrm_path = r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\raven_oficial.vrm"
anim_path = r"C:\Users\marcu\Raven\Assets_Animation_Stand_Pose for ST.anim"
out_vrma_public = r"C:\Users\marcu\Raven\04 - Estacao\consola\public\assets\anims\stand_pose.vrma"
out_vrma_dist = r"C:\Users\marcu\Raven\04 - Estacao\consola\dist\assets\anims\stand_pose.vrma"

print("Importing VRM model...")
bpy.ops.import_scene.vrm(filepath=vrm_path)

armature = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"][0]
bpy.context.view_layer.objects.active = armature
armature.select_set(True)

# Parse Unity .anim curves
with open(anim_path, "r", encoding="utf-8") as f:
    text = f.read()

curves = {}
# Find attribute and value pairs
blocks = re.findall(r'- curve:.*?attribute:\s*([^\n]+).*?value:\s*([0-9eE\.\-]+)', text, re.DOTALL)
for attr, val in blocks:
    curves[attr.strip()] = float(val.strip())

print(f"Parsed {len(curves)} curve attributes from .anim file.")

# Map Unity muscle names to bone rotations (in radians)
# Unity standard muscle ranges:
# Spine/Chest/UpperChest: FrontBack [-40, 40], LeftRight [-40, 40], Twist [-40, 40]
# Arms: DownUp [-60, 100], FrontBack [-100, 60], Twist [-90, 90]
# Forearm: Stretch [-145, 0] or [0, 145], Twist [-90, 90]
# Legs: UpperLeg FrontBack [-60, 100], InOut [-60, 60], Twist [-60, 60]

def deg(val, min_deg, max_deg):
    if val >= 0:
        return math.radians(val * max_deg)
    else:
        return math.radians(val * abs(min_deg))

# Bone mappings to Blender VRM armature bone names
bone_map = {
    "hips": "J_Bip_C_Hips",
    "spine": "J_Bip_C_Spine",
    "chest": "J_Bip_C_Chest",
    "upperChest": "J_Bip_C_UpperChest",
    "neck": "J_Bip_C_Neck",
    "head": "J_Bip_C_Head",
    "leftShoulder": "J_Bip_L_Shoulder",
    "leftUpperArm": "J_Bip_L_UpperArm",
    "leftLowerArm": "J_Bip_L_LowerArm",
    "leftHand": "J_Bip_L_Hand",
    "rightShoulder": "J_Bip_R_Shoulder",
    "rightUpperArm": "J_Bip_R_UpperArm",
    "rightLowerArm": "J_Bip_R_LowerArm",
    "rightHand": "J_Bip_R_Hand",
    "leftUpperLeg": "J_Bip_L_UpperLeg",
    "leftLowerLeg": "J_Bip_L_LowerLeg",
    "leftFoot": "J_Bip_L_Foot",
    "leftToes": "J_Bip_L_ToeBase",
    "rightUpperLeg": "J_Bip_R_UpperLeg",
    "rightLowerLeg": "J_Bip_R_LowerLeg",
    "rightFoot": "J_Bip_R_Foot",
    "rightToes": "J_Bip_R_ToeBase",
    # Left fingers
    "leftThumb1": "J_Bip_L_Thumb1",
    "leftThumb2": "J_Bip_L_Thumb2",
    "leftThumb3": "J_Bip_L_Thumb3",
    "leftIndex1": "J_Bip_L_Index1",
    "leftIndex2": "J_Bip_L_Index2",
    "leftIndex3": "J_Bip_L_Index3",
    "leftMiddle1": "J_Bip_L_Middle1",
    "leftMiddle2": "J_Bip_L_Middle2",
    "leftMiddle3": "J_Bip_L_Middle3",
    "leftRing1": "J_Bip_L_Ring1",
    "leftRing2": "J_Bip_L_Ring2",
    "leftRing3": "J_Bip_L_Ring3",
    "leftLittle1": "J_Bip_L_Little1",
    "leftLittle2": "J_Bip_L_Little2",
    "leftLittle3": "J_Bip_L_Little3",
    # Right fingers
    "rightThumb1": "J_Bip_R_Thumb1",
    "rightThumb2": "J_Bip_R_Thumb2",
    "rightThumb3": "J_Bip_R_Thumb3",
    "rightIndex1": "J_Bip_R_Index1",
    "rightIndex2": "J_Bip_R_Index2",
    "rightIndex3": "J_Bip_R_Index3",
    "rightMiddle1": "J_Bip_R_Middle1",
    "rightMiddle2": "J_Bip_R_Middle2",
    "rightMiddle3": "J_Bip_R_Middle3",
    "rightRing1": "J_Bip_R_Ring1",
    "rightRing2": "J_Bip_R_Ring2",
    "rightRing3": "J_Bip_R_Ring3",
    "rightLittle1": "J_Bip_R_Little1",
    "rightLittle2": "J_Bip_R_Little2",
    "rightLittle3": "J_Bip_R_Little3",
}

# Calculate target local Euler rotations for each bone
rotations = {}

# Spine
rx = deg(curves.get("Spine Front-Back", 0), -40, 40)
ry = deg(curves.get("Spine Twist Left-Right", 0), -40, 40)
rz = deg(curves.get("Spine Left-Right", 0), -40, 40)
rotations["spine"] = Euler((rx, ry, rz), "XYZ")

# Chest
rx = deg(curves.get("Chest Front-Back", 0), -40, 40)
ry = deg(curves.get("Chest Twist Left-Right", 0), -40, 40)
rz = deg(curves.get("Chest Left-Right", 0), -40, 40)
rotations["chest"] = Euler((rx, ry, rz), "XYZ")

# UpperChest
rx = deg(curves.get("UpperChest Front-Back", 0), -20, 20)
ry = deg(curves.get("UpperChest Twist Left-Right", 0), -20, 20)
rz = deg(curves.get("UpperChest Left-Right", 0), -20, 20)
rotations["upperChest"] = Euler((rx, ry, rz), "XYZ")

# Neck
rx = deg(curves.get("Neck Nod Down-Up", 0), -40, 40)
ry = deg(curves.get("Neck Turn Left-Right", 0), -40, 40)
rz = deg(curves.get("Neck Tilt Left-Right", 0), -40, 40)
rotations["neck"] = Euler((rx, ry, rz), "XYZ")

# Head
rx = deg(curves.get("Head Nod Down-Up", 0), -40, 40)
ry = deg(curves.get("Head Turn Left-Right", 0), -40, 40)
rz = deg(curves.get("Head Tilt Left-Right", 0), -40, 40)
rotations["head"] = Euler((rx, ry, rz), "XYZ")

# Left Shoulder
rz = deg(curves.get("Left Shoulder Down-Up", 0), -15, 30)
ry = deg(curves.get("Left Shoulder Front-Back", 0), -15, 30)
rotations["leftShoulder"] = Euler((0, ry, rz), "XYZ")

# Left Arm (Upper Arm)
# Natural stand pose: arms relaxed down slightly (~55 degrees down from T-pose)
down_up = curves.get("Left Arm Down-Up", 0)
front_back = curves.get("Left Arm Front-Back", 0)
twist = curves.get("Left Arm Twist In-Out", 0)
rz = math.radians(-55) + deg(down_up, -30, 45)
rx = deg(front_back, -60, 60)
ry = deg(twist, -60, 60)
rotations["leftUpperArm"] = Euler((rx, ry, rz), "XYZ")

# Left Forearm
stretch = curves.get("Left Forearm Stretch", 0)
forearm_twist = curves.get("Left Forearm Twist In-Out", 0)
rz = deg(stretch, 0, 120)
ry = deg(forearm_twist, -60, 60)
rotations["leftLowerArm"] = Euler((0, ry, rz), "XYZ")

# Left Hand
rx = deg(curves.get("Left Hand Down-Up", 0), -60, 60)
rz = deg(curves.get("Left Hand In-Out", 0), -40, 40)
rotations["leftHand"] = Euler((rx, 0, rz), "XYZ")

# Right Shoulder
rz = deg(curves.get("Right Shoulder Down-Up", 0), -15, 30)
ry = deg(curves.get("Right Shoulder Front-Back", 0), -15, 30)
rotations["rightShoulder"] = Euler((0, -ry, -rz), "XYZ")

# Right Arm (Upper Arm)
down_up = curves.get("Right Arm Down-Up", 0)
front_back = curves.get("Right Arm Front-Back", 0)
twist = curves.get("Right Arm Twist In-Out", 0)
rz = math.radians(55) - deg(down_up, -30, 45)
rx = deg(front_back, -60, 60)
ry = deg(twist, -60, 60)
rotations["rightUpperArm"] = Euler((rx, ry, rz), "XYZ")

# Right Forearm
stretch = curves.get("Right Forearm Stretch", 0)
forearm_twist = curves.get("Right Forearm Twist In-Out", 0)
rz = -deg(abs(stretch), 0, 90)
ry = deg(forearm_twist, -60, 60)
rotations["rightLowerArm"] = Euler((0, ry, rz), "XYZ")

# Right Hand
rx = deg(curves.get("Right Hand Down-Up", 0), -60, 60)
rz = deg(curves.get("Right Hand In-Out", 0), -40, 40)
rotations["rightHand"] = Euler((rx, 0, -rz), "XYZ")

# Legs
# Left Upper Leg
rx = deg(curves.get("Left Upper Leg Front-Back", 0), -60, 80)
rz = deg(curves.get("Left Upper Leg In-Out", 0), -30, 30)
ry = deg(curves.get("Left Upper Leg Twist In-Out", 0), -30, 30)
rotations["leftUpperLeg"] = Euler((rx, ry, rz), "XYZ")

# Left Lower Leg
rx = deg(curves.get("Left Lower Leg Stretch", 0), 0, 110)
ry = deg(curves.get("Left Lower Leg Twist In-Out", 0), -30, 30)
rotations["leftLowerLeg"] = Euler((rx, ry, 0), "XYZ")

# Left Foot
rx = deg(curves.get("Left Foot Up-Down", 0), -40, 40)
ry = deg(curves.get("Left Foot Twist In-Out", 0), -30, 30)
rotations["leftFoot"] = Euler((rx, ry, 0), "XYZ")

# Right Upper Leg
rx = deg(curves.get("Right Upper Leg Front-Back", 0), -60, 80)
rz = deg(curves.get("Right Upper Leg In-Out", 0), -30, 30)
ry = deg(curves.get("Right Upper Leg Twist In-Out", 0), -30, 30)
rotations["rightUpperLeg"] = Euler((rx, ry, -rz), "XYZ")

# Right Lower Leg
rx = deg(curves.get("Right Lower Leg Stretch", 0), 0, 110)
rotations["rightLowerLeg"] = Euler((rx, 0, 0), "XYZ")

# Right Foot
rx = deg(curves.get("Right Foot Up-Down", 0), -40, 40)
ry = deg(curves.get("Right Foot Twist In-Out", 0), -30, 30)
rotations["rightFoot"] = Euler((rx, -ry, 0), "XYZ")

# Fingers - Right hand clenched (fist)
for f_name in ["Thumb", "Index", "Middle", "Ring", "Little"]:
    for ph in [1, 2, 3]:
        key = f"right{f_name}{ph}"
        val = curves.get(f"RightHand.{f_name}.{ph} Stretched", -1.0)
        bend = math.radians(65 if val < 0 else 10)
        rotations[key] = Euler((0, 0, bend), "XYZ")

# Fingers - Left hand relaxed
for f_name in ["Thumb", "Index", "Middle", "Ring", "Little"]:
    for ph in [1, 2, 3]:
        key = f"left{f_name}{ph}"
        val = curves.get(f"LeftHand.{f_name}.{ph} Stretched", 0.0)
        bend = math.radians(20 if val > 0 else 35)
        rotations[key] = Euler((0, 0, -bend), "XYZ")

# Create animation Action on Armature
if not armature.animation_data:
    armature.animation_data_create()

action = bpy.data.actions.new(name="Stand_Pose_ST")
armature.animation_data.action = action

bpy.context.scene.frame_start = 0
bpy.context.scene.frame_end = 30

# Apply rotations to pose bones and insert keyframes at 0 and 30
for sym, euler in rotations.items():
    bone_name = bone_map.get(sym)
    if not bone_name:
        continue
    pb = armature.pose.bones.get(bone_name)
    if not pb:
        continue
    
    pb.rotation_mode = "QUATERNION"
    q = euler.to_quaternion()
    pb.rotation_quaternion = q
    
    for frame in (0, 30):
        pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)

print(f"Keyframed {len(rotations)} bones into action '{action.name}'")

# Export to VRMA using Blender's VRM Addon exporter
print("Exporting VRMA to public assets...")
bpy.ops.export_scene.vrma(filepath=out_vrma_public)

print("Exporting VRMA to dist assets...")
bpy.ops.export_scene.vrma(filepath=out_vrma_dist)

print("Export successful!")

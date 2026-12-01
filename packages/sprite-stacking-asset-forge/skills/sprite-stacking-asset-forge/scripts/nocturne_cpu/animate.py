"""NOCTURNE asset pipeline — step 2: author all A-017 clips on the real skeleton.

Run:  python animate.py  (reads out/a017_model.blend, writes out/a017_anim.blend + out/clips.json)
Legs: Blender IK constraints driven by foot targets from a stance/swing gait engine; during stance a foot
target moves backwards exactly at the clip ground speed (in-place clip, so in game the foot is fixed in
world space). Upper body: FK on bone-local bend axes. Everything is baked to pose keys (visual keying).
Deterministic: no random numbers.
"""
import bpy, math, json, sys
import os as _os
PIPE_OUT = _os.environ.get("NOCTURNE_OUT", _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "out")); _os.makedirs(PIPE_OUT, exist_ok=True)
from mathutils import Vector, Quaternion, Matrix, Euler

FPS = 24
bpy.ops.wm.open_mainfile(filepath=PIPE_OUT + "/a017_model.blend")
sc = bpy.context.scene; sc.render.fps = FPS
rig = bpy.data.objects["A017_rig"]
bones = rig.data.bones
R = {b.name: b.matrix_local.copy() for b in bones}
HIP_Z = {s: bones[f"thigh.{s}"].head_local.z for s in "LR"}
HIP_Y = {s: bones[f"thigh.{s}"].head_local.y for s in "LR"}
ANKLE_REST = {s: bones[f"foot.{s}"].head_local.copy() for s in "LR"}
FOOTX = {s: ANKLE_REST[s].x for s in "LR"}
ANKLE_H = ANKLE_REST["L"].z            # ankle height when foot is flat on the ground
LEG = (bones["thigh.L"].length + bones["shin.L"].length)
TOE_D = bones["toe.L"].tail_local - bones["foot.L"].head_local

# ---------------------------------------------------------------- IK targets
def empty(name, loc):
    e = bpy.data.objects.new(name, None); sc.collection.objects.link(e); e.location = loc; e.rotation_mode = "XYZ"; return e
TGT, POLE = {}, {}
for s in "LR":
    TGT[s] = empty(f"IK_foot.{s}", ANKLE_REST[s])
    POLE[s] = empty(f"IK_pole.{s}", Vector((FOOTX[s], -1.0, 0.55)))
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="POSE")
P = rig.pose.bones
for pb in P: pb.rotation_mode = "QUATERNION"
for s in "LR":
    c = P[f"shin.{s}"].constraints.new("IK"); c.target = TGT[s]; c.pole_target = POLE[s]; c.chain_count = 2
    c.pole_angle = math.radians(-90); c.use_tail = True
    c2 = P[f"foot.{s}"].constraints.new("COPY_ROTATION"); c2.target = TGT[s]; c2.target_space = "WORLD"; c2.owner_space = "WORLD"
# foot target rest rotation equals foot bone rest rotation (so copy-rotation keeps the rest foot)
for s in "LR":
    TGT[s].rotation_mode = "QUATERNION"
    TGT[s]["rest_q"] = list(R[f"foot.{s}"].to_quaternion())

def smooth(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, k): return a + (b - a) * k
def bend(name, ang, axis=(1, 0, 0)):
    return Quaternion(Vector(axis), ang)
def world_rot(name, q_world):
    """Rotation expressed in armature (rest) axes -> local pose rotation."""
    r = R[name].to_quaternion()
    return r.inverted() @ q_world @ r

# ---------------------------------------------------------------- pose description
class Pose:
    def __init__(self):
        self.root = Vector((0, 0, 0)); self.yaw = 0.0
        self.foot = {s: Vector((FOOTX[s], ANKLE_REST[s].y, ANKLE_H)) for s in "LR"}
        self.foot_pitch = {"L": 0.0, "R": 0.0}; self.foot_yaw = {"L": 0.0, "R": 0.0}
        self.rot = {}       # bone -> local quaternion
        self.events = []
        self.visor = 1.0
    def r(self, name, q):
        self.rot[name] = (self.rot.get(name, Quaternion()) @ q)

def arms_relaxed(p, swing_l=0.0, swing_r=0.0, elbow_l=0.25, elbow_r=0.25, spread=0.0, curl=0.55):
    for s, sw, el, sg in (("L", swing_l, elbow_l, 1), ("R", swing_r, elbow_r, -1)):
        # hang arm from A-pose: rotate about forward axis, then swing about lateral axis (armature axes)
        q = Quaternion(Vector((1, 0, 0)), sw) @ Quaternion(Vector((0, 1, 0)), sg * (math.radians(52) - spread))
        p.r(f"upper_arm.{s}", world_rot(f"upper_arm.{s}", q))
        p.r(f"forearm.{s}", world_rot(f"forearm.{s}", Quaternion(Vector((1, 0, 0)), -el)))
        for f in ["index", "middle", "ring", "pinky"]:
            for i, k in ((1, 0.8), (2, 1.0), (3, 0.8)):
                p.r(f"f_{f}.0{i}.{s}", bend(None, curl * k))
        p.r(f"thumb.02.{s}", bend(None, curl * 0.4))

def spine(p, lean=0.0, twist=0.0, side=0.0, head=0.0, head_yaw=0.0):
    for n, k in (("spine.001", 0.35), ("spine.002", 0.35), ("spine.003", 0.3)):
        p.r(n, Quaternion(Vector((1, 0, 0)), lean * k) @ Quaternion(Vector((0, 1, 0)), twist * k) @ Quaternion(Vector((0, 0, 1)), side * k))
    p.r("spine.005", Quaternion(Vector((1, 0, 0)), head * 0.5) @ Quaternion(Vector((0, 1, 0)), head_yaw * 0.5))
    p.r("spine.006", Quaternion(Vector((1, 0, 0)), head * 0.5) @ Quaternion(Vector((0, 1, 0)), head_yaw * 0.5))

# ---------------------------------------------------------------- gait engine
class Gait:
    """Two-foot stance/swing planner. Ground speed v(t) [m/s] (character moves toward -Y).
    In the in-place clip the stance foot slides +Y at exactly v, so in world it is pinned."""
    def __init__(self, period, duty, lift, start_phase=0.0):
        self.T, self.duty, self.lift = period, duty, lift
        self.ph = start_phase
        self.y = {"L": 0.0, "R": 0.0}; self.state = {"L": "stance", "R": "stance"}
        self.sw0 = {"L": 0.0, "R": 0.0}; self.swt = {"L": 0.0, "R": 0.0}
        self.contacts = []
        self.last = {"L": (0.0, 0.0, 0.0, 0.0), "R": (0.0, 0.0, 0.0, 0.0)}
    def foot_phase(self, s): return (self.ph + (0.0 if s == "L" else 0.5)) % 1.0
    def step(self, dt, v, t, amp=1.0):
        prev = {s: self.foot_phase(s) for s in "LR"}
        self.ph += dt / self.T * amp if amp > 0 else 0
        out = {}
        for s in "LR":
            f = self.foot_phase(s)
            in_stance = f < self.duty
            if in_stance:
                if self.state[s] == "swing":
                    self.contacts.append((round(t, 4), s, "down"))
                self.state[s] = "stance"
                self.y[s] += v * dt
                ks = f / self.duty
                a = 0.55 * smooth((ks - 0.62) / 0.38) * min(1.0, abs(v) / 0.5)   # heel-off roll about the toe tip
                dy, dz = TOE_D.y, TOE_D.z
                ry, rz = dy * math.cos(a) - dz * math.sin(a), dy * math.sin(a) + dz * math.cos(a)
                out[s] = (self.y[s] + (dy - ry), (dz - rz), a, self.y[s])
                self.last[s] = out[s]
            else:
                if self.state[s] == "stance":
                    self.contacts.append((round(t, 4), s, "up"))
                    self.sw0[s] = self.last[s]
                self.state[s] = "swing"
                k = (f - self.duty) / (1 - self.duty)
                land = -v * self.T * self.duty * 0.5
                y0, z0, p0, _b = self.sw0[s]
                y = lerp(y0, land, smooth(k))
                self.y[s] = y
                z = lerp(z0, 0.0, smooth(k)) + self.lift * math.sin(math.pi * k) * min(1.0, abs(v) / 0.6 + 0.55)
                pitch = p0 * (1 - smooth(k / 0.4)) - 0.22 * math.sin(math.pi * min(1, max(0, (k - 0.4) / 0.6))) * min(1.0, abs(v) / 0.5)
                # keep the toe tip above the ground during swing
                tz = TOE_D.y * math.sin(pitch) + TOE_D.z * math.cos(pitch)
                z = max(z, -(ANKLE_H + tz) + 0.004)
                out[s] = (y, z, pitch * min(1, abs(v)), y)
        return out

CLIPS = {}
def clip(name, frames, loop, speed, kind, fn, events=()):
    CLIPS[name] = dict(frames=frames, loop=loop, speed=speed, kind=kind, fn=fn, events=list(events))

def locomotion(name, period, duty, lift, vfun, frames, loop, bob, lean, arm, elbow, kind="ground", run=False, climb=None):
    vmax = max(vfun(k / FPS) for k in range(frames + 1))
    def fn(i, st):
        t = i / FPS; dt = 1 / FPS
        if i == 0:
            st["g"] = Gait(period, duty, lift, 0.37 / (period * FPS))  # half-frame offset: no phase sample on a contact boundary
            # pre-roll a full cycle so the loop starts in steady state
            if loop:
                for k in range(int(period * FPS) * 2):
                    st["g"].step(dt, vfun(0), -1)
                st["g"].contacts.clear()
        g = st["g"]; v = vfun(t)
        feet = g.step(dt, v, t, amp=1.0 if v > 0.02 or not loop else 0)
        p = Pose(); ph = g.ph * 2 * math.pi
        vn = min(1.0, v / max(1e-6, vmax)); st.setdefault('v', []).append(round(v, 4))
        p.root = Vector((0.0, 0.0, -bob[0] * vn - bob[1] * vn * (0.5 + 0.5 * math.cos(2 * ph))))
        p.root.x = 0.018 * vn * math.sin(ph)
        for s in "LR":
            y, z, pitch, ybase = feet[s]
            if climb:
                step_h, step_d = climb
                z += -(ybase / step_d) * step_h
            p.foot[s] = Vector((FOOTX[s], ANKLE_REST[s].y + y, ANKLE_H + z))
            p.foot_pitch[s] = pitch
        # hip-drop: keep every foot target inside the real leg reach (no IK over-extension -> no foot lag/slide)
        for s_ in "LR":
            hip = Vector((FOOTX[s_], HIP_Y[s_], HIP_Z[s_] + p.root.z))
            d = p.foot[s_] - hip
            reach = 0.985 * LEG
            hz = (d.x ** 2 + d.y ** 2)
            if d.length > reach and hz < reach ** 2:
                p.root.z -= (math.sqrt(reach ** 2 - hz) - (-d.z)) * -1
        sw = arm * vn * math.sin(ph)
        arms_relaxed(p, swing_l=sw, swing_r=-sw, elbow_l=elbow + (0.15 * vn if run else 0), elbow_r=elbow + (0.15 * vn if run else 0), curl=0.8 if run else 0.5)
        spine(p, lean=lean * vn, twist=-0.10 * vn * math.sin(ph), head=-lean * vn * 0.6)
        st["contacts"] = g.contacts
        st.setdefault('stance', []).append({s_: g.state[s_] == 'stance' for s_ in 'LR'})
        return p
    clip(name, frames, loop, vmax, kind, fn)

WALK_V, RUN_V = 1.05, 3.1
CLIP_CLIMB = {"stairs_up": {"step_h": 0.19, "step_d": 0.30}, "stairs_down": {"step_h": -0.19, "step_d": 0.30}}
locomotion("walk", 1.04, 0.62, 0.09, lambda t: WALK_V, 25, True, (0.05, 0.022), 0.10, 0.42, 0.25)
locomotion("run", 16 / 24, 0.40, 0.20, lambda t: RUN_V, 16, True, (0.14, 0.04), 0.32, 0.85, 1.25, run=True)
locomotion("start", 1.04, 0.62, 0.09, lambda t: WALK_V * smooth(t / 0.55), 14, False, (0.035, 0.022), 0.10, 0.42, 0.25)
locomotion("stop", 1.04, 0.62, 0.09, lambda t: WALK_V * (1 - smooth(t / 0.6)), 40, False, (0.035, 0.022), 0.10, 0.42, 0.25)
locomotion("stairs_down", 26 / 24, 0.64, 0.16, lambda t: 0.56, 26, True, (0.05, 0.02), 0.04, 0.30, 0.30, climb=(-0.19, 0.30))
locomotion("stairs_up", 26 / 24, 0.64, 0.26, lambda t: 0.56, 26, True, (0.10, 0.03), 0.30, 0.30, 0.35, climb=(0.19, 0.30))

def idle(i, st):
    t = i / FPS; p = Pose(); b = math.sin(2 * math.pi * t / 2.0)
    p.root = Vector((0.004 * math.sin(2 * math.pi * t / 4.0), 0, -0.012 - 0.006 * b))
    arms_relaxed(p, 0.04 * b, -0.03 * b, 0.22 + 0.03 * b, 0.22 - 0.02 * b)
    spine(p, lean=0.02 + 0.012 * b, side=0.02 * math.sin(2 * math.pi * t / 4.0), head=0.03 * math.sin(2 * math.pi * t / 4.0), head_yaw=0.12 * math.sin(2 * math.pi * t / 8.0))
    return p
clip("idle", 48, True, 0.0, "ground", idle)

def turn(i, st):
    t = i / FPS; D = 0.8; k = smooth(t / D)
    p = Pose(); p.yaw = math.pi * k
    p.root = Vector((0, 0, -0.03 * math.sin(math.pi * min(1, t / D))))
    # feet step around in two steps: right lifts first, then left
    for s, t0 in (("R", 0.0), ("L", 0.32)):
        kk = smooth((t - t0) / 0.42)
        a = math.pi * kk
        base = Vector((FOOTX[s], ANKLE_REST[s].y, 0))
        rot = Matrix.Rotation(a, 3, "Z") @ base
        p.foot[s] = Vector((rot.x, rot.y, ANKLE_H + 0.07 * math.sin(math.pi * kk)))
        p.foot_yaw[s] = a
    arms_relaxed(p, 0.1 * math.sin(math.pi * k), -0.1 * math.sin(math.pi * k), 0.35, 0.35)
    spine(p, lean=0.05, twist=0.25 * math.sin(math.pi * k), head_yaw=0.35 * math.sin(math.pi * k))
    return p
clip("turn", 20, False, 0.0, "ground", turn, events=[(0.1, "foot_up_R"), (0.42, "foot_down_R"), (0.42, "foot_up_L"), (0.74, "foot_down_L")])

def jump_anticipation(i, st):
    t = i / FPS; k = smooth(t / 0.25); p = Pose()
    p.root = Vector((0, 0.03 * k, -0.20 * k))
    arms_relaxed(p, 0.9 * k, 0.9 * k, 0.5, 0.5, curl=0.7); spine(p, lean=0.45 * k, head=-0.25 * k)
    return p
def jump_takeoff(i, st):
    t = i / FPS; k = smooth(t / 0.18); p = Pose()
    p.root = Vector((0, 0.03 * (1 - k), -0.20 + 0.28 * k))
    for s in "LR":
        p.foot[s].z = ANKLE_H + max(0, 0.28 * k - 0.12); p.foot_pitch[s] = -0.6 * k
    arms_relaxed(p, 0.9 - 2.3 * k, 0.9 - 2.3 * k, 0.5 - 0.3 * k, 0.5 - 0.3 * k, curl=0.4); spine(p, lean=0.45 - 0.55 * k, head=-0.25 + 0.3 * k)
    return p
def jump_air(i, st):
    t = i / FPS; w = math.sin(2 * math.pi * t / 0.5); p = Pose()
    p.root = Vector((0, 0, 0.0))
    p.foot["L"] = Vector((FOOTX["L"], ANKLE_REST["L"].y - 0.12, ANKLE_H + 0.34 + 0.03 * w)); p.foot_pitch["L"] = 0.35
    p.foot["R"] = Vector((FOOTX["R"], ANKLE_REST["R"].y + 0.14, ANKLE_H + 0.22 - 0.03 * w)); p.foot_pitch["R"] = 0.6
    arms_relaxed(p, -1.2 + 0.25 * w, -0.6 - 0.25 * w, 0.45, 0.6, spread=0.35, curl=0.4); spine(p, lean=-0.05, head=0.05)
    return p
def jump_land(i, st):
    t = i / FPS; a = smooth(t / 0.1); b = smooth((t - 0.12) / 0.25); p = Pose()
    p.root = Vector((0, 0.02 * a * (1 - b), -0.26 * a * (1 - b) - 0.012))
    arms_relaxed(p, -0.6 * (1 - a) + 0.5 * a * (1 - b), -0.6 * (1 - a) + 0.5 * a * (1 - b), 0.6, 0.6, spread=0.3 * (1 - b), curl=0.6)
    spine(p, lean=0.4 * a * (1 - b) + 0.02, head=-0.2 * a * (1 - b))
    return p
clip("jump_anticipation", 6, False, 0.0, "ground", jump_anticipation)
clip("jump_takeoff", 5, False, 0.0, "ground", jump_takeoff, events=[(0.17, "takeoff")])
clip("jump_air", 12, True, 0.0, "air", jump_air)
clip("jump_land", 9, False, 0.0, "ground", jump_land, events=[(0.0, "land_impact")])

def interact(i, st):
    t = i / FPS; k = smooth(t / 0.35) * (1 - smooth((t - 0.7) / 0.3)); press = math.sin(math.pi * smooth((t - 0.35) / 0.3)) if 0.35 < t < 0.65 else 0
    p = Pose(); p.root = Vector((0, -0.02 * k, -0.02 * k))
    arms_relaxed(p, 0.03, -1.25 * k - 0.15 * press, 0.25, 0.35 * (1 - k) + 0.12 + 0.1 * press, curl=0.5)
    p.r("f_index.01.R", bend(None, -0.5 * k)); p.r("f_index.02.R", bend(None, -0.5 * k))
    spine(p, lean=0.12 * k, twist=-0.15 * k, head=0.15 * k)
    return p
clip("interact", 24, False, 0.0, "ground", interact, events=[(0.5, "interact_contact")])

def repair(i, st):
    t = i / FPS; w = math.sin(2 * math.pi * t / 0.6); hit = max(0, w) ** 3
    p = Pose(); p.root = Vector((0, 0.05, -0.36))
    p.foot["L"] = Vector((FOOTX["L"] + 0.02, ANKLE_REST["L"].y - 0.20, ANKLE_H)); p.foot["R"] = Vector((FOOTX["R"] - 0.02, ANKLE_REST["R"].y + 0.22, ANKLE_H + 0.02)); p.foot_pitch["R"] = -0.7
    arms_relaxed(p, -0.85, -1.0 - 0.35 * w, 0.9, 0.7 + 0.45 * hit, curl=0.75)
    spine(p, lean=0.55, twist=-0.08 * w, head=0.25)
    return p
clip("repair", 29, True, 0.0, "ground", repair, events=[(0.15, "tool_contact"), (0.45, "tool_contact")])

def hit(i, st):
    t = i / FPS; a = smooth(t / 0.08) * (1 - smooth((t - 0.15) / 0.3)); p = Pose()
    p.root = Vector((0, 0.06 * a, -0.04 * a))
    p.foot["R"] = Vector((FOOTX["R"], ANKLE_REST["R"].y + 0.15 * smooth(t / 0.2), ANKLE_H + 0.05 * math.sin(math.pi * min(1, t / 0.2))))
    arms_relaxed(p, -0.4 * a, -0.5 * a, 0.5 + 0.4 * a, 0.5 + 0.4 * a, spread=0.3 * a)
    spine(p, lean=-0.35 * a, side=0.12 * a, head=-0.45 * a)
    p.visor = 1 - 0.6 * a
    return p
clip("hit", 10, False, 0.0, "ground", hit, events=[(0.0, "damage_received")])

def attack(i, st):
    t = i / FPS; wind = smooth(t / 0.18) * (1 - smooth((t - 0.18) / 0.08)); strike = smooth((t - 0.18) / 0.08) * (1 - smooth((t - 0.38) / 0.22))
    p = Pose(); p.root = Vector((0, -0.10 * strike + 0.03 * wind, -0.08 * (wind + strike)))
    p.foot["L"] = Vector((FOOTX["L"], ANKLE_REST["L"].y - 0.25 * smooth((t - 0.12) / 0.14), ANKLE_H + 0.05 * math.sin(math.pi * min(1, max(0, (t - 0.12) / 0.14)))))
    arms_relaxed(p, -0.5 * strike + 0.2 * wind, 0.6 * wind - 1.55 * strike, 1.0, 1.4 * wind + 0.1 * strike, curl=1.0)
    spine(p, lean=0.25 * strike, twist=0.35 * wind - 0.45 * strike, head=-0.1 * strike)
    return p
clip("attack", 15, False, 0.0, "ground", attack, events=[(0.26, "strike_contact")])

def shutdown(i, st):
    t = i / FPS; a = smooth(t / 0.6); b = smooth((t - 0.5) / 0.6); p = Pose()
    p.root = Vector((0, 0.10 * b, -0.48 * b - 0.05 * a))
    bl = smooth((t - 0.35) / 0.3); br = smooth((t - 0.55) / 0.35)
    p.foot["L"] = Vector((FOOTX["L"] + 0.03 * bl, ANKLE_REST["L"].y - 0.12 * bl, ANKLE_H + 0.10 * math.sin(math.pi * bl)))
    p.foot["R"] = Vector((FOOTX["R"] - 0.03 * br, ANKLE_REST["R"].y + 0.32 * br, ANKLE_H + 0.04 * br + 0.12 * math.sin(math.pi * br))); p.foot_pitch["R"] = -1.1 * br
    arms_relaxed(p, 0.2 * b, 0.25 * b, 0.25 + 0.3 * b, 0.25 + 0.35 * b, spread=-0.15 * b, curl=0.25)
    spine(p, lean=0.25 * a + 0.35 * b, side=0.1 * b, head=0.7 * b)
    p.visor = 1 - smooth((t - 0.2) / 0.9)
    return p
clip("shutdown", 34, False, 0.0, "ground", shutdown, events=[(0.95, "knee_contact"), (1.3, "power_off")])
def recovery(i, st):
    q = shutdown(33 - min(33, int(i * 33 / 33)), st)  # reversed shutdown timeline
    t = i / FPS
    q.visor = smooth(t / 0.4) * (0.7 + 0.3 * math.sin(t * 40) ** 2 * (1 - smooth((t - 0.5) / 0.5)))
    return q
clip("recovery", 34, False, 0.0, "ground", recovery, events=[(0.05, "power_on"), (1.3, "stand")])

# ---------------------------------------------------------------- apply + bake
def apply_pose(p):
    for pb in P:
        pb.rotation_quaternion = p.rot.get(pb.name, Quaternion())
        pb.location = (0, 0, 0)
    # root (spine bone) translation & yaw
    rs = R["spine"].to_3x3()
    P["spine"].location = rs.inverted() @ p.root
    P["spine"].rotation_quaternion = world_rot("spine", Quaternion(Vector((0, 0, 1)), p.yaw)) @ p.rot.get("spine", Quaternion())
    rotz = Matrix.Rotation(p.yaw, 3, "Z")
    for s in "LR":
        TGT[s].location = p.foot[s]
        rq = Quaternion(TGT[s]["rest_q"])
        TGT[s].rotation_quaternion = Quaternion(Vector((0, 0, 1)), p.foot_yaw[s]) @ Quaternion(Vector((1, 0, 0)), p.foot_pitch[s]) @ rq
        kneefwd = Matrix.Rotation(p.foot_yaw[s] if p.foot_yaw[s] else p.yaw, 3, "Z") @ Vector((0, -1.0, 0))
        POLE[s].location = Vector((p.foot[s].x, p.foot[s].y, 0.55)) + kneefwd

report = {}
acts = {}
for name, c in CLIPS.items():
    act = bpy.data.actions.new(f"A017_{name}")
    rig.animation_data_create(); rig.animation_data.action = act
    st = {}
    poses = []
    for i in range(c["frames"]):
        p = c["fn"](i, st); poses.append(p)
        sc.frame_set(i + 1)
        apply_pose(p)
        for o in (TGT["L"], TGT["R"], POLE["L"], POLE["R"]):
            o.keyframe_insert("location", frame=i + 1)
        for s in "LR": TGT[s].keyframe_insert("rotation_quaternion", frame=i + 1)
        for pb in P:
            pb.keyframe_insert("rotation_quaternion", frame=i + 1); pb.keyframe_insert("location", frame=i + 1)
    seam = 0.0
    if c["loop"]:  # exact loop seam: pose one frame past the end must equal frame 0
        nxt = c["fn"](c["frames"], st)
        seam = max(max((nxt.foot[s] - poses[0].foot[s]).length for s in "LR"), (nxt.root - poses[0].root).length,
                   max(abs(nxt.foot_pitch[s] - poses[0].foot_pitch[s]) * 0.15 for s in "LR"))
        print("SEAM", name, [tuple(round(x, 3) for x in (nxt.foot[s] - poses[0].foot[s])) for s in "LR"], round((nxt.root - poses[0].root).length, 4))
    # bake IK -> visual pose keys (manual, exact): visual pose matrices -> local basis per bone
    vis = []
    for i in range(c["frames"]):
        sc.frame_set(i + 1); bpy.context.view_layer.update()
        vis.append({pb.name: pb.matrix.copy() for pb in P})
    for i, frame in enumerate(vis):
        for pb in P:
            b = pb.bone
            if b.parent:
                rest_rel = b.parent.matrix_local.inverted() @ b.matrix_local
                basis = rest_rel.inverted() @ frame[b.parent.name].inverted() @ frame[pb.name]
            else:
                basis = b.matrix_local.inverted() @ frame[pb.name]
            loc, rot, _ = basis.decompose()
            pb.location = loc; pb.rotation_quaternion = rot
            pb.keyframe_insert("rotation_quaternion", frame=i + 1); pb.keyframe_insert("location", frame=i + 1)
    st["_baked"] = vis
    # measure contacts on the baked pose: toe and heel world positions
    track = []
    for i in range(c["frames"]):
        sc.frame_set(i + 1); bpy.context.view_layer.update()
        fr = {}
        for s in "LR":
            heel = rig.matrix_world @ P[f"foot.{s}"].head; toe = rig.matrix_world @ P[f"toe.{s}"].tail
            fr[s] = [round(v, 4) for v in (*heel, *toe)]
        track.append(fr)
    report[name] = {"frames": c["frames"], "fps": FPS, "loop": c["loop"], "speed_mps": c["speed"], "kind": c["kind"],
                    "events": [{"t": e[0], "name": e[1]} for e in c["events"]] + [{"t": x[0], "name": f"foot_{x[2]}_{x[1]}"} for x in st.get("contacts", []) if x[0] >= 0],
                    "visor": [round(p.visor, 3) for p in poses], "speed_curve": st.get("v"), "stance": (st.get("stance") or [])[:c["frames"]] or None, "loop_seam_m": round(seam, 4), "climb": CLIP_CLIMB.get(name), "feet": track}
    act.use_fake_user = True
    # clear target animation for the next clip
    for o in (TGT["L"], TGT["R"], POLE["L"], POLE["R"]):
        o.animation_data_clear()
    acts[name] = act
    print("CLIP", name, c["frames"])

# remove IK helpers' influence permanently (pose actions are baked)
for s in "LR":
    for c in list(P[f"shin.{s}"].constraints): P[f"shin.{s}"].constraints.remove(c)
    for c in list(P[f"foot.{s}"].constraints): P[f"foot.{s}"].constraints.remove(c)
for name, act in acts.items():
    rig.animation_data.action = act
    track = []
    for i in range(CLIPS[name]["frames"]):
        sc.frame_set(i + 1); bpy.context.view_layer.update()
        fr = {}
        for s in "LR":
            heel = rig.matrix_world @ P[f"foot.{s}"].head; toe = rig.matrix_world @ P[f"toe.{s}"].tail
            fr[s] = [round(v, 4) for v in (*heel, *toe)]
        track.append(fr)
    report[name]["feet"] = track
bpy.ops.object.mode_set(mode="OBJECT")
for s in "LR":
    bpy.data.objects.remove(TGT[s]); bpy.data.objects.remove(POLE[s])
# NLA tracks (one per clip) so the glTF exporter writes every clip as its own animation
rig.animation_data.action = None
for name, act in acts.items():
    tr = rig.animation_data.nla_tracks.new(); tr.name = name
    tr.strips.new(name, 1, act); tr.mute = True
bpy.ops.wm.save_as_mainfile(filepath=PIPE_OUT + "/a017_anim.blend")
json.dump(report, open(PIPE_OUT + "/clips.json", "w"))
print("DONE", list(report))

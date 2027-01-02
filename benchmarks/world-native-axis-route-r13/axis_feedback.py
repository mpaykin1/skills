"""Choose real directional input from observed world-facing camera yaw.
This function never writes the player's position or invents input state.
"""
import math
def key_for(yaw,x,z):
    if not all(math.isfinite(v) for v in (yaw,x,z)) or abs(math.hypot(x,z)-1)>1e-9:
        raise ValueError("unit axis direction required")
    dirs={'w':(math.sin(yaw),math.cos(yaw)), 's':(-math.sin(yaw),-math.cos(yaw)), 'd':(math.cos(yaw),-math.sin(yaw)), 'a':(-math.cos(yaw),math.sin(yaw))}
    k=max(dirs,key=lambda q:dirs[q][0]*x+dirs[q][1]*z)
    if dirs[k][0]*x+dirs[k][1]*z<=.85:raise ValueError("camera too oblique: turn with real input first")
    return k

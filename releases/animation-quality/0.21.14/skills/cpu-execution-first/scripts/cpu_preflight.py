"""Real CPU capability checks; presence is not evidence of stage execution."""
import importlib, shutil, json, subprocess, sys, os

def probe():
    out={}
    for name in ('numpy','scipy','cv2','PIL','OpenImageIO','PyOpenColorIO','OpenEXR','bpy','MaterialX','openvdb','freemocap'):
        try:
            m=importlib.import_module(name);out[name]={'imported':True,'version':str(getattr(m,'__version__','unknown'))}
        except Exception as e:out[name]={'imported':False,'reason':type(e).__name__}
    for name in ('blender','cli-anything-blender','oidnDenoise','oslc','gltfpack','ffmpeg','chromium','glslangValidator','vulkaninfo'):
        p=shutil.which(name);out[name]={'path':p,'present':bool(p)}
    if out['cv2']['imported']:
        import cv2
        out['opencv_openexr_build']=[x.strip() for x in cv2.getBuildInformation().splitlines() if 'OpenEXR:' in x]
    return out
if __name__=='__main__':print(json.dumps(probe(),ensure_ascii=False,indent=2))

#!/usr/bin/env python3
"""Apply the lossless frame placement cache to a copy of the owner’s S09 scene.
Usage: python3 apply-camera-cache.py INPUT.html OUTPUT.html
Stops if the target code changed; never edits the original in place.
"""
import sys
from pathlib import Path
if len(sys.argv) != 3: raise SystemExit(__doc__)
src, out = map(Path, sys.argv[1:])
if src.resolve()==out.resolve(): raise SystemExit("input and output must differ")
text = src.read_bytes().decode("utf-8")
old_pose = """ pose(x,y,z,size,parallax=1){const a=c.width/Math.min(c.width,c.height),b=c.height/Math.min(c.width,c.height),d=z*zoom;const px=x+yaw*.10*parallax+Math.sin(t*.19)*.035*parallax,py=y-pitch*.09*parallax+Math.sin(t*.14+.8)*.022*parallax;return [px*d*a/2.15,py*d*b/2.15,50-d,size]},
"""
old_set = """ const set=(u,x,y,z,k,rx,ry,rz,par)=>{gl.uniform4fv(u.placement,this.pose(x,y,z,k,par));gl.uniform3f(u.attitude,rx,ry+yaw*.13,rz+pitch*.05)};"""
new_set = """ // Atlas × Lithium: camera factors are constant for this draw; no per-placement array.
 const w=c.width,h=c.height,short=Math.min(w,h),ax=w/short,ay=h/short,sx=Math.sin(t*.19)*.035,sy=Math.sin(t*.14+.8)*.022;
 const set=(u,x,y,z,k,rx,ry,rz,par=1)=>{const d=z*zoom,px=x+yaw*.10*par+sx*par,py=y-pitch*.09*par+sy*par;gl.uniform4f(u.placement,px*d*ax/2.15,py*d*ay/2.15,50-d,k);gl.uniform3f(u.attitude,rx,ry+yaw*.13,rz+pitch*.05)};"""
if text.count(old_pose)!=1 or text.count(old_set)!=1 or text.count(".pose(")!=1: raise SystemExit("source diverged: inspect placement code before applying")
out.write_bytes(text.replace(old_pose,"").replace(old_set,new_set).encode('utf-8'))

#!/usr/bin/env python3
"""A restricted Godot 4 canvas screen-fragment adapter to WebGL2 GLSL ES.
No vertex/light stage, screen mipmap semantics, or scene material emulation.
"""
import argparse,json,re
from pathlib import Path

def convert(src):
 clean=re.sub(r'//[^\n]*|/\*[\s\S]*?\*/','',src)
 if not re.search(r'\bshader_type\s+canvas_item\s*;',clean):raise ValueError('canvas_item only')
 if re.search(r'\b(vertex|light|render_mode|varying|discard|SCREEN_PIXEL_SIZE|TEXTURE|FRAGCOORD|VERTEX|NORMAL|COLOR\s*=)\b|#',clean):raise ValueError('unsupported shader feature')
 clean=re.sub(r'\bshader_type\s+canvas_item\s*;','',clean)
 uniforms={};screen=None
 def uniform(m):
  nonlocal screen
  typ,name,hint,default=m.groups()
  if name in uniforms or name in ('vUv','fragColor','uTime'):raise ValueError('uniform collision')
  if hint:
   hint=hint.strip()
   if hint in ('hint_screen_texture','hint_screen_texture, filter_linear_mipmap') and typ=='sampler2D' and screen is None: screen=name
   elif hint!='source_color' or typ!='vec4':raise ValueError('unsupported uniform hint '+hint)
  if typ=='sampler2D' and name!=screen:raise ValueError('additional textures require manual adaptation')
  if default and not re.fullmatch(r'[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?',default.strip()):raise ValueError('unsupported uniform default')
  if default and typ!='float':raise ValueError('only float literal defaults supported')
  uniforms[name]={'type':typ,'default':float(default) if default else None}
  return f'uniform {typ} {name};'
 clean=re.sub(r'uniform\s+(float|vec4|sampler2D)\s+(\w+)\s*(?::\s*([^=;]+))?\s*(?:=\s*([^;]+))?;',uniform,clean)
 if not screen or len(re.findall(r'\bvoid\s+fragment\s*\(\s*\)',clean))!=1:raise ValueError('one screen fragment required')
 # Explicit LOD 0 only; Godot screen mip chains are not equivalent to WebGL generic mip maps.
 calls=re.findall(r'textureLod\s*\([^;]+',clean)
 if any(not re.search(r',\s*0(?:\.0)?\s*\)',x) for x in calls):raise ValueError('nonzero or dynamic mip level unsupported')
 clean=re.sub(r'\bvoid\s+fragment\s*\(\s*\)\s*\{','void main() { fragColor = vec4(0.0,0.0,0.0,1.0);',clean)
 clean=re.sub(r'\b(SCREEN_UV|UV)\b','vUv',clean)
 clean=re.sub(r'\bTIME\b','uTime',clean)
 clean=re.sub(r'\bCOLOR\b','fragColor',clean)
 return '#version 300 es\nprecision highp float;\nin vec2 vUv;\nout vec4 fragColor;\nuniform float uTime;\n'+clean,uniforms,screen
def main():
 p=argparse.ArgumentParser();p.add_argument('source',type=Path);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 shader,u,s=convert(a.source.read_text());a.out.mkdir(parents=True)
 (a.out/'effect.frag').write_text(shader)
 (a.out/'uniforms.json').write_text(json.dumps({'screen_sampler':s,'uniforms':u,'time':'uTime','uv':'vUv','source_texture_orientation':'caller must supply Godot top-left UV orientation','parity':'unverified'},indent=2))
if __name__=='__main__':main()

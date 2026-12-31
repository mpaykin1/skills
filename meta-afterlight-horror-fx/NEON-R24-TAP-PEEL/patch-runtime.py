from pathlib import Path
s=Path('runtime-min.js').read_text();original=s;changes=[]
def ch(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b);changes.append((a,b))
ch('facadeReliefEnabled,facadeReliefDebug,facadeReceiver;','facadeReliefEnabled,facadeReliefDebug,facadeReceiver,facadePeelEnabled,facadePeelDebug;')
ch('inout float rough,inout float metal){\n float fade=facadeWeight','inout float rough,inout float metal,inout float peelSupport){\n float fade=facadeWeight')
ch('vec3 chip=facadeSample(atlas,q*vec2(.72,.68)+vec2(.41,.12),3.);','vec2 chipQ=q*vec2(.72,.68)+vec2(.41,.12);\n vec4 chip=texture(atlas,vec2((2.+fract(chipQ.x)*124.)/128.,(3.*128.+2.+fract(chipQ.y)*124.)/512.));')
ch('n=normalize(n+T*grad.x+B*grad.y);\n}\n\nvoid main()', '''n=normalize(n+T*grad.x+B*grad.y);
 if(facadePeelEnabled>.5){
   float alpha=chip.a;
   float rim=smoothstep(.24,.36,alpha)*(1.-smoothstep(.42,.50,alpha))*w.w;
   float notch=smoothstep(.48,.56,alpha)*(1.-smoothstep(.60,.66,alpha))*w.w;
   float core=smoothstep(.53,.64,alpha)*w.w;
   float stratum=.65+.35*clamp(rust.b*.6+moss.b*.4,0.,1.);
   rim*=stratum;notch*=stratum;core*=stratum;
   peelSupport=max(max(rim,notch),core);
   if(peelSupport>0.){
     base=mix(base,base*.45+vec3(.16,.13,.09),rim*.9);
     base=mix(base,base*.32+vec3(.025,.020,.017),notch*.8);
     base=mix(base,base*.45+vec3(.11,.085,.065),core*.75);
     rough=mix(rough,.94,max(rim,core)*.6);
     vec2 chipGrad=(chip.rg-.5)*2.;
     n=normalize(n+(T*chipGrad.x+B*chipGrad.y)*notch*.4);
   }
 }
}

void main()''')
ch('if(facadeReceiver>.5&&facadeReliefEnabled>.5){','float peelSupport=0.;\n if(facadeReceiver>.5&&facadeReliefEnabled>.5){')
ch('applyFacadeRelief(facadeReliefTex,P,normalize(N),length(eye-P),paint,n,base,rough,metal);\n }vec3 moon=', 'applyFacadeRelief(facadeReliefTex,P,normalize(N),length(eye-P),paint,n,base,rough,metal,peelSupport);\n }\n if(facadePeelDebug>.5&&peelSupport>0.){outColor=vec4(251./255.,3./255.,247./255.,1.);emission=vec4(0.);return;}vec3 moon=')
ch('let a0=!0,u0=!1;','let a0=!0,u0=!1,peelOn=!0,peelDebug=!1;')
start=s.index('let O=0;a.texImage2D(a.TEXTURE_2D,0,a.RGB8,128,512')
end=s.index('a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.LINEAR_MIPMAP_LINEAR)',start)
oldUpload=s[start:end]
newUpload='''let O=0,peelOffset=0;for(let level=0;level<4;level++){let w=128>>level,h=w*4,plane=w*h,band=w*w,rgb=window.__facadeRaw.subarray(O,O+plane*3),alpha=window.__facadePeelRaw.subarray(peelOffset,peelOffset+band),rgba=new Uint8Array(plane*4);for(let k=0;k<plane;k++){rgba[k*4]=rgb[k*3];rgba[k*4+1]=rgb[k*3+1];rgba[k*4+2]=rgb[k*3+2];rgba[k*4+3]=k>=3*band?alpha[k-3*band]:0;}a.texImage2D(a.TEXTURE_2D,level,a.RGBA8,w,h,0,a.RGBA,a.UNSIGNED_BYTE,rgba);O+=plane*3;peelOffset+=band;}if(O!==261120||peelOffset!==21760)throw Error("facade peel atlas length");'''
s=s[:start]+newUpload+s[end:];changes.append((oldUpload,newUpload))
ch('"facadeReliefDebug","facadeReceiver","neonGIAtlas"','"facadeReliefDebug","facadeReceiver","facadePeelEnabled","facadePeelDebug","neonGIAtlas"')
ch('a.uniform1f(z.facadeReliefDebug,u0?1:0),','a.uniform1f(z.facadeReliefDebug,u0?1:0),a.uniform1f(z.facadePeelEnabled,peelOn?1:0),a.uniform1f(z.facadePeelDebug,peelDebug?1:0),')
ch('setFacadeRelief:p=>a0=!!p,','setFacadePeel:p=>peelOn=!!p,setFacadePeelDebug:p=>peelDebug=!!p,setFacadeRelief:p=>a0=!!p,')
back=s
for a,b in reversed(changes):
 assert back.count(b)==1,(b[:60],back.count(b));back=back.replace(b,a)
assert back==original
Path('runtime-R24.js').write_text(s)
import json,hashlib
Path('peel-inverse-receipt.json').write_text(json.dumps({'patchCount':len(changes),'inverseExact':True,'inputSHA':hashlib.sha256(original.encode()).hexdigest(),'outputSHA':hashlib.sha256(s.encode()).hexdigest()},indent=2))

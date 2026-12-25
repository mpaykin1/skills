"""One bounded Atlas Lithium improvement: use exact R8 on actual WebGL2, RGBA fallback."""
from pathlib import Path
import hashlib
old="const contactRGBA=new Uint8Array(barkMaskBytes.length*4);for(let i=0;i<barkMaskBytes.length;i++){contactRGBA[i*4]=contactRGBA[i*4+1]=contactRGBA[i*4+2]=barkMaskBytes[i];contactRGBA[i*4+3]=255;}const contactTex=new T.DataTexture(contactRGBA,288,324,T.RGBAFormat);"
new="const contactR8=!!renderer.capabilities.isWebGL2&&T.RedFormat!==undefined;let contactData=barkMaskBytes;if(!contactR8){contactData=new Uint8Array(barkMaskBytes.length*4);for(let i=0;i<barkMaskBytes.length;i++){contactData[i*4]=contactData[i*4+1]=contactData[i*4+2]=barkMaskBytes[i];contactData[i*4+3]=255;}}const contactTex=new T.DataTexture(contactData,288,324,contactR8?T.RedFormat:T.RGBAFormat);"
for suffix in ['','-Mobile']:
 p=Path('Violet-Titan-Bark-N'+suffix+'.html');s=p.read_text();assert s.count(old)==1;s=s.replace(old,new);s=s.replace('D.barkControl=v=>','D.contactStats.actualFormat=contactR8?"R8":"RGBA8";D.contactStats.texelBytes=contactData.byteLength;D.barkControl=v=>')
 out=Path('Violet-Titan-Bark-N-R8'+suffix+'.html');out.write_text(s);print(out,len(s.encode()),hashlib.sha256(s.encode()).hexdigest())

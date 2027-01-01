import crypto from 'node:crypto';
export const originalCoreSHA='c633a01439bde04d57f4977c15669c302e8963873a5a5fa7ebcb2bc8b167d693';
export function extendTemporalCore(core,fragment){
 const sha=crypto.createHash('sha256').update(core).digest('hex');if(sha!==originalCoreSHA)throw Error('incompatible TemporalEngine source');
 const anchor='  #forward(z,input){';if(core.split(anchor).length!==2)throw Error('source anchor mismatch');
 const out=core.replace(anchor,fragment+anchor);if(out.replace(fragment+anchor,anchor)!==core)throw Error('inverse mismatch');return out;
}

/* Gallery-local borrowed diffuse fill: actual existing hemisphere; no emitted material, no extra light or draw. */
(function(g){'use strict';
function apply(scene,legacy=false){
 const lights=scene.children.filter(o=>o.isHemisphereLight);if(lights.length!==1)throw Error('one source gallery hemisphere required');
 const l=lights[0],original={intensity:l.intensity,ground:l.groundColor.clone()},target={intensity:original.intensity*1.66,ground:0x6d695b};
 function set(mode){if(!['legacy','mapped'].includes(mode))throw Error('gallery light mode');if(mode==='legacy'){l.intensity=original.intensity;l.groundColor.copy(original.ground)}else{l.intensity=target.intensity;l.groundColor.setHex(target.ground)}}
 set(legacy?'legacy':'mapped');
 return {kind:'galleryFill',set,stats:{originalIntensity:original.intensity,intensity:target.intensity,originalGround:original.ground.getHex(),ground:target.ground,extraLights:0,extraDraws:0},dispose(){set('legacy')}};
}
g.META_GALLERY_FILL_R1={apply};
})(globalThis);

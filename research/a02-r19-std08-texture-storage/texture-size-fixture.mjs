import * as T from 'three';
const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:false});
document.body.append(renderer.domElement);renderer.setSize(32,32,false);renderer.outputColorSpace=T.LinearSRGBColorSpace;const gl=renderer.getContext();
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);camera.position.z=2;
const fill=(n,r,g,b)=>new Uint8Array(n*n*4).map((_,i)=>[r,g,b,255][i%4]);
const img=(n,r,g,b)=>({data:fill(n,r,g,b),width:n,height:n});
const texture=new T.DataTexture(fill(2,255,0,0),2,2,T.RGBAFormat);texture.needsUpdate=true;
const mat=new T.MeshBasicMaterial({map:texture,toneMapped:false}),mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);scene.add(mesh);
function draw(){renderer.render(scene,camera);let e=gl.getError(),pixel=new Uint8Array(4);gl.readPixels(16,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);return{error:e,pixel:[...pixel],identity:mat.map===texture,dimensions:[texture.image.width,texture.image.height]}}
const initial=draw();texture.image=img(4,0,255,0);texture.needsUpdate=true;const bad=draw();
texture.dispose();texture.image=img(4,0,255,0);texture.needsUpdate=true;const good=draw();
texture.image=img(4,0,0,255);texture.needsUpdate=true;const same=draw();
window.receipt={version:T.REVISION,initial,bad,good,same,pass:initial.error===0&&bad.error===gl.INVALID_VALUE&&good.error===0&&same.error===0&&good.pixel[1]===255&&good.pixel[0]===0&&same.pixel[2]===255&&[initial,bad,good,same].every(x=>x.identity)};

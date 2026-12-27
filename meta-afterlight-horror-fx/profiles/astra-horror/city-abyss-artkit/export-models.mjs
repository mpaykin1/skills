import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {createRequire} from 'node:module';import fs from 'node:fs';import vm from 'node:vm';
const req=createRequire(import.meta.url);const {createCanvas,Canvas,Image,ImageData}=req('@napi-rs/canvas');
globalThis.THREE=THREE;globalThis.document={createElement:(tag)=>createCanvas(1,1)};globalThis.ImageData=ImageData;globalThis.HTMLCanvasElement=Canvas;globalThis.HTMLImageElement=Image;
globalThis.FileReader=class{readAsArrayBuffer(b){b.arrayBuffer().then(buf=>{this.result=buf;this.onloadend?.()})}readAsDataURL(b){b.arrayBuffer().then(buf=>{this.result='data:'+b.type+';base64,'+Buffer.from(buf).toString('base64');this.onloadend?.()})}};
vm.runInThisContext(fs.readFileSync('art-kit.js','utf8'));
const m=METAWorldKit.library();fs.mkdirSync('textures',{recursive:true});
for(const [name,material] of Object.entries(m))if(material.map)fs.writeFileSync('textures/'+name+'.png',material.map.image.toBuffer('image/png'));
for(const kind of ['city','abyss']){const scene=new THREE.Scene();const w=METAWorldKit[kind](scene,m,17);w.update(1);w.update(2);let meshes=0,verts=0;scene.traverse(o=>{if(o.isMesh){meshes++;verts+=o.geometry.attributes.position.count;for(const a of o.geometry.attributes.position.array)if(!Number.isFinite(a))throw Error('Nonfinite vertex')}});console.log(kind,meshes,verts);}
Canvas.prototype.toBlob=function(cb,mime='image/png'){cb(new Blob([this.toBuffer(mime==='image/jpeg'?'image/jpeg':'image/png')],{type:mime}))};
for(const material of Object.values(m))if(material.map){const img=material.map.image;material.map.image={data:img.getContext("2d").getImageData(0,0,img.width,img.height).data,width:img.width,height:img.height};}
fs.mkdirSync('models',{recursive:true});
for(const [name,fn] of Object.entries({arch:(g)=>METAWorldKit.arch(g,m,{seed:17,span:4.2}),tram:(g)=>METAWorldKit.railcar(g,m,{seed:17,length:8.6,windows:5}),kiosk:(g)=>METAWorldKit.kiosk(g,m,0,0),clock:(g)=>METAWorldKit.clock(g,m,0,0,0),viewport:(g)=>METAWorldKit.pressureRing(g,m,0,0,0,2.04),hatch:(g)=>METAWorldKit.pressureDoor(g,m,0,0,0,1.35),creature:(g)=>METAWorldKit.creature(g,m,22).root})){
 const p=new THREE.Group();const obj=fn(p);p.traverse(o=>{if(o.isLight)o.visible=false;});const exp=new GLTFExporter();let out=await exp.parseAsync(p,{binary:true,onlyVisible:true,maxTextureSize:512});fs.writeFileSync('models/'+name+'.glb',Buffer.from(out));console.log('GLB',name,out.byteLength);
}

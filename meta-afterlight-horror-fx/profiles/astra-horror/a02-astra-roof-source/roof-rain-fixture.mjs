import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installRoofFabric} from './roof-fabric.mjs';
import {createRoofRain} from './roof-rain.mjs';
import {rng} from './surface-forge.mjs';
import fs from 'node:fs';
const scene=new T.Scene(),root=new T.Group();scene.add(root);scene.fog=new T.FogExp2(0x304451,.012);const m=()=>new T.MeshStandardMaterial({vertexColors:true}),art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()};const ctx={addProp(){},colliders:[],motionObjects:[],rng,box(){throw Error('unexpected box')},V:(x,y,z)=>new T.Vector3(x,y,z)};
buildCityArchitecture(T,root,scene,art,materials,ctx);root.updateMatrixWorld(true);const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:24,inheritWorldWeather:false,wet:true});const water={position:{y:.225}};
function run(label){let controller=createRoofRain(T,root,scene,{water,lights:[]}),first=controller.probe(),phases=[];for(let t of [0,.43,1.15,2.3]){controller.setNegative(false);controller.update(t);const on=controller.probe();controller.setNegative(true);controller.update(t);let neg=controller.probe();controller.setNegative(false);controller.update(t);let back=controller.probe();phases.push({t,leak:on.leakage,negative:neg.leakage,restored:back.leakage,active:on.active,drips:on.dripActive,contacts:on.contactsActive})}controller.dispose();return {label,counts:Object.fromEntries(['count','triangles','roofTriangles','glassTriangles','blocked','glassIntercept','openWater','otherSolid','glassEdges','drips','narrowAudit','canopyFootprint','temporaryTriangleIndexReleased'].map(k=>[k,first[k]])),phases};}
const old=run('archival roof only control');const r=installRoofFabric(T,root,{legacy,addProp(){},enabled:true});const next=run('archival roof + new source, no scene props');
const receipt={scope:'Actual deterministic original architecture source and same wind/rain seed, no renderer, tram/clock/kiosk/water-mesh excluded. Complete game light and weather decision remains with matched native captures.',old,next,newPhysicalGlass:r.glazings.length};
fs.writeFileSync('roof-rain-fixture.json',JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
if(next.counts.narrowAudit.mismatches||!next.counts.temporaryTriangleIndexReleased||next.counts.glassTriangles<=old.counts.glassTriangles||next.counts.blocked<=old.counts.blocked||next.phases.some(x=>x.leak||x.restored||!x.negative))throw Error('fixture physical rain regression');

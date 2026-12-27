import * as T from "../abyss-recovery/triage/deps/node_modules/three/build/three.module.js";
import {createRoofRain} from "./roof-rain.mjs";
const scene=new T.Scene();scene.fog=new T.FogExp2(0x263745,.013);const root=new T.Group();scene.add(root);
const roof=new T.Group();roof.name='riveted steel roof truss fixture';root.add(roof);
const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute([-2,9,-3,2,10,-3,2,10,3,-2,9,3],3));geom.setIndex([0,1,2,0,2,3]);geom.computeVertexNormals();const pane=new T.Mesh(geom,new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide}));pane.name='surviving roof glass';roof.add(pane);
const beam=new T.Mesh(new T.BoxGeometry(.20,.30,6.05),new T.MeshStandardMaterial());beam.position.set(-2,8.88,0);beam.name='lower curved chord';roof.add(beam);
const water=new T.Object3D();water.position.y=.225;let q=createRoofRain(T,root,scene,{water,lights:[]});
q.update(1);let p=q.probe();console.log(p.blocked,p.drips,p.narrowAudit,p.anchors);if(p.blocked<1||p.drips<1||p.narrowAudit.mismatches||p.leakage)throw Error('fixture failed');
let n=0;q.setNegative(true);for(let t=0;t<2;t+=.1){q.update(t);n=Math.max(n,q.probe().leakage)}if(!n)throw Error('negative failed');

function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)!==-1)throw Error('Stage 10 anchor changed: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
export function adaptExperiments(source){
 let s=source;
 s=once(s,"import * as THREE from 'three';","import {mountExperimentCatalog} from './stage10/catalog-ui.mjs';\nimport * as THREE from 'three';");
 s=once(s,'<link rel="stylesheet" href="./mobile.css">','<link rel="stylesheet" href="./mobile.css">\n<style>.android-experiments{box-sizing:border-box;width:min(92vw,680px);text-align:left;max-height:38dvh;overflow:auto;touch-action:pan-y;overscroll-behavior:contain}.android-experiments summary{cursor:pointer;min-height:44px;padding:8px;box-sizing:border-box}.android-experiments h3,.android-experiments p{margin:6px 8px}.android-experiments h3{font-size:15px;color:var(--gold)}.android-experiments p{font-size:14px}</style>');
 s=once(s,"const hot = window.claude?.hot;","mountExperimentCatalog({pauseScreen:document.getElementById('scrPause')});\nconst hot = window.claude?.hot;");
 return s;
}

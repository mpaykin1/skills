// Real libraries only. If imports fail, startup fails; no disguised fallback.
import {createMachine,createActor} from 'xstate';
import {Compiler} from 'inkjs/full';
import {Vehicle,Vector3,SeekBehavior} from 'yuka';
import {TRANSITIONS,createRuntime} from './runtime.mjs';
export function xstateDriver(){
 const states=Object.fromEntries(Object.entries(TRANSITIONS).map(([k,on])=>[k,{on}]));
 const actor=createActor(createMachine({id:'experiment',initial:'idle',states})).start();
 return {get:()=>actor.getSnapshot().value,send(type){if(!TRANSITIONS[actor.getSnapshot().value]?.[type])throw Error('Invalid event');actor.send({type});return actor.getSnapshot().value;},stop:()=>actor.stop()};
}
const clean=t=>String(t).replace(/[\r\n\[\]{}#*~<>|\\]/g,' ').trim();
export function inkDialogue(scene){
 const lines=[clean(scene.context),...scene.choices.flatMap(c=>{if(!/^[a-z_]+$/.test(c.id))throw Error('Invalid choice ID');return ['* ['+clean(c.label)+']','    CHOICE_'+c.id,'    -> END'];})];
 const story=new Compiler(lines.join('\n')).Compile();
 const text=story.ContinueMaximally();
 const choices=story.currentChoices.map((c,i)=>({id:scene.choices[i]?.id,text:c.text,index:i}));
 if(choices.length!==scene.choices.length||choices.some((c,i)=>c.text.trim()!==clean(scene.choices[i].label)))throw Error('Ink/core dialogue mismatch');
 return {text,choices,select(id){const c=choices.find(x=>x.id===id);if(!c)throw Error('Unknown Ink choice');story.ChooseChoiceIndex(c.index);const marker=story.ContinueMaximally().trim();if(marker!=='CHOICE_'+id)throw Error('Ink output mismatch');return id;}};
}
// The supplied waypoint must be the next valid route point from the world navigator.
// Only a disposable proxy is integrated: actual actor positions belong to the original physics engine.
const vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
export function yukaSteer({position,velocity,waypoint,routeValid,maxSpeed=2,maxForce=4,dt=1/60}){
 if(!vec(position)||!vec(velocity)||!Number.isFinite(dt)||dt<=0||dt>0.1||!Number.isFinite(maxSpeed)||maxSpeed<=0||!Number.isFinite(maxForce)||maxForce<=0)throw Error('Invalid steering input');
 if(routeValid!==true)return [0,0,0];
 if(!vec(waypoint))throw Error('Missing route waypoint');
 if(Math.hypot(...waypoint.map((v,i)=>v-position[i]))<0.15)return [0,0,0];
 const v=new Vehicle();v.position.set(...position);v.velocity.set(...velocity);v.maxSpeed=maxSpeed;v.maxForce=maxForce;
 v.steering.add(new SeekBehavior(new Vector3(...waypoint)));v.update(dt);
 const result=[v.velocity.x,v.velocity.y,v.velocity.z];if(!vec(result))throw Error('Nonfinite YUKA result');return result;
}
export function createNativeRuntime(options={}){
 const driver=xstateDriver();
 try{return createRuntime({...options,driver,dialogueFactory:inkDialogue,steer:yukaSteer});}catch(e){driver.stop();throw e;}
}

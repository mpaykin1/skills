// Persistent, namespaced JSON snapshots; storage backend is injected.
const copy = v => JSON.parse(JSON.stringify(v));
const validId = id => {if(typeof id!=='string'||!id||id.length>256||['__proto__','constructor','prototype'].includes(id))throw Error('Invalid world ID');return id;};
function validate(s){if(!s||s.version!==1||!Number.isSafeInteger(s.revision)||s.revision<0||!s.worlds||typeof s.worlds!=='object'||Array.isArray(s.worlds))throw Error('Invalid save');for(const k of Object.keys(s.worlds))validId(k);return s;}
export class WorldMemory {
 constructor(storage,key='meta-fusion-save'){this.storage=storage;this.key=key;this.state={version:1,revision:0,worlds:{},player:null,narrative:null};this.busy=false;}
 snapshot(){return copy(this.state);}
 world(id){validId(id);return Object.hasOwn(this.state.worlds,id)?copy(this.state.worlds[id]):null;}
 async load(){if(this.busy)throw Error('Save operation in progress');this.busy=true;try{const raw=await this.storage.getItem(this.key);if(raw!==null&&raw!==undefined)this.state=validate(JSON.parse(raw));return this.snapshot();}finally{this.busy=false;}}
 async commit({worldId,worldState,player,narrative}={}){if(this.busy)throw Error('Save operation in progress');this.busy=true;try{const next=this.snapshot();if(worldId!==undefined){validId(worldId);next.worlds[worldId]=copy(worldState);}if(player!==undefined)next.player=copy(player);if(narrative!==undefined)next.narrative=copy(narrative);next.revision++;validate(next);await this.storage.setItem(this.key,JSON.stringify(next));this.state=next;return this.snapshot();}finally{this.busy=false;}}
 async checkpoint(id,adapter,player,causality){return this.commit({worldId:id,worldState:await adapter.captureState(),player,narrative:causality.snapshot()});}
 async restoreWorld(id,adapter){const state=this.world(id);if(state===null)return false;await adapter.restoreState(state);return true;}
}

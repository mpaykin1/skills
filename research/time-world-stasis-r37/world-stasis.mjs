// Independent fixed-step world stasis gate. Host actor continues its original movement clock.
// Do not rewrite local zone rates, history or accumulated elapsed time when pausing.
export function createWorldStasis(){
 let frozen=false;
 return Object.freeze({
  get frozen(){return frozen},
  toggle(){frozen=!frozen;return frozen},
  worldDelta(dt){if(!Number.isFinite(dt)||dt<0)throw Error('invalid world dt');return frozen?0:dt},
  fixedStep(stepWorld,stepActor){if(typeof stepWorld!=='function'||typeof stepActor!=='function')throw Error('missing host steps');if(!frozen)stepWorld();stepActor()}
 });
}

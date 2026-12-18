// Transactional transition recovery. Host hooks must be idempotent and retain old assets.
export class ErrorRecovery {
  constructor(hooks){for(const k of ['capture','restore','validate','freeze','resume','retain','release'])if(typeof hooks[k]!=='function')throw new Error(`Missing recovery hook: ${k}`);this.h=hooks;this.busy=false;this.blocked=false;}
  async transition(operation){
    if(this.busy||this.blocked)throw new Error('Recovery unavailable');
    this.busy=true;let snapshot,retained=false,frozen=false,mutated=false;
    try{
      await this.h.freeze();frozen=true;
      snapshot=await this.h.capture();await this.h.retain(snapshot);retained=true;
      mutated=true;const result=await operation();
      if(!await this.h.validate())throw new Error('Unsafe transition');
      await this.h.resume();frozen=false;return {ok:true,result};
    }catch(error){
      try{
        if(mutated){await this.h.restore(snapshot);if(!await this.h.validate())throw new Error('Rollback validation failed');}
        if(frozen){await this.h.resume();frozen=false;}
        return {ok:false,recovered:mutated,error};
      }catch(recoveryError){this.blocked=true;return {ok:false,recovered:false,error,recoveryError};}
    }finally{
      try{if(retained&&!this.blocked)await this.h.release(snapshot);}finally{this.busy=false;}
    }
  }
}
// Validate essential player state before allowing a transition to commit.
export function validPlayer(p){return !!p&&['x','y','z'].every(k=>Number.isFinite(p.position?.[k]))&&['x','y','z'].every(k=>Number.isFinite(p.velocity?.[k]));}

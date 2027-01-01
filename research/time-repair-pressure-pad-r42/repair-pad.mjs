/** Source-supported pressure rewind policy. Host supplies existing support query, temporal cursor and manual rate. */
export class RepairPad {
  constructor(center,half){if(!Array.isArray(center)||center.length!==2||!Array.isArray(half)||half.length!==2||!center.every(Number.isFinite)||!half.every(x=>Number.isFinite(x)&&x>0))throw Error('invalid pad bounds');this.center=center.slice();this.half=half.slice();this.enabled=false;this.inside=false;this.applied=false;this.override=false;this.ticks=0}
  toggle(){this.enabled=!this.enabled;this.override=false;return this.enabled}
  manual(){if(this.inside)this.override=true;this.applied=false}
  sync({player,support,age,manualRate=0,frozen=false,gateBlocked=false,echo=false}){
    const was=this.applied,p=player,valid=p&&[p.x,p.y,p.z].every(Number.isFinite)&&support&&Number.isFinite(support.y)&&support.original===true&&Math.abs(support.y-p.y)<.065;
    this.inside=!!(this.enabled&&!gateBlocked&&valid&&((p.x-this.center[0])/this.half[0])**2+((p.z-this.center[1])/this.half[1])**2<=1);
    if(!this.inside)this.override=false;
    this.applied=this.inside&&!this.override&&manualRate===0&&Number.isInteger(age)&&age>0&&!echo&&!frozen;
    return {changed:was!==this.applied,rate:this.applied?-1:manualRate}
  }
  afterStep(before,after,ok){if(!this.applied)return;if(!ok){this.override=true;return}if(after===before-1)this.ticks++;else throw Error('unexpected structural rewind step')}
}

// Render-only adaptive budget; never modifies simulation or animation time.
export function createBudget({target=40, initial=1}={}) {
 if(!Number.isFinite(target)||target<20||target>120||!Number.isFinite(initial)) throw new RangeError('budget');
 const levels=[.5,.65,.8,1]; let index=levels.reduce((best,v,i)=>Math.abs(v-initial)<Math.abs(levels[best]-initial)?i:best,0), elapsed=0, sum=0, count=0, slow=0, fast=0;
 return {sample(ms){if(!Number.isFinite(ms)||ms<=0||ms>250){elapsed=sum=count=slow=fast=0;return levels[index];} elapsed+=ms;sum+=ms;count++;if(elapsed>=1000){const fps=1000*count/sum;slow=fps<target*.85?slow+1:0;fast=fps>target*1.25?fast+1:0;if(slow>=2&&index>0){index--;slow=fast=0;}else if(fast>=5&&index<levels.length-1){index++;slow=fast=0;}elapsed=sum=count=0;}return levels[index];},get scale(){return levels[index];},reset(){elapsed=sum=count=slow=fast=0;}};
}
export function gridSize(width,height,scale=1,maxCells=24000){if(![width,height,scale,maxCells].every(Number.isFinite)||width<=0||height<=0||scale<=0||maxCells<1)throw new RangeError('grid');let cols=Math.max(1,Math.min(maxCells,Math.floor(width/5*scale))),rows=Math.max(1,Math.min(maxCells,Math.floor(height/9*scale)));const k=Math.min(1,Math.sqrt(maxCells/(cols*rows)));cols=Math.max(1,Math.floor(cols*k));rows=Math.max(1,Math.min(Math.floor(rows*k),Math.floor(maxCells/cols)));return {cols,rows};}

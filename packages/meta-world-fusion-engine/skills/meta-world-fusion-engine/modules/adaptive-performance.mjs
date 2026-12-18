// Frame-time feedback; GPU time and memory are optional adapter measurements.
export class AdaptivePerformance {
 constructor({fps=60,apply=()=>{},protectedScale=.75}={}){
 if(!Number.isFinite(fps)||fps<=0)throw new Error('Invalid target FPS');
 this.target=1000/fps;this.apply=apply;this.min=Math.max(.5,Math.min(1,protectedScale));this.scale=1;this.level=0;this.avg=this.target;this.elapsed=0;this.bad=0;this.good=0;
 }
 sample({frameMs,gpuMs,estimatedBytes,budgetBytes,transition=false}){
 if(!Number.isFinite(frameMs)||frameMs<=0||frameMs>250)return null;
 this.avg+=.08*(frameMs-this.avg);this.elapsed+=frameMs;
 const pressure=Number.isFinite(estimatedBytes)&&budgetBytes>0&&estimatedBytes>budgetBytes;
 const cost=Math.max(this.avg,Number.isFinite(gpuMs)?gpuMs:0);
 if(cost>this.target*1.15||pressure){this.bad+=frameMs;this.good=0;}else if(cost<this.target*.85&&!transition){this.good+=frameMs;this.bad=0;}else{this.bad=0;this.good=0;}
 if(this.elapsed<1000)return null;
 let next=this.level;
 if(this.bad>=600)next=Math.min(4,next+1);else if(this.good>=4000)next=Math.max(0,next-1);
 if(next===this.level)return null;
 const profile={level:next,renderScale:Math.max(this.min,1-next*.075),shadowUpdateInterval:1+next,ambientParticleFraction:1-next*.15,backgroundLoadConcurrency:next>=2?1:2,evictUnpinned:pressure,protectOriginalAssets:true,protectCollision:true,protectStory:true};
 this.apply(profile);this.level=next;this.scale=profile.renderScale;this.elapsed=0;this.bad=0;this.good=0;return profile;
 }
}

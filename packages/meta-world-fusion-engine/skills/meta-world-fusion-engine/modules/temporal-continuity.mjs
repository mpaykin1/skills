const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;
export class TemporalContinuity {
 constructor({seconds=0,dayLength=1200}={}){if(!Number.isFinite(seconds)||!Number.isFinite(dayLength)||dayLength<=0)throw Error('Invalid clock');this.seconds=seconds;this.dayLength=dayLength;}
 advance(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Invalid delta');this.seconds+=dt;}
 sample(a={},b=a,weight=0){const t=clamp(weight);const weather={};for(const key of ['rain','snow','windX','windZ','fogDensity','cloudCover','exposure']){const x=a[key],y=b[key];if(Number.isFinite(x)||Number.isFinite(y))weather[key]=mix(Number.isFinite(x)?x:y,Number.isFinite(y)?y:x,t);}return {seconds:this.seconds,dayPhase:((this.seconds/this.dayLength)%1+1)%1,weather,weight:t};}
 phase(period,offset=0){if(!Number.isFinite(period)||period<=0||!Number.isFinite(offset))throw Error('Invalid period');return (((this.seconds+offset)/period)%1+1)%1;}
 snapshot(){return {seconds:this.seconds,dayLength:this.dayLength};}
 restore(s){if(!Number.isFinite(s.seconds)||!Number.isFinite(s.dayLength)||s.dayLength<=0)throw Error('Invalid clock snapshot');Object.assign(this,{seconds:s.seconds,dayLength:s.dayLength});}
}

// Original procedural footstep SFX. No music/sample dependencies.
function createFootstepAudio(){
 let ctx=null,master=null,buffers=[]; let last=-1;
 async function unlock(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
 if(!ctx){ctx=new AC();master=ctx.createGain();master.gain.value=.42;master.connect(ctx.destination);
 for(let j=0;j<4;j++){const n=Math.round(ctx.sampleRate*.18),b=ctx.createBuffer(1,n,ctx.sampleRate),v=b.getChannelData(0);let q=0,seed=19+j*73;
 for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const t=i/ctx.sampleRate,white=seed/2147483648-1;q=.82*q+.18*white;v[i]=(q*.35*Math.exp(-t*33)+Math.sin(t*(67+j*6)*Math.PI*2)*.17*Math.exp(-t*42))*Math.min(1,t/.008);}buffers.push(b);}}
 await ctx.resume();return ctx.state==='running';}
 function contact(id,side){if(id===last)return;last=id;if(!ctx||ctx.state!=='running')return;const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=buffers[(id+4)%4];src.playbackRate.value=side<0?.96:1.04;f.type='lowpass';f.frequency.value=side<0?580:720;gain.gain.value=.75;src.connect(f).connect(gain).connect(master);src.onended=()=>{src.disconnect();f.disconnect();gain.disconnect()};src.start();}
 return {unlock,contact};
}

// Generic source-grounded echo lease. Host supplies actual support and clearance, not a synthetic door.
export function createEchoGateLease(host){
 for(const k of ['occupies','eligible','clear','inside','frozen','getRate','setRate'])if(typeof host[k]!=='function')throw Error('missing host guard '+k);
 let enabled=false,held=false,pending=false,serial=-1,cancelled=-1,resume=1,activations=0,occupied=false;
 const release=()=>{if(!held)return;if(host.inside()&&host.eligible()){pending=true;return}held=false;pending=false;host.setRate(resume)};
 return {
 toggle(){enabled=!enabled;if(!enabled){cancelled=serial;release()}return enabled},
 sample(record,id){if(!enabled||!record||!Array.isArray(record.eye)||record.eye.length!==3||!record.eye.every(Number.isFinite)){occupied=false;release();return}
  if(!Number.isSafeInteger(id)||id<0){occupied=false;release();return}
  serial=id;occupied=host.eligible()&&host.occupies(record.eye);
  if(!occupied||id===cancelled){release();return}
  const rate=host.getRate();if(!held&&!host.frozen()&&rate!==0&&host.clear()){resume=rate;host.setRate(0);if(host.getRate()===0){held=true;pending=false;activations++}}
 },
 tick(){if(held&&(pending||!host.eligible()))release()},
 manualAccepted(){if(held){cancelled=serial;held=false;pending=false}},
 canSwap(){return !held},
 state:()=>({enabled,held,pending,occupied,activations})
 }
}

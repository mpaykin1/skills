// Actual approved R1 gait recipe from META source; data only, no private mesh.
export function chitinR1Profile(count){
  if(count!==4&&count!==6)throw Error('Chitin R1 only supports 4/6');
  const phases=count===4?[[0,.5],[.75,.25]]:[[0,.5],[.5,0],[0,.5]];
  const footfalls={walk:[],run:[]};
  for(let row=0;row<phases.length;row++)for(let s=0;s<2;s++){
    const side=s?1:-1,bone='leg-'+row+'-'+side+'-ankle';
    for(const name of ['walk','run']) {
      const phase=name==='run'&&count===4?((row+s)%2)*.5:phases[row][s];
      footfalls[name].push({bone,phase:(1-phase)%1});
    }
  }
  return {id:'chitin-'+count+'-r1',kind:'actor',cycleDistance:{walk:.22,run:.32},forwardYaw:Math.PI,footfalls};
}

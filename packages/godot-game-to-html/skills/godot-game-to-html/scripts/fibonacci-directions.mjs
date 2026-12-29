// Adaptation of BoidHelper.cs, Sebastian Lague (MIT), pinned fdda4db1368df92fbacd8a644bbe6dc61d705441.
// Generic directions for flock avoidance rays, not a Unity physics or flock simulation.
export function fibonacciDirections(count=300){
 if(!Number.isInteger(count)||count<1||count>65536) throw new RangeError("count");
 const data=new Float32Array(count*3), phi=(1+Math.sqrt(5))/2;
 for(let i=0;i<count;i++){
  const z=1-2*i/count, r=Math.sqrt(Math.max(0,1-z*z)), a=2*Math.PI*phi*i;
  data[3*i]=r*Math.cos(a);data[3*i+1]=r*Math.sin(a);data[3*i+2]=z;
 }
 return data;
}

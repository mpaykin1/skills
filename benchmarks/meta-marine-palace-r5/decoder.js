function decodePalaceStream(s,n,stride){
 if(!Number.isSafeInteger(n)||n<1||n>1e6||!(stride===1||stride===3))throw Error('Palace stream bounds');
 const b=atob(s),a=new Int32Array(n),prev=new Int32Array(stride);let j=0;
 for(let i=0;i<n;i++){
  let v=0,k=0,x;
  do{if(j>=b.length||k>28)throw Error('Palace stream truncated');x=b.charCodeAt(j++);v+=(x&127)*2**k;k+=7;}while(x&128);
  if(v>0xffffffff)throw Error('Palace stream overflow');
  let q=(v%2)?-(v+1)/2:v/2, next=prev[i%stride]+q;
  if(next<-2147483648||next>2147483647)throw Error('Palace delta overflow');
  a[i]=prev[i%stride]=next;
 }
 if(j!==b.length)throw Error('Palace stream tail');
 return a;
}
function decodePalace(d){
 const p=decodePalaceStream(d.p,d.n[0],3),c=decodePalaceStream(d.c,d.n[1],3),i=decodePalaceStream(d.i,d.n[2],1);
 if(p.length%3||p.length!==c.length||i.length%3||c.some(x=>x<0||x>255)||i.some(x=>x<0||x>=p.length/3))throw Error('Palace stream schema');
 return {p,c,i:Array.from(i),removed:d.removed};
}

const fs=require('fs'),vm=require('vm'),T=require('three');
const profiles=JSON.parse(fs.readFileSync('./donor-profiles-private.json','utf8')),gen=vm.runInNewContext(fs.readFileSync('./forest-R2.js','utf8')+'\nVioletForest',{THREE:T});
const data=JSON.parse(fs.readFileSync('./evidence/root-trim-v2-all.json','utf8')),typ=x=>x.startsWith('vine:')?'vine':x.split(':')[1];
for(const r of data){
 const world=gen.generate(r.seed,profiles),sp=new Map();
 for(const t of world.grove)for(let i=0;i<t.wood.spans.length;i++){const s=t.wood.spans[i];sp.set(t.id+':'+s.kind+':'+i,{s,owner:t.id});}
 for(let i=0;i<world.vines.spans.length;i++)sp.set('vine:'+i,{s:world.vines.spans[i],owner:'vines'});
 function anc(a,b){let z=a.parent;while(z){if(z===b)return true;z=z.parent;}return false;}
 function rel(a,b){
  let A=sp.get(a)?.s,B=sp.get(b)?.s;if(!A||!B)return 'arch/other';
  if(A.parent===B||B.parent===A)return 'direct-parent';
  if(A.parent&&A.parent===B.parent)return 'siblings';
  if(anc(A,B)||anc(B,A))return 'ancestor';
  if(typ(a)==='vine'){let p=A.parent;if(p?.parent===B.parent)return 'vine-parent-sibling';}
  if(typ(b)==='vine'){let p=B.parent;if(p?.parent===A.parent)return 'vine-parent-sibling';}
  return 'other';
 }
 const stat={},dyn={};for(const p of r.static.allUnplannedPairs)if(p.every(x=>typ(x)==='branch')){let a=sp.get(p[0]).s,b=sp.get(p[1]).s,k=rel(...p)+' / orders '+[a.order,b.order].sort().join('-');stat[k]=(stat[k]||0)+1;}
 for(const ph of r.samples)for(const p of ph.allUnplannedPairs)if(p.some(x=>typ(x)==='vine')&&p.some(x=>typ(x)==='branch')){let b=sp.get(p.find(x=>typ(x)==='branch')).s,k=rel(...p)+' / branch '+b.order;dyn[k]=(dyn[k]||0)+1;}
 console.log(r.seed,JSON.stringify({branchBranch:stat,branchVineAcross6:dyn}));
}

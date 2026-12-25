const assert=require('assert'),{m12Range}=require('./inspection.js');let n=0;
for(let seed=1;seed<=128;seed++){let rs=[],end=0;for(let j=0;j<seed;j++){let start=end+(j%5===0?2:0);end=start+1+(seed*j%37);rs.push({start,end,name:'p'+j});}for(let f=-1;f<=end;f++){assert.strictEqual(m12Range(rs,f,end),rs.find(r=>r.start<=f&&f<r.end)||null);n++;}}
for(let [r,f,c] of [[null,1,4],[[],0,1],[[],NaN,1],[[{start:0,end:1}],.5,1],[[{start:0,end:1}],-1,1],[[{start:0,end:1}],1,1]]){assert.strictEqual(m12Range(r,f,c),null);n++;}
console.log(JSON.stringify({checks:n,negative:6}));

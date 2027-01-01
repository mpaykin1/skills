// Source-inspired deterministic fixed slot ledger. See SOURCE-PROVENANCE and MIT notice.
export class InventoryLedger {
 constructor(size,catalog){if(!Number.isInteger(size)||size<1||size>128||!catalog||Object.keys(catalog).length>1024||Object.entries(catalog).some(([k,v])=>!/^[a-z0-9_-]{1,48}$/.test(k)||!Number.isInteger(v)||v<1||v>100000))throw Error('catalog');this.size=size;this.catalog=Object.freeze({...catalog});this.rev=0;this.slots=Array(size).fill(null)}
 snapshot(){return {version:1,rev:this.rev,slots:this.slots.map(x=>x&&{...x})}}
 validItem(id){return typeof id==='string'&&Object.hasOwn(this.catalog,id)}
 validIndex(i){return Number.isInteger(i)&&i>=0&&i<this.size}
 restore(s){if(!s||s.version!==1||!Number.isInteger(s.rev)||s.rev<0||s.rev>1e9||!Array.isArray(s.slots)||s.slots.length!==this.size||s.slots.some(x=>x!==null&&(!x||typeof x!=='object'||Array.isArray(x)||!this.validItem(x.id)||!Number.isInteger(x.qty)||x.qty<1||x.qty>this.catalog[x.id])))return false;this.rev=s.rev;this.slots=s.slots.map(x=>x&&{id:x.id,qty:x.qty});return true}
 apply(t){const fail=(code)=>({ok:false,code,rev:this.rev,moved:0,overflow:0});if(!t||typeof t!=='object'||Array.isArray(t)||t.expected!==this.rev||this.rev>=1e9)return fail('stale');let s=this.snapshot().slots,moved=0,overflow=0;
 if(t.op==='add'||t.op==='remove'){if(!this.validItem(t.id)||!Number.isInteger(t.qty)||t.qty<1||t.qty>100000||typeof t.partial!=='boolean')return fail('invalid');let left=t.qty;
 if(t.op==='add'){for(let i=0;i<s.length&&left;i++){let x=s[i];if(x?.id===t.id){let n=Math.min(left,this.catalog[t.id]-x.qty);x.qty+=n;left-=n}}
 for(let i=0;i<s.length&&left;i++)if(s[i]===null){let n=Math.min(left,this.catalog[t.id]);s[i]={id:t.id,qty:n};left-=n}}
 else{for(let i=0;i<s.length&&left;i++){let x=s[i];if(x?.id===t.id){let n=Math.min(left,x.qty);x.qty-=n;left-=n;if(x.qty===0)s[i]=null}}}
 if(left&&!t.partial)return fail('capacity');moved=t.qty-left;overflow=left;
 }else if(t.op==='move'){if(!this.validIndex(t.from)||!this.validIndex(t.to)||t.from===t.to||!s[t.from])return fail('invalid');let a=s[t.from],b=s[t.to];if(!b){s[t.to]=a;s[t.from]=null;moved=a.qty}else if(a.id===b.id){moved=Math.min(a.qty,this.catalog[a.id]-b.qty);b.qty+=moved;a.qty-=moved;if(!a.qty)s[t.from]=null}else{s[t.to]=a;s[t.from]=b;moved=a.qty}}
 else return fail('invalid');
 if(!moved)return fail('no_change');this.slots=s;this.rev++;return{ok:true,code:'ok',rev:this.rev,moved,overflow}}
}

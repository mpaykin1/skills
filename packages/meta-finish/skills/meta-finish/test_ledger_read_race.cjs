const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const test=require('node:test');
const html=fs.readFileSync(process.argv[2]||__dirname+'/demo.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
function mount(){
  const element=()=>({textContent:'',value:'all',files:[],children:[],append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x}});
  const nodes=Object.fromEntries(['file','filter','stats','next','err','rows'].map(k=>[k,element()]));
  vm.runInNewContext(script,{document:{getElementById:k=>nodes[k],createElement:element}});
  return {nodes,select(file){nodes.file.files=file?[file]:[];return nodes.file.onchange()}};
}
function deferred(){let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {file:{text:()=>promise},resolve,reject}}
const ledger=title=>JSON.stringify({schema:1,tasks:[{id:title,title,status:'ready',dependencies:[]}]});
const immediate=value=>({text:async()=>value});
test('slow previous success cannot replace newest file',async()=>{const m=mount(),a=deferred(),p=m.select(a.file);await m.select(immediate(ledger('new')));a.resolve(ledger('old'));await p;assert.match(m.nodes.next.textContent,/^new/);assert.equal(m.nodes.err.textContent,'')});
test('slow previous failure cannot show stale error',async()=>{const m=mount(),a=deferred(),p=m.select(a.file);await m.select(immediate(ledger('new')));a.reject(Error('stale'));await p;assert.match(m.nodes.next.textContent,/^new/);assert.equal(m.nodes.err.textContent,'')});
test('newest failure remains visible after old success',async()=>{const m=mount(),a=deferred(),p=m.select(a.file);await m.select(immediate('invalid'));const err=m.nodes.err.textContent;assert.ok(err);a.resolve(ledger('old'));await p;assert.equal(m.nodes.err.textContent,err);assert.doesNotMatch(m.nodes.next.textContent,/^old/)});
test('empty selection invalidates old pending read',async()=>{const m=mount();await m.select(immediate(ledger('kept')));const a=deferred(),p=m.select(a.file);await m.select(null);a.resolve(ledger('old'));await p;assert.match(m.nodes.next.textContent,/^kept/);assert.equal(m.nodes.err.textContent,'')});

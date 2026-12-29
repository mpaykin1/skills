const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const src=fs.readFileSync(process.argv[2],'utf8');assert.equal(sha(src),'7c58c8dfa22e8e8765d9c5a5865cf2ef50887b1bdbde8e900ff31a99eb43dc90');
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b));
const r=new Function('const TAU=Math.PI*2;'+slice('function vertex(','function makeBuffer(')+'function makeBuffer(a){return a}'+slice('function pillar(){','const ruinMesh=')+slice('function sourceUpperPillarGeometry(){','const ruinUpperMesh=')+';return [Float32Array.from(pillar()),Float32Array.from(sourceUpperPillarGeometry())]')();
const [old,upper]=r;assert.equal(old.length,648);assert.equal(upper.length,486);
fs.writeFileSync(process.argv[3],JSON.stringify({old:Array.from(old),oldSHA256:sha(Buffer.from(old.buffer)),oldLength:old.length,upper:Array.from(upper),upperSHA256:sha(Buffer.from(upper.buffer)),upperLength:upper.length}));
console.log('Private source-derived closure and upper fixtures created. Never publish the fixture.');

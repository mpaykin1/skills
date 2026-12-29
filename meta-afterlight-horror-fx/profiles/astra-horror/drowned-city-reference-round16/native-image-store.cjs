const fs=require('fs'),crypto=require('crypto'),path=require('path');const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const index=JSON.parse(fs.readFileSync('existing-image-index-r16.json'));let stats={created:0,reused:0,createdBytes:0,reusedBytes:0};for(const n of fs.readdirSync('.').filter(n=>n.endsWith('.png'))){const q=path.resolve(n);index[sha(fs.readFileSync(q))]=q;}
function put(name,b){const h=sha(b),old=index[h];if(fs.existsSync(name)){if(sha(fs.readFileSync(name))!==h)throw Error('existing immutable frame differs '+name);return h}if(old&&fs.existsSync(old)&&sha(fs.readFileSync(old))===h){fs.linkSync(old,name);stats.reused++;stats.reusedBytes+=b.length}else{fs.writeFileSync(name,b);index[h]=path.resolve(name);stats.created++;stats.createdBytes+=b.length}return h}
function reuse(name,source,want){const b=fs.readFileSync(source);if(sha(b)!==want)throw Error('independent native frame SHA mismatch '+source);return put(name,b)}
module.exports={put,reuse,stats}

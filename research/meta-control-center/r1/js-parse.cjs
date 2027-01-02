// Parse only; never evaluate or link arbitrary source.
const fs=require("node:fs"),vm=require("node:vm");
const req=JSON.parse(fs.readFileSync(0,"utf8")),out={};
for(const x of req){try{const s=fs.readFileSync(x.path,"utf8");try{const m=new vm.SourceTextModule(s);out[x.rel]={kind:"javascript-module",imports:m.moduleRequests.map(z=>({name:z.specifier,kind:"js-static-import"}))}}catch(e){try{new vm.Script(s);out[x.rel]={kind:"javascript-script",imports:[]}}catch(err){out[x.rel]={kind:"unparsed",reason:"JS syntax"}}}}catch(e){out[x.rel]={kind:"unparsed",reason:"JS read"}}}
process.stdout.write(JSON.stringify(out));

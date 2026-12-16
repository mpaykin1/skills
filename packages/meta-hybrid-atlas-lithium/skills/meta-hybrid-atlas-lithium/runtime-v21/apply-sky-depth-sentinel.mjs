import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';

const inputSHA='7a518df9da91a35fca4ceebfbcbeb30c677df4de631803f9fdf41c634db079ec';
const outputSHA='b3b4c0a4f0354502500cdd8a8fc0d36b2a447041551c3da9ffecac871c73eabc';
const before='float q=floor(clamp(d,0.,1.)*16777215.+.5);';
// A valid 24-bit maximum must survive float32 rounding at the cleared depth.
const after='float q=min(16777215.,floor(clamp(d,0.,1.)*16777215.+.5));';
const argv=process.argv.slice(2);
if(argv.length!==2||argv.some(a=>!a))throw Error('Usage: node apply-sky-depth-sentinel.mjs <exact Atlas21.html> <new output.html>');
const [input,output]=argv;
if(resolve(input)===resolve(output))throw Error('Choose a new output path');
const sha=b=>createHash('sha256').update(b).digest('hex');
const bytes=readFileSync(input);
if(sha(bytes)!==inputSHA)throw Error('Expected exact authored Atlas21 input');
const source=bytes.toString('utf8');
if(source.split(before).length!==2)throw Error('Expected exactly one canonical RGB24 depth pack');
const result=Buffer.from(source.replace(before,after),'utf8');
if(sha(result)!==outputSHA)throw Error('Output hash mismatch');
writeFileSync(output,result,{flag:'wx'});
console.log(sha(result));

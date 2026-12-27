import fs from 'node:fs';import potpack from './potpack.mjs';
const boxes=JSON.parse(fs.readFileSync(process.argv[2]));const stats=potpack(boxes);console.log(JSON.stringify({boxes,stats}));

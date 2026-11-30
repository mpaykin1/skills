import {route} from './route.mjs';
const kind=process.argv[2];
const facts=process.argv[3]?JSON.parse(process.argv[3]):{};
console.log(JSON.stringify(route(kind,facts),null,2));

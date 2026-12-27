import {generateArrays} from './material-detail-v2.mjs';
self.onmessage=e=>{const job=e.data;try{const arrays=generateArrays(job.role,job.seed,job.size,1.42);self.postMessage({job,arrays},[arrays.C.buffer,arrays.R.buffer,arrays.M.buffer,arrays.H.buffer]);}catch(e){self.postMessage({error:e.message});}};

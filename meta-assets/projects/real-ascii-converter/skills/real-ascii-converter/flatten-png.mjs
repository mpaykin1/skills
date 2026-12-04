// Build-time-only palette reduction. Never changes source or sprite alpha/frame sheets.
import {inflateSync,deflateSync} from 'node:zlib';
const sig=Buffer.from([137,80,78,71,13,10,26,10]);
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(type,data){const t=Buffer.from(type),h=Buffer.alloc(8),tail=Buffer.alloc(4);h.writeUInt32BE(data.length);t.copy(h,4);tail.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([h,data,tail]);}
const paeth=(a,b,c)=>{const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c;};
export function flattenTiles(uri,cols,rows){
 const src=Buffer.from(uri.split(',')[1],'base64');if(!src.subarray(0,8).equals(sig))throw Error('Expected PNG');
 let hdr,parts=[];for(let i=8;i<src.length;){const n=src.readUInt32BE(i),t=src.toString('ascii',i+4,i+8),d=src.subarray(i+8,i+8+n);if(t==='IHDR')hdr=d;if(t==='IDAT')parts.push(d);i+=n+12;}
 const w=hdr.readUInt32BE(0),h=hdr.readUInt32BE(4),bpp=hdr[9]===6?4:hdr[9]===2?3:0;
 if(hdr[8]!==8||!bpp||hdr[12]!==0||w%cols||h%rows)throw Error('Unsupported palette PNG layout');
 const stride=w*bpp,raw=inflateSync(Buffer.concat(parts)),data=Buffer.alloc(stride*h);
 for(let y=0;y<h;y++){const f=raw[y*(stride+1)];if(f>4)throw Error('PNG filter');for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=bpp?data[i-bpp]:0,b=y?data[i-stride]:0,c=y&&x>=bpp?data[i-stride-bpp]:0;data[i]=(raw[y*(stride+1)+x+1]+[0,a,b,(a+b)>>1,paeth(a,b,c)][f])&255;}}
 const tw=w/cols,th=h/rows;
 for(let ty=0;ty<rows;ty++)for(let tx=0;tx<cols;tx++){const sum=[0,0,0];let n=0;for(let y=ty*th;y<(ty+1)*th;y++)for(let x=tx*tw;x<(tx+1)*tw;x++){const i=(y*w+x)*bpp,a=bpp===4?data[i+3]/255:1;n+=a;for(let k=0;k<3;k++)sum[k]+=data[i+k]*a;}for(let y=ty*th;y<(ty+1)*th;y++)for(let x=tx*tw;x<(tx+1)*tw;x++){const i=(y*w+x)*bpp;for(let k=0;k<3;k++)data[i+k]=Math.round(sum[k]/Math.max(n,1));}}
 const out=Buffer.alloc((stride+1)*h);for(let y=0;y<h;y++)data.copy(out,y*(stride+1)+1,y*stride,(y+1)*stride);
 return 'data:image/png;base64,'+Buffer.concat([sig,chunk('IHDR',hdr),chunk('IDAT',deflateSync(out,{level:9})),chunk('IEND',Buffer.alloc(0))]).toString('base64');
}

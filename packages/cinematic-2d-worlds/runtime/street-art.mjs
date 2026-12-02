import { CanvasTexture, SRGBColorSpace, RepeatWrapping } from "three";

export function makeStreetArt() {
  let seed = 42;
  function r() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(draw, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext("2d"), width, height);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }
function facade(i){return texture((x,w,h)=>{x.fillStyle=['#34313a','#272f36','#3c3330','#29393a'][i%4];x.fillRect(0,0,w,h);for(let j=0;j<14000;j++){x.fillStyle=r()>.5?'#ffffff0a':'#00000015';x.fillRect(r()*w,r()*h,2+r()*4,1+r()*3)}for(let y=8;y<h-20;y+=42){x.fillStyle='#0d141c';x.fillRect(0,y,256,5);x.fillStyle='#595454';x.fillRect(0,y+5,256,2);for(let z=12;z<245;z+=38){x.fillStyle='#171b23';x.fillRect(z,y+12,28,25);x.fillStyle='#66544d';x.fillRect(z+1,y+12,26,2);const lit=r()<.64;let col=lit?['#ffc17a','#bcdad8','#d3763b','#4a969c'][Math.floor(r()*4)]:'#18272d';x.fillStyle=col;x.fillRect(z+4,y+15,20,18);x.fillStyle='#242f35';x.fillRect(z+13,y+15,2,18);x.fillRect(z+4,y+23,20,1);if(lit){x.fillStyle='#ffffcc55';x.fillRect(z+5,y+16,7,6)}}}for(let z=1;z<256;z+=64){x.fillStyle='#181c22';x.fillRect(z,0,4,h);x.fillStyle='#7b71654f';x.fillRect(z+4,0,1,h)}x.fillStyle='#151820';x.fillRect(0,h-28,256,28);for(let z=4;z<256;z+=12){x.fillStyle='#47535a';x.fillRect(z,h-25,1,25)}},256,256)}
  const names = ["tea-terrace", "relay-house", "night-market", "wet-paving"];
  return Promise.all(names.map(async name => {
    const image = new Image();
    image.src = CINEMATIC_TEXTURES[name];
    await image.decode();
    const map = new CanvasTexture(image);
    map.colorSpace = SRGBColorSpace;
    return map;
  })).then(([tea, relay, market, street]) => {
    street.wrapS = street.wrapT = RepeatWrapping;
    street.repeat.set(30, 4);
    return {
      far: Array.from({ length: 8 }, (_, i) => facade(i)),
      near: [tea, relay, market],
      street
    };
  });
}

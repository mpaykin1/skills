# Дорожная выбоина — эталон Bullet Car (вид сверху, PS1/STRATA)

Использовать при визуальном исправлении ям и выбоин в Bullet Car. Правило применимо и к другим играм с повреждённым асфальтом, если совпадает художественный замысел.

## Внешний вид по эскизу
- Яма — **провал в полотне**, а не круглый объект, люк, тор, чёрный диск или обведённое кольцо. Не использовать окружность или равномерно зубчатый круг даже в качестве видимого контура.
- Силуэт асимметричный: средние угловатые лопасти, обломанные выступы, резкие сколы и неодинаковые по ширине края. Крупные плиты асфальта частично нависают внутрь. Тёмные расколы между ними прерывают край; за пределами — отдельные тонкие разветвлённые трещины, мелкая осыпь и щебень.
- Четыре различимых слоя: существующая дорожная текстура → раздробленный внешний край → крутой скол/обнажённое дорожное основание → неровное углублённое дно. Не заливать центр ровным коричневым или чёрным цветом.
- В референсе машина внизу экрана, лучи фар идут вверх. На ближней части дна заметны тёплый свет и мелкий щебень; дальняя часть и нависающие сколы остаются почти чёрными. Контактная тень под обломками, светлая грань только там, где есть свет. Свет, зерно, цвет асфальта и масштаб камешков — как на остальной дороге; без яркого контура и отдельной плашки под ямой.
- На мобильном экране шириной около 400 px отверстие ориентировочно 35–45 px (зависит от камеры; не масштабировать мировой объект по CSS-пикселям). Внутри должно читаться углубление даже при небольшом размере. Сохранить пиксельный художественный язык игры.
- Использовать минимум шесть нерегулярных вариантов формы, выбранных детерминированно из идентификатора дороги/опасности. При движении камера не должна менять рисунок ямы или положение трещин. При повороте/реверсе согласовать освещение с фактическим направлением фар и материалом; не заставлять тень вращаться вместе с камерой.
- Текстура не заменяет физику: если меняется только оформление, оставить авторитетный обработчик наезда колёс, урона, тряски, замедления и объезда без изменений. Если задан настоящий геометрический провал, вырезать отверстие в дорожной сетке, построить стенки и дно по одному контуру и согласовать с существующим коллайдером/подвеской. Не выдавать декаль за вырезанную в геометрии яму.

## Пример кода (Three.js, автономный HTML)
Пример на CanvasTexture + одна прилегающая к рельефу сетка на яму; авторский код, без внешних зависимостей кроме имеющегося THREE. Генерирует 6 кэшируемых вариантов по 256×256, не потребляет игровой RNG. Это визуальная имитация углубления с запечённой тенью для основного вида сверху; визуальное сходство примера с эталоном необходимо проверять в фактической игре. Не заменяет настоящий провал геометрии при необходимости боковых ракурсов. Пример имеет фиксированную ориентацию основной засветки снизу (как на эталоне); для другой ориентации источника использовать соответствующую карту освещения либо реальную геометрию и направленный свет, а не менять положение самой ямы.

```js
// Visual depth decal for an existing Three.js road hazard. No game-state dependency.
function createRoadPothole(THREE, {radius=.85, variant=0}={}) {
  variant=(Math.round(variant)>>>0)%6;
  const cache=createRoadPothole.maps||(createRoadPothole.maps=[]);
  if(!cache[variant]){
    let seed=39183+variant*11939;
    const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
    // Unequal lobes, overhangs and sharp fractures; preserve the original collision radius.
    const base=[[-.97,-.16],[-.90,-.45],[-.65,-.46],[-.60,-.69],[-.28,-.84],[-.12,-.78],[.10,-.96],[.48,-.79],[.50,-.65],[.83,-.60],[.78,-.36],[1.02,-.12],[.86,.15],[.90,.36],[.52,.46],[.44,.72],[.13,.80],[-.02,.66],[-.36,.87],[-.55,.68],[-.77,.67],[-.74,.41],[-1.04,.25]];
    const a=(rand()-.5)*1.05,ca=Math.cos(a),sa=Math.sin(a);
    const edge=base.map(([x,z])=>{const s=.87+rand()*.26; x*=s; z*=s;return [128+83*(x*ca-z*sa),128+83*(x*sa+z*ca)];});
    const N=edge.length;
    const ring=(scale,offsetX=0,offsetY=0)=>edge.map(([x,y])=>[128+(x-128)*scale+offsetX,128+(y-128)*scale+offsetY]);
    const outline=(points)=>{g.beginPath();points.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();};
    const poly=(points,color)=>{outline(points);g.fillStyle=color;g.fill();};
    const shade=(v,alpha=1)=>'rgba('+Math.round(v*1.04)+','+Math.round(v*.99)+','+Math.round(v*.88)+','+alpha+')';
    // Thin eroded shoulders with branching, tapered cracks extending into the existing road.
    const rim=ring(1.075),lip=ring(1),wall=edge.map(([x,y])=>{const k=.74+rand()*.16;return [128+(x-128)*k+3,128+(y-128)*k-5];});
    poly(rim,'rgba(37,32,27,.58)');
    for(let i=0;i<N;i++){
      const p=edge[i],dx=p[0]-128,dy=p[1]-128,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
      if(rand()<.53){
        const branch=10+rand()*29,q=[[p[0],p[1]]];let x=p[0],y=p[1];
        for(let k=0;k<4;k++){const d=branch*(.14+rand()*.16);x+=ux*d+uy*(rand()-.5)*9;y+=uy*d-ux*(rand()-.5)*9;q.push([x,y]);}
        for(let k=0;k<4;k++){
          g.lineWidth=2.6-k*.55;g.strokeStyle=shade(19,.83-k*.13);
          g.beginPath();g.moveTo(...q[k]);g.lineTo(...q[k+1]);g.stroke();
        }
        if(rand()<.8){g.strokeStyle=shade(30,.66);g.lineWidth=1.1;g.beginPath();g.moveTo(...q[2]);g.lineTo(q[2][0]+ux*9+uy*13,q[2][1]+uy*9-ux*13);g.lineTo(q[2][0]+ux*18+uy*18,q[2][1]+uy*18-ux*18);g.stroke();}
      }
      // Scattered angular asphalt chips beyond the fractured edge.
      for(let k=0;k<4;k++){const d=3+rand()*13,side=(rand()-.5)*13,x=p[0]+ux*d+uy*side,y=p[1]+uy*d-ux*side,r=.8+rand()*3.1;
        poly([[x-r,y],[x-.22*r,y-r],[x+r,y-.35*r],[x+.61*r,y+r]],shade(31+rand()*32,.67+rand()*.32));
      }
    }
    // Cut faces: angular asphalt plates with lighter exposed aggregate on the far-facing slope.
    poly(lip,'#292722');
    for(let i=0;i<N;i++){
      const j=(i+1)%N,p=lip[i],q=lip[j],u=wall[i],v=wall[j],dy=(p[1]+q[1])*.5-128;
      const light=.46+.42*dy/90;
      const t=39+light*39+rand()*12;
      poly([p,q,v,u],shade(t));
      poly([p,q,[q[0]*.66+v[0]*.34,q[1]*.66+v[1]*.34],[p[0]*.66+u[0]*.34,p[1]*.66+u[1]*.34]],shade(t*.61));
      const exposed=dy>9||rand()<.21;
      if(exposed){g.strokeStyle=shade(t+19,.82);g.lineWidth=.8+rand()*1.2;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();}
      g.strokeStyle=shade(19,.91);g.lineWidth=.65+rand();g.beginPath();g.moveTo(...p);g.lineTo(...u);g.stroke();
      // Stone grains embedded in the broken cross-section.
      for(let k=0;k<9;k++){const f=rand(),d=.17+rand()*.80,x=(p[0]+(q[0]-p[0])*f)*(1-d)+(u[0]+(v[0]-u[0])*f)*d,y=(p[1]+(q[1]-p[1])*f)*(1-d)+(u[1]+(v[1]-u[1])*f)*d,r=.55+rand()*1.8;
        g.fillStyle=shade(t*(.62+rand()*.95));g.fillRect(x,y,r*1.2,r);
      }
    }
    // Deep shadow at the base of the vertical fracture, uneven gritty sub-base, no circular outline.
    g.save();outline(wall);g.clip();
    const floor=g.createLinearGradient(0,63,0,193);
    floor.addColorStop(0,'#0a0908');floor.addColorStop(.31,'#1a1814');
    floor.addColorStop(.70,'#4a3c2a');floor.addColorStop(1,'#766048');
    g.fillStyle=floor;g.fillRect(37,33,184,190);
    for(let i=0;i<550;i++){
      const x=52+rand()*152,y=49+rand()*158,r=.5+rand()*2.1,v=11+Math.max(0,y-103)*.45+rand()*24;
      g.fillStyle=shade(v,.55+rand()*.35);g.fillRect(x,y,r*1.6,r);
    }
    for(let i=0;i<21;i++){const x=66+rand()*124,y=60+rand()*137,r=1.5+rand()*4.1;
      poly([[x-r,y],[x,y-r],[x+r,y-.3*r],[x+.38*r,y+r]],shade(16+Math.max(0,y-112)*.55+rand()*24));
      g.strokeStyle=shade(45,.45);g.lineWidth=.65;g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y-r);g.lineTo(x+r,y-.3*r);g.stroke();
    }
    g.restore();
    // Inner contact shadow broken by loose chunks resting on the bottom.
    g.strokeStyle='rgba(8,8,7,.82)';g.lineWidth=3.2;outline(wall);g.stroke();
    for(let i=0;i<6;i++){const j=(i*4+variant)%N,p=wall[j],x=p[0]+(128-p[0])*.17,y=p[1]+(128-p[1])*.17,r=2.4+rand()*4.8;
      poly([[x-r-1,y+2],[x+r+2,y+3],[x+r,y+r+3],[x-r,y+r]],'rgba(3,3,3,.74)');
      poly([[x-r,y],[x-.4*r,y-r],[x+.65*r,y-.68*r],[x+r,y+.3*r],[x+.1*r,y+r],[x-.85*r,y+.42*r]],shade(40+rand()*15));
      poly([[x-r,y],[x-.4*r,y-r],[x+.65*r,y-.68*r],[x+.1*r,y-.1*r]],shade(62+rand()*13));
    }
    const t=new THREE.CanvasTexture(c);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=2;
    t.name='fragmented-asphalt-'+variant;cache[variant]=t;
  }
  const size=radius*3.08,geometry=new THREE.PlaneGeometry(size,size,6,6);
  geometry.rotateX(-Math.PI/2);
  const material=new THREE.MeshLambertMaterial({map:cache[variant],color:0xffffff,transparent:true,alphaTest:.08,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,emissive:0x0b0a08});
  const mesh=new THREE.Mesh(geometry,material);mesh.name='broken-asphalt-pothole';
  // If a ground-light ribbon is used, set renderOrder after that ribbon (e.g. 1.35)
  // in the host renderer. Keep depthTest to avoid drawing over vehicles.
  mesh.userData.tbtNoBatch=true;
  return mesh;
}

// Re-run when the road moves/deforms, not on every frame in a static world.
function drapeRoadPothole(mesh,x,z,heightAt,clearance=.06) {
  const base=heightAt(x,z),p=mesh.geometry.attributes.position;
  mesh.position.set(x,base,z);
  for(let i=0;i<p.count;i++){
    const y=heightAt(x+p.getX(i),z+p.getZ(i));
    p.setY(i,y-base+clearance);
  }
  p.needsUpdate=true;
  mesh.geometry.computeVertexNormals();
  mesh.geometry.computeBoundingSphere();
}
```

Подключение к существующему hazard-фабрикатору: вместо цилиндра/тора создать `h.mesh = createRoadPothole(THREE, { radius: h.row.radius, variant: stableHazardSeed })`, добавить в сцену, при привязке к дороге вызвать `drapeRoadPothole(h.mesh, hazardWorldX, hazardWorldZ, existingRoadHeightAt)`. Использовать фактическую выборку высоты (включая неровности/повороты), сохранять depthTest; для отдельного проектора фар согласовать порядок прозрачных слоёв, например после проектора, но не поверх машины. Удалять сетку и принадлежащий ей материал вместе с опасностью; общую текстуру освобождать только при завершении использования всеми ямами. В Bullet Car не вводить второй источник координат, физики или урона, не менять исходный радиус наезда без отдельной задачи. Контур рисунка — приблизительно в пределах исходного радиуса, мелкие трещины и обломки могут выходить за него.

Критерий приёмки: при обычной поездке на телефоне яма читается именно как разлом асфальта, имеет неровные края, глубину, осыпь и направленный свет; не похожа на окружность, нарисованную поверх дороги; не мерцает и не плывёт при подъезде, объезде и проезде. Сравнить с утверждённым эскизом пользователя, проверить видимость в свете фар и без них, сохранность остальных игровых элементов и существующего поведения колёс. Не отмечать визуальное соответствие как подтверждённое без реального кадра.

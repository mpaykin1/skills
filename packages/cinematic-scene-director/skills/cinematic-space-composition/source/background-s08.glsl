// Inline into S08 main; requires original planet(), horizon02(), hit(), rx(), ry() and uniforms.
if(view==8){
 bool portrait=res.y>res.x; vec2 center=portrait?vec2(-.40,1.22):vec2(-1.62,.88);
 center+=vec2(-yaw*.15,pitch*.12); vec3 ro=rx(ry(vec3(0,0,4.10),yaw*.25),pitch*.22);
 vec3 fw=normalize(-ro),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);
 vec3 rd=normalize(fw+(rt*(uv.x-center.x)+up*(uv.y-center.y))*.55);
 vec3 bg=vec3(.001,.002,.004);vec3 sun=normalize(vec3(-.48,.80,.40));
 if(hit(ro,rd,1.066).x>0. && hit(ro,rd,1.066).x<100.)bg=max(bg,planet(ro,rd,sun));
 vec2 q=uv+vec2(0.,portrait?.18:.54);
 // The orbit camera looks across a curved cloud deck; the distant globe is behind it.
 vec3 col=horizon02(q,bg);frag=vec4(clamp(pow(max(col,0.),vec3(.82)),0.,1.),1);return;
 }

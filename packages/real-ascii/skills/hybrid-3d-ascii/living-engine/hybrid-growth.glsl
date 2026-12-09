if(mode>=18&&mode<=21){
 float phase=fract(t/18.+seed);float age=smoothstep(0.03,.57,phase)*(1.-smoothstep(.76,.99,phase));
 float g=smoothstep(growWindow.x,max(growWindow.y,growWindow.x+.012),age);
 v=mix(growRoot,p.xyz,g)*i0.w;
 // roots stay fixed; all joined plant segments receive the same height field.
 if(mode==18){float weight=clamp(v.y/2.5,0.,1.);vec2 bend=wi.xy*weight*weight*.15;v.xz+=bend;}
}

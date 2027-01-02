// sRGB plant pigment sampled in local blade UV; no emissive contribution.
void rootedBladePigment(vec2 uv, float tint, out vec4 color, out vec3 n) {
    float h=clamp(uv.y,0.,1.),rib=exp(-abs(uv.x-.5)*18.),margin=smoothstep(.29,.5,abs(uv.x-.5));
    float dry=smoothstep(.86,1.12,tint);
    vec3 root=mix(vec3(.16,.205,.075),vec3(.28,.215,.085),dry);
    vec3 tip=mix(vec3(.47,.54,.235),vec3(.66,.51,.235),dry);
    vec3 leaf=mix(root,tip,smoothstep(.05,.98,h));
    leaf*=.83+.18*h+.16*rib-.12*margin;
    leaf*=.95+.05*sin(h*67.+uv.x*8.+tint*31.);
    color=vec4(leaf,1.);
    n=normalize(vec3((uv.x-.5)*.55,.1*sin(h*8.),1.));
}

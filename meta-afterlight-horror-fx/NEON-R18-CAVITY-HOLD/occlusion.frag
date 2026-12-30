#version 300 es
precision highp float;in vec2 uv;layout(location=0)out vec4 outColor;uniform sampler2D src;uniform sampler2D original;
vec3 blend_difference(vec2 uv, vec3 c1, vec3 c2, float opacity) {
	return opacity*clamp(c2-c1, vec3(0.0), vec3(1.0)) + (1.0-opacity)*c2;
}
void main(){float H=texture(original,uv).r;float B=texture(src,uv).r;float d=blend_difference(uv,vec3(H),vec3(B),1.).r;float a=pow(1.-d,1.5);outColor=vec4(a,a,a,1.);}
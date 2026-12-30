#version 300 es
precision highp float;in vec2 uv;layout(location=0)out vec4 outColor;uniform sampler2D src;uniform sampler2D original;
vec4 sourceAt(vec2 p){return texture(src,p);}
vec4 mm_blur(vec2 uv) {
	float e = 1.0/124.0;
	vec4 rv = vec4(0.0);
	float sum = 0.0;
	float sigma = max(0.000001, 6.0*1.0);
	for (float i = -50.0; i <= 50.0; i += 1.0) {
		float coef = exp(-0.5*(pow(i/sigma, 2.0)))/(6.28318530718*sigma*sigma);
		rv += sourceAt(uv+vec2(i*e, 0.0))*coef;
		sum += coef;
	}
	return rv/sum;
}
void main(){outColor=mm_blur(uv);}
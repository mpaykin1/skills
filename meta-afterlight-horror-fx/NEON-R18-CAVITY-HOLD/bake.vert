#version 300 es
out vec2 uv;void main(){vec2 v=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=v;gl_Position=vec4(v*2.-1.,0,1);}
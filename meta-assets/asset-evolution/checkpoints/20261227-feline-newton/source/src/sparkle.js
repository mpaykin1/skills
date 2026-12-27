import * as T from 'three'
import {at} from './form.js'

export function starburst(p,n){
  const pos=new T.BufferAttribute(new Float32Array(n*3),3)
  const data=new T.BufferAttribute(new Float32Array(n*4),4)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',pos);geo.setAttribute('spark',data)
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
    attribute vec4 spark;
    varying vec3 hue;
    void main(){
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp(spark.w*811./-mv.z,1.,128.);
      hue=spark.rgb;
    }`,
    fragmentShader:`
    varying vec3 hue;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      float r=length(p);
      if(r>1.) discard;
      float star=pow(max(0.,1.-abs(p.x*p.y)*38.),3.);
      float intensity=star*pow(1.-r,2.)+exp(-r*7.47);
      gl_FragColor=vec4(hue*intensity,1.);
    }`
  })
  const o=at(p,new T.Points(geo,material))
  o.frustumCulled=false;o.renderOrder=10
  return {
    set(i,v,r,c,k){
      pos.setXYZ(i,v.x,v.y,v.z)
      data.setXYZW(i,(c.r+.71)*k,(c.g+.63)*k,(c.b+.51)*k,r)
    },
    flush(count){
      o.visible=count>0
      pos.needsUpdate=data.needsUpdate=true
      geo.setDrawRange(0,count)
    }
  }
}

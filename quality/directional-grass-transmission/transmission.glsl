if(agTrans>.5){
 float bladeThin=smoothstep(.14,.86,agUv.y);
 vec3 trans=vec3(0.);
 #if NUM_DIR_LIGHTS > 0
 float back,glow;
 #pragma unroll_loop_start
 for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
  back=max(0.,-dot(normal,normalize(directionalLights[i].direction)));
  glow=back*back*bladeThin*.43;
  trans+=directionalLights[i].color*glow;
 }
 #pragma unroll_loop_end
 #endif
 reflectedLight.directDiffuse+=material.diffuseColor*min(trans,vec3(.62))*vec3(.83,1.0,.68)*RECIPROCAL_PI;
}
// Requires host's existing verified hbl_adjust_levels and existing facade atlas samples.
// Inputs are decoded source atlas scalar channels and source receiver mask (0..1),
// not new textures or geometry. Never call on emissive or wet-ground receivers.
float metaFacadeRunoff(float streakB, float rustB, float mossB, float mask, float height, inout vec3 base){
 vec4 lv=hbl_adjust_levels(vec4(streakB,streakB,rustB,mossB),vec4(.12,.32,.08,.09),vec4(.37,.62,.48,.45),vec4(.83,.92,.95,.94),vec4(0.),vec4(1.));
 float mottling=.66+.34*lv.z;
 float rim=smoothstep(.16,.38,lv.x)*(1.-smoothstep(.53,.81,lv.x))*mask*mottling;
 float dark=smoothstep(.21,.72,lv.y)*mask;
 float lowMineral=(1.-smoothstep(1.0,8.0,height))*(1.-.60*lv.w)*mask;
 float chalk=rim*(.60+.40*lowMineral);
 float support=max(chalk,dark);
 if(support>0.){
  base=mix(base,base*.43+vec3(.14,.125,.104),chalk*.76);
  base*=1.-dark*.61;
 }
 return support;
}

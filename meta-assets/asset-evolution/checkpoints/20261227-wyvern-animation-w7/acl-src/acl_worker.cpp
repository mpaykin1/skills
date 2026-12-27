// ACL 2.1.0 native CPU adapter. Build against reviewed upstream ACL and RTM.
#include <acl/core/ansi_allocator.h>
#include <acl/core/interpolation_utils.h>
#include <acl/core/track_writer.h>
#include <acl/compression/compress.h>
#include <acl/compression/track_array.h>
#include <acl/compression/transform_error_metrics.h>
#include <acl/decompression/decompress.h>
#include <rtm/qvvf.h>
#include <iostream>
#include <fstream>
#include <vector>
#include <iomanip>
#include <cmath>
#include <limits>
#include <utility>
struct Writer : acl::track_writer {
  std::vector<rtm::qvvf> values;
  explicit Writer(unsigned n):values(n,rtm::qvv_identity()){}
  void RTM_SIMD_CALL write_rotation(uint32_t i,rtm::quatf_arg0 q) {values.at(i).rotation=q;}
  void RTM_SIMD_CALL write_translation(uint32_t i,rtm::vector4f_arg0 v) {values.at(i).translation=v;}
  void RTM_SIMD_CALL write_scale(uint32_t i,rtm::vector4f_arg0 v) {values.at(i).scale=v;}
};
int main(int argc,char**argv){
  if(argc!=2) return 1;
  unsigned n,k,m; float rate,precision;
  if(!(std::cin>>n>>k>>m>>rate>>precision)||n<1||n>256||k<2||k>4801||m<2||m>4801||!std::isfinite(rate)||rate<10||rate>120||!(precision>0&&precision<=.005f)) return 2;
  acl::ansi_allocator alloc; acl::track_array_qvvf raw(alloc,n);
  for(unsigned j=0;j<n;++j){
    int parent; float radius; if(!(std::cin>>parent>>radius)||parent< -1||parent>=int(j)||!(radius>0&&radius<=20))return 3;
    acl::track_desc_transformf desc; desc.output_index=j; desc.parent_index=parent<0?acl::k_invalid_track_index:uint32_t(parent);desc.precision=precision;desc.shell_distance=radius;
    auto track=acl::track_qvvf::make_reserve(desc,alloc,k,rate);
    for(unsigned i=0;i<k;++i){float x,y,z,w,tx,ty,tz,sx,sy,sz;if(!(std::cin>>x>>y>>z>>w>>tx>>ty>>tz>>sx>>sy>>sz))return 4;
      track[i]=rtm::qvv_set(rtm::quat_normalize(rtm::quat_set(x,y,z,w)),rtm::vector_set(tx,ty,tz,0.f),rtm::vector_set(sx,sy,sz,0.f));}
    raw[j]=std::move(track);
  }
  auto settings=acl::get_default_compression_settings();settings.optimize_loops=false;acl::qvvf_transform_error_metric metric;settings.error_metric=&metric;
  acl::output_stats stats;acl::compressed_tracks* out=nullptr;
  auto error=acl::compress_track_list(alloc,raw,settings,out,stats);
  if(error.any()||!out||out->get_num_tracks()!=n||out->get_num_samples_per_track()!=k)return 5;
  acl::decompression_context<acl::default_transform_decompression_settings> context;
  if(!context.initialize(*out))return 6;
  const auto size=out->get_size(); if(size==0||size>64u*1024u*1024u)return 7;
  std::ofstream file(argv[1],std::ios::binary);file.write(reinterpret_cast<const char*>(out),size);file.close();if(!file)return 8;
  std::cout<<std::setprecision(17)<<n<<' '<<out->get_duration()<<' '<<size<<'\n';
  for(unsigned i=0;i<m;++i){double t;if(!(std::cin>>t)||!std::isfinite(t)||t<0||t>double(k-1)/rate+1e-6)return 9;
    Writer writer(n);context.seek(float(t),acl::sample_rounding_policy::none);context.decompress_tracks(writer);std::cout<<t;
    for(auto& v:writer.values){float q[4],p[4],s[4];rtm::quat_store(v.rotation,q);rtm::vector_store(v.translation,p);rtm::vector_store(v.scale,s);for(float a:q)std::cout<<' '<<a;for(int j=0;j<3;++j)std::cout<<' '<<p[j];for(int j=0;j<3;++j)std::cout<<' '<<s[j];}std::cout<<'\n';
  }
  alloc.deallocate(out,size);return std::cout?0:10;
}

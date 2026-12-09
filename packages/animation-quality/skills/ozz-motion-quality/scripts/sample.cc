#include <algorithm>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <limits>
#include "ozz/animation/runtime/animation.h"
#include "ozz/animation/runtime/skeleton.h"
#include "ozz/animation/runtime/sampling_job.h"
#include "ozz/animation/runtime/local_to_model_job.h"
#include "ozz/base/containers/vector.h"
#include "ozz/base/io/archive.h"
#include "ozz/base/io/stream.h"
#include "ozz/base/maths/soa_transform.h"
#include "ozz/base/maths/simd_math.h"
#include "ozz/base/span.h"
template<class T> bool load(const char* path,T& value){
  ozz::io::File file(path,"rb"); if(!file.opened()) return false;
  ozz::io::IArchive ar(&file); if(!ar.TestTag<T>()) return false;
  ar >> value; return true;
}
int main(int argc,char** argv){
  if(argc!=3) return 2;
  ozz::animation::Skeleton sk; ozz::animation::Animation an;
  if(!load(argv[1],sk)||!load(argv[2],an)) return 3;
  const int n=sk.num_joints(); const float dur=an.duration();
  if(n<1||n>256||an.num_tracks()!=n||!std::isfinite(dur)||dur<=0) return 4;
  int count=0; if(!(std::cin>>count)||count<2||count>4801) return 5;
  ozz::animation::SamplingJob::Context ctx(n);
  ozz::vector<ozz::math::SoaTransform> local(sk.num_soa_joints());
  ozz::vector<ozz::math::Float4x4> model(n);
  ozz::animation::SamplingJob sample; sample.animation=&an; sample.context=&ctx; sample.output=ozz::make_span(local);
  ozz::animation::LocalToModelJob ltm; ltm.skeleton=&sk; ltm.input=ozz::make_span(local); ltm.output=ozz::make_span(model);
  std::cout<<std::setprecision(std::numeric_limits<double>::max_digits10)<<n<<' '<<dur<<'\n';
  for(int j=0;j<n;++j) std::cout<<std::quoted(sk.joint_names()[j])<<' '<<sk.joint_parents()[j]<<'\n';
  double prev=-1;
  for(int i=0;i<count;++i){
    double t; if(!(std::cin>>t)||!std::isfinite(t)||t<0||t<=prev||t>dur+1e-6) return 6;
    prev=t; sample.ratio=static_cast<float>(std::min(1.,t/dur));
    if(!sample.Run()||!ltm.Run()) return 7;
    std::cout<<t;
    for(const auto& m:model) for(int c=0;c<4;++c){float a[4];ozz::math::StorePtrU(m.cols[c],a);for(float v:a){if(!std::isfinite(v))return 8;std::cout<<' '<<v;}}
    std::cout<<'\n';
  }
  return std::cout?0:9;
}

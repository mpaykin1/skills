#include "vendor/meshoptimizer/src/meshoptimizer.h"
#include <cstddef>
extern "C" void quantgrid(float* out,const float* in,size_t n,float extent,int N){
 float half=float(1<<(N-1)), max=half-1, normalize=(half/max)/extent;
 for(size_t i=0;i<n;i++)out[i]=float(meshopt_quantizeSnorm(in[i]*normalize,N))*extent/half;
}

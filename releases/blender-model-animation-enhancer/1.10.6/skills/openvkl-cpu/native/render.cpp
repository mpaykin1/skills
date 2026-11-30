// Original META GAMES CPU volume projection adapter. OpenVKL 2.0.1.
#include <openvkl/openvkl.h>
#include <openvkl/device/openvkl.h>
#include <algorithm>
#include <cmath>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <vector>
#include <string>
#include <limits>
static void need(bool ok,const char *s){if(!ok)throw std::runtime_error(s);}
static void check(VKLDevice d){need(vklDeviceGetLastErrorCode(d)==VKL_NO_ERROR,"OpenVKL error");}
struct Grid {
 VKLVolume v; VKLSampler s;
 Grid(VKLDevice d,const std::vector<float>& a,int nx,int ny,int nz){
 v=vklNewVolume(d,"structuredRegular");check(d);vklSetVec3i(v,"dimensions",nx,ny,nz);
 vklSetVec3f(v,"gridOrigin",0,0,0);vklSetVec3f(v,"gridSpacing",1,1,1);
 auto data=vklNewData(d,a.size(),VKL_FLOAT,a.data(),VKL_DATA_DEFAULT,0);check(d);
 vklSetData(v,"data",data);vklRelease(data);vklCommit(v);check(d);
 s=vklNewSampler(v);vklSetInt(s,"filter",VKL_FILTER_LINEAR);vklCommit(s);check(d);
 }
 ~Grid(){vklRelease(s);vklRelease(v);}
 float get(const vkl_vec3f &p)const{float x=vklComputeSample(&s,&p,0,0.f);need(std::isfinite(x)&&x>=-1e-6f,"invalid volume sample");return std::max(x,0.f);}
};
int main(int argc,char**argv){try{
 need(argc==10,"usage: meta_vkl_cpu fields.f32 output.f32 nx ny nz voxel_m scale extinction emission");
 int nx=std::stoi(argv[3]),ny=std::stoi(argv[4]),nz=std::stoi(argv[5]),scale=std::stoi(argv[7]);
 float voxel=std::stof(argv[6]),ext=std::stof(argv[8]),em=std::stof(argv[9]);
 need(nx>=2&&nx<=64&&ny>=2&&ny<=64&&nz>=2&&nz<=64&&scale>=1&&scale<=4&&std::isfinite(voxel)&&voxel>0&&voxel<=2&&ext>0&&ext<=20&&em>0&&em<=30,"limits");
 size_t n=size_t(nx)*ny*nz;std::vector<float>d(n),f(n);
 std::ifstream in(argv[1],std::ios::binary);need(bool(in.read(reinterpret_cast<char*>(d.data()),n*4))&&bool(in.read(reinterpret_cast<char*>(f.data()),n*4))&&in.peek()==EOF,"field bytes");
 for(auto *a:{&d,&f})for(float v:*a)need(std::isfinite(v)&&v>=0&&v<=10000,"field value");
 vklInit();VKLDevice dev=vklNewDevice("cpu");need(dev!=nullptr,"no CPU device");vklDeviceSetInt(dev,"numThreads",4);vklCommitDevice(dev);check(dev);
 int w=nx*scale,h=ny*scale,steps=nz*2;float ds=voxel*.5f;std::vector<float> out(size_t(w)*h*4);
 {Grid smoke(dev,d,nx,ny,nz),fire(dev,f,nx,ny,nz);
 for(int y=0;y<h;y++)for(int x=0;x<w;x++){
 float px=std::clamp((x+.5f)/scale-.5f,0.f,float(nx-1));float py=std::clamp(ny-(y+.5f)/scale-.5f,0.f,float(ny-1));
 float trans=1,r=0,g=0,b=0;
 for(int k=0;k<steps&&trans>1e-5f;k++){
 float pz=std::clamp(nz-(k+.5f)*.5f-.5f,0.f,float(nz-1));vkl_vec3f p={px,py,pz};
 float den=smoke.get(p),fl=fire.get(p);float sd=den*ext,fd=fl*em,st=sd+fd;
 if(st<=1e-8f)continue;float a=-std::expm1(-st*ds),hot=fd/st;float heat=1-std::exp(-fl);
 // Art-directed linear source radiance; not a physical blackbody or scattering solver.
 r+=trans*a*((1-hot)*.12f+hot*(1.5f+5*heat));g+=trans*a*((1-hot)*.10f+hot*(.22f+2.4f*heat));b+=trans*a*((1-hot)*.09f+hot*(.025f+.55f*heat));trans*=1-a;
 }
 float a=1-trans;size_t i=(size_t(y)*w+x)*4;if(a>1e-6f){out[i]=r/a;out[i+1]=g/a;out[i+2]=b/a;out[i+3]=a;}
 }check(dev);}
 vklReleaseDevice(dev);std::ofstream dest(argv[2],std::ios::binary);need(bool(dest.write(reinterpret_cast<const char*>(out.data()),out.size()*4)),"output write");return 0;
 }catch(const std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}

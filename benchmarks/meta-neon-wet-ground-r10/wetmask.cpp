#include "upstream/Cpp/FastNoiseLite.h"
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <algorithm>
int main(){
 FastNoiseLite shape(84017), detail(91011), warp(2173),cells(78119);
 shape.SetNoiseType(FastNoiseLite::NoiseType_OpenSimplex2S);shape.SetFrequency(.12f);shape.SetFractalType(FastNoiseLite::FractalType_FBm);shape.SetFractalOctaves(3);shape.SetFractalGain(.45f);
 detail.SetNoiseType(FastNoiseLite::NoiseType_OpenSimplex2);detail.SetFrequency(.54f);
 warp.SetDomainWarpType(FastNoiseLite::DomainWarpType_OpenSimplex2);warp.SetFrequency(.09f);warp.SetDomainWarpAmp(5.8f);warp.SetFractalType(FastNoiseLite::FractalType_DomainWarpProgressive);warp.SetFractalOctaves(2);
 cells.SetNoiseType(FastNoiseLite::NoiseType_Cellular);cells.SetFrequency(.105f);cells.SetCellularReturnType(FastNoiseLite::CellularReturnType_Distance);
 constexpr int N=256;
 FILE* f=fopen("wetmask.rg","wb");
 for(int z=0;z<N;z++)for(int x=0;x<N;x++){
  float a=(float(x)+.5f)*160.f/N-80.f,b=(float(z)+.5f)*160.f/N-80.f,u=a,v=b;warp.DomainWarp(u,v);
  float s=shape.GetNoise(u,v),q=cells.GetNoise(u,v),d=detail.GetNoise(a,b);
  float w=std::clamp(.56f+.57f*s-.18f*(q+.5f)+.075f*d,0.f,1.f);
  uint8_t p[2]={(uint8_t)std::lround(w*255.f),(uint8_t)std::lround(std::clamp(.5f+.5f*d,0.f,1.f)*255.f)};
  fwrite(p,1,2,f);
 }fclose(f);
}

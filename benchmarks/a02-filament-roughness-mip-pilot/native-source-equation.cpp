/*
 * Adapted mathematical kernel only from Google Filament v1.82.0, tools/roughness-prefilter/src/main.cpp
 * commit 7784a775b8ccc6ef5c88570c405384dd13924970, blob 1ef6fb32443fa26d2c8e57163f55621d7261df26.
 * Copyright (C) 2015 The Android Open Source Project
 * Licensed under Apache License, Version 2.0. See upstream/LICENSE-Filament.
 * This is a small exact-equation CPU test, not the official Filament executable.
 */
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <vector>
float normalFiltering(float roughness,float variance,float threshold){
    return std::sqrt(roughness*roughness+std::min(2.0f*variance,threshold*threshold));
}
std::vector<uint8_t> read(const char*p){std::ifstream s(p,std::ios::binary);if(!s)throw std::runtime_error("read");return std::vector<uint8_t>((std::istreambuf_iterator<char>(s)),{});}
int main(int argc,char**argv){
 try{
  if(argc!=8)throw std::runtime_error("normal rgba, orm rgba, size, crop start, crop size, level, output f32");
  auto n=read(argv[1]),m=read(argv[2]);int N=std::stoi(argv[3]),start=std::stoi(argv[4]),S=std::stoi(argv[5]),level=std::stoi(argv[6]);if(N<1||N>2048||S<1||start<0||start+S>N||level<0||level>10)throw std::runtime_error("invalid extent");
  if(n.size()!=size_t(N)*N*4||m.size()!=n.size())throw std::runtime_error("wrong source length");int f=1<<level;if(S%f)throw std::runtime_error("crop not divisible by footprint");std::vector<float> out;
  for(int y=0;y<S;y+=f)for(int x=0;x<S;x+=f){float nx=0,ny=0,nz=0,r=0;
   for(int j=0;j<f;j++)for(int i=0;i<f;i++){size_t k=4*(size_t(start+y+j)*N+start+x+i);float a=n[k]/127.5f-1,b=n[k+1]/127.5f-1,c=n[k+2]/127.5f-1,mag=std::sqrt(a*a+b*b+c*c);if(mag<=1e-9f)throw std::runtime_error("invalid zero normal");nx+=a/mag;ny+=b/mag;nz+=c/mag;r+=m[k+1]/255.f;}
   float scale=1.f/(f*f);nx*=scale;ny*=scale;nz*=scale;r*=scale;float R=std::sqrt(nx*nx+ny*ny+nz*nz),variance=0;
   if(R<1.f){float r2=R*R,kappa=(3.f*R-R*r2)/(1.f-r2);variance=.25f/kappa;}
   float filtered=level==0?r:normalFiltering(r,variance,.2f);if(!std::isfinite(filtered))throw std::runtime_error("nonfinite");out.push_back(filtered);
  }
  std::ofstream o(argv[7],std::ios::binary);o.write(reinterpret_cast<char*>(out.data()),out.size()*4);if(!o)throw std::runtime_error("write");return 0;
 }catch(std::exception&e){std::cerr<<e.what()<<'\n';return 2;}
}

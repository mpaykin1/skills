#include "FFWaveGrid.h"
#include <fstream>
#include <iostream>
#include <iomanip>
#include <string>
int main(int argc,char**argv){if(argc!=2)return 1;FFWaveGrid g;g.Initialize(128,128,.25f);g.WaveSpeed=(2.4f/.25f)*(2.4f/.25f)/9.8f;for(int i=0;i<=256;i++){if(i==0)g.AddDisturbance(64,64,.23f,4);if(i==31)g.AddDisturbance(3,70,-.09f,3);g.Tick(1.f/64.f);if(i==0||i==7||i==31||i==63||i==127||i==255){std::string path=std::string(argv[1])+"/original-"+std::to_string(i+1)+".bin";std::ofstream f(path,std::ios::binary);auto& h=g.GetHeightGrid();auto& v=g.GetVelocityGrid();f.write((const char*)h.GetData(),h.Num()*sizeof(float));f.write((const char*)v.GetData(),v.Num()*sizeof(float));std::cout<<i+1<<" "<<std::setprecision(8)<<g.GetHeight(64,64)<<" "<<g.GetHeight(65,64)<<"\n";}}}

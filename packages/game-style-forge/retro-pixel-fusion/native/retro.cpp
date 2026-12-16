#include "pixatto/image_processing.hpp"
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <iterator>
#include <algorithm>
#include <array>
using namespace pixatto;
int main(int argc,char** argv) try {
 if(argc!=11) throw std::runtime_error("usage: retro WIDTH HEIGHT INPUT_RGBA OUTPUT_RGBA BLOCK MODE AMOUNT COLORS PALETTE_HEX SEED");
 int w=std::stoi(argv[1]),h=std::stoi(argv[2]),block=std::stoi(argv[5]),mode=std::stoi(argv[6]),colors=std::stoi(argv[8]);
 float amount=std::stof(argv[7]);
 if(w<1||h<1||w>8192||h>8192||block<1||block>256||mode<0||mode>23||colors<0||colors>256||!(amount>=0&&amount<=1)) throw std::runtime_error("invalid settings");
 std::ifstream in(argv[3],std::ios::binary); if(!in) throw std::runtime_error("input missing");
 Image source; source.width=w;source.height=h;
 source.rgba.resize(static_cast<size_t>(w)*h*4);
 if(!in.read(reinterpret_cast<char*>(source.rgba.data()),source.rgba.size())||in.peek()!=EOF) throw std::runtime_error("wrong RGBA byte count");
 ProcessSettings p;p.pixel_size=block;p.dither_mode=static_cast<DitherMode>(mode);p.dither_amount=amount;p.reduction_max_colors=colors;p.preserve_transparency=true;p.blue_noise_seed=static_cast<uint32_t>(std::stoul(argv[10]));
 if(std::string(argv[9])!="-"){
  std::ifstream pal(argv[9]);if(!pal)throw std::runtime_error("palette missing");
  std::string line;while(std::getline(pal,line)){if(!line.empty()&&line.back()=='\r')line.pop_back();if(line.empty())continue;if(line[0]=='#')line.erase(0,1);if(line.size()!=6||line.find_first_not_of("0123456789abcdefABCDEF")!=std::string::npos)throw std::runtime_error("expected RRGGBB");
  auto c=std::stoul(line,nullptr,16);p.palette.push_back({static_cast<uint8_t>(c>>16),static_cast<uint8_t>(c>>8),static_cast<uint8_t>(c),255});}
  if(p.palette.empty()||p.palette.size()>256)throw std::runtime_error("palette size must be 1..256");p.use_palette=true;
 }
 Image out=process_image_collapsed(source,p);
 if(out.width!=(w+block-1)/block||out.height!=(h+block-1)/block||out.rgba.size()!=static_cast<size_t>(out.width)*out.height*4)throw std::runtime_error("bad result");
 // The upstream alpha conversion is binary. Restore continuous alpha from the original block.
 for(int y=0;y<out.height;y++)for(int x=0;x<out.width;x++){
   unsigned sum=0,n=0;for(int j=y*block;j<std::min(h,(y+1)*block);j++)for(int i=x*block;i<std::min(w,(x+1)*block);i++){sum+=source.rgba[(static_cast<size_t>(j)*w+i)*4+3];n++;}
   out.rgba[(static_cast<size_t>(y)*out.width+x)*4+3]=static_cast<uint8_t>((sum+n/2)/n);
 }
 std::ofstream f(argv[4],std::ios::binary);if(!f.write(reinterpret_cast<const char*>(out.rgba.data()),out.rgba.size()))throw std::runtime_error("write failed");
 std::cout<<out.width<<" "<<out.height<<"\n";return 0;
}catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}

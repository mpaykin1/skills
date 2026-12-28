/* META development-only CPU transport profiler. No asset bytes embedded,
   network listener, dynamic instrumentation, GPU hooks or game/runtime dependency. */
#include "microprofile.h"
#include <zlib.h>
#include <openssl/evp.h>
#include <algorithm>
#include <array>
#include <chrono>
#include <cstdint>
#include <ctime>
#include <exception>
#include <fstream>
#include <iostream>
#include <iterator>
#include <stdexcept>
#include <string>
#include <vector>
using Bytes=std::vector<unsigned char>;
using Clock=std::chrono::steady_clock;
MICROPROFILE_DEFINE(total,"META Atlas transport","Transport total",MP_YELLOW);
MICROPROFILE_DEFINE(gzip_pack,"META Atlas transport","gzip9 pack",MP_GREEN);
MICROPROFILE_DEFINE(b64_pack,"META Atlas transport","base64 encode",MP_BLUE);
MICROPROFILE_DEFINE(b64_unpack,"META Atlas transport","base64 decode",MP_CYAN);
MICROPROFILE_DEFINE(gzip_unpack,"META Atlas transport","gzip unpack",MP_ORANGE);
MICROPROFILE_DEFINE(sha,"META Atlas transport","SHA256 source",MP_MAGENTA);
MICROPROFILE_DEFINE(compare,"META Atlas transport","Exact byte gate",MP_RED);
static void check(bool cond,const char* message){if(!cond)throw std::runtime_error(message);}
static Bytes read(const char* p){std::ifstream f(p,std::ios::binary);check(!!f,"input unavailable");return Bytes(std::istreambuf_iterator<char>(f),{});}
static auto digest(const Bytes& b){std::array<unsigned char,32> d{};unsigned n=0;check(EVP_Digest(b.data(),b.size(),d.data(),&n,EVP_sha256(),nullptr)==1&&n==32,"sha");return d;}
static std::string hex(const std::array<unsigned char,32>& b){static const char h[]="0123456789abcdef";std::string r;for(auto i:b){r+=h[i>>4];r+=h[i&15];}return r;}
struct Pipeline {
 const Bytes &input,&expectedGzip,&expectedB64;
 const std::array<unsigned char,32> expectedHash;
 Bytes gzip,b64,decoded,unpacked;
 explicit Pipeline(const Bytes& i,const Bytes& g,const Bytes& b):input(i),expectedGzip(g),expectedB64(b),expectedHash(digest(i)),
 gzip(compressBound(i.size())+32),b64(((gzip.size()+2)/3)*4+1),decoded(gzip.size()+3),unpacked(i.size()+1) {
  check(!i.empty()&&i.size()<64*1024*1024&&g.size()<gzip.size(),"input limits");
 }
 size_t execute(){
   MICROPROFILE_SCOPE(total);
   size_t gz=0,encoded=0,dec=0,out=0;
   {
     MICROPROFILE_SCOPE(gzip_pack);
     z_stream z{};check(deflateInit2(&z,9,Z_DEFLATED,31,8,Z_DEFAULT_STRATEGY)==Z_OK,"gzip initialize");
     gz_header gh{};gh.time=0;gh.os=3;check(deflateSetHeader(&z,&gh)==Z_OK,"canonical gzip header");
     z.next_in=const_cast<Bytef*>(input.data());z.avail_in=input.size();z.next_out=gzip.data();z.avail_out=gzip.size();
     const auto status=deflate(&z,Z_FINISH);gz=z.total_out;deflateEnd(&z);check(status==Z_STREAM_END,"gzip complete");
   }
   {
     MICROPROFILE_SCOPE(b64_pack);
     const auto rc=EVP_EncodeBlock(b64.data(),gzip.data(),gz);
     check(rc>0,"base64 encode");encoded=rc;
   }
   {
     MICROPROFILE_SCOPE(b64_unpack);
     const auto rc=EVP_DecodeBlock(decoded.data(),b64.data(),encoded);
     check(rc>0,"base64 decode");dec=rc-(b64[encoded-1]=='=')-(b64[encoded-2]=='=');
   }
   {
     MICROPROFILE_SCOPE(gzip_unpack);
     z_stream z{};check(inflateInit2(&z,31)==Z_OK,"gzip unpack initialize");
     z.next_in=decoded.data();z.avail_in=dec;z.next_out=unpacked.data();z.avail_out=unpacked.size();
     const auto status=inflate(&z,Z_FINISH);out=z.total_out;const auto used=z.total_in;inflateEnd(&z);
     check(status==Z_STREAM_END&&used==dec,"gzip unpack complete");
   }
   std::array<unsigned char,32> actualHash{};
   {
     MICROPROFILE_SCOPE(sha);
     unsigned n=0;check(EVP_Digest(unpacked.data(),out,actualHash.data(),&n,EVP_sha256(),nullptr)==1&&n==32,"sha roundtrip");
   }
   {
     MICROPROFILE_SCOPE(compare);
     check(gz==expectedGzip.size()&&std::equal(gzip.begin(),gzip.begin()+gz,expectedGzip.begin()),"exact gzip differs");
     check(encoded==expectedB64.size()&&std::equal(b64.begin(),b64.begin()+encoded,expectedB64.begin()),"exact base64 differs");
     check(dec==gz&&std::equal(decoded.begin(),decoded.begin()+dec,gzip.begin()),"decode differs");
     check(out==input.size()&&std::equal(unpacked.begin(),unpacked.begin()+out,input.begin()),"raw differs");
     check(actualHash==expectedHash,"sha differs");
   }
   return encoded;
 }
};
int main(int argc,char** argv){
 try{
  check(argc==6,"usage: profile <raw> <gzip> <b64> <iterations> <capture-prefix-or-dash>");
  const auto input=read(argv[1]),gz=read(argv[2]),b64=read(argv[3]);Pipeline p(input,gz,b64);
  const unsigned n=std::stoul(argv[4]);check(n>=10&&n<=100,"iterations allowed 10..100");
  const std::string prefix=argv[5];
#if MICROPROFILE_ENABLED
  MicroProfileInit();MicroProfileOnThreadCreate("META transport worker");
  MicroProfileSetEnableAllGroups(0);
  MicroProfileForceEnableGroup("META Atlas transport",MicroProfileTokenTypeCpu);
  MicroProfileFlip(nullptr);
#endif
  for(unsigned i=0;i<3;i++){p.execute();MicroProfileFlip(nullptr);}
  std::vector<double> wall,cpu;
  for(unsigned i=0;i<n;i++){
   auto a=Clock::now();auto c0=std::clock();p.execute();MicroProfileFlip(nullptr);
   wall.push_back(std::chrono::duration<double,std::milli>(Clock::now()-a).count());
   cpu.push_back(1000.0*(std::clock()-c0)/CLOCKS_PER_SEC);
  }
  std::cout<<"META_RESULT "<<"mode="<<MICROPROFILE_ENABLED<<" iterations="<<n<<" source_bytes="<<input.size()
   <<" gzip_bytes="<<gz.size()<<" base64_bytes="<<b64.size()<<" exact=1 source_sha="<<hex(p.expectedHash)
   <<" gzip_sha="<<hex(digest(gz))<<" b64_sha="<<hex(digest(b64))<<" zlib="<<zlibVersion()<<"\n";
  for(unsigned i=0;i<n;i++)std::cout<<"META_TIMING "<<i<<" "<<wall[i]<<" "<<cpu[i]<<"\n";
#if MICROPROFILE_ENABLED
  if(prefix!="-")MicroProfileDumpFileImmediately((prefix+".html").c_str(),n+12,(prefix+".csv").c_str(),n+12,nullptr);
  MicroProfileOnThreadExit();MicroProfileShutdown();
#endif
  return 0;
 }catch(const std::exception& e){std::cerr<<"FAIL: "<<e.what()<<"\n";return 2;}
}

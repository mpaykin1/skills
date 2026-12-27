from pathlib import Path
s=Path('source/Source/Bloom/Silkwind.cpp').read_text()
start=s.index('            float t=Beat-(Rear?.467f:.0f);')
end=s.index('            flap=FQuat',start)
wing=s[start:end].replace('Ride.T','T').replace('Elapsed','elapsed')
tempo=s[s.index('    float Tempo=FMath::Lerp(18.07f'):s.index('    if(T>1.69f')]
tempo=tempo.replace('Ride.Beat','Beat').replace('Ride.Lift','Lift')
header=r'''#include <algorithm>
#include <cmath>
#include <cstdio>
namespace FMath{
 float Lerp(float a,float b,float t){return a+(b-a)*t;}
 float SmoothStep(float a,float b,float x){x=std::clamp((x-a)/(b-a),0.f,1.f);return x*x*(3.f-2.f*x);}
 float Sin(float x){return std::sin(x);} float Cos(float x){return std::cos(x);}
}
float Ease(float a,float b,float x){return FMath::SmoothStep(a,b,x);}
float Pulse(float a,float b,float c,float d,float x){return Ease(a,b,x)*(1.f-Ease(c,d,x));}
float wing(float T,float elapsed,float Beat,bool Rear,float Sign,float Carry,float QuietWing){
'''
main=r'''
 return Sign* Tilt*3.14159265358979323846/180.;
}
int main(){
 float Dt=1.f/120.f,Beat=0.f,T=0.f,Lift=0.f,F=1.f;
 for(int i=0;i<=4147;i++){
  float Carry=Pulse(.084f,.94f,33.81f,34.546f,T);
  printf("%.9g %.9g %.9g %.9g %.9g %.9g\n",T,Beat,wing(T,T,Beat,false,-1,Carry,0),wing(T,T,Beat,true,-1,Carry,0),wing(T,T,Beat,false,1,Carry,0),wing(T,T,Beat,true,1,Carry,0));
'''
footer=r'''
 T+=Dt;
 }
 for(int i=0;i<=480;i++){
 float t=i/120.f;
 printf("%.9g %.9g %.9g %.9g %.9g %.9g\n",t,t*18.07f,wing(-1.f,t,t*18.07f,false,-1,0,0),wing(-1.f,t,t*18.07f,true,-1,0,0),wing(-1.f,t,t*18.07f,false,1,0,0),wing(-1.f,t,t*18.07f,true,1,0,0));
 }
}
'''
Path('native_motion.cpp').write_text(header+wing+main+tempo+footer)

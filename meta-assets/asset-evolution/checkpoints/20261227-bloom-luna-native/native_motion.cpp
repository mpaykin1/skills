#include <algorithm>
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
            float t=Beat-(Rear?.467f:.0f);
            float Wave=FMath::Sin(t)+.092f*FMath::Sin(2.f*t+.18f);
            float Glide=Pulse(8.451f,9.815f,11.922f,13.66f,T)+Pulse(26.f,27.31f,29.9f,31.632f,T);
            Wave=FMath::Lerp(Wave,Wave*.46f-.28f,Glide);
            // Short cupping beats under the caps and two long banks in the clearing.
            float Cup=Pulse(.772f,1.469f,8.18f,9.228f,T)+Pulse(27.951f,30.01f,33.341f,34.28f,T);
            Wave=FMath::Lerp(Wave,Wave*.658f+.283f,Cup);
            float Tilt=FMath::Lerp((24.f-15.f*Carry)+(Rear?28.2f:38.1f)*Wave,
                41.f+7.f*FMath::Sin(elapsed*3.24),QuietWing);

 return Sign* Tilt*3.14159265358979323846/180.;
}
int main(){
 float Dt=1.f/120.f,Beat=0.f,T=0.f,Lift=0.f,F=1.f;
 for(int i=0;i<=4147;i++){
  float Carry=Pulse(.084f,.94f,33.81f,34.546f,T);
  printf("%.9g %.9g %.9g %.9g %.9g %.9g\n",T,Beat,wing(T,T,Beat,false,-1,Carry,0),wing(T,T,Beat,true,-1,Carry,0),wing(T,T,Beat,false,1,Carry,0),wing(T,T,Beat,true,1,Carry,0));
    float Tempo=FMath::Lerp(18.07f,7.127f,Ease(.84f,2.301f,T))*F;
    float PreviousBeat=Beat;
    Beat+=Dt*(Tempo+.67f*FMath::Cos(.878f*T));

 T+=Dt;
 }
 for(int i=0;i<=480;i++){
 float t=i/120.f;
 printf("%.9g %.9g %.9g %.9g %.9g %.9g\n",t,t*18.07f,wing(-1.f,t,t*18.07f,false,-1,0,0),wing(-1.f,t,t*18.07f,true,-1,0,0),wing(-1.f,t,t*18.07f,false,1,0,0),wing(-1.f,t,t*18.07f,true,1,0,0));
 }
}

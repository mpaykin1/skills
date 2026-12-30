#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>
using int32=int32_t;
#define FLUIDFORGE_API
#define TEXT(x) x
#define PI 3.14159265358979323846f
#define UE_LOG(...) ((void)0)
template<typename T>class TArray {std::vector<T> v;public:void Init(T fill,int32 n){v.assign(n,fill);}T& operator[](int32 i){return v.at(i);}const T& operator[](int32 i)const{return v.at(i);}const T* GetData()const{return v.data();}int32 Num()const{return static_cast<int32>(v.size());}};
struct FMath{static float Min(float a,float b){return std::min(a,b);}static float Clamp(float a,float l,float h){return std::clamp(a,l,h);}static float Sqrt(float x){return std::sqrt(x);}static float Square(float x){return x*x;}static float Cos(float x){return std::cos(x);}};

// Excerpts from pinned MIT MallangPhysics shader, only HLSL scalar functions.
#include <cmath>
#include <algorithm>
using std::abs; using std::max;using std::min;
// HLSL scalar literals use float; C++ explicit overload preserves behavior.
float saturate(float x){return std::fmin(1.f,std::fmax(0.f,x));}
float max(float a,double b){return std::fmax(a,float(b));}
float min(float a,double b){return std::fmin(a,float(b));}
#define SB_PRESS_OVERSHOOT 1.3f
float SB_CompactC2(float NormalizedDistance)
{
    float Q = saturate(NormalizedDistance);
    float OneMinusQ = 1.0 - Q;
    float W = OneMinusQ * OneMinusQ;
    W *= W;
    return NormalizedDistance < 1.0 ? W * (1.0 + 4.0 * Q) : 0.0;
}
float SB_SurfaceAttachWeight(float EnvelopeDistance, float AttachRange)
{
    return SB_CompactC2(saturate(abs(EnvelopeDistance) / max(AttachRange, 1e-3) * 2.0 - 1.0));
}
float SB_SurfaceFleshGate(float PaintGain)
{
    return PaintGain > 0.0 ? 1.0 : 0.0;
}
float SB_SoftLimit(float X, float Limit, float SoftStart)
{
    if (Limit <= 0.0 || X <= 0.0)
    {
        return 0.0;
    }
    float K = saturate(SoftStart) * Limit;
    if (X <= K)
    {
        return X;
    }
    float Span = Limit - K;
    if (Span <= 1e-6)
    {
        return Limit;
    }
    float T = min((X - K) / (2.0 * Span), 1.0);
    return K + Span * (2.0 * T - T * T);
}
float SB_PressLimit(float X, float Exact)
{
    return SB_SoftLimit(X, SB_PRESS_OVERSHOOT * Exact, 1.0 / SB_PRESS_OVERSHOOT);
}
extern "C" {
float c2(float x){return SB_CompactC2(x);}
float attach(float x,float r){return SB_SurfaceAttachWeight(x,r);}
float gate(float x){return SB_SurfaceFleshGate(x);}
float limit(float x,float L,float k){return SB_SoftLimit(x,L,k);}
float press(float x,float e){return SB_PressLimit(x,e);}
}

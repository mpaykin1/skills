#include "BloomStage.h"
#include "Components/SceneComponent.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"

namespace {
    float Ease(float a,float b,float x){return FMath::SmoothStep(a,b,x);}
    float Pulse(float start,float full,float fall,float stop,float x){return Ease(start,full,x)*(1.f-Ease(fall,stop,x));}
    float Lag(float value,float target,float dt,float rate){
        return FMath::Lerp(value,target,1.f-FMath::Exp(-dt*rate));
    }
    FVector Here(double x,double y,double z){return FVector(y,x,z);}
    struct FWindKey {float T;FVector Seat,Eye;float Lens,Bank;};
    // Arc through the opening between two caps. We reserve separate clearances
    // here for the wing tips, the rider's head, steering and the moving lens.
    const FWindKey Sky[]={
        {0.f, Here(4.213,10.411,.707),Here(5.273,6.522,1.656),48.3f,0},
        {1.36f,Here(4.2,10.241,.74),Here(4.887,6.346,1.312),47.f,-1.51f},
        {2.16f,Here(4.26,9.677,1.382),Here(4.513,5.503,1.454),49.f,-1.2f},
        {3.24f,Here(3.864,8.321,1.593),Here(3.57,4.25,1.492),54.f,1.69f},
        {4.77f,Here(2.993,6.279,1.401),Here(2.283,2.107,1.627),55.7f,1.84f},
        {6.39f,Here(1.96,3.622,1.429),Here(1.28,-.596,1.831),54.f,-2.81f},
        {7.93f,Here(1.451,.858,1.754),Here(1.862,-3.196,1.951),54.8f,-3.46f},
        {9.846f,Here(.765,-2.445,2.629),Here(3.236,-5.641,4.381),55.6f,-4.87f},
        {11.619f,Here(-1.786,-3.886,4.611),Here(2.211,-6.423,6.215),54.1f,-3.42f},
        {13.31f,Here(-4.44,-2.73,5.824),Here(-.757,-6.416,7.204),51.4f,1.23f},
        {15.62f,Here(-5.526,1.034,6.558),Here(-3.827,-4.026,7.194),51.4f,3.38f},
        {17.72f,Here(-4.051,6.267,7.432),Here(-5.504,.793,7.512),49.6f,1.17f},
        {19.58f,Here(-.953,9.74,7.61),Here(-5.103,4.374,8.295),51.9f,-3.21f},
        {21.57f,Here(3.534,10.825,7.133),Here(-2.213,8.996,10.351),56.87f,-5.81f},
        {23.47f,Here(6.746,9.126,5.614),Here(2.394,12.74,9.479),58.23f,-3.2f},
        {25.71f,Here(5.721,6.979,3.686),Here(8.571,11.429,7.319),56.34f,2.84f},
        {27.92f,Here(2.861,5.764,2.534),Here(8.178,6.94,5.467),55.25f,5.8f},
        {29.31f,Here(1.749,3.647,1.708),Here(5.504,3.721,5.613),53.66f,2.7f},
        {30.76f,Here(1.541,1.76,1.746),Here(3.294,-1.681,4.971),51.67f,-1.92f},
        {32.37f,Here(.598,.449,.918),Here(.726,-4.125,1.858),50.69f,-2.166f},
        {33.62f,Here(0.,0.,.0),Here(.23,-4.819,1.159),45.1f,-.58f},
        {34.56f,Here(0.,0.,.0),Here(.126,-5.816,1.122),43.f,0}
    };
    FWindKey SkyAt(float t)
    {
        constexpr int Last=UE_ARRAY_COUNT(Sky)-1;
        int i=1;
        while(i<Last&&t>Sky[i].T)++i;
        const auto &A=Sky[FMath::Max(0,i-2)],&B=Sky[i-1],&C=Sky[i],&D=Sky[FMath::Min(Last,i+1)];
        float length=C.T-B.T,f=FMath::Clamp((t-B.T)/length,0.f,1.f);
        float u=i==1?0.f:length/(C.T-A.T),v=i==Last?0.f:length/(D.T-B.T);
        #define DRIFT(k) FMath::CubicInterp(B.k,(C.k-A.k)*u,C.k,(D.k-B.k)*v,f)
        return {t,DRIFT(Seat),DRIFT(Eye),DRIFT(Lens),DRIFT(Bank)};
        #undef DRIFT
    }
    FVector Companion(const FVector& Base,double t)
    {
        // At the cottage, drift alongside Pip so even a long wait at the
        // very last plank keeps Luna and both wingtips clear of the wood.
        const double Porch=Ease(9.43f,10.489f,float(Base.X));
        return Base+Here(.517+.171*FMath::Sin(t*1.58)+.126*Porch,
            .362+.168*FMath::Cos(t*1.265)-.563*Porch,
            .772+.097*FMath::Cos(t*2.63)+.044*FMath::Sin(t*4.5)+.056*Porch);
    }
}
void ABloomStage::Rise()
{
    WakeGlade(true);
    Ride=FGlider();
    Pip.Run=Pip.Rush=0.f;
    Ride.T=0.f;
    Ride.Start=FVector(Pip.Point.Y,Pip.Point.X,Pip.Level);
    Ride.Saddle=Companion(Ride.Start,Elapsed);
    Ride.ApproachYaw=Pip.Yaw;
    Ride.Beat=FMath::Fmod(float(Elapsed)*18.07f,2.f*PI);
    Ride.Attitude=FRotator(0.,Pip.Yaw,0.);
    Ride.Chorus=Elapsed;
    Pip.Speed=FVector2D::ZeroVector;Pip.Buffer=0.f;
    Pip.Perch=-1.f;Pip.Answered=false;
    Note(TEXT("Bell2"),.237f,.75f);
    UE_LOG(LogTemp,Display,TEXT("Bloom | Luna stirred at %.3f"),Elapsed);
}
void ABloomStage::Fly(float Dt,float Ahead,float Strafe,bool Kick)
{
    float T=Ride.T;
    float Free=Pulse(2.58f,4.88f,29.23f,32.f,T);
    // Between the first climb and the low pass, sprint controls the
    // strength of the tailwind. Ease it out while Pip holds the lantern.
    float Wind=FastKey?Free*(1.f-.906f*Pulse(14.37f,15.91f,18.47f,19.39f,T)):0.f;
    Ride.Velocity=Lag(Ride.Velocity,1.f+Ahead*Free*(Ahead>0?.274f:.46f)+.31f*Wind*FMath::Max(Ahead,0.f),Dt,4.1f);
    Ride.T+=Dt*Ride.Velocity;
    Ride.Lean=Lag(Ride.Lean,Strafe*Free,Dt,4.78f);
    Ride.Side=FMath::Clamp(Ride.Side+(1.354f*Ride.Lean-Ride.Side*(FMath::Abs(Strafe)>.1f?.42f:.896f))*Dt,-1.f,1.f);
    if(Kick && T>2.45f && T<30.59f && (Ride.Flap<0.f||Ride.Flap>.84f)){
        Ride.Flap=0.f;
        Rouse(true);
        Note(TEXT("Wing"),.267f,.862f);
        Note(TEXT("Bell7"),.193f,1.f);
        UE_LOG(LogTemp,Display,TEXT("Bloom | Player wingbeat %.3f"),T);
    }
    if(T<15.46f&&Ride.T>=15.46f)Note(TEXT("Bell4"),.111f,1.0f);
    if(Ride.SeedRelease<0.f && (T>=18.51f||(Kick&&T>=16.36f))){
        Ride.SeedRelease=T;
        WakeCrowns();
        Note(TEXT("Bell6"),.141f,.75f);
        UE_LOG(LogTemp,Display,TEXT("Bloom | The lantern leaves the mitten %.3f, %s"),T,Kick?TEXT("wingbeat"):TEXT("breeze"));
    }
    if(Ride.Flap>=0.f)Ride.Flap+=Dt;
    Ride.Lift=Pulse(.0f,.516f,.596f,1.783f,Ride.Flap);
    const float F=1.f+Ride.Lift*.484f;
    float Tempo=FMath::Lerp(18.07f,7.127f,Ease(.84f,2.301f,T))*F;
    float PreviousBeat=Ride.Beat;
    Ride.Beat+=Dt*(Tempo+.67f*FMath::Cos(.878f*T));
    if(T>1.69f&&T<33.67f&&FMath::Cos(PreviousBeat)>.0f&&FMath::Cos(Ride.Beat)<=.0f)
        Note(TEXT("Wing"),.079f+.021f*FMath::Sin(T*1.39f)+.059f*Ride.Lift,.932f+.087f*FMath::Sin(T*3.771f));
    Sail(Dt);
    if(T<1.64f&&Ride.T>=1.64f)Note(TEXT("Hop"),.212f,.877f);
    if(T<2.307f&&Ride.T>=2.307f)Note(TEXT("Bell5"),.234f,1.014f);
    if(T<32.81f&&Ride.T>=32.81f)Note(TEXT("Hop"),.178f,.956f);
    if(T<33.47f&&Ride.T>=33.47f){
        Note(TEXT("Land"),.211f,.948f);Note(TEXT("Bell0"),.187f,1.f);
    }
    if(Ride.T>=34.56f){
        const int32 Count=Pip.Landings;
        const float First=Pip.FirstBloom;
        const float Phase=Pip.IdleTime;
        SetPip(0.f);
        Pip.Yaw=-169.3f;Pip.Landings=Count;Pip.FirstBloom=First;Pip.IdleTime=Phase;
        Pip.Perch=Elapsed;
        Ride.T=-1.f;
        Ride.Arrived=Elapsed;
        UE_LOG(LogTemp,Display,TEXT("Bloom | Home under the lamps %.3f"),Elapsed);
    }
}
void ABloomStage::Sail(float Dt)
{
    const float t=Ride.T;
    auto At=SkyAt(t);
    float TakeOff=Ease(1.718f,2.268f,t);
    float Flying=Pulse(1.84f,2.81f,32.18f,33.424f,t);
    float Open=Pulse(8.131f,11.34f,27.817f,30.526f,t);
    auto Path=FMath::Lerp(Ride.Start,At.Seat,double(TakeOff));
    const FVector Dir=SkyAt(t+.119f).Seat-SkyAt(t-.119f).Seat;
    const FRotator Bearing=Dir.Rotation();
    const FVector A=SkyAt(t+.647f).Seat-At.Seat,B=At.Seat-SkyAt(t-.647f).Seat;
    float turn=FMath::FindDeltaAngleDegrees(B.Rotation().Yaw,A.Rotation().Yaw);
    float bank=FMath::Clamp(turn*.53f,-18.f,18.f)*Flying;
    const float lean=Flying*(.637f+.363f*Open)*(bank+Ride.Lean*16.23f+2.44f*FMath::Sin(2.17f*t));
    float steer=Ride.Side*Flying*(.198f+.926f*Open*(1.f-.58f*Ease(23.74f,27.051f,t)));
    float up=Ride.Lift*Flying*(.279f+Open*.843f);
    const FVector Right=FRotator(0,Bearing.Yaw,0.).RotateVector(FVector::RightVector);
    FVector Offset=Right*steer;
    Offset.Z=up+Flying*(.025*FMath::Sin(Ride.Beat-.518f)+.045*FMath::Sin(2.378f*t));
    Ride.Offset=Offset;
    Path+=Offset;
    float yaw=Ride.ApproachYaw+FMath::FindDeltaAngleDegrees(Ride.ApproachYaw,-162.f)*Ease(.242f,1.7f,t);
    yaw+=FMath::FindDeltaAngleDegrees(yaw,Bearing.Yaw)*Ease(1.679f,2.36f,t);
    yaw+=FMath::FindDeltaAngleDegrees(yaw,-169.3f)*Ease(32.343f,33.3f,t);
    float pitch=Flying*FMath::Clamp(float(Bearing.Pitch)*.496f+2.737f*FMath::Sin(Ride.Beat-.941f),-14.f,14.f);
    Ride.Bearing=FRotator(pitch,yaw,lean);
    Ride.Attitude=FRotator(pitch*.726f,yaw,lean*.782f);
    Ride.Roll=lean;Ride.Pitch=pitch;
    Pip.Yaw=FMath::UnwindDegrees(yaw);
    Pip.IdleTime=FMath::Frac(Pip.IdleTime+Dt*.263f);
    Pip.Weight=0.f;
    Pip.Hop=t<.333f?.667f+t:t>=1.64f&&t<2.64f?t-1.64f:t>=32.81f&&t<33.81f?t-32.81f:-1.f;
    Pip.Point=FVector2D(Path.Y,Path.X);Pip.Level=Path.Z;
    // Swing around the front of Pip's hair. The pickup is relative to her
    // feet until she has jumped, wherever she stood on the doorstep.
    float Leave=Ease(32.851f,34.531f,t);
    const double Arc=PI*Ease(.254f,1.513f,t);
    const double Scoop=Ease(.841f,1.728f,t);
    const double Collect=Ease(1.768f,2.239f,t);
    const FVector Bow=Here(.607*FMath::Cos(Arc),-.535*FMath::Sin(Arc)-.433*Scoop,
        .809+.117*FMath::Sin(Arc)-.335*Scoop);
    const FVector Visitor=Companion(Ride.Start,Elapsed);
    FVector Seat=FMath::Lerp(Visitor,Path+Bow*(1.-Collect),double(Ease(.032f,.521f,t)));
    FVector Loose=Companion(FVector::ZeroVector,Elapsed);
    Loose.X-=.534;
    Seat=FMath::Lerp(Seat,Loose,double(Leave));
    Seat+=Here(.457,-.526,.014)*FMath::Sin(Leave*PI);
    Ride.Saddle=Seat;
    Ride.Size=.068f+.859f*Pulse(.958f,3.658f,30.12f,34.36f,t);
    Ride.Size*=1.f-.102f*Pulse(26.198f,27.38f,30.61f,31.42f,t);
}
void ABloomStage::ReachForWind(float DT)
{
    const float T=Ride.T;
    float Spread=Pulse(2.18f,3.166f,31.83f,32.84f,T);
    float Joy=Pulse(9.29f,12.14f,20.3f,24.7f,T);
    float flutter=FMath::Sin(Ride.Beat);
    float Released=Ride.SeedRelease>=0.f?T-Ride.SeedRelease:(T>18.51f?T-18.51f:-1.f);
    float Reach=Ease(13.139f,15.348f,T)*(1.f-Ease(.528f,1.968f,Released));
    float Throw=Pulse(-.012f,.418f,.553f,1.593f,Released);
    float See=Ease(12.927f,15.45f,T)*(1.f-Ease(1.346f,2.58f,Released));
    float Turn=Spread*(6.841f*FMath::Sin(T*2.234f)+Ride.Lean*9.13f-1.21f*flutter);
    for(int Sign:{-1,1}){
        if(USceneComponent* Arm=Parts.FindRef(Sign<0?TEXT("ArmL"):TEXT("ArmR"))){
            auto R=Arm->GetRelativeRotation();
            float Arc=49.f+Joy*34.f+5.46f*flutter+6.25f*FMath::Sin(1.27f*T+Sign*.48f)+Turn*Sign;
            float Gesture=Sign>0?72.1f+2.173f*flutter+31.99f*Throw:49.21f+5.74f*FMath::Sin(T*1.76f)-6.33f*Throw;
            R.Roll-=Sign*Spread*FMath::Lerp(Arc,Gesture,Reach);
            R.Pitch+=Spread*(7.+5.41*FMath::Cos(T*2.+.338*Sign));
            R.Yaw+=Sign*Spread*(4.67f*FMath::Sin(T*1.915f)-10.13f*Ride.Lift-17.38f*Reach);
            Arm->SetRelativeRotation(R);
        }
    }
    // Banking takes place around the padded saddle. Each boot uses its
    // actual plane, while the upper body counters the turn separately.
    float PlantBoots=Pulse(2.292f,2.538f,32.766f,32.956f,T);
    if(PlantBoots>0.f){
        FQuat Level=Ride.Attitude.Quaternion().Inverse()*Ride.Bearing.Quaternion();
        FQuat Tilt=FQuat::Slerp(FQuat::Identity,Level,PlantBoots);
        for(int Side:{-1,1}){
            auto* Boot=Parts.FindRef(Side<0?TEXT("BootL"):TEXT("BootR")).Get();
            auto* Leg=Parts.FindRef(Side<0?TEXT("LegL"):TEXT("LegR")).Get();
            if(!Boot||!Leg)continue;
            FVector Foot=Tilt.RotateVector(Boot->GetRelativeLocation()-FVector(0.,0.,.971*PlantBoots));
            Boot->SetRelativeLocationAndRotation(Foot,Tilt*Boot->GetRelativeRotation().Quaternion());
            FVector LegDir=Foot-Leg->GetRelativeLocation();
            Leg->SetRelativeRotation(FQuat::FindBetweenNormals(-FVector::UpVector,LegDir.GetSafeNormal()));
            Leg->SetRelativeScale3D(FVector(1.,1.,FMath::Clamp(LegDir.Size()/22.1,.71,1.284)));
            FVector Contact=Boot->GetComponentTransform().TransformPosition(FVector(1.33,0.,-6.91))*.01;
            Tint(Side<0?TEXT("LeftSole"):TEXT("RightSole"),Contact.Y,Contact.X,Contact.Z);
        }
    }
    if(USceneComponent* Head=Parts.FindRef(TEXT("Head"))){
        const FVector Neck=Head->GetRelativeLocation();
        double Face=FMath::Lerp(-Ride.Roll*.53+Joy*11.*FMath::Sin(T*.866),32.-6.*Throw,double(See));
        FQuat R=FRotator(4.3*Joy+2.19*flutter+See*(-8.79+21.73*Ease(.131f,1.23f,Released)),Face,-Ride.Roll*.39+7.36*See).Quaternion();
        for(const TCHAR* name:{TEXT("Head"),TEXT("Eyes"),TEXT("Locks"),TEXT("LocksL"),TEXT("LocksR")}){
            if(USceneComponent* Part=Parts.FindRef(name)){
                auto Pose=Part->GetRelativeTransform();
                FQuat Lagging=R;
                if(FCString::Strncmp(name,TEXT("Locks"),5)==0)
                    Lagging=R*FRotator(Spread*(-3.54+2.73*flutter-3.91*Ride.Lift),Spread*(2.074*FMath::Sin(2.85*T)+Ride.Lean*3.5),0.).Quaternion();
                Pose.SetLocation(Neck+R.RotateVector(Pose.GetLocation()-Neck));
                Pose.SetRotation(Lagging*Pose.GetRotation());
                Part->SetRelativeTransform(Pose);
            }
        }
    }
}
void ABloomStage::Silkmoth(float Dt)
{
    bool Driven=Ride.T>=0.f;
    auto At=FVector(Pip.Point.Y,Pip.Point.X,Pip.Level+Pip.Flight*.416);
    FVector Place=Driven?Ride.Saddle:Companion(At,Elapsed);
    const FRotator Hover(4.*FMath::Sin(Elapsed*3.),94.*FMath::Sin(Elapsed*.97)+43.,12.7*FMath::Sin(Elapsed*2.39));
    const float Carry=Driven?Pulse(.084f,.94f,33.81f,34.546f,Ride.T):0.f;
    FRotator Attitude=FQuat::Slerp(Hover.Quaternion(),Ride.Bearing.Quaternion(),Carry).Rotator();
    float Beat=Driven?Ride.Beat:Elapsed*18.07f;
    float Size=Driven?Ride.Size:.068f;
    float QuietWing=0.f;
    if(!Driven&&Ride.Arrived>=0.f){
        float Time=float(Elapsed)-Ride.Arrived;
        if(USceneComponent* Head=Parts.FindRef(TEXT("Head"))){
            FVector Knot=Head->GetComponentTransform().TransformPosition(FVector(-.56,-4.64,43.04))*.01;
            // On the next walk she takes off from the yarn and leads again.
            if(Time>2.59f && Pip.S>1.736f && Ride.FlewOn<0.f){
                Ride.FlewOn=float(Elapsed);
                Note(TEXT("Bell3"),.086f,1.f);
                UE_LOG(LogTemp,Display,TEXT("Bloom | Luna left her perch"));
            }
            const float LiftAge=Ride.FlewOn<0.f ? -1.f : float(Elapsed)-Ride.FlewOn;
            const double Away=Ease(.036f,1.43f,LiftAge);
            const double u=Ease(.025f,2.169f,Time)*(1.-Away);
            Place.X-=.534*(1.-Away);
            Place=FMath::Lerp(Place,Knot,u)+Here(.236,-.361,.405)*FMath::Sin(PI*u);
            const FRotator Rest(0,Pip.Yaw+24.f,0);
            Attitude=FQuat::Slerp(Attitude.Quaternion(),Rest.Quaternion(),u).Rotator();
            QuietWing=Ease(1.82f,2.44f,Time)*(1.f-Ease(0.f,.32f,LiftAge));
            Size=.068f+.012f*QuietWing;
        }
    }
    if(Looking)Place=Companion(FVector::ZeroVector,Elapsed);
    FQuat R=Attitude.Quaternion();
    for(const TCHAR* Key:{TEXT("Luna"),TEXT("ForeL"),TEXT("HindL"),TEXT("ForeR"),TEXT("HindR")}){
        auto* Node=Parts.FindRef(Key).Get();
        if(!Node)continue;
        FQuat flap=FQuat::Identity;
        FVector Home=Homes.FindRef(Key);
        if(FCString::Strcmp(Key,TEXT("Luna"))!=0){
            float Sign=Home.Y>0?1.f:-1.f;
            bool Rear=Key[0]=='H';
            float t=Beat-(Rear?.467f:.0f);
            float Wave=FMath::Sin(t)+.092f*FMath::Sin(2.f*t+.18f);
            float Glide=Pulse(8.451f,9.815f,11.922f,13.66f,Ride.T)+Pulse(26.f,27.31f,29.9f,31.632f,Ride.T);
            Wave=FMath::Lerp(Wave,Wave*.46f-.28f,Glide);
            // Short cupping beats under the caps and two long banks in the clearing.
            float Cup=Pulse(.772f,1.469f,8.18f,9.228f,Ride.T)+Pulse(27.951f,30.01f,33.341f,34.28f,Ride.T);
            Wave=FMath::Lerp(Wave,Wave*.658f+.283f,Cup);
            float Tilt=FMath::Lerp((24.f-15.f*Carry)+(Rear?28.2f:38.1f)*Wave,
                41.f+7.f*FMath::Sin(Elapsed*3.24),QuietWing);
            flap=FQuat(FVector::ForwardVector,Sign*FMath::DegreesToRadians(Tilt));
        }
        FTransform Pose(R*flap,Place*100.+R.RotateVector(Home*Size),FVector(Size));
        Node->SetRelativeTransform(Pose);
    }
    Tint(TEXT("Luna"),Place.Y,Place.X,Place.Z);
    Tint(TEXT("Voyage"),Ride.T,Ride.Lift,Ride.Arrived);
}
void ABloomStage::SoarLens(FBloomLens& Frame)
{
    if(Ride.T<0.f)return;
    float t=Ride.T;
    FWindKey At=SkyAt(t);
    float free=Pulse(.09f,2.184f,33.343f,34.56f,t);
    if(t>32.64f){
        FSmallWalk Home;
        Home.LensLevel=Map.Feet(Map.Spot(0.f,0.f));
        Frame=ComposeShot(Map,Home,true);
    }
    FVector oldEye=Frame.Eye*.01;
    FVector oldAim=oldEye+Frame.Look.Vector()*Frame.Focus;
    // Exclude the short wing stroke from the camera, following the
    // gliding arc and the longer lift that the player actually produces.
    FVector Glide=Ride.Offset;
    Glide.Z=Ride.Lift*Pulse(1.84f,2.81f,32.18f,33.424f,t)*(.279f+.843f*Pulse(8.131f,11.34f,27.817f,30.526f,t));
    FVector Aim=FVector(Pip.Point.Y,Pip.Point.X,Pip.Level)-Ride.Offset+Glide*.51;
    Aim.Z+=.432-.193*Pulse(3.f,7.f,30.6f,33.17f,t)+Pip.Flight*.221;
    Aim.Z+=(.151+Glide.Z*.187)*Pulse(12.31f,15.28f,20.17f,22.313f,t);
    // Give the wings room to open as the camera crosses Luna's path.
    // Pull back along the viewing ray over a whole turn, independent of
    // wing phase, so the camera does not pump on each stroke.
    const float Climb=Pulse(6.85f,9.73f,14.87f,17.23f,t);
    const float Crest=Pulse(9.11f,11.713f,14.518f,16.081f,t);
    const float Turn=Pulse(6.91f,8.785f,11.46f,13.42f,t);
    const float Dive=Pulse(20.37f,22.04f,26.39f,27.986f,t);
    const float Home=Pulse(27.431f,29.401f,30.917f,32.766f,t);
    const float Steering=Ride.Side*Ride.Side;
    const float Inside=FMath::Max(0.f,-Ride.Side);
    FVector Adjust=At.Eye+Glide*(.317+.287*Climb+.176*Dive+.172*Home);
    Aim+=Glide*(.191*Climb+.145*Dive+.124*Home);
    Aim.Z-=.156*Climb+.148*Crest+.151*Dive+.181*Home;
    double Pull=1.074*Climb+.273*Crest+.424*Turn+.44*Dive+.833*Home;
    Pull+=(.546*Turn+.603*Home)*Inside;
    Pull+=Steering*(.545*Pulse(10.74f,15.131f,22.03f,26.71f,t)+.436*Dive);
    Pull+=.268*Steering*Pulse(15.23f,16.83f,18.88f,20.38f,t);
    float glance=Pulse(8.79f,10.f,25.59f,27.24f,t);
    float rush=Ease(1.19f,1.59f,Ride.Velocity);
    Adjust-=(Aim-Adjust).GetSafeNormal()*Pull;
    // Keep the rider in focus while banking the camera over either seam.
    Adjust=Aim+FRotator(0.,11.24*Pip.Pan*glance,0.).RotateVector(Adjust-Aim);
    const FVector Eye=FMath::Lerp(oldEye,Adjust,double(free));
    const FVector Target=FMath::Lerp(oldAim,Aim,double(free));
    Frame.Eye=Eye*100.;
    Frame.Look=(Target-Eye).Rotation();
    Frame.Look.Roll=free*(At.Bank*.77f-Ride.Lean*2.43f+Pip.Pan*glance*.78f);
    Frame.Focus=(Target-Eye).Size();
    Frame.Fov=FMath::Lerp(Frame.Fov,At.Lens+.956f*rush,free);
    Frame.Fstop=FMath::Lerp(Frame.Fstop,1.918f,free);
    // On the climbing turn a player can steer towards the lens and add
    // a wingbeat at the same time. Measure the apparent height of the yarn
    // in the rolled camera's frame, allowing for the full curve of the head.
    // Leave the authored lens alone when the composition already has room.
    if(const auto* Head=Parts.FindRef(TEXT("Head")).Get()){
        const FQuat View=Frame.Look.Quaternion();
        const FVector Centre=Head->GetComponentTransform().TransformPosition(FVector(-1.5,0.,20.73));
        const FVector C=View.UnrotateVector(Centre-Frame.Eye);
        const double Depth=FMath::Max(48.,FMath::Sqrt(C.X*C.X+C.Z*C.Z));
        const double Crown=FMath::Atan2(C.Z,C.X)+FMath::Asin(24.6/Depth);
        auto Limit=[](double Fov){
            return FMath::Atan(.783*(9./16.)*FMath::Tan(FMath::DegreesToRadians(Fov*.5)));
        };
        const double Margin=Crown-Limit(Frame.Fov);
        // A soft transition keeps the top of the frame from visibly locking
        // onto the puppet. Widen a little to keep the lower wings in shot.
        if(Margin>-.042){
            const double Need=Margin<.042?FMath::Square(Margin+.042)/.168:Margin;
            const double Widen=6.52*(1.-FMath::Exp(-Need*8.36));
            const double Tilt=Need+Limit(Frame.Fov)-Limit(Frame.Fov+Widen);
            Frame.Fov+=float(Widen);
            Frame.Look=(View*FRotator(FMath::RadiansToDegrees(Tilt),0.,0.).Quaternion()).Rotator();
        }
    }
}

// Independent META CPU QA adapter using upstream RecastNavigation v1.6.0 from
// exact commit 6dc1667f580357e8a2154c28b7867bea7e8ad3a7. Original upstream
// source remains unmodified. See upstream License.txt (zlib).
#include "Recast.h"
#include "DetourNavMesh.h"
#include "DetourNavMeshBuilder.h"
#include "DetourNavMeshQuery.h"
#include "DetourAlloc.h"
#include "DetourStatus.h"
#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <vector>
#include <cfloat>
using P=std::array<float,3>;
using Clock=std::chrono::steady_clock;
static double ms(Clock::time_point a,Clock::time_point b){return std::chrono::duration<double,std::milli>(b-a).count();}
static void req(bool ok,const char* what){if(!ok)throw std::runtime_error(what);}
static float distxz(const P&a,const P&b){return std::hypot(a[0]-b[0],a[2]-b[2]);}
static void printP(const P&p){std::cout<<"["<<p[0]<<","<<p[1]<<","<<p[2]<<"]";}
struct Box{P min,max;};
struct World{std::vector<float> verts;std::vector<P> route,solid,blocked;std::vector<Box> boxes;int legacyHits=0;};
static World load(){
 World w;std::ifstream t("/tmp/meta-recast-a02/a02-tris.f32le",std::ios::binary|std::ios::ate);req(bool(t),"actual triangle source unavailable");auto len=t.tellg();req(len>0&&len%36==0,"invalid float32 triangle soup");w.verts.resize(size_t(len)/sizeof(float));t.seekg(0);t.read(reinterpret_cast<char*>(w.verts.data()),len);req(bool(t)&&std::all_of(w.verts.begin(),w.verts.end(),[](float v){return std::isfinite(v);}),"invalid actual coordinate");
 std::ifstream a("/tmp/meta-recast-a02/nav-records.txt");int n,nb,ns,nn;a>>n>>nb>>ns>>nn;req(n==551&&nb>0&&ns>0&&nn>=0,"actual source receipt counts");w.route.resize(n);w.boxes.resize(nb);w.solid.resize(ns);w.blocked.resize(nn);for(auto&p:w.route){int hit;a>>p[0]>>p[1]>>p[2]>>hit;w.legacyHits+=hit;}for(auto&b:w.boxes)a>>b.min[0]>>b.min[1]>>b.min[2]>>b.max[0]>>b.max[1]>>b.max[2];for(auto&p:w.solid)a>>p[0]>>p[1]>>p[2];for(auto&p:w.blocked)a>>p[0]>>p[1]>>p[2];req(bool(a),"actual metadata truncated");return w;
}
// Existing camera source guard, not a substitute for its rendering or complete
// 3D dynamics. Actual collision set uses fixed camera center 1.52m.
static bool oldGuard(const World&w,const P&p,bool policy=true){
 const float x=p[0],y=1.52f,z=p[2];
 if(policy&&(x< -1.12f||x>1.12f||z< -21.3f||z>11.3f))return true;
 for(const auto&b:w.boxes)if(x+.24f>b.min[0]&&x-.24f<b.max[0]&&z+.24f>b.min[2]&&z-.24f<b.max[2]&&y+.23f>b.min[1]&&y-.82f<b.max[1])return true;
 return false;
}
struct Near{dtPolyRef ref=0;P pt={0,0,0};bool over=false,ok=false;float h=0,v=0;};
static Near nearest(dtNavMeshQuery&q,const dtQueryFilter&f,const P&s){
 Near v;const float ext[3]={.12f,.24f,.12f};bool over=false;auto st=q.findNearestPoly(s.data(),ext,&f,&v.ref,v.pt.data(),&over);v.over=dtStatusSucceed(st)&&v.ref&&over;v.h=v.ref?distxz(s,v.pt):0;v.v=v.ref?std::fabs(s[1]-v.pt[1]):0;
 // Strict endpoint membership; a nearby but outside polygon is never accepted.
 v.ok=v.over&&v.h<=.02f&&v.v<=.24f;return v;
}
static void printNear(const Near&n){std::cout<<"{\"ref\":"<<n.ref<<",\"over\":"<<(n.over?"true":"false")<<",\"strict\":"<<(n.ok?"true":"false")<<",\"horizontalSnap\":"<<n.h<<",\"verticalDiff\":"<<n.v<<",\"point\":";printP(n.pt);std::cout<<"}";}
static int buildAndQuery(const World&w,const std::string&mode){
 const bool constrained=mode=="corridor";
 const float rad=.24f,height=1.75f,climb=.20f;
 rcConfig c{};c.cs=.08f;c.ch=.02f;c.walkableSlopeAngle=45.f;c.walkableHeight=int(std::ceil(height/c.ch));c.walkableClimb=int(std::floor(climb/c.ch));c.walkableRadius=int(std::ceil(rad/c.cs));c.maxEdgeLen=int(12.0f/c.cs);c.maxSimplificationError=1.3f;c.minRegionArea=64;c.mergeRegionArea=400;c.maxVertsPerPoly=6;c.detailSampleDist=c.cs*6;c.detailSampleMaxError=c.ch;
 c.bmin[0]=constrained?-1.12f:-6.12f;c.bmax[0]=constrained?1.12f:6.12f;c.bmin[1]=-.55f;c.bmax[1]=3.3f;c.bmin[2]=-21.3f;c.bmax[2]=11.3f;
 rcCalcGridSize(c.bmin,c.bmax,c.cs,&c.width,&c.height);
 auto t0=Clock::now();rcContext ctx(false);const int ntris=int(w.verts.size()/9),nverts=ntris*3;std::vector<int> idx(nverts);std::iota(idx.begin(),idx.end(),0);std::vector<unsigned char> areas(ntris,0);
 rcHeightfield* hf=rcAllocHeightfield();req(hf&&rcCreateHeightfield(&ctx,*hf,c.width,c.height,c.bmin,c.bmax,c.cs,c.ch),"heightfield allocation");
 rcMarkWalkableTriangles(&ctx,c.walkableSlopeAngle,w.verts.data(),nverts,idx.data(),ntris,areas.data());
 auto up=std::count(areas.begin(),areas.end(),RC_WALKABLE_AREA);
 req(rcRasterizeTriangles(&ctx,w.verts.data(),nverts,idx.data(),areas.data(),ntris,*hf,c.walkableClimb),"rasterization");
 rcFilterLowHangingWalkableObstacles(&ctx,c.walkableClimb,*hf);rcFilterLedgeSpans(&ctx,c.walkableHeight,c.walkableClimb,*hf);rcFilterWalkableLowHeightSpans(&ctx,c.walkableHeight,*hf);
 rcCompactHeightfield* chf=rcAllocCompactHeightfield();req(chf&&rcBuildCompactHeightfield(&ctx,c.walkableHeight,c.walkableClimb,*hf,*chf),"compact heightfield");rcFreeHeightField(hf);
 const int spans=chf->spanCount;req(rcErodeWalkableArea(&ctx,c.walkableRadius,*chf),"clearance erosion");
 const int walkAfter=std::count_if(chf->areas,chf->areas+spans,[](unsigned char x){return x!=RC_NULL_AREA;});
 req(rcBuildDistanceField(&ctx,*chf)&&rcBuildRegions(&ctx,*chf,c.borderSize,c.minRegionArea,c.mergeRegionArea),"watershed partition");
 rcContourSet* cs=rcAllocContourSet();req(cs&&rcBuildContours(&ctx,*chf,c.maxSimplificationError,c.maxEdgeLen,*cs),"contours");
 rcPolyMesh* pm=rcAllocPolyMesh();req(pm&&rcBuildPolyMesh(&ctx,*cs,c.maxVertsPerPoly,*pm)&&pm->npolys>0,"polymesh");
 rcPolyMeshDetail* dm=rcAllocPolyMeshDetail();req(dm&&rcBuildPolyMeshDetail(&ctx,*pm,*chf,c.detailSampleDist,c.detailSampleMaxError,*dm),"detail mesh");
 for(int i=0;i<pm->npolys;i++){if(pm->areas[i]==RC_WALKABLE_AREA)pm->areas[i]=0;pm->flags[i]=1;}
 dtNavMeshCreateParams p{};p.verts=pm->verts;p.vertCount=pm->nverts;p.polys=pm->polys;p.polyAreas=pm->areas;p.polyFlags=pm->flags;p.polyCount=pm->npolys;p.nvp=pm->nvp;p.detailMeshes=dm->meshes;p.detailVerts=dm->verts;p.detailVertsCount=dm->nverts;p.detailTris=dm->tris;p.detailTriCount=dm->ntris;p.walkableHeight=height;p.walkableRadius=rad;p.walkableClimb=climb;rcVcopy(p.bmin,pm->bmin);rcVcopy(p.bmax,pm->bmax);p.cs=c.cs;p.ch=c.ch;p.buildBvTree=true;
 unsigned char* data=nullptr;int size=0;req(dtCreateNavMeshData(&p,&data,&size)&&size>0,"Detour nav data");
 {std::ofstream out("/tmp/meta-recast-a02/"+mode+".nav",std::ios::binary);out.write(reinterpret_cast<char*>(data),size);req(bool(out),"nav data write");}
 dtNavMesh* nav=dtAllocNavMesh();req(nav&&dtStatusSucceed(nav->init(data,size,DT_TILE_FREE_DATA)),"nav init");
 dtNavMeshQuery* query=dtAllocNavMeshQuery();req(query&&dtStatusSucceed(query->init(nav,16384)),"nav query init");
 const double buildMs=ms(t0,Clock::now());dtQueryFilter filter;filter.setIncludeFlags(1);filter.setExcludeFlags(0);
 std::cout<<"{\"mode\":\""<<mode<<"\",\"tris\":"<<ntris<<",\"walkableSlopeTris\":"<<up<<",\"cells\":["<<c.width<<","<<c.height<<"],\"agent\":{\"heightM\":"<<height<<",\"radiusM\":"<<rad<<",\"climbM\":"<<climb<<",\"slopeDegrees\":"<<c.walkableSlopeAngle<<",\"csM\":"<<c.cs<<",\"chM\":"<<c.ch<<",\"erodeCells\":"<<c.walkableRadius<<",\"heightCells\":"<<c.walkableHeight<<",\"climbCells\":"<<c.walkableClimb<<"},\"spanCount\":"<<spans<<",\"postErodeWalkableSpans\":"<<walkAfter<<",\"contours\":"<<cs->nconts<<",\"polyVerts\":"<<pm->nverts<<",\"polyCount\":"<<pm->npolys<<",\"detailTris\":"<<dm->ntris<<",\"navBytes\":"<<size<<",\"buildMs\":"<<buildMs;
 rcFreePolyMeshDetail(dm);rcFreePolyMesh(pm);rcFreeContourSet(cs);rcFreeCompactHeightfield(chf);
 auto tr=Clock::now();int routeAccepted=0,oldRoute=0;float maxV=0,maxH=0;std::vector<int> routeFail;
 for(int i=0;i<(int)w.route.size();i++){auto r=nearest(*query,filter,w.route[i]);if(r.ok)routeAccepted++;else routeFail.push_back(i);if(r.ref){maxV=std::max(maxV,r.v);maxH=std::max(maxH,r.h);}oldRoute+=oldGuard(w,w.route[i]);}
 std::cout<<",\"route\":{\"samples\":"<<w.route.size()<<",\"strictAccepted\":"<<routeAccepted<<",\"oldSourceHits\":"<<w.legacyHits<<",\"recheckedOldGuardHits\":"<<oldRoute<<",\"maxHeightDifferenceM\":"<<maxV<<",\"maxHorizontalSnapM\":"<<maxH<<",\"queryMs\":"<<ms(tr,Clock::now())<<",\"failedIndices\":[";
 for(size_t i=0;i<routeFail.size();i++){if(i)std::cout<<",";std::cout<<routeFail[i];}std::cout<<"]}";
 auto st=nearest(*query,filter,w.route.front()),en=nearest(*query,filter,w.route.back());std::cout<<",\"start\":";printNear(st);std::cout<<",\"goal\":";printNear(en);
 dtPolyRef corridor[8192],straightRefs[8192];int nc=0,np=0;float sp[8192*3];unsigned char sf[8192];double elapsed=0,plen=0;int pathGuard=0,pathSamples=0,invalidNavSamples=0,invalidCorridorSamples=0;struct Miss{P point;Near n;int covering;};std::vector<Miss> misses;bool complete=false,straightFull=false;dtStatus ps=0,ss=0;
 auto tp=Clock::now();if(st.ok&&en.ok){ps=query->findPath(st.ref,en.ref,st.pt.data(),en.pt.data(),&filter,corridor,&nc,8192);complete=dtStatusSucceed(ps)&&!dtStatusDetail(ps,DT_PARTIAL_RESULT)&&!dtStatusDetail(ps,DT_BUFFER_TOO_SMALL)&&nc>0&&corridor[nc-1]==en.ref;if(complete){ss=query->findStraightPath(st.pt.data(),en.pt.data(),corridor,nc,sp,sf,straightRefs,&np,8192);straightFull=dtStatusSucceed(ss)&&!dtStatusDetail(ss,DT_BUFFER_TOO_SMALL)&&np>=2&&(sf[np-1]&DT_STRAIGHTPATH_END);}}elapsed=ms(tp,Clock::now());
 std::cout<<",\"path\":{\"status\":"<<ps<<",\"straightStatus\":"<<ss<<",\"complete\":"<<(complete?"true":"false")<<",\"straightFull\":"<<(straightFull?"true":"false")<<",\"corridorPolygons\":"<<nc<<",\"corners\":[";
 for(int j=0;j<np;j++){if(j)std::cout<<",";P a={sp[j*3],sp[j*3+1],sp[j*3+2]};printP(a);if(!j)continue;P b={sp[(j-1)*3],sp[(j-1)*3+1],sp[(j-1)*3+2]};float d=distxz(a,b);plen+=d;int n=std::max(1,int(std::ceil(d/.05f)));for(int i=0;i<=n;i++){float t=float(i)/n;P v;for(int k=0;k<3;k++)v[k]=b[k]+(a[k]-b[k])*t;pathSamples++;pathGuard+=oldGuard(w,v);auto nr=nearest(*query,filter,v);if(!nr.ok){invalidNavSamples++;int covering=0;for(int m=0;m<nc;m++){P cv;bool over=false;auto cs=query->closestPointOnPoly(corridor[m],v.data(),cv.data(),&over);if(dtStatusSucceed(cs)&&over&&distxz(cv,v)<=.02f&&std::fabs(cv[1]-v[1])<=.24f)covering++;}if(!covering)invalidCorridorSamples++;misses.push_back({v,nr,covering});}}}
 std::cout<<"],\"lengthM\":"<<plen<<",\"queryMs\":"<<elapsed<<",\"sampledEdges\":"<<pathSamples<<",\"oldGuardHits\":"<<pathGuard<<",\"strictNavSampleMisses\":"<<invalidNavSamples<<",\"strictCorridorMembershipMisses\":"<<invalidCorridorSamples<<",\"missedSingleNearest\":[";for(size_t i=0;i<misses.size();i++){if(i)std::cout<<",";const auto&m=misses[i];std::cout<<"{\"point\":";printP(m.point);std::cout<<",\"nearest\":";printNear(m.n);std::cout<<",\"coveringActualCorridorPolys\":"<<m.covering<<"}";}std::cout<<"]}";
 float directT=FLT_MAX,directNormal[3]={};dtPolyRef directPath[8192];int directCount=0;dtStatus direct=0;if(st.ok&&en.ok)direct=query->raycast(st.ref,st.pt.data(),en.pt.data(),&filter,&directT,directNormal,directPath,&directCount,8192);std::cout<<",\"directRouteRay\":{\"status\":"<<direct<<",\"stopFraction\":";if(directT==FLT_MAX)std::cout<<"null";else std::cout<<directT;std::cout<<",\"stopped\":"<<((dtStatusSucceed(direct)&&directT>=0&&directT<1)?"true":"false")<<",\"visitedPolygons\":"<<directCount<<"}";

 // A bounded source-independent numerical path-corner adapter. Never widen
 // membership or collision tolerances: propose actual nearby interior waypoints,
 // then validate every complete connected edge with native Detour raycast and
 // exact same 5cm strict point and old source collider guards. Retain original
 // rejected boundary samples above, and do not apply any path to game runtime.
 struct Way{P p;Near n;float shift;};
 struct EdgeCheck{bool valid=false;int samples=0,oldHits=0,strictMisses=0;float stop=FLT_MAX;unsigned int status=0;};
 auto edgeCheck=[&](const Way&a,const Way&b)->EdgeCheck{
  EdgeCheck r;float normal[3]={};dtPolyRef path[8192];int count=0;
  r.status=query->raycast(a.n.ref,a.p.data(),b.p.data(),&filter,&r.stop,normal,path,&count,8192);
  if(!dtStatusSucceed(r.status)||r.stop!=FLT_MAX||dtStatusDetail(r.status,DT_BUFFER_TOO_SMALL))return r;
  int n=std::max(1,int(std::ceil(distxz(a.p,b.p)/.05f)));
  for(int i=0;i<=n;i++){float t=float(i)/n;P p;for(int k=0;k<3;k++)p[k]=a.p[k]+(b.p[k]-a.p[k])*t;r.samples++;r.oldHits+=oldGuard(w,p);r.strictMisses+=!nearest(*query,filter,p).ok;}
  r.valid=r.oldHits==0&&r.strictMisses==0;return r;
 };
 std::vector<std::vector<Way>> candidates;std::vector<P> originalCorners;
 if(straightFull&&np>=2&&np<=16){for(int i=0;i<np;i++){
  P origin={sp[i*3],sp[i*3+1],sp[i*3+2]};originalCorners.push_back(origin);std::vector<Way> choices;
  auto addWay=[&](P p){auto z=nearest(*query,filter,p);if(!z.ok||oldGuard(w,p))return;const float d=distxz(p,origin);if(d>.160001f)return;P q=z.pt;if(distxz(q,p)>.00001f||!nearest(*query,filter,q).ok)return;choices.push_back({q,z,d});};
  if(i==0||i==np-1){auto z=nearest(*query,filter,origin);if(z.ok&&!oldGuard(w,origin))choices.push_back({origin,z,0});}
  else{addWay(origin);for(float radius:{.02f,.04f,.08f,.16f})for(int a=0;a<8;a++){float ang=float(a)*3.14159265358979323846f/4;P q={origin[0]+radius*std::cos(ang),origin[1],origin[2]+radius*std::sin(ang)};addWay(q);}}
  candidates.push_back(std::move(choices));}}
 int checkedEdges=0,connectedEdges=0;std::vector<std::vector<double>> cost(candidates.size());std::vector<std::vector<int>> predecessors(candidates.size());
 for(size_t i=0;i<candidates.size();i++){cost[i].assign(candidates[i].size(),1e30);predecessors[i].assign(candidates[i].size(),-1);}
 if(!candidates.empty()&&!candidates[0].empty())cost[0][0]=0;
 for(size_t i=1;i<candidates.size();i++)for(size_t j=0;j<candidates[i].size();j++)for(size_t k=0;k<candidates[i-1].size();k++){
  if(cost[i-1][k]>1e29)continue;const Way&a=candidates[i-1][k],&b=candidates[i][j];double proposed=cost[i-1][k]+distxz(a.p,b.p)+3*b.shift;if(proposed>=cost[i][j])continue;
  checkedEdges++;auto ec=edgeCheck(a,b);if(!ec.valid)continue;connectedEdges++;cost[i][j]=proposed;predecessors[i][j]=int(k);
 }
 std::vector<Way> repaired;bool repairOK=!candidates.empty()&&!candidates.back().empty()&&cost.back()[0]<1e29;int repairSamples=0,repairOldHits=0,repairStrictMisses=0,repairRays=0;double repairLength=0,repairMaxShift=0;
 if(repairOK){int j=0;for(int i=int(candidates.size())-1;i>=0;i--){if(j<0){repairOK=false;break;}repaired.push_back(candidates[i][j]);j=predecessors[i][j];}std::reverse(repaired.begin(),repaired.end());}
 if(repairOK){for(size_t i=0;i<repaired.size();i++){repairMaxShift=std::max(repairMaxShift,double(repaired[i].shift));if(!i)continue;auto e=edgeCheck(repaired[i-1],repaired[i]);repairOK&=e.valid;repairSamples+=e.samples;repairOldHits+=e.oldHits;repairStrictMisses+=e.strictMisses;repairRays+=e.stop==FLT_MAX&&dtStatusSucceed(e.status);repairLength+=distxz(repaired[i-1].p,repaired[i].p);}}
 std::cout<<R"(,"boundaryWaypointAdapter":{"success":)"<<(repairOK?"true":"false")<<R"(,"fixedEndpoints":true,"maxCandidateShiftM":0.16,"strictToleranceUnchanged":true,"checkedEdges":)"<<checkedEdges<<R"(,"validEdges":)"<<connectedEdges<<R"(,"successRays":)"<<repairRays<<R"(,"samples":)"<<repairSamples<<R"(,"oldGuardHits":)"<<repairOldHits<<R"(,"strictNavMisses":)"<<repairStrictMisses<<R"(,"maxActualShiftM":)"<<repairMaxShift<<R"(,"lengthM":)"<<repairLength<<R"(,"waypoints":[)";
 for(size_t i=0;i<repaired.size();i++){if(i)std::cout<<",";printP(repaired[i].p);}std::cout<<"]}";
 // Genuine source solid negatives: exact original BoxGeometry volume points.
 // A path must never be claimed by snapping an invalid target onto an adjacent polygon.
 int reject=0,rayHits=0,rayCases=0;std::cout<<",\"solidBlocked\":[";
 for(size_t i=0;i<w.solid.size();i++){auto p0=w.solid[i];auto nn=nearest(*query,filter,p0);reject+=!nn.ok;if(i)std::cout<<",";std::cout<<"{\"index\":"<<i<<",\"target\":";printP(p0);std::cout<<",\"nearest\":";printNear(nn);
 // Choose the closest known valid original route point in XZ, then cast genuine navmesh surface ray to blocked target.
 int ni=-1;float d=FLT_MAX;Near src;for(int j=0;j<(int)w.route.size();j++){float ds=distxz(w.route[j],p0);if(ds<d){auto v=nearest(*query,filter,w.route[j]);if(v.ok){ni=j;d=ds;src=v;}}}
 float t=FLT_MAX,normal[3]={};dtPolyRef path[8192];int count=0;dtStatus rs=0;if(ni>=0){rs=query->raycast(src.ref,src.pt.data(),p0.data(),&filter,&t,normal,path,&count,8192);rayCases++;rayHits+=dtStatusSucceed(rs)&&t<1.f&&t>=0.f;}std::cout<<",\"rayFromRouteIndex\":"<<ni<<",\"rayStatus\":"<<rs<<",\"rayStopFraction\":";if(t==FLT_MAX)std::cout<<"null";else std::cout<<t;std::cout<<",\"rayStops\":"<<((dtStatusSucceed(rs)&&t<1.f&&t>=0.f)?"true":"false")<<"}";
 }
 int ctrl=0,neg=0;for(const auto&p0:w.blocked){ctrl+=oldGuard(w,p0);neg+=!nearest(*query,filter,p0).ok;}
 std::cout<<"],\"solidBlockedStrictReject\":"<<reject<<",\"solidBlockedTotal\":"<<w.solid.size()<<",\"solidLineRays\":"<<rayCases<<",\"solidLineStops\":"<<rayHits<<",\"cameraPolicyNegative\":{\"count\":"<<w.blocked.size()<<",\"oldGuardBlocked\":"<<ctrl<<",\"strictNavRejected\":"<<neg<<"},\"offMeshLinks\":0}\n";
 dtFreeNavMeshQuery(query);dtFreeNavMesh(nav);return 0;
}
int main(int argc,char**argv){try{auto w=load();return buildAndQuery(w,argc>1?argv[1]:"hall");}catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}}

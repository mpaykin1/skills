#include <iostream>
#include <vector>
#include <cmath>
#include <stdexcept>
#include "clipper2/clipper.h"
#include "clipper2/clipper.triangulation.h"
using namespace Clipper2Lib;
static Path64 readpath(int n){Path64 p;for(int i=0;i<n;i++){long long x,y;std::cin>>x>>y;p.emplace_back(x,y);}return p;}
static void pathout(const Path64& p){std::cout<<p.size();for(auto q:p)std::cout<<" "<<q.x<<" "<<q.y;std::cout<<"\n";}
int main(){
 try{
  // Native positive/negative fixtures, shrink and actual triangulation.
  auto a=Path64{{0,0},{100,0},{100,100},{0,100}}, b=Path64{{50,50},{150,50},{150,150},{50,150}}, c=Path64{{200,200},{300,200},{300,300},{200,300}};
  auto ab=Intersect({a},{b},FillRule::NonZero);if(std::abs(Area(ab)-2500)>1e-8||!Intersect({a},{c},FillRule::NonZero).empty())throw std::runtime_error("clip fixture");
  auto sh=InflatePaths({a},-10,JoinType::Miter,EndType::Polygon);if(std::abs(Area(sh)-6400)>1e-8)throw std::runtime_error("offset fixture");Paths64 ts;if(Triangulate(sh,ts,true)!=TriangulateResult::success||std::abs(std::abs(Area(ts))-6400)>1e-8)throw std::runtime_error("triangle fixture");
  int cases;std::cin>>cases;std::cout<<cases<<"\n";
  for(int k=0;k<cases;k++){int n,m;double gap;std::cin>>n>>m>>gap;auto body=readpath(n),cell=readpath(m);auto r=Intersect({body},{cell},FillRule::NonZero);auto inset=InflatePaths(r,-gap,JoinType::Bevel,EndType::Polygon);
   std::vector<std::pair<Path64,Paths64>> final;
   for(auto p:inset){if(std::abs(Area(p))<40000||p.size()<3)continue;if(Area(p)<0)std::reverse(p.begin(),p.end());Paths64 tri;if(Triangulate({p},tri,true)!=TriangulateResult::success)throw std::runtime_error("triangulate source cell");if(std::abs(std::abs(Area(tri))-std::abs(Area(p)))>1.0)throw std::runtime_error("triangulate area mismatch");final.emplace_back(p,tri);}
   std::cout<<final.size()<<"\n";for(auto pair:final){pathout(pair.first);std::cout<<pair.second.size()<<"\n";for(auto t:pair.second)pathout(t);}
  }
  return 0;
 }catch(const std::exception&e){std::cerr<<e.what()<<"\n";return 1;}
}

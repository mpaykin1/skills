// Native RBDL 3.3.1; no stand-in solver. Fixed base, scalar joints, no external loads.
#include <rbdl/rbdl.h>
#include <rbdl/addons/urdfreader/urdfreader.h>
#include <iostream>
#include <iomanip>
#include <set>
#include <vector>
#include <string>
#include <cmath>
#include <stdexcept>
using namespace RigidBodyDynamics;
using namespace RigidBodyDynamics::Math;
static void req(bool b,const char* s){if(!b) throw std::runtime_error(s);}
int main(int argc,char**argv){try{
 req(argc==2,"usage: rbdl_worker MODEL.urdf");
 Model m; req(Addons::URDFReadFromFile(argv[1], &m, false),"URDF load failed");
 m.gravity=Vector3d(0.,0.,-9.81);
 unsigned n,k; req(bool(std::cin>>n>>k)&&n>0&&n<=128&&k>=8&&k<=1800,"bad dimensions");
 req(m.q_size==n&&m.qdot_size==n,"not a fixed scalar model");
 std::vector<unsigned> ix; std::set<unsigned> unique;
 for(unsigned i=0;i<n;i++){std::string name;req(bool(std::cin>>name),"missing child link");auto id=m.GetBodyId(name.c_str());req(id>0&&id<m.mJoints.size(),"invalid movable body");auto &j=m.mJoints[id];req(j.mDoFCount==1&&j.q_index<n&&unique.insert(j.q_index).second,"ambiguous joint index");ix.push_back(j.q_index);}
 VectorNd q=VectorNd::Zero(n),v=q,a=q,tau=q;
 std::cout<<std::setprecision(17);
 for(unsigned f=0;f<k;f++){
  for(VectorNd* x:{&q,&v,&a})for(unsigned i=0;i<n;i++){double z;req(bool(std::cin>>z)&&std::isfinite(z),"invalid motion");(*x)[ix[i]]=z;}
  InverseDynamics(m,q,v,a,tau);
  for(unsigned i=0;i<n;i++){req(std::isfinite(tau[ix[i]]),"nonfinite torque");if(i)std::cout<<' ';std::cout<<tau[ix[i]];}std::cout<<'\n';
 }
 std::string extra;req(!(std::cin>>extra),"unexpected input");return 0;
 }catch(const std::exception&e){std::cerr<<e.what()<<'\n';return 1;}}

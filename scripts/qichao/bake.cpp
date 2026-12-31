// Offline vertex irradiance: Embree 4 C ABI subset. Units m. Linear irradiance
#include<bits/stdc++.h>
#include<omp.h>
using namespace std;
using U=uint32_t;using Handle=void*;
struct V{float x,y,z;
 V operator+(V b)const{return{x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return{x-b.x,y-b.y,z-b.z};}
 V operator*(float f)const{return{x*f,y*f,z*f};}
 V operator*(V b)const{return{x*b.x,y*b.y,z*b.z};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V unit()const{return *this*(1.f/sqrtf(max(1e-15f,dot(*this))));}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
struct Col{V rgb;float k;};
struct Tri{U x,y,z;};
struct Light{V p,c;float r;};
struct alignas(16) Ray{V p;float eps;V d;float time,far;U mask,id,flags;};
struct alignas(16) Hit{Ray ray;V n;float u,v;U prim,geom,extra[64];};
extern "C"{
Handle rtcNewDevice(const char*);Handle rtcNewScene(Handle);Handle rtcNewGeometry(Handle,int);
void rtcSetSharedGeometryBuffer(Handle,int,U,int,const void*,size_t,size_t,size_t);
void rtcCommitGeometry(Handle);U rtcAttachGeometry(Handle,Handle);void rtcCommitScene(Handle);
void rtcIntersect1(Handle,Hit*,void*);void rtcOccluded1(Handle,Ray*,void*);
}
Handle scene;vector<V> p,n;vector<Col> c;vector<Tri> tri;vector<Light>lights;int N;
template<class T>void readV(vector<T>&v,int cnt){int k=v.size();v.resize(k+cnt);assert(fread(&v[k],sizeof(T),cnt,stdin)==cnt);}
V sun=V{.84,.413,-.49}.unit();
bool clear(V a,V b,float d=130.f){Ray rr{a,.003f,b,0,d,~0u,0,0};rtcOccluded1(scene,&rr,nullptr);return rr.far>0;}
float sat(float f){return min(1.f,max(0.f,f));}
float radin(U i){i=(i<<16)|(i>>16);i=((i&0x00ff00ff)<<8)|((i&0xff00ff00)>>8);i=((i&0x0f0f0f0f)<<4)|((i&0xf0f0f0f0)>>4);i=((i&0x33333333)<<2)|((i&0xcccccccc)>>2);i=((i&0x55555555)<<1)|((i&0xaaaaaaaa)>>1);return i*2.32830643654e-10f;}
int main(int ac,char**av){
 N=ac>1?atoi(av[1]):48;
 while(1){U s[3];assert(fread(s,4,3,stdin)==3);if(!s[0])break;int a=p.size(),b=tri.size();readV(p,s[0]);readV(n,s[0]);readV(c,s[0]);readV(tri,s[1]);
 if(!s[2])tri.resize(b);else for(int i=b;i<(int)tri.size();i++){auto&t=tri[i];t.x+=a;t.y+=a;t.z+=a;}}
 int count;assert(fread(&count,4,1,stdin)==1);readV(lights,count);
 auto dev=rtcNewDevice(nullptr);scene=rtcNewScene(dev);auto geo=rtcNewGeometry(dev,0);
 p.reserve(p.size()+4);rtcSetSharedGeometryBuffer(geo,1,0,0x9003,p.data(),0,12,p.size());
 rtcSetSharedGeometryBuffer(geo,0,0,0x5003,tri.data(),0,12,tri.size());
 rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcCommitScene(scene);
 vector<unsigned char> output(4*p.size());double start=omp_get_wtime();cerr<<p.size()<<" verts "<<tri.size()<<" tris "<<lights.size()<<" lights\n";
 #pragma omp parallel for schedule(dynamic,200)
 for(int i=0;i<(int)p.size();i++){
  V normal=n[i].unit(),pos=p[i]+normal*.009f;V u=normal.cross(fabs(normal.y)<.82?V{0,1,0}:V{1,0,0}).unit(),v=normal.cross(u);
  V L{};float ao=0;
  bool below=pos.y<-6;
  int M= min(N,(c[i].k==5||c[i].k==14)?24:128);
  float offset=radin(i*86537227u);
  for(int j=0;j<M;j++){
    float g=(j+.5f)/M,a=6.2831853f*(radin(j)+offset),b=sqrtf(g);
    V d=normal*sqrtf(1-g)+u*(cosf(a)*b)+v*(sinf(a)*b);
    Hit h;h.ray={pos,.002f,d,0,43,~0u,0,0};h.geom=~0u;
    rtcIntersect1(scene,&h,nullptr);
    if(h.geom==~0u){
     L=L+V{.54f,.71f,1.01f}*(.65f+.35f*d.y);ao+=1;
    }else{
     float t=h.ray.far;
     auto& C=c[tri[h.prim].x];V q=h.n.unit();if(q.dot(d)>0)q=q*(-1.f);
     float o=t/(.4f+t),nl=q.dot(sun);ao+=o;
     float e=.3f+.18f*q.y;
     V r=C.rgb;
     L=L+(r*e+V{.044f,.053f,.093f})*(.26f+o*.74f);
     if(!below&&nl>.001f&&clear(pos+d*t+q*.01f,sun))L=L+(r*r)*V{1.64f,1.02f,.58f}*nl*(.32f+o*.68f);
     if(C.k>=7&&C.k<=9)L=L+r*(3.f/(1+t*t));
    }
  }
  L=L*(1.f/M);ao/=M;
  for(auto&l:lights){V dir=l.p-pos;float d=dir.dot(dir);if(d>l.r*l.r)continue;float lgt=sqrtf(max(.0001f,d));dir=dir*(1.f/lgt);
    float e=sat(dir.dot(normal)*.85f+.15f)*l.c.x;if(e<=0)continue;
    float f=(1-lgt/l.r); L=L+(l.c*l.c)*(f*f*(clear(pos,dir,max(.01f,lgt-.22f))?1.f:.22f)*(.12f+.88f*e)/(.226f+d));
  }
  auto encode=[](float a){return (unsigned char)roundf(sat(sqrtf(a)*.5f)*255);};
  output[4*i]=encode(L.x);output[4*i+1]=encode(L.y);output[4*i+2]=encode(L.z);output[4*i+3]=roundf(255*sat(ao));
 }
 cerr<<"baked "<<N<<" samples in "<<omp_get_wtime()-start<<" s\n";
 fwrite(output.data(),1,output.size(),stdout);
}

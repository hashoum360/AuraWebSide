#include "engine/saql.hpp"
#include <algorithm>
#include <string>
#include <cmath>
using namespace saql;
namespace {
struct Workshop {
    Scene& scene;
    int serial=0;
    unsigned fabric=0xEFEAE1, wood=0xC89F74, accent=0x6D7B68;
    // Metres. Each patch samples the same fillet on shared edges.
    void piece(std::string finish,V at,V size,double radius,double lift=0,double lean=0){
        double h[]={size.x/2,size.y/2,size.z/2};
        double r=std::min({radius,h[0]*.96,h[1]*.96,h[2]*.96});
        bool soft=finish=="fabric"||finish=="accent", brass=finish=="brass";
        unsigned rgb=finish=="fabric"?fabric:finish=="wood"?wood:brass?0xc69956:
                     finish=="ink"?0x233932:finish=="linen"?0xf4ebdb:accent;
        auto edge=[&](double t,double a){
            // Concentrate samples on the rounded ends, keeping flat panels planar.
            if(t<.375)return -a+r*t/.375;
            if(t>.625)return a-r*(1-t)/.375;
            return (t-.5)*8*(a-r);
        };
        for(int axis=0;axis<3;++axis)for(int sign:{-1,1}){
            int b=(axis+1)%3,c=(axis+2)%3;
            std::string id=finish+"_"+std::to_string(serial++);
            scene.patch(id.c_str(),8,8,rgb,soft?.91:brass?.22:.49,brass?.82:0,
                at,{0,lift,0},{1,0,0},0,[&](double u,double v){
                    double p[3],core[3],d[3],length=0;
                    p[axis]=sign*h[axis];p[b]=sign*edge(u,h[b]);p[c]=edge(v,h[c]);
                    for(int i=0;i<3;i++){
                        core[i]=std::clamp(p[i],-h[i]+r,h[i]-r);
                        d[i]=p[i]-core[i];length+=d[i]*d[i];
                    }
                    for(int i=0;i<3;i++)p[i]=core[i]+r*d[i]/sqrt(length);
                    if(soft){
                        double bulge=1;
                        for(int i:{b,c})bulge*=1-p[i]*p[i]/(h[i]*h[i]);
                        p[axis]+=sign*.075*r*bulge;
                    }
                    return at+V{p[0],p[1]*cos(lean)-p[2]*sin(lean),p[1]*sin(lean)+p[2]*cos(lean)};
                });
        }
    }
    void sofa(int style,bool corner){
        double a=1.2,z=corner?-.35:0,arm=.15+.018*(style%4);
        for(int side:{-1,1}){
            for(int end:{-1,1}){
                double x=side*(a-.122),front=z+end*.354;
                piece("wood",{x,-.37,front},{.075,.13,.075},.012);
                piece("brass",{x,-.439,front},{.076,.015,.076},.005);
            }
            piece("fabric",{side*(a-arm/2),-.048,z},{arm,.45+.033*(style%3),.93},.072);
        }
        piece("wood",{0,-.287,z},{2*a-.046,.058,.902},.019);
        piece("fabric",{0,-.193,z},{2*(a-arm),.13,.903},.042);
        piece("fabric",{0,.086,z-.37},{2*(a-arm),.585,.165},.055);
        int n=style%2?3:2;
        double span=2*(a-arm)/n;
        for(int i=0;i<n;i++){
            double x=(i-(n-1)*.5)*span;
            double extra=corner&&i==0?.70:0;
            if(extra){
                piece("wood",{x,-.287,z+.8},{span,.058,.70},.016);
                piece("fabric",{x,-.193,z+.8},{span,.13,.70},.041);
                for(int side:{-1,1})piece("wood",{x+side*(span/2-.08),-.38,z+1.06},{.075,.132,.075},.011);
            }
            piece("fabric",{x,-.039,z+.092+extra/2},{span-.012,.182,.742+extra},.074,.17);
            piece("fabric",{x,.254,z-.16},{span-.016,.408,.202},.087,.31,-.135);
        }
        for(int side:{-1,1})
            piece("accent",{side*(a-arm-.218),.218,z+.045},{.398,.327,.153},.069,.34,-.26);
    }
};
}
void product(Scene& scene){
    Workshop w{scene};
    w.sofa(1,false);
}

#include "engine/saql.hpp"
#include <algorithm>
#include <string>
#include <cmath>
using namespace saql;
namespace {
struct Workshop {
    Scene& scene;
    int serial=0;
    double swing=0;
    V hinge{0,0,0};
    V offset{0,0,0};
    double scale=1;
    unsigned hardware=0xc69956;
    unsigned fabric=0xEFEAE1, wood=0xC89F74, accent=0x6D7B68;
    // Metres. Each patch samples the same fillet on shared edges.
    void piece(std::string finish,V at,V size,double radius,double lift=0,double lean=0,double roll=0){
        double h[]={size.x/2,size.y/2,size.z/2};
        double r=std::min({radius,h[0]*.96,h[1]*.96,h[2]*.96});
        bool soft=finish=="fabric"||finish=="accent", brass=finish=="brass";
        unsigned rgb=finish=="fabric"?fabric:finish=="wood"?wood:brass?hardware:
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
                swing?hinge:offset+at*scale,{0,lift*scale,0},swing?V{0,1,0}:V{1,0,0},swing,[&](double u,double v){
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
                        p[axis]+=sign*.116*r*bulge;
                    }
                    double x=p[0]*cos(roll)-p[1]*sin(roll);
                    double y=p[1]*cos(roll)+p[0]*sin(roll);
                    return offset+(at+V{x,y*cos(lean)-p[2]*sin(lean),y*sin(lean)+p[2]*cos(lean)})*scale;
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
            piece("accent",{side*(a-arm-.223),.245,z+.054},{.374,.353,.181},.087,.34,-.27,-side*.12);
    }
    void table(int style,bool dining){
        double a=(dining?.84:.55)+style*.032, b=dining?.44:.32, y=dining?.29:-.035;
        piece("wood",{0,y,0},{a*2,.075,b*2},.032);
        for(int sign:{-1,1}){
            if(style%2)piece("ink",{sign*(a-.18),(y-.48)/2,0},{.084,y+.40,1.45*b},.014);
            else for(int end:{-1,1})piece("wood",{sign*(a-.10),(y-.48)/2,end*(b-.09)},{.065,y+.40,.065},.014);
            if(!dining)continue;
            for(int side:{-1,1}){
                double x=sign*a*.56,z=side*.643;
                piece("fabric",{x,.02,z},{.44,.11,.43},.048);
                piece("accent",{x,.224,z+side*.18},{.445,.42,.094},.042);
                for(int i:{-1,1})for(int j:{-1,1})
                    piece("wood",{x+i*.163,-.242,z+j*.155},{.043,.418,.043},.008);
            }
        }
        if(!dining)piece("linen",{0,y+.063,0},{.32,.05,.21},.009);
    }
    void bed(int style,bool youth){
        double a=(youth?.52:.82)+style*.018;
        piece("wood",{0,-.337,0},{2*a,.22,2},.035);
        piece("linen",{0,-.125,0},{2*a,.235,1.99},.085);
        piece("fabric",{0,.065,-1.035},{2*a+.14,1.06,.148},.05);
        int ribs=style+3;
        for(int i=0;i<ribs;i++)
            piece("accent",{a*((2.*i+1)/ribs-1),.264,-.944},{2*a/ribs-.013,.599,.096},.044);
        piece("fabric",{0,-.029,.379},{2*a+.05,.14,1.276},.056);
        piece("accent",{0,.05,.629},{2*a+.055,.036,.36},.015);
        int count=youth?1:2;
        for(int i=0;i<count;i++) piece("linen",{a*((2.*i+1)/count-1),.087,-.632},
            {2*a/count-.09,.193,.516},.088,.16,-.19);
    }
    void cabinet(int style,bool kitchen){
        double a=kitchen?1.19:.48+.075*(style%5),b=kitchen?.31:.19;
        int doors=kitchen?5:(style==9?3:2+style%2);
        piece("wood",{0,-.032,0},{a*2,.83,b*2},.018);
        piece("ink",{0,-.47,0},{a*1.89,.055,b*1.76},.009);
        piece(kitchen||style==9?"ink":"wood",{0,.411,0},{2*a+.05,.061,2*b+.025},.013);
        for(int i=0;i<doors;i++){
            double span=2*a/doors,x=-a+(i+.5)*span;
            piece(i%2||style==5?"wood":"linen",{x,-.022,b+.021},{span-.011,.793,.042},.008);
            if(style!=5)piece("brass",{x,.26,b+.062},{.139,.018,.033},.006);
            if(kitchen){
                piece("wood",{x,.928,-.173},{span,.97,.08},.006);
                piece("accent",{x,1.171,-.043},{span-.01,.477,.23},.013);
                piece("brass",{x,.994,.077},{.134,.02,.019},.005);
            }
        }
        if(kitchen)piece("ink",{.51,.452,.019},{.625,.023,.4},.009);
    }
    void dressing(){
        wood=0x704630;
        piece("wood",{0,0,-.263},{2.74,2.16,.055},.01);
        for(int sign:{-1,1})
            piece("wood",{0,sign*1.063,0},{2.75,.055,.61},.01);
        for(int i=0;i<4;i++)piece("wood",{.90*i-1.35,0,0},{.044,2.08,.56},.008);
        for(int bay=-1;bay<=1;bay++){
            double x=.9*bay;
            for(double y:{-.52,.55}){
                piece("wood",{x,y,0},{.86,.042,.47},.007);
                piece("brass",{x,y-.024,.212},{.84,.011,.023},.004);
            }
            for(int k=0;k<3;k++){
                piece("fabric",{x,.63+k*.127,.014},{.57,.126,.339},.049);
                piece("wood",{x,-.95+k*.165,.198},{.83,.153,.086},.009);
                piece("brass",{x,-.95+k*.165,.247},{.21,.017,.024},.006);
            }
            for(int k=0;k<4;k++)
                piece(k%2?"accent":"linen",{x-.287+k*.193,.01,0},{.151,.798,.367},.062);
            for(int side:{-1,1}){
                hinge={x+side*.43,0,.312};
                swing=side*1.37;
                piece("wood",{x+side*.22,0,.305},{.427,2.044,.049},.008);
                piece("ink",{x+side*.22,0,.332},{.369,1.98,.012},.005);
                piece("brass",{x+side*.057,0,.356},{.019,.447,.046},.007);
            }
            swing=0;
        }
    }
    void accessories(){
        piece("accent",{0,-.465,.339},{3.09,.031,2.45},.014);
        piece("wood",{.412,-.093,1.039},{.95,.055,.5},.023);
        for(int side:{-1,1})piece("wood",{.412+side*.32,-.285,1.04},{.07,.33,.37},.018);
        piece("linen",{.225,-.041,1.027},{.301,.05,.207},.008);
        piece("ink",{.247,.003,1.027},{.268,.038,.197},.007);
    }
    void make(std::string id,V shift={0,0,0},double ratio=1){
        scale=ratio;offset=shift;
        std::string key=id.substr(0,2);
        int n=std::stoi(id.substr(3));
        unsigned fabrics[]={0xEFEAE1,0x6D7B68,0xD6C6B2,0xB86B4B,0xAEB3B8};
        unsigned timbers[]={0xC89F74,0x6B442A,0x9E6838,0x3A261B,0xC9BFB2};
        fabric=fabrics[(n-1)%5];wood=timbers[(n-1)%5];
        accent=n%2?0x6D7B68:0xD6C6B2;
        if(key=="an"||key=="rk")sofa(n,key=="rk");
        else if(key=="sb"){
            scale*=.86;
            sofa(n+1,false);
            piece("wood",{0,-.21,.46},{1.94,.132,.042},.011);
            piece("brass",{0,-.21,.494},{.22,.032,.027},.006);
            if(n==3)piece("fabric",{.666,-.201,.826},{.639,.485,.655},.076);
        }
        else if(key=="dn"||key=="tb")table(n,key=="dn");
        else if(key=="mb"||key=="yb")bed(n,key=="yb");
        else if(key=="sh"||key=="kt"){
            if(key=="kt")offset.y-=.46*scale;
            cabinet(n,key=="kt");
        }else exit(3);
    }
};
}
void product(Scene& scene){
    Workshop w{scene};
    const char* env=getenv("AURA_SCENE");
    std::string id=env?env:"an-01";
    if(id=="room-living"){
        w.make("rk-01",{-.68,.033,-.33},.51);
        w.make("an-01",{.683,.033,-.33},.51);
        w.make("tb-01",{0,-.029,.489},.646);
    }else if(id=="room-dining"){
        w.make("dn-01",{0,0,0},.71);
        w.make("sh-01",{-1.097,-.041,0},.56);
        w.make("tb-02",{1.108,-.08,.138},.52);
    }else if(id=="room-bedroom"){
        w.make("mb-01",{0,-.006,0},.58);
        w.make("sh-03",{-.974,-.021,0},.51);
        w.make("sb-01",{1.078,-.03,.138},.468);
    }else if(id=="wardrobe")w.dressing();
    else if(id=="styling")w.accessories();
    else if(id.rfind("sample-",0)==0){
        unsigned rgb=strtoul(getenv("AURA_RGB")?getenv("AURA_RGB"):"0",nullptr,16);
        w.hardware=w.fabric=w.wood=w.accent=rgb;
        if(id=="sample-fabrics"){
            for(int i=-1;i<=1;i++)
                w.piece("fabric",{0,i*.37,-i*.059},{1.7,.429,.233},.108,0,.37);
        }else if(id=="sample-woods"){
            for(int i=-2;i<=2;i++)w.piece("wood",{i*.34,0,0},{.333,1.26,.136},.021);
        }else{
            w.piece("ink",{0,0,0},{1.61,.924,.157},.058);
            for(int i:{-1,1})w.piece("brass",{i*.451,0,.187},{.071,.07,.24},.019);
            w.piece("brass",{0,0,.33},{1.123,.068,.067},.024);
        }
    }else w.make(id);
}

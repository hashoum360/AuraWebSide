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
                     finish=="strip"?0xffdc97:finish=="bronze"?0x392b23:finish=="ink"?0x233932:finish=="linen"?0xf4ebdb:accent;
        bool pillow=finish=="accent" && lift>.3;
        auto edge=[&](double t,double a){
            // Concentrate samples on the rounded ends, keeping flat panels planar.
            if(pillow)return a*(2*t-1);
            if(!soft)return (t<.25?-a+r*t*4:t>.75?a-r*(1-t)*4:(t-.5)*4*(a-r));
            if(t<.375)return -a+r*t/.375;
            if(t>.625)return a-r*(1-t)/.375;
            return (t-.5)*8*(a-r);
        };
        for(int axis=0;axis<3;++axis)for(int sign:{-1,1}){
            int b=(axis+1)%3,c=(axis+2)%3;
            std::string id=finish+"_"+std::to_string(serial++);
            int steps=pillow?16:soft?8:4;
            scene.patch(id.c_str(),steps,steps,rgb,soft?.91:brass?.23:.49,brass?.77:finish=="bronze"?.52:0,
                swing?hinge:offset+at*scale,{0,lift*scale,0},swing?V{0,1,0}:V{1,0,0},swing,[&](double u,double v){
                    double p[3],core[3],d[3],length=0;
                    p[axis]=sign*h[axis];p[b]=sign*edge(u,h[b]);p[c]=edge(v,h[c]);
                    for(int i=0;i<3;i++){
                        core[i]=std::clamp(p[i],-h[i]+r,h[i]-r);
                        d[i]=p[i]-core[i];length+=d[i]*d[i];
                    }
                    for(int i=0;i<3;i++)p[i]=core[i]+r*d[i]/sqrt(length);
                    if(pillow){
                        // Rounded square, closed continuously across the six patches.
                        double q[3]={};
                        q[axis]=sign;q[b]=sign*(u*2-1);q[c]=v*2-1;
                        double d=pow(pow(q[0],6)+pow(q[1],6)+pow(q[2],6),1./6);
                        double a=q[0]/d,beta=q[1]/d,z=q[2]/d;
                        double f=pow(fabs(z),2);
                        double gather=sin(30*beta+4*a)*exp(-12*(1-fabs(a)))+
                                      cos(30*a-3*beta)*exp(-12*(1-fabs(beta)));
                        p[0]=a*h[0]*(1+.092*beta*beta-.075*f);
                        p[1]=beta*h[1]*(1+.084*a*a-.081*f);
                        p[2]=z*h[2]*(1.24-.57*(a*a+beta*beta)+.066*gather);
                    }else if(soft){
                        // Displace in the common fillet normal, including shared edges.
                        double puff=0;
                        for(int i=0;i<3;i++){
                            int j=(i+1)%3,k=(i+2)%3;
                            double t=1-p[j]*p[j]/(h[j]*h[j]),w=1-p[k]*p[k]/(h[k]*h[k]);
                            puff+=d[i]*d[i]/length*t*w;
                        }
                        for(int i=0;i<3;i++)p[i]+=.144*r*puff*d[i]/sqrt(length);
                    }
                    double x=p[0]*cos(roll)-p[1]*sin(roll);
                    double y=p[1]*cos(roll)+p[0]*sin(roll);
                    return offset+(at+V{x,y*cos(lean)-p[2]*sin(lean),y*sin(lean)+p[2]*cos(lean)})*scale;
                });
        }
    }
    void floorPatch(const char* id,double y,double rx,double rz){
        scene.patch(id,1,1,0x301e15,1,0,{},{},{0,1,0},0,[=](double u,double v){
            return V{(u*2-1)*rx,y,(1-v*2)*rz};
        });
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
            piece("accent",{side*(a-arm-.226),.247,z+.063},{.387,.375,.184},.087,.34,-.31,-side*.17);
    }
    // Turned ceramic, brass and timber profiles, with a continuous closed lip.
    void turned(V center,double r,double h,unsigned dye,double flare=0,double metal=0){
        auto id="pot_"+std::to_string(serial++);
        scene.patch(id.c_str(),40,16,dye,metal?.23:.51,metal,{},{},{0,1,0},0,[=](double u,double v){
            double t=tau*u, a=tau*v;
            double y=.5*h*tanh(4*sin(a));
            double radius=.505+.495*tanh(4*cos(a));
            radius*=1+flare*(y/h);
            return offset+(center+V{r*radius*cos(t),y,-r*radius*sin(t)})*scale;
        });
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
                turned({x,y+.052,side*.241},.149,.017,0xe9d7ba,.19);
                turned({x,y+.067,side*.241},.114,.015,0xf9f4e9,.12);
                piece("brass",{x+.177,y+.049,side*.241},{.012,.009,.195},.004);
                piece("fabric",{x,.02,z},{.44,.11,.43},.048);
                piece("accent",{x,.224,z+side*.18},{.445,.42,.094},.042);
                for(int i:{-1,1})for(int j:{-1,1})
                    piece("wood",{x+i*.163,-.242,z+j*.155},{.043,.418,.043},.008);
            }
        }
        if(dining){
            piece("accent",{0,y+.041,0},{.252,.005,2*b+.002},.002);
            turned({0,y+.149,0},.088,.208,0x564837,-.42);
            turned({0,y+.274,0},.047,.053,0xb89061,.0,.55);
            for(int i=-2;i<=2;i++){
                double x=i*.056;
                piece("wood",{x/2,y+.385,0},{.008,.255,.008},.003,0,-.08*i,-x*3.9);
                piece("accent",{x,y+.499-.021*fabs(i),-.008*i},{.072,.131,.049},.023,0,0,-x*6.);
            }
        }else{
            piece("linen",{-.129,y+.063,0},{.31,.05,.219},.009);
            piece("ink",{-.118,y+.101,.006},{.285,.03,.203},.008,0,0,.015);
            turned({.225,y+.064,-.02},.143,.054,0xbfa57b,.26,.37);
            turned({.222,y+.151,-.02},.067,.127,0xffedcf);
        }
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
        piece("linen",{0,.05,-.218},{a*2+.036,.083,.24},.036);
        for(int i=0;i<5;i++)
            piece("accent",{0,.072,.54+i*.046},{2*a+.041,.011,.008},.003);
        for(int side:{-1,1}){
            if(youth&&side<0)continue;
            double x=side*(a+.265);
            piece("wood",{x,-.29,-.75},{.385,.313,.44},.024);
            piece("linen",{x,-.232,-.521},{.353,.131,.025},.008);
            piece("brass",{x,-.228,-.492},{.091,.012,.031},.005);
            turned({x,-.115,-.75},.103,.037,hardware,.0,.72);
            turned({x,.013,-.75},.014,.224,hardware,.0,.72);
            turned({x,.194,-.75},.135,.172,0xf4dfbc,-.35);
        }
        int count=youth?1:2;
        for(int i=0;i<count;i++) piece("linen",{a*((2.*i+1)/count-1),.097,-.666},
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
        if(kitchen){
            piece("linen",{0,.695,-.114},{2*a-.01,.503,.023},.003);
            piece("strip",{0,.925,.042},{2*a-.04,.014,.018},.004);
            piece("bronze",{.51,.452,.032},{.59,.016,.332},.007);
            for(int side:{-1,1}){
                piece("brass",{.51+side*.293,.462,.032},{.009,.01,.346},.003);
                piece("brass",{.51,.462,.032+side*.172},{.594,.01,.009},.003);
            }
            piece("brass",{.51,.578,-.158},{.026,.275,.026},.009);
            piece("brass",{.51,.712,-.067},{.026,.026,.203},.009);
            piece("brass",{.51,.691,.026},{.026,.051,.026},.009);
            piece("bronze",{-.488,-.005,.37},{.463,.63,.043},.012);
            piece("ink",{-.488,-.071,.394},{.397,.401,.012},.005);
            piece("brass",{-.488,.169,.412},{.379,.027,.042},.008);
            for(int i:{-1,1})for(int j:{-1,1})
                turned({-.488+i*.118,.455,.062+j*.105},.084,.015,0x101213);
            for(int k=0;k<3;k++)turned({-.002+k*.076,.54,-.02},.035,.187-.03*k,0xe3bf93,-.23);
        }else{
            for(int i=0;i<doors;i++){
                double span=2*a/doors,x=-a+(i+.5)*span;
                if(i%2||style==5){
                    for(int j=0;j<15;j++)
                        piece("wood",{x+span*(j-7)/16.,-.085,b+.044},{span/24.,.602,.012},.005);
                }else{
                    piece("wood",{x,.17,b+.044},{span-.018,.005,.004},.001);
                    piece("brass",{x,.084,b+.06},{.107,.013,.027},.005);
                }
            }
            turned({a*.55,.56,0},.089,.24,0xb6997a,-.3);
            turned({a*.55,.708,0},.047,.057,0x8b7054);
            piece("ink",{-.45*a,.463,.018},{.3,.04,.193},.008);
            piece("linen",{-.44*a,.502,.021},{.276,.038,.19},.007);
        }
    }
    // The drape is narrower at the hanger and flares towards a rippled hem.
    void coat(double x,double top,double length,unsigned dye,int seed){
        double phase=seed*1.77;
        std::string id="coat_"+std::to_string(serial++);
        scene.patch(id.c_str(),32,16,dye,.92,0,{},{},{0,1,0},0,[=](double u,double v){
            double t=u*tau, flare=.42+.58*std::min(1.,v*6);
            double fold=sin(7*t+phase+v*.7)+.41*sin(11*t-phase-v);
            double width=.024+.022*v+.004*fold;
            return V{x+width*cos(t)+.014*v*sin(phase),
                     top-v*length+.009*fold*v*v-.057*fabs(sin(t))*(1-v),
                     -.008+(.219*flare+.01*fold)*sin(t)};
        });
        piece("brass",{x,top+.032,0},{.007,.075,.007},.003);
        piece("brass",{x,top-.03,0},{.018,.012,.368},.005);
    }
    void dressing(){
        floorPatch("plinth",-1.103,2.25,1.25);
        wood=0x553827; hardware=0xd4a368;
        // Recessed base, full back and continuous end panels.
        piece("bronze",{0,-1.053,0},{2.658,.096,.552},.006);
        piece("wood",{0,0,-.31},{2.754,2.076,.038},.006);
        for(int side:{-1,1}){
            piece("wood",{0,side*1.01,0},{2.806,.058,.682},.006);
            piece("brass",{0,side*.988,.342},{2.788,.005,.004},.001);
            piece("wood",{side*1.373,0,0},{.056,1.982,.665},.008);
            for(int i=0;i<22;i++)
                piece("wood",{side*1.402,0,-.301+.029*i},{.013,1.974,.016},.006);
            piece("wood",{.45*side,0,-.002},{.033,1.979,.618},.004);
        }
        unsigned palette[]={0xede4d3,0xc7b8a5,0xa7947b,0x847363,0x695e57,0x42434a,0x383534,0x24272a};
        for(int bay=-1;bay<=1;bay++){
            double x=.9*bay;
            auto shelf=[&](double y){
                piece("wood",{x,y,.0},{.876,.031,.574},.004);
                piece("strip",{x,y-.017,.201},{.824,.005,.014},.001);
            };
            shelf(.659);shelf(-.50);shelf(.952);
            for(int side:{-1,1}){
                piece("strip",{x+side*.426,.002,.241},{.006,1.94,.012},.002);
                // Fabric storage boxes with an inset leather label.
                double c=x+side*.203;
                fabric=side<0?0x87796b:0x9c8a73;
                piece("fabric",{c,.785,-.028},{.379,.209,.408},.018);
                piece("fabric",{c,.902,-.028},{.39,.03,.415},.005);
                piece("bronze",{c,.796,.179},{.113,.043,.007},.003);
                piece("brass",{c,.796,.184},{.086,.012,.006},.002);
            }
            for(int row=0;row<3;row++){
                double y=-.895+.154*row;
                piece("wood",{x,y,.21},{.84,.146,.087},.005);
                piece("bronze",{x,y+.039,.255},{.262,.02,.005},.002);
                piece("brass",{x,y+.044,.265},{.23,.012,.023},.003);
            }
            if(bay){
                piece("brass",{x,.544,0},{.869,.019,.019},.009);
                for(int i=0;i<8;i++){
                    int k=bay==1?7-i:i;
                    coat(x+(i-3.5)*.098,.475,.75+.108*sin(i*.64+bay)+.041*cos(i*4.1),palette[k],i+bay);
                }
            }else{
                for(int level=0;level<3;level++){
                    double y=-.484+level*.379;
                    if(level)shelf(y);
                    for(int side:{-1,1})for(int i=0;i<4;i++){
                        fabric=palette[(level*2+(side==1?2:0)+i/2)%8];
                        piece("fabric",{side*(.2+.004*sin(level+i)),y+.052+.068*i,.026},
                            {.365-.007*i,.067,.409-.011*i},.022,0,0,.012*cos(i+level));
                    }
                }
            }
        }
        // Narrow bronze jambs and stiles. Each pull travels with its hinge.
        for(int bay=-1;bay<=1;bay++)for(int side:{-1,1}){
            double x=.9*bay+side*.224;
            hinge={.90*bay+side*.443,0,.328}; swing=side*1.37;
            for(int edge:{-1,1}){
                piece("bronze",{x+edge*.212,0,.327},{.021,1.963,.032},.003);
                piece("bronze",{x,edge*.971,.327},{.409,.021,.032},.003);
                piece("brass",{x+edge*.217,0,.344},{.005,1.954,.004},.001);
                piece("brass",{x-side*.187,edge*.22-.04,.361},{.012,.018,.048},.004);
            }
            piece("brass",{x-side*.187,-.04,.393},{.017,.531,.022},.008);
        }
        swing=0;
        // Single sheets drawn last for both native compositing and WebGL blending.
        for(int bay=-1;bay<=1;bay++)for(int side:{-1,1}){
            std::string id="glass_"+std::to_string(serial++);
            scene.patch(id.c_str(),1,1,0x392920,.09,.02,
                {.90*bay+side*.443,0,.328},{},{0,1,0},side*1.37,
                [=](double u,double v){return V{bay*.9+side*.224+(u-.5)*.411,(v-.5)*1.93,.328};});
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
    }else{
        if(id.rfind("an-",0)==0)w.floorPatch("floor",-.449,1.95,1.24);
        if(id.rfind("rk-",0)==0)w.floorPatch("chaise",-.449,1.95,1.56);
        if(id.rfind("an-",0)!=0&&id.rfind("rk-",0)!=0){
            double y=id.substr(0,2)=="kt"?-.959:id.substr(0,2)=="sh"?-.499:id.substr(0,2)=="sb"?-.389:-.452;
            auto key=id.substr(0,2);
            auto floor=key=="kt"?"kfloor":key=="mb"?"bedfloor":key=="yb"?"youthfloor":
                       key=="tb"?"lowfloor":key=="dn"?"dinefloor":key=="sb"?"sbfloor":"carpet";
            w.floorPatch(floor,y,1.9,1.51);
        }
        w.make(id);
    }
}

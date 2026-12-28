/* Derived from Pythonation SAQL. Width adjustment and cloth finish by Aura project.
MIT License

Copyright (c) 2026 Pythonation (Python Arabic Community)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// WebGL 2 runtime. The page owns branding, layout, accessible controls and gestures.
window.saql = function(canvas, scene=window.SAQL_SCENE) {
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if(!gl||!scene?.parts?.length) throw Error("SAQL needs WebGL 2 and a built scene");
  const program=gl.createProgram();
  function shader(type,body) {
    const s=gl.createShader(type);
    gl.shaderSource(s,"#version 300 es\nprecision highp float;\n"+body);
    gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,[
    "layout(location=0) in vec3 position; layout(location=1) in vec3 normal;",
    "uniform vec3 pivot,travel,axis; uniform float angle,t,yaw,pitch,distanceZ,aspect,spanScale;",
    "uniform bool depthPass;out vec3 lightUV;",
    "out vec3 N; out vec3 V; out vec3 localPoint;",
    "vec3 rot(vec3 v,vec3 a,float r){return v*cos(r)+cross(a,v)*sin(r)+a*dot(a,v)*(1.-cos(r));}",
    "vec3 orbit(vec3 v){return rot(rot(v,vec3(0,1,0),yaw),vec3(1,0,0),pitch);}",
    "void main(){",
    " localPoint=position; vec3 obj=rot(position-pivot,axis,angle*t)+pivot+travel*t; obj.x*=spanScale; vec3 p=orbit(obj);",
    " N=orbit(normalize(rot(normal,axis,angle*t)/vec3(spanScale,1.,1.))); V=vec3(0,0,distanceZ)-p;",
    " vec3 L=normalize(vec3(-.72,1.,.75)),X=normalize(cross(vec3(0.,1.,0.),L));",
    " vec3 lp=vec3(dot(p,X),dot(p,cross(L,X)),-dot(p,L))/2.32;",
    " lightUV=lp*.5+.5;",
    " gl_Position=depthPass?vec4(lp,1.):vec4(2.6*p.x/aspect,2.6*p.y,1.002*V.z-.2002,V.z);",
    "}"
  ].join("\n"));
  shader(gl.FRAGMENT_SHADER,`in vec3 N; in vec3 V; in vec3 localPoint; in vec3 lightUV; out vec4 frag;
uniform vec3 base;
uniform float rough,metal;
uniform int material;
uniform bool depthPass,cabinet;
uniform highp sampler2D depthTex;
float sq(float a){return a*a;}
float bell(float a){return exp(-a*a);}
float shadow(float ndl){
  float visibility=0.;
  float bias=.00068+.0012*(1.-ndl);
  for(int i=-2;i<=2;++i)for(int j=-2;j<=2;++j)
    visibility+=step(lightUV.z-bias,texture(depthTex,lightUV.xy+vec2(float(i),float(j))/1536.).r);
  return visibility*.04;
}
void main(){
  if(depthPass){frag=vec4(1.);return;}
  vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(V),r=reflect(-v,n);
  vec3 albedo=pow(base,vec3(2.2)),p=localPoint;
  float nv=clamp(dot(n,v),0.,1.);
  if(material>=6){
    bool baseboard=material==6;
    float z=p.z+(material==8?.35:0.);
    float dx=abs(p.x)-(baseboard?1.32:1.025);
    float dz=abs(z)-(baseboard?.276:.37);
    float d=length(max(vec2(dx,dz),0.));
    if(material==8)d=min(d,length(max(vec2(abs(p.x+.69)-.35,abs(p.z-.43)-.36),0.)));
    float foot=length(vec2(abs(p.x)-1.078,abs(z)-.354));
    float a=baseboard?.58*bell(d*27.)+.3*bell(d*5.):.4*bell(d*5.9)+.39*bell(foot*16.);
    frag=vec4(vec3(.135,.074,.041)*a,a);
    return;
  }
  if(material==4){frag=vec4(1.,.865,.595,1.);return;}
  if(material==5){
    float b=r.x+.27*r.y;
    float sheen=.008+.39*bell((b+.32)/.105)+.17*bell((b+.09)/.024)+.19*bell((b-.35)/.13);
    float sky=clamp(.42+.58*r.y,0.,1.);
    vec3 reflected=vec3(.012,.009,.007)+sheen*sky*vec3(1.,.89,.83);
    frag=vec4(pow(reflected,vec3(.4545)),.46+.48*pow(1.-nv,4.));return;
  }
  if(material==1){
    float u=p.x+p.z*.74, y=p.y;
    if(!cabinet && abs(p.y+.287)<.038){u=p.y*2.; y=p.x;}
    float ring=184.*u+2.3*sin(18.*u+2.*y)+.54*sin(34.*u-4.*y)+sin(6.*y+27.*u);
    albedo*=.9+.061*sin(ring)+.023*sin(ring*2.64)+.037*sin(u*47.+y*1.6);
  }
  if(material==2||material==3){
    float weave=sin(641.*p.x+421.*p.z)*sin(699.*p.y-477.*p.z);
    albedo*=.94+.044*weave+.028*cos(dot(p,vec3(913.,557.,-364.)));
  }
  vec3 key=normalize(vec3(-.72,1.,.75));
  float k=max(0.,dot(key,n)),lit=shadow(k);
  float fill=.29+.18*n.y+.12*n.z+.058*n.x;
  float diff=fill+.83*k*(.16+.84*lit);
  float gloss=pow(max(0.,dot(r,key)),4.+112.*sq(1.-rough));
  float edge=pow(max(0.,dot(r,normalize(vec3(.8,.46,-.39)))),3.+46.*sq(1.-rough));
  float spec=(.21+.15*r.y+(5.*gloss*lit+2.25*edge)*(1.-.78*rough));
  if(metal>.5)spec+=.44+1.5*bell((r.x+.21*r.y+.23)/.19);
  float warm=0.;
  if(cabinet&&p.z<.305&&p.z>-.307&&abs(p.x)<1.349){
    float x=abs(mod(p.x+.45,.9)-.45);
    float panel=exp(-abs(x-.423)*14.);
    float fall=exp(-abs(.642-p.y)*5.)+exp(-abs(.936-p.y)*13.);
    if(abs(p.x)<.44)fall+=exp(-abs(.256-p.y)*9.)+exp(-abs(-.124-p.y)*9.);
    warm=(1.52*panel+.67*fall+.26)*clamp((p.y+1.)*2.95,0.,1.);
    diff*=.34+.23*lit;
    spec*=.58;
  }
  vec3 F=mix(vec3(.036),albedo,metal);
  vec3 c=albedo*(1.-metal)*(vec3(1.03,1.,.986)*diff+warm*vec3(1.36,.76,.35))
         +mix(F,vec3(1.),pow(1.-nv,5.))*.85*spec;
  c=max(vec3(0.),c);
  c=mix(c,1.-.24*exp(-4.16667*(c-.76)),step(vec3(.76),c));
  frag=vec4(pow(c,vec3(1./2.2)),1.);
}`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  const u={};
  for(const k of "pivot travel axis angle t yaw pitch distanceZ aspect spanScale base rough metal depthPass depthTex cabinet material".split(" "))
    u[k]=gl.getUniformLocation(program,k);
  const meshes=scene.parts.map(p=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    function upload(target,data) {
      const buffer=gl.createBuffer();gl.bindBuffer(target,buffer);
      gl.bufferData(target,data,gl.STATIC_DRAW);return buffer;
    }
    const vb=upload(gl.ARRAY_BUFFER,new Float32Array(p.vertices));
    const ib=upload(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(p.indices));
    for(let i=0;i<2;i++){
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
    }
    const material=({wood:1,fabric:2,accent:2,coat:3,strip:4,glass:5,plinth:6,floor:7,chaise:8})[p.id.split('_')[0]]||0;
    return {p,vao,vb,ib,material};
  });
  const isCabinet=meshes.some(m=>m.material===5);
  const depth=gl.createTexture(),fbo=gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D,depth);
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1536,1536);
  for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
  for(const filter of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,filter,gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('No depth target');
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  let draws=0;
  function draw({yaw=0,pitch=0,distance=4,spanScale=1,progress=0,parts={},colors={}}={}){
    const dpr=Math.min(2,Math.max(isCabinet?1.5:1,window.devicePixelRatio||1));
    const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u.spanScale,spanScale);gl.uniform1f(u.aspect,w/h);gl.uniform1f(u.distanceZ,distance);
    gl.uniform1f(u.yaw,yaw);gl.uniform1f(u.pitch,pitch);
    gl.uniform1i(u.cabinet,isCabinet?1:0);
    for(const shadow of [true,false]){
      gl.uniform1i(u.depthPass,shadow?1:0);
      gl.bindTexture(gl.TEXTURE_2D,shadow?null:depth);
      gl.bindFramebuffer(gl.FRAMEBUFFER,shadow?fbo:null);
      gl.viewport(0,0,shadow?1536:w,shadow?1536:h);
      if(shadow)gl.clear(gl.DEPTH_BUFFER_BIT);
      for(const {p,vao,material} of meshes){
      if(material>=6&&shadow)continue;
      if(material===5){
        if(shadow)continue;
        gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      }
      gl.uniform1i(u.material,material);
      gl.bindVertexArray(vao);
      for(const k of ["axis","pivot","travel"]) gl.uniform3fv(u[k],p[k]);
      for(const k of ["angle","rough","metal"]) gl.uniform1f(u[k],p[k]);
      const c=colors[p.id]??p.color;
      gl.uniform3f(u.base,((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255);
      gl.uniform1f(u.t,parts[p.id]??progress);
      gl.drawElements(gl.TRIANGLES,p.indices.length,gl.UNSIGNED_INT,0);
    }
    }
    gl.disable(gl.BLEND);
    if(!draws && gl.getError()!==gl.NO_ERROR)throw Error("SAQL draw failed");
    canvas.dataset.saqlBuild=scene.build; canvas.dataset.saqlFrames=String(++draws);
  }
  function dispose(){
    for(const m of meshes){gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);gl.deleteVertexArray(m.vao);}
    gl.deleteFramebuffer(fbo);gl.deleteTexture(depth);gl.deleteProgram(program);
  }
  return {draw,dispose};
};

// Seven landscapes, drawn live on the graphics card. Evening and aurora come from Vitrea.
// The name stands between the mountain ranges, so the water reflects it by itself.
const Scene = (() => {
  const NAMES = ["evening", "aurora", "galaxy", "morning", "vaultify", "vitrea", "tablet"];
  const canvas = document.getElementById("scene");
  const WORD = document.querySelector("#start > h1")?.textContent || "";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const now = () => { const h = new Date().getHours(); return h >= 5 && h < 13 ? 3 : h >= 13 && h < 21 ? 0 : h >= 21 || h < 1 ? 1 : 2; }; // morning, evening, aurora, galaxy
  const none = { NAMES, now, start() {}, show() {}, middle: () => { return document.getElementById("end").offsetTop / 2; } };
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false });
  if (!gl) return none;

  const HEAD = `#version 300 es
precision highp float; precision highp int; out vec4 o;
float S(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}
float H(int x,int y){uint h=uint(x)*374761393u+uint(y)*668265263u;h=(h^(h>>13))*1274126177u;return float((h^(h>>16))&0xffffffu)/16777215.;}
float N(float x,float y){float a=floor(x),b=floor(y);int i=int(a),j=int(b);float u=x-a,v=y-b;u=u*u*u*(u*(u*6.-15.)+10.);v=v*v*v*(v*(v*6.-15.)+10.);return mix(mix(H(i,j),H(i+1,j),u),mix(H(i,j+1),H(i+1,j+1),u),v);}
float F(float x,float y,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*N(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5;}return s;}
`;
  // Pass 1: sky, mountains and name
  const LAND = (k) => HEAD + `#define kind ${k}
uniform vec2 G,M; uniform float x0,t,px,py,mf,ab,vee,off; uniform sampler2D space,luna; uniform int logo; uniform sampler2D ridge,word,atlas; uniform vec2 gr,W; uniform float lod; uniform int parts; uniform vec4 box[8],move[8],shape[8],comet; uniform float sh,en,dr;
#define C(h) vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.
#define R(t,a,ca,b,cb) mix(ca,cb,S(((t)-(a))/((b)-(a))))
float stars(float x,float y,float d){float s=0.;for(int l=0;l<2;l++){float g=l==0?90.:170.,u=x*g,v=y*g;int i=int(floor(u)),j=int(floor(v));if(H(i+99*l,j)>d){float a=fract(u)-.2-.6*H(i,j+7),b=fract(v)-.2-.6*H(i+5,j);s+=exp(-(a*a+b*b)*(l==0?700.:260.))*(.4+H(i+3,j+3))*(.82+.18*sin(t*(1.+2.*H(i,j))+40.*H(j,i)));}}
  return mf>.01&&s>0.?s*(1.+1.6*mf*exp(-dot(vec2(x,y)-M,vec2(x,y)-M)*40.)):s;}
float top(int k,float x){float u=(x-gr.x)*gr.y*4096.-.5;int i=int(floor(u));return mix(texelFetch(ridge,ivec2(clamp(i,0,4095),k),0).r,texelFetch(ridge,ivec2(clamp(i+1,0,4095),k),0).r,fract(u));}
// Now and then a shooting star
vec3 falling(float x,float y,float every,float seed){float ta=floor(t/every+seed),tb=fract(t/every+seed)*every;if(tb>.9)return vec3(0.);
  float h=H(int(ta),3+int(seed*97.));vec2 s0=vec2(x0+G.x/G.y*(.12+.66*h),.05+.16*H(int(ta),5)),ri=vec2(.93,.36),q=vec2(x,y)-s0-ri*tb*.62;float u=dot(q,-ri),w=dot(q,vec2(-ri.y,ri.x));
  return u>0.&&u<.17?vec3(1.,.95,1.)*(exp(-w*w*900000.)*(1.-u/.17)*S(tb*6.)*S((.9-tb)*4.)):vec3(0.);}
// The left side of the sky: a companion for every landscape, so the sun on the right has a counterweight
vec3 moon(vec3 c,vec2 p,float R,vec3 L,vec3 lit,vec3 glow,float earth){
  float d=length(p),aa=1.3/(R*G.y);c+=glow*(.17*exp(-max(d-1.,0.)*3.)+.07*exp(-max(d-1.,0.)*.7))*S((d-1.)/aa+.5);
  if(d>1.+aa)return c;
  vec3 k=texture(luna,p/max(d,1.)*.5+.5).rgb; // surface, see paintMoon: brightness and the two slopes
  vec3 n=vec3(p/max(d,1.),sqrt(max(0.,1.-min(d*d,1.)))),m=normalize(n+vec3((k.gb-.502)*.95,0.));
  float sun=dot(m,L),day=S((dot(n,L)+.08)*4.);
  float alb=clamp((k.r-.66)*1.25+.7,0.,1.);
  vec3 bright=lit*alb*(.5+.75*pow(max(sun,0.),.65))*(.72+.28*n.z),dark=c*(.985-.05*alb)+lit*earth*.55*alb;
  vec3 v=mix(dark,bright,day*S(sun*4.+.15));
  return mix(v,c,S((d-1.)/aa+.5));}
vec3 birds(vec3 c,float x,float y,vec2 at){
  for(int i=0;i<9;i++){float f=float(i),row=ceil(f*.5),sd=mod(f,2.)<.5?-1.:1.;
    vec2 b=at+vec2(-row*.03+.004*sin(t*.7+f*2.),sd*row*.0125+.004*sin(t*.9+f*1.7));float s=.011-.0006*row;
    vec2 q=vec2(x,y)-b;if(abs(q.x)>.02||abs(q.y)>.02)continue;
    float flap=sin(t*4.2+dr*5.+f*1.9)*max(en,S(sin(t*.45+f)*2.+1.2)),u=abs(q.x)/s;
    float line=q.y-s*(-.75*flap*u+.55*u*u*(.6+.4*flap));float a=(1.-smoothstep(.0007,.0019,abs(line)+.0006*u))*(1.-smoothstep(.85,1.15,u));
    c=mix(c,C(0x274A5C),a*.85);}
  return c;}
// Hidden effects: the landscape itself reacts when its sun, moon, record ... is pressed.
// sh: seconds since then (0: nothing happens), en: strength from 0 to 1, dr: only ever grows, so movements never jump back
float hold(float a,float b,float c,float d){return sh<=0.?0.:S((sh-a)/(b-a))*(1.-S((sh-c)/(d-c)));}
vec3 hue(float h){return clamp(abs(fract(h+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
vec2 sunAt(){bool tall=G.x<G.y;return mix(vec2(1.06,.545),vec2(tall?x0+G.x/G.y*.5:1.06,tall?.21:.135),hold(.2,3.6,9.6,12.8));} // evening
vec3 companion(vec3 c,float x,float y){
  if(kind>3||kind==2)return c; // Vaultify and Vitrea already fill both sides, the Milky Way needs a dark sky
  float asp=G.x/G.y;bool tall=asp<1.;
  vec2 at=vec2(x0+asp*(tall?.19:.122)+px*.45,(tall?.2:.215)+py*.45+.004*sin(t*.23));
  if(kind==3){c=mix(c,moon(c,(vec2(x,y)-at-vec2(.05,-.075))/(tall?.022:.034),tall?.022:.034,normalize(vec3(-.8,-.2,.35)),C(0xFFFFFF)*1.12,vec3(0.),0.),.6);
    float lap=6.2832*S(sh/10.5);
    return birds(c,x,y,at+vec2(.07+.05*sin(t*.06)+.3*asp*(1.-cos(lap))*.5+.05*sin(lap),.035+.012*sin(t*.11)-.045*sin(lap)));}
  float R=tall?.034:.054;
  if(kind==0){float go=hold(1.4,5.4,7.4,11.4);vec2 to=sunAt();at=mix(at,to,go);at.y-=.05*sin(3.1416*go)*step(.001,go);
    float near=1.-S((length(at-to)-.02)/.16);vec3 v=moon(c,(vec2(x,y)-at)/R,R,normalize(vec3(.82,.55,-.14)),C(0xFFF1DA)*1.22,C(0xFFC9A6)*.55*(1.-near),.13);
    return mix(v,C(0x06050F),near*(1.-S((length(vec2(x,y)-at)-R)*G.y*.7+.5)));}
  return moon(c,(vec2(x,y)-at)/R,R,normalize(vec3(-.6,-.3,.42)),C(0xE4F4EF),C(0x9FFFE0)*.7,.1);}
// The few bright stars that twinkle. All others are painted once, see BAKE
vec3 sparks(float x,float y){vec3 s=vec3(0.);
  for(int l=0;l<2;l++){float g=l==0?7.:19.,u=(x-px*.12)*g,v=(y-py*.12)*g;int i=int(floor(u))+l*131,j=int(floor(v));
    float h=H(i,j+11);if(h<(l==0?.7:.62))continue;
    vec2 o=vec2(fract(u),fract(v))-.2-.6*vec2(H(i+3,j),H(i,j+5));float m=H(i+9,j+2),d=length(o)/g*G.y,size=(l==0?1.:.75)*(.75+.45*m)*max(1.,G.y/1100.);
    vec3 col=mix(vec3(.74,.84,1.),vec3(1.,.86,.7),S(H(i+1,j+4)));
    float tw=.8+.2*sin(t*(.7+1.9*H(i+2,j))+40.*H(j,i+6));tw*=1.+.8*mf*exp(-dot(vec2(x,y)-M,vec2(x,y)-M)*40.);
    s+=col*(exp(-d*d/(size*size))+.05*exp(-d/(size*2.2)))*tw*(l==0?.45+.55*m:.2+.45*m);}
  return s;}
vec3 side(float s,vec3 l,vec3 m,vec3 r){return s<.5?mix(l,m,S(s*2.)):mix(m,r,S(s*2.-1.));}
// The name lives with its landscape: sunlight sweeps over it, the aurora flows through it, starlight passes over it, mist drifts past
vec3 name(vec3 c,vec2 uv,float y,vec3 upper,vec3 lower){
  if(parts==0&&uv.y<ab)return c;
  float x=uv.x*G.x/G.y+x0,halo=0.,lit=0.;vec2 p=vec2(uv.x,(uv.y-ab)/.75);vec4 w=vec4(0.);
  vec3 th=kind==0?vec3(1.,.7,.4):kind==1?vec3(.35,1.,.78):kind==2?vec3(.72,.7,.95):kind==3?vec3(1.,.9,.72):kind==6?vec3(.68,.56,1.):vec3(1.,.42,.76);
  if(parts>0){ // the letters are moving: every one has its own position, angle, size and light
    vec2 q=p*W,size=vec2(textureSize(atlas,0));float glow=0.;
    for(int i=0;i<parts;i++){float cs=cos(move[i].z),sn=sin(move[i].z);vec2 v=q-shape[i].xy-move[i].xy;v=vec2(cs*v.x+sn*v.y,cs*v.y-sn*v.x)/shape[i].zw;if(abs(v.x)>box[i].z||abs(v.y)>box[i].w)continue;
      vec2 a=(box[i].xy+v)/size;float m=textureLod(atlas,a,lod).a,b=(textureLod(atlas,a,4.).a+textureLod(atlas,a,5.).a+textureLod(atlas,a,6.).a)/3.;
      w+=m*(1.-w);halo+=b;glow+=b*move[i].w;lit+=m*move[i].w;}
    if(comet.z>0.){vec2 d=q-comet.xy,dir=vec2(.62,-.785);float u=dot(d,dir)/comet.w,z=dot(d,vec2(-dir.y,dir.x))/comet.w;if(u>-.1&&u<1.6)c+=mix(vec3(1.),th,S(u*1.4+.2))*comet.z*exp(-z*z*(90.+260.*max(u,0.)))*S((u+.1)*8.)*pow(1.-max(u,0.)/1.6,2.);}
    c+=th*glow*1.15;
  }else{w=texture(word,p);halo=(textureLod(word,p,4.).a+textureLod(word,p,5.).a+textureLod(word,p,6.).a)/3.;}
  if(halo<.002&&w.a<.002)return c;
  bool own=logo==1;vec3 n=own?w.rgb/max(w.a,.001)*1.12:mix(upper,lower,S((y-.34)/.26));float amt=own?.55:1.;
  if(kind==0){
    float s=(x-x0)*G.y/G.x+(.5-y)*.45,b=s-(fract(t/8.)*2.2-.6),l=exp(-b*b*70.);
    if(!own)n=mix(C(0xFFF1DE),C(0xFFBE9A),S((y-.27)/.3))*1.1;
    n+=vec3(1.,.72,.42)*(l*.62*amt);c+=vec3(1.,.5,.25)*(halo*(.1+.42*l)*amt);
  }else if(kind==1){
    float f=F(x*5.+sin(y*7.+t*.5)*.35,y*1.6+t*.22,4),g=S((f-.36)*4.2),h=S((F(x*2.4-t*.09,y*2.+3.,3)-.3)*3.);
    vec3 a=mix(C(0x2BFFB4),mix(C(0x35C8FF),C(0x8E6BFF),h),S((.5-y)*3.5+h*.4));
    n=mix(n,a*1.12,g*.8*amt);c+=a*(halo*(.16+.4*g)*amt);
  }else if(kind==2){
    float f=F(x*2.2+t*.04,y*3.-t*.03,4);
    n=mix(n,mix(C(0xF3DCC8),C(0xB9BEE6),S((y-.27)/.26)),S((f-.32)*3.4)*.6*amt);c+=th*(halo*.09*amt);
  }else if(kind==3){
    float f=F(x*1.9+t*.055,y*6.+t*.012,4),m=S((f-.34)*4.2)*S((y-.2)/.27);
    n=mix(n,C(0xF4DDD0),m*.8*amt);c+=vec3(1.,.93,.85)*(halo*.07);
  }else if(kind==5){
    float k=(x-x0)*G.y/G.x,b=k+(.5-y)*.5-(fract(t/9.)*2.4-.7),l=exp(-b*b*60.);vec3 a=side(S((k-.5)*1.5+.5),C(0x22E0F5),C(0xC58CFF),C(0xFFB057));
    n=mix(n,a*1.15,S((y-.38)/.17)*.6*amt);n+=a*(l*.5*amt);c+=a*(halo*(.1+.3*l)*amt);
  }else if(kind==6){
    float k=(x-x0)*G.y/G.x,b=k+(y-.4)*.6-(fract(t/8.)*2.4-.7),l=exp(-b*b*70.);vec3 a=mix(C(0x9DB2FF),C(0xFF7AC8),S((k-.5)*1.6+.5));
    n=mix(n,a*1.15,S((y-.38)/.18)*.55*amt);n+=a*(l*.5*amt);c+=a*(halo*(.12+.3*l)*amt);
  }else{
    float i=floor(x*30.),l=S((y-.44+.2*(.5+.5*sin(t*(.9+.6*H(int(i)+200,3))+H(int(i)+200,9)*6.28)))*7.);
    n=mix(n,mix(C(0xFF9AD6),C(0xFF3FAE),S((y-.36)/.2)),l*.55*amt);c+=vec3(1.,.36,.72)*(halo*.2*amt);
  }
  return mix(c,n+th*min(lit,1.5)*(kind==3?.1:.4),w.a);}
vec3 dusk(float x,float y,vec2 uv){
  vec2 sp=sunAt();float sx=sp.x,d=length(vec2(x,y)-sp),up=hold(.2,3.6,9.6,12.8),big=mix(.034,.05*(G.x<G.y?.63:1.),up),ec=hold(4.6,5.5,7.3,8.2);
  vec3 dim=mix(vec3(1.),vec3(.16,.15,.3),ec);
  vec3 c=y<.18?R(y,0.,C(0x141237),.18,C(0x3A2166)):y<.34?R(y,.18,C(0x3A2166),.34,C(0x8A3A83)):y<.47?R(y,.34,C(0x8A3A83),.47,C(0xE4686F)):y<.56?R(y,.47,C(0xE4686F),.56,C(0xFFB26B)):R(y,.56,C(0xFFB26B),.64,C(0xFFD79A));
  float cl=F(x*1.6+t*.012,y*9.+3.+t*.006,6);
  c=mix(c,y<.35?R(y,0.,C(0x4A2D77),.35,C(0xF0777C)):R(y,.35,C(0xF0777C),.6,C(0xFFE0A8)),S((cl-.5)*3.4)*.75*S((y-.06)*5.));
  c+=C(0xFFB070)*(.55*exp(-d*5.5))+C(0xFFF0C8)*(.9*exp(-d*d*260.));if(d<big)c=mix(C(0xFFF7DF),c,S((d-big+.003)/.003));
  if(ec>0.){vec2 w=vec2(x,y)-sp;float an=atan(w.y,w.x),ray=F(cos(an)*3.2+5.,sin(an)*3.2+t*.05,5),fine=F(cos(an)*13.+9.,sin(an)*13.,4),o_=max(d-big,0.)/big;
    c*=mix(vec3(1.),vec3(.09,.08,.2),ec);
    c+=ec*(C(0xFFF4E6)*(1.25*exp(-o_*(3.6-2.6*ray)*1.5)*(.45+1.1*ray*fine*1.7))+C(0xFFB08A)*.32*exp(-o_*.75)+C(0xFF5B6E)*.8*exp(-o_*22.));
    c+=vec3(1.,.97,.92)*(hold(4.9,5.4,5.5,6.1)+hold(7.,7.4,7.5,8.2))*(1.6*exp(-dot(w-big*vec2(.72,-.69),w-big*vec2(.72,-.69))*2600.)+.5*exp(-length(w-big*vec2(.72,-.69))*13.));
    c+=stars(x,y,.86)*S((.5-y)*5.)*ec;}
  c+=stars(x,y,.93)*S((.26-y)*5.)+falling(x,y,23.,.2)*S((.3-y)*6.);
  c=companion(c,x,y);
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0xFFF6E8)*1.35,C(0xFFE3BF)*1.2);
    float r=top(k,x+px*q),edge=clamp((y-r)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.25?R(q,0.,C(0xE08A86),.25,C(0xA95A83)):q<.55?R(q,.25,C(0xA95A83),.55,C(0x5E3470)):R(q,.55,C(0x5E3470),1.,C(0x1C1436));float hz=S((y-r)/.12)*(1.-q)*.8;c=mix(m,C(0xFFC08A),hz*exp(-abs(x-sx)*.9));c+=C(0xFF9A60)*(.2*(1.-q)*exp(-d*4.));c=mix(before,c*dim,edge);}}
  return c;}
vec3 aurora(float x,float y,vec2 uv){
  float T=t*.05+dr*.16;vec3 c=y<.35?R(y,0.,C(0x050A1E),.35,C(0x0A1E3C)):R(y,.35,C(0x0A1E3C),.62,C(0x1C4A5E));c+=vec3(.95,1,1)*stars(x,y,.88)*.9+falling(x,y,11.,.7);
  c=companion(c,x,y);
  for(int k=0;k<3;k++){float f=float(k),b=.44-.07*f+.13*sin(x*(2.+f*.7)+f*2.1+T)+.1*(F(x*2.2+f*9.,T+f,4)-.5),h=b-y;if(h<-.05)continue;
    float ray=.45+.9*F(x*26.+4.*sin(y*3.),f*7.+T*2.,4)*(1.+.5*en),g=S((h+.05)/.06)*exp(-max(0.,h)*(4.6+f))*ray;
    c+=(h<.12?R(h,0.,C(0x3CFFB0),.12,C(0x2BE3C0)):h<.28?R(h,.12,C(0x2BE3C0),.28,C(0x4A7BFF)):R(h,.28,C(0x4A7BFF),.45,C(0xB04BFF)))*mix(vec3(1.),mix(vec3(.5,1.15,1.),vec3(6.,.35,1.7),S(F(x*1.7+f*3.-dr*.35,dr*.12+f,3)*3.4-1.1)),en*.85)*(g*(.62-.13*f)*(1.-.22*en));}
  if(en>0.){ // the crown: rays shoot out of one point high in the sky, and waves of light run down
    vec2 w=vec2(x-x0-G.x/G.y*.5,(y+.1)*1.15);float r=length(w),an=atan(w.x,w.y),bend_=an+.25*(F(r*2.5+dr*.2,4.,3)-.5);
    float ray=pow(F(bend_*9.+40.,r*.7-dr*.55,5),2.)*3.4*pow(F(bend_*31.+20.,r*.5-dr*.3,3)*1.7,1.6),wave=.55+.75*pow(.5+.5*sin(r*13.-dr*5.),3.);
    vec3 k=r<.34?mix(C(0xFF5FC8),C(0x9A6BFF),S(r/.34)):mix(C(0x9A6BFF),C(0x35FFC0),S((r-.34)/.3));
    c+=k*(ray*wave*en*S(r*5.)*(1.-S((r-.28)/.5))*.72);
    float ring=sh*.42,b=length(vec2(x-x0-G.x/G.y*(G.x<G.y?.19:.122),y-.21))-ring;c+=C(0xC8FFF0)*(.5*exp(-b*b*900.)+.16*exp(-abs(b)*14.))*(1.-S(sh/3.4))*S(sh*4.);}
  for(int k=0;k<5;k++){float q=float(k)/4.;if(k==3)c=name(c,uv,y,C(0xF4FFFB)*1.35,C(0xBFF5E4)*1.15);
    float r=top(k,x+px*q),edge=clamp((y-r)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.35?R(q,0.,C(0x2F8C92),.35,C(0x1B5B70)):q<.7?R(q,.35,C(0x1B5B70),.7,C(0x0D2F49)):R(q,.7,C(0x0D2F49),1.,C(0x050D1D));c=mix(m,C(0x7FF0D0),S((y-r)/.14)*(1.-q)*.55);c*=1.+.2*en*(1.-q);c=mix(before,c,edge);}}
  return c;}
// A small observatory on the front ridge. It is what you press, see SPOTS
vec3 observatory(vec3 c,float x,float y){
  float asp=G.x/G.y,R=.03,ox=x0+asp*(asp<1.?.8:.905);vec2 o_=vec2(ox-px,top(4,ox)-R*.85),p=(vec2(x,y)-o_)/R;
  float on=hold(.15,1.1,10.4,12.6),beam=hold(.9,1.3,9.9,11.2),aa=1.3/(R*G.y);
  if(beam>0.){vec2 a=o_+vec2(-.2,-.8)*R,e=normalize(vec2(x0+asp*(asp<1.?.62:.77),-.05)-a),w=vec2(x,y)-a;float al=dot(w,e),ac=dot(w,vec2(-e.y,e.x));
    if(al>0.&&al<(sh-.9)*1.8)c+=C(0xFFB45A)*(beam*(1.15*exp(-ac*ac*G.y*G.y*.55)+.22*exp(-abs(ac)*150.)+.05*exp(-abs(ac)*30.))*(1.-.45*S(al*1.6))*(.93+.07*sin(al*90.-t*30.)));}
  c+=C(0xFFB870)*((.05+.2*on)*exp(-length(p-vec2(-.2,-.5))*(1.1-.35*on)));
  if(abs(p.x)>2.6||p.y>2.2||p.y<-1.3)return c;
  vec3 wall=mix(C(0x5C5F86),C(0x23253F),S(p.x*.55+.62)),v=c;float m=0.,q;
  // hall beside it, tower, dome
  q=max(abs(p.x+1.55)-.85,.3-p.y);v=mix(v,wall*.62,1.-S(q/aa+.5));
  vec2 g=vec2(abs(p.x+1.55)-.38,p.y-.62);q=max(abs(g.x)-.13,abs(g.y)-.12);v=mix(v,C(0xFFC98A)*(.85+.15*on),1.-S(q/aa+.5));
  q=max(abs(p.x)-.86,-p.y);v=mix(v,wall*.82,1.-S(q/aa+.5));
  float d=length(p);q=max(d-1.,p.y);
  if(q<aa){float z=sqrt(max(0.,1.-d*d)),sun=max(0.,dot(vec3(p,z),normalize(vec3(-.55,-.6,.45))));
    vec3 dome=mix(C(0x25273F),C(0xA6A8C8),pow(sun,1.5))*(.93+.07*step(.12,fract(atan(p.x,z)*3.2)));
    float slit=abs(p.x+.2+.12*p.y)-(.07+.13*on);dome=mix(dome,mix(C(0x0B0C18),C(0xFFC983)*(1.05+.25*p.y),max(on,.12)),(1.-S(slit/aa+.5))*S((-p.y-.08)*14.));
    v=mix(v,dome,1.-S(q/aa+.5));}
  q=max(abs(p.x)-1.05,abs(p.y-.05)-.075);v=mix(v,wall*1.05,1.-S(q/aa+.5));
  return v;}
vec3 galaxy(float x,float y,vec2 uv){
  float asp=G.x/G.y;
  // the Milky Way is painted once at full resolution, see BAKE
  // pressed: the observatory opens, its laser points at the Milky Way, and the stars draw their circles like on a long exposure
  bool tall=asp<1.;float trail=hold(1.8,4.2,9.8,12.6),turn=1.05*clamp((sh-1.8)/9.,0.,1.);
  vec3 c=texture(space,vec2((uv.x+.03-px*.12/asp)/1.06,(y-py*.12)/.68)).rgb*(1.-.5*trail);
  if(trail>0.){vec2 w=vec2(x-x0-asp*(tall?.4:.43)+px*.12,y-(tall?.24:.13)+py*.12);float r=length(w),th=atan(w.y,w.x)+3.1416;vec3 arcs=vec3(0.);
    for(int l=0;l<3;l++){float g=l==0?62.:l==1?101.:167.,f=r*g;int i=int(floor(f))+l*400;if(H(i,3)<.12)continue;
      float n=1.+floor(H(i,7)*min(4.,.6+r*9.)),cell=6.2832/n,u=th+H(i,11)*6.2832,de=mod(u,cell);int j=int(floor(mod(u,6.2832)/cell));
      if(H(i,20+j)<.25)continue;float m=H(i,30+j),off=(fract(f)-.3-.4*H(i,13))/g*G.y,wd=.62+.5*m*m;
      float lit=S(de*r*G.y*.5)*(1.-S((de-turn)*r*G.y*.5+.5));
      arcs+=mix(mix(vec3(.62,.76,1.),vec3(1.),S(H(i,40+j)*2.)),vec3(1.,.74,.5),S(H(i,40+j)*2.4-1.4))*(exp(-off*off/(wd*wd))*lit*(.45+.55*de/max(turn,.01))*(l==0?.35+.65*m:.14+.5*m*m));}
    c+=arcs*(trail*(1.-S((y-.33)*5.)));}
  c+=(falling(x,y,1.7,.31)+falling(x,y,2.3,.77))*(trail*.9);
  c+=sparks(x,y)*(1.-trail)*(1.-S((y-.3)*4.5))+falling(x,y,19.,.43)*.7;
  for(int k=0;k<5;k++){float q=float(k)/4.;if(k==3)c=name(c,uv,y,C(0xFBF7F2)*1.25,C(0xD9D6EA)*1.15);if(k==4)c=observatory(c,x,y);
    float o=top(k,x+px*q),edge=clamp((y-o)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.35?R(q,0.,C(0x47456B),.35,C(0x2F3054)):q<.7?R(q,.35,C(0x2F3054),.7,C(0x191B36)):R(q,.7,C(0x191B36),1.,C(0x080A16));c=mix(m,C(0x8A7484),S((y-o)/.15)*(1.-q)*.55*(.45+.55*exp(-abs(x-x0-asp*.8)*1.5)));c=mix(before,c,edge);}}
  return c;}
vec3 morning(float x,float y,vec2 uv){
  float d=length(vec2(x-1.04,y-.4));
  vec3 c=y<.3?R(y,0.,C(0x6FA6CC),.3,C(0xB9D3E0)):y<.46?R(y,.3,C(0xB9D3E0),.46,C(0xF6D9C6)):R(y,.46,C(0xF6D9C6),.62,C(0xFFE6C9));
  c=mix(c,C(0xFFF3E6),S((F(x*1.3+t*.008,y*7.+4.,6)-.5)*3.2)*.6*S((y-.04)*5.));
  c+=C(0xFFD3A0)*(.42*exp(-d*4.6))*(1.+.08*sin(atan(y-.4,x-1.04)*14.+t*.12)*sin(atan(y-.4,x-1.04)*9.-t*.08));c=mix(C(0xFFFBF0)*1.6,c,S((d-.03-.014*en)/.014));
  float fog=hold(.1,3.2,4.6,7.2),sunny=hold(4.8,6.6,10.4,12.9);
  if(sunny>0.){float an=atan(y-.4,x-1.04),ray=pow(F(an*5.+30.,t*.09,3)*1.25,3.)*pow(F(an*15.+9.,3.-t*.13,3)*1.5,1.5);
    c=mix(c,C(0xFFD9A0),.38*sunny*exp(-d*1.1));c+=C(0xFFE2AE)*(sunny*(1.5*ray*exp(-d*1.25)+.35*exp(-d*3.)));}
  c=mix(c,C(0xF4E8E0),fog*S((y+.12+.3*(F(x*1.5-dr*.12,y*3.+dr*.05,4)-.5))/.42)*.96);
  // the rainbow
  if(sunny>0.){float a=G.x/G.y,R=min(.56,a*.62),b=(length(vec2(x-x0-a*(a<1.?.5:.42),y-.64))-R)/.055;
    if(b>0.&&b<1.)c+=(hue(.78*(1.-b))*.9-.12)*(S(b*5.)*S((1.-b)*5.)*.42*sunny*S((sh-5.2-abs(x-x0)*.7)*1.4));
    if(b<=0.)c+=vec3(.045)*sunny;}
  c=companion(c,x,y);
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0x17394D),C(0x2B566B));
    float o=top(k,x+px*q),edge=clamp((y-o)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.4?R(q,0.,C(0xA3B9C6),.4,C(0x5F889B)):q<.75?R(q,.4,C(0x5F889B),.75,C(0x2A5566)):R(q,.75,C(0x2A5566),1.,C(0x0E2A34));
      float ne=S((y-.5-.022*float(k))/(.13-.03*q))*(1.-.62*q)*(.55+.75*F(x*2.6+t*.018*(1.+q)+q*9.,y*9.+q*4.,4));ne+=fog*1.5*S((F(x*2.1-dr*.16+q*5.,y*4.-dr*.07,4)-.5*(1.-fog))*4.);m=mix(m,m*vec3(1.22,1.1,.86),sunny);c=mix(m,mix(C(0xFBE3D2),C(0xFFE0AE),sunny),min(ne*(1.-.45*sunny),.97));c=mix(before,c,edge);}}
  return c;}
// Vaultify: a record hangs in front of the sun, and the light behind the mountains moves like an equalizer
vec3 vault(float x,float y,vec2 uv){
  float mx=x0+G.x/G.y*.5,ax=x-mx;vec2 p=vec2(ax,y-.342);
  // pressed: the record is scratched, everything holds its breath, then the drop with 128 beats a minute
  float drop=hold(1.6,1.75,9.8,11.8),wait=hold(0.,.9,1.55,1.7),b8=max(sh-1.7,0.)*2.133,kick=drop*exp(-fract(b8)*4.5),snare=drop*exp(-fract(b8*.5+.5)*5.),
    spin=dr*3.2+(sh>0.&&sh<1.7?.55*sin(sh*17.)*S(sh*4.)*S((1.7-sh)*4.):0.);
  float d=length(p),R0=.215+.014*kick;vec3 beam=sh>0.?mix(vec3(1.,.25,.7),hue(.55+.09*floor(b8)),.62):vec3(1.);
  vec3 c=y<.2?R(y,0.,C(0x0E0420),.2,C(0x330A4C)):y<.38?R(y,.2,C(0x330A4C),.38,C(0x860F78)):y<.52?R(y,.38,C(0x860F78),.52,C(0xE0288F)):R(y,.52,C(0xE0288F),.64,C(0xFF9BB4));
  c=mix(c,mix(C(0x24118A),C(0x6A2BD0),S(y*2.)),.42*S((ax-.05)*1.1)*(1.-S((y-.3)*3.2)));
  float cl=F(x*1.5+t*.01+40.,y*8.+t*.005,6);c=mix(c,y<.36?R(y,0.,C(0x4A1470),.36,C(0xD8408F)):R(y,.36,C(0xD8408F),.6,C(0xFFC0B8)),S((cl-.5)*3.3)*.6*S((y-.05)*5.));
  c+=stars(x,y,.9)*S((.3-y)*5.)*vec3(1.,.88,.97);
  c+=C(0xFF4FB0)*(.62*exp(-max(0.,d-R0)*9.5))+C(0xFFD9EC)*(.62*exp(-max(0.,d-R0)*46.));
  c*=1.-.6*wait;
  if(drop>0.){float an=atan(ax,.62-y),rr=length(vec2(ax,.62-y));
    for(int i=0;i<6;i++){float f=float(i),g=an-(f-2.5)*.36-.3*sin(dr*(1.1+.13*f)+f*1.9);c+=mix(beam,hue(.8+.1*f),.5)*(drop*(.5+.45*snare)*exp(-g*g*900.)*S(rr*3.)*(1.-S((rr-.3)/.75)));}
    for(int i=0;i<3;i++){float al=fract(b8*.5+float(i)/3.),g=d-R0-al*.75;c+=beam*(drop*.55*exp(-g*g*2600.)*(1.-al)*(1.-al));}
    c+=beam*(kick*.5*exp(-max(0.,d-R0)*7.));}
  float u=ax*30.,i=floor(u),f=fract(u)-.5,a=abs(i+.5)/30.;int n=int(i)+200;
  float beat=.5+.5*sin(t*(.55+.5*H(n,3))+H(n,9)*6.28),h=((.075+.17*H(n,1)*(.45+.55*beat))*(1.-.75*wait)+drop*.26*H(n,11+int(b8*2.))*exp(-fract(b8*2.)*1.6))*S((a-.2)*5.)+.012,tp=.56-h;
  float q0=(abs(f)-.24)/30.,yy=max(0.,tp-y),bar=1.-smoothstep(-.0012,.0012,length(vec2(max(0.,q0+.004),yy))-.004);
  float bm=S((a-.2)*6.);c=mix(c,mix(C(0xFFE3F0),C(0xFF5FB4),S((y-tp)/.13)),bar*.8*bm*(1.-.45*S((y-.42)*7.)));c+=C(0xFF58B8)*(.16*bm*exp(-max(0.,abs(f)/30.-.006)*70.)*exp(-yy*26.)*(1.-bar));
  if(d<R0+.002){float g=d/R0,an=atan(p.y,p.x)+t*.05+spin,gr=.5+.5*sin(d*1500.),sh=pow(abs(cos(an-.6)),26.)+.7*pow(abs(cos(an-2.05)),34.);
    vec3 v=mix(C(0x1D0628),C(0x0D0218),g)+C(0xFF5CB8)*(.028*gr+sh*(.13+.09*gr)*S(g*2.2)+.42*pow(g,26.));
    v*=1.-.45*(S((g-.70)*60.)-S((g-.72)*60.));
    float lb=1.-S((g-.335)*90.);v=mix(v,mix(C(0xF0149A),C(0x7A0A72),S(.5+p.y*5.)),lb);v+=beam*(kick*(.25*pow(g,8.)+.12));{float la=mod(an,6.2832)-3.1416;v=mix(v,C(0xFFD3EA),en*(1.-S((abs(g-.24)-.05)*60.))*(1.-S((abs(la)-.5)*14.))*.85);}v=mix(v,C(0x14031F),1.-S((g-.028)*150.));
    c=mix(v,c,S((d-R0+.0015)/.003));}
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0xFFF6FB)*1.35,C(0xFFD3EA)*1.2);
    float o=top(k,x+px*q),edge=clamp((y-o)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.25?R(q,0.,C(0xC94A9C),.25,C(0x95308C)):q<.55?R(q,.25,C(0x95308C),.55,C(0x54176A)):R(q,.55,C(0x54176A),1.,C(0x14061F));
      c=mix(m,C(0xFF8FC4),S((y-o)/.12)*(1.-q)*.7*exp(-abs(ax)*.8));c+=C(0xFF3FA0)*(.16*(1.-q)*exp(-d*3.));c=c*(1.-.5*wait)+beam*(kick*.3*(1.-q)*exp(-d*2.));c=mix(before,c,edge);}}
  return c;}
// Vitrea: the V from the app icon, made of glass, stands over the lake. Ribbons of light run out of it, glass panes float beside it
vec3 sky(float a,float y){
  float s=S(a*.62+.5);vec3 m=side(s,C(0x1B4FB4),C(0x5B2BB0),C(0xA8307C)),h=side(s,C(0x4FD8EE),C(0xC98BFF),C(0xFFAE78));
  return y<.24?R(y,0.,C(0x070A22),.24,mix(C(0x15124A),m,.22)):y<.44?R(y,.24,mix(C(0x15124A),m,.22),.44,m):R(y,.44,m,.62,h);}
// One side of the ribbons: silk between a few bright threads
vec3 ribbons(float a,float y){
  float u=abs(a),g=a<0.?0.:1.,open=S((u-.02)*2.6);vec3 s=vec3(0.);
  for(int i=0;i<6;i++){float f=float(i),
    c=.462-.02*f*open+open*((.05+.012*f)*sin(u*(3.1+.22*f)-t*.32+f*.42+g*2.1)+.022*sin(u*7.3-t*.51+f*.8+g))-.05*u,d=y-c,q=f/5.;
    vec3 k=g<.5?mix(C(0x22E0F5),C(0x4A6BFF),q):mix(C(0xFFB057),C(0xF2478F),q);k=mix(C(0xE05CFF),k,S(u*4.));
    float w=.75+.25*sin(u*9.-t*1.3+f*1.7);s+=k*(w*(exp(-d*d*620000.)*.85+.2*exp(-abs(d)*190.))+(d>0.?.17*exp(-d*21.):.17*exp(d*90.)))*(.35+.65*open);}
  return s*(1.-.5*S((u-.7)*1.3));}
// A floating window: position, half size, tilt. Shows a small landscape
vec3 pane(vec3 c,float a,float y,vec4 b,float tilt,float id){
  vec2 p=vec2(a-b.x,y-b.y-.008*sin(t*.45+id*2.3));p.y-=p.x*tilt;p.y/=1.+p.x*tilt*1.5;
  vec2 q=abs(p)-b.zw+.012;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.012;if(d>.05)return c;
  float s=step(0.,b.x),in_=1.-smoothstep(-.0012,.0012,d);vec3 e=s<.5?C(0x7BEBFF):C(0xFFC58A);
  c+=e*(.1*exp(-max(d,0.)*70.)*(1.-in_));
  vec2 v=p/b.zw;float hill=.25+.28*sin(v.x*2.6+id*1.9)+.1*sin(v.x*6.1+id*4.),f=S((v.y+1.)*.5);
  vec3 i=mix(sky(b.x*1.6+v.x*.3,.2+.36*f),c,.42);i=mix(i,mix(c,s<.5?C(0x123A7C):C(0x5C1B63),.62),S((v.y-hill)*22.));
  float so=length(vec2((v.x-.35+.7*fract(id*.37))*b.z/b.w,v.y+.28));i+=e*(.55*(1.-S((so-.15)*18.))+.16*exp(-so*3.));
  float sh=v.x+v.y*.5-(fract(t/11.+id*.31)*5.-2.5);i+=vec3(1.)*(.13*exp(-sh*sh*9.)+.07*S((-v.y-.2)*1.4));
  i+=e*(.85*exp(-abs(d+.0014)*900.)+.12*exp(d*60.));return mix(c,i,in_);}
// Distance to one arm of the V, and where along it (0 top, 1 bottom)
vec2 arm(vec2 p,float g){vec2 a=vec2(.163*g,-.149),b=vec2(0.,.149),e=b-a;float h=clamp(dot(p-a,e)/dot(e,e),0.,1.);vec2 q=p-a-e*h;return vec2(length(q),h);}
const float VR=.0665;
// Tints what is behind one arm. a and y are already bent, see vitrea()
vec3 glass(vec3 back,vec2 q,float along,float g){
  float k=min(length(q),1.),z=sqrt(max(0.,1.-k*k)),fr=pow(1.-z,2.4),h=S(along*2.),h2=S(along*2.-1.);
  vec3 tint=g<0.?mix(mix(C(0x25E4F7),C(0x2D92FF),h),C(0x5A45FF),h2):mix(mix(C(0xFFB95C),C(0xFF7358),h),C(0xF2478F),h2);
  vec3 v=mix(back*(.45+tint*.75),tint,.6+.2*k);v*=.86+.32*S(.5-q.y*.5);
  float l=dot(vec3(q,z),normalize(vec3(-.45,-.62,.62)));v+=vec3(.75*pow(max(l,0.),42.)+.13*S((l-.55)*3.));
  float across=g<0.?dot(q,vec2(.877,-.48)):dot(q,vec2(.877,.48));
  float sw=along-(fract(t/7.+(g>0.?.12:0.))*3.-1.);
  v+=mix(tint,vec3(1.),.6)*(.5*exp(-pow((across+.66)*13.,2.))*S(along*6.)*S((1.-along)*5.))+vec3(1.,.97,1.)*(.28*exp(-sw*sw*50.)*z);
  return v+mix(tint,vec3(1.),.45)*(fr*.75);}
vec3 vitrea(float x,float y,vec2 uv){
  float mx=x0+G.x/G.y*.5,a=x-mx,s=S(a*.62+.5),bob=.012*sin(t*.5)+(1.-vee)*.5;
  // The V hangs at .318. Where its glass is, everything behind it is seen bent. On narrow screens it is smaller
  float size=min(1.,G.x/G.y*1.9);vec2 p=vec2(a,y-.318-(1.-size)*.12-bob)/size;
  vec2 L=arm(p,-1.),M=arm(p,1.);float l=L.x-VR,m0=M.x-VR,aa=.0013/size,cover=1.-smoothstep(-aa,aa,min(l,m0));
  float g=l>aa||m0<-aa?1.:-1.;vec2 e=g>0.?M:L,q0=(p-vec2(.163*g*(1.-e.y),-.149+.298*e.y))/VR;
  bool in_=vee>0.&&cover>0.;vec2 o=in_?q0*dot(q0,q0)*.075*size:vec2(0.);
  float ba=a-o.x,by=y-o.y;vec3 c=sky(ba,by);
  float cl=F(x*1.4+t*.011+70.,y*8.+t*.005,6);c=mix(c,side(s,C(0x3AA8E8),C(0x9A62F0),C(0xFF7C8E)),S((cl-.5)*3.2)*.45*S((y-.06)*4.));
  c+=stars(x,y,.89)*S((.36-y)*4.5)*side(s,vec3(.8,.95,1.),vec3(.95,.9,1.),vec3(1.,.9,.85));
  float d=length(vec2(a,(y-.36)*1.1));
  c+=C(0xB46BFF)*(.42*exp(-d*5.2))+C(0xF0C8FF)*(.3*exp(-length(vec2(a*.8,(y-.5)*1.7))*9.));
  c+=ribbons(ba,by);
  // pressed: a beam of white light hits the glass, and the V splits it into its colours
  float ray=hold(.1,1.,7.8,9.6),fan=hold(1.,2.3,7.6,9.6);
  if(ray>0.){c*=1.-.62*fan;vec2 O=vec2(-.1*size,.27+(1.-size)*.12+bob),P=vec2(-.5*G.x/G.y-.05,.12),e_=normalize(O-P),w=vec2(a,y)-P;float al=dot(w,e_),ac=dot(w,vec2(-e_.y,e_.x)),len=length(O-P);
    if(al<min(len+.05,sh*1.4))c+=vec3(1.)*(ray*(exp(-ac*ac*90000.)*1.1+.3*exp(-abs(ac)*70.)+.1*exp(-abs(ac)*16.)));
    vec2 v=vec2(a+.02,y-O.y-.01);float r=length(v),th=atan(v.y,v.x),u=(th+.42)/.66;
    if(v.x>0.&&u>-.1&&u<1.1&&r<(sh-1.)*1.5){float edge=S((u+.02)*14.)*S((1.02-u)*14.),streak=.72+.5*F(u*26.,r*1.6-t*.5,4);
      c+=pow(hue(.82*clamp(u,0.,1.)),vec3(.8))*(fan*edge*streak*(1.05-.35*S(r*.8)));}
    c+=vec3(1.,.95,1.)*(fan*.4*exp(-length(vec2(a,(y-O.y)))*9.));}
  float left=step(a,0.),far=step(.667,abs(a));
  c=pane(c,a,y,far>0.?(left>0.?vec4(-.80,.205,.105,.066):vec4(.79,.185,.098,.062)):(left>0.?vec4(-.505,.300,.120,.075):vec4(.515,.315,.125,.078)),(left*2.-1.)*(far>0.?.13:.09),far>0.?2.-left:4.-left);
  if(vee>0.){
    c+=(C(0x38C8FF)*(.34*exp(-max(l,0.)*26.))+C(0xFF8A62)*(.3*exp(-max(m0,0.)*26.)))*(1.-cover);
    if(in_){vec3 v=glass(c,q0,e.y,g);float both=1.-smoothstep(-aa,aa,max(l,m0));
      vec3 w=mix(v,mix(C(0xEAB0FF),C(0xDB52FF),S((p.y-.02)/.13)),.72)+vec3(1.,.9,1.)*(.35*exp(max(l,m0)*260.));
      c=mix(c,mix(v,w,both),cover);}}
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0xFBF8FF)*1.35,C(0xF1E4FF)*1.25);
    float o=top(k,x+px*q),edge=clamp((y-o)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;
      vec3 m1=side(s,C(0x3C86CC),C(0x7A52C8),C(0xC2568E)),m2=side(s,C(0x1C3F8C),C(0x43247F),C(0x6C2360)),m=q<.45?R(q,0.,m1,.45,m2):R(q,.45,m2,1.,C(0x0A0A24));
      c=mix(m,side(s,C(0x7FE9F7),C(0xD9A6FF),C(0xFFBE94)),S((y-o)/.13)*(1.-q)*.6);c+=side(s,C(0x22C0F5),C(0xB45CFF),C(0xFF8060))*(.16*(1.-q)*exp(-d*3.));c=mix(before,c,edge);}}
  return c;}
// Vaultify for iPad: a tablet of glass floats over the lake, the five bars of the icon play on it and the sound goes out in rings
float slab(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 tablet(float x,float y,vec2 uv){
  float mx=x0+G.x/G.y*.5,a=x-mx,size=min(1.,G.x/G.y*1.7),bob=.01*sin(t*.6);
  vec3 c=y<.2?R(y,0.,C(0x070519),.2,C(0x17104A)):y<.38?R(y,.2,C(0x17104A),.38,C(0x3B22A0)):y<.5?R(y,.38,C(0x3B22A0),.5,C(0x8A35B8)):R(y,.5,C(0x8A35B8),.63,C(0xFF6FB4));
  float cl=F(x*1.4+t*.012+90.,y*8.+t*.005,6);c=mix(c,y<.36?R(y,0.,C(0x1C1868),.36,C(0x7B4FE0)):R(y,.36,C(0x7B4FE0),.6,C(0xFFB0CC)),S((cl-.5)*3.3)*.55*S((y-.05)*5.));
  c+=stars(x,y,.88)*S((.34-y)*4.5)*vec3(.88,.9,1.);
  vec2 p=vec2(a,y-.29-(1.-size)*.1-bob)/size;float tilt=-.035;p=vec2(p.x+p.y*tilt,p.y-p.x*tilt);
  float whirl=sh>0.?cos(12.5664*S(sh/2.4)):1.,loud=hold(2.1,2.6,7.6,9.6);p.x/=max(.04,abs(whirl));p.y*=1.+.1*(1.-abs(whirl));
  float d=slab(p,vec2(.232,.164),.028),aa=.0015/size,ring=length(vec2(a,(y-.29)*1.15));
  c+=mix(C(0x6C7CFF),C(0xFF4FB4),S(a*1.6+.5))*(.5*exp(-max(d,0.)*13.)+.22*exp(-ring*3.4));
  if(loud>0.){c*=1.-.3*loud;
    // light bars rise behind the mountains and dance
    float n=floor(a/.082+.5),bx=a-n*.082,hh=(.16+.34*pow(.5+.5*sin(dr*(3.1+1.3*H(int(n)+90,5))+n*1.7),1.4))*(1.-.35*S(abs(a)-.3))*S((sh-2.1-abs(n)*.07)*2.2),yy=.56-y;
    vec3 k=mix(C(0x6F9BFF),C(0xFF55BC),S(a*.8+.5));k=mix(k,vec3(1.),.35*S((yy-hh+.1)*9.));
    float body=(1.-smoothstep(.0,.012,yy-hh))*S(yy*8.),off_=max(abs(bx)-.017,0.);
    c+=k*(loud*(body*exp(-off_*off_*90000.)*(.3+.6*S(yy/max(hh,.01)))+.3*(1.-smoothstep(0.,.09,yy-hh))*exp(-off_*48.)));
    for(int i=0;i<2;i++){float al=fract(dr*.55+float(i)*.5),g=ring-.2-al*.9;c+=hue(.62+.3*al)*(loud*.42*exp(-g*g*1500.)*(1.-al));}}
  float w=fract(ring*7.-t*.22);c+=mix(C(0x8FA4FF),C(0xFF86CC),S(a*1.2+.5))*(exp(-pow((w-.5)*11.,2.))*.17*S((ring-.24)*9.)*(1.-S((ring-.55)*2.2)));
  if(d<aa){
    float body=1.-smoothstep(-aa,aa,d),sd=slab(p,vec2(.214,.146),.014),scr=1.-smoothstep(-aa,aa,sd);
    vec3 m=C(0x0B0618)+C(0x8E7BD8)*(.7*exp(-abs(d+.0022)*700.));
    vec3 s=mix(C(0x4A2CE0),C(0x14082E),S((p.x+p.y*1.4+.25)*1.9));
    s=mix(s,C(0xF0149A),.85*exp(-length(p-vec2(.2,.13))*6.5));s+=C(0x9DB2FF)*(.4*exp(-length(p-vec2(-.19,-.13))*9.));
    float u=p.x/.05,i=floor(u+.5);
    if(vee>0.&&abs(i)<2.5){
      float q=abs(i),top_=q>1.5?-.098:q>.5?-.055:-.004,len=q>1.5?.092:q>.5?.106:.112,
        beat=1.+.14*sin(t*(2.1+.37*i)+i*1.9)*sin(t*.9+i)+.4*loud*sin(dr*(6.+i)+i*2.1),mid=top_+len*.5;
      vec2 v=vec2((u-i)*.05,p.y-mid+.006);float bd=slab(v,vec2(.0185,len*.5*beat),.0184),on=1.-smoothstep(-aa,aa,bd);
      s+=C(0xFF8FD8)*(.3*exp(-max(bd,0.)*75.)*(1.-on));
      s=mix(s,mix(C(0xFFFFFF),C(0xFFC4E6),S((p.y+.1)*4.5)),on);}
    float sh=p.x+p.y*.7-(fract(t/9.)*2.2-1.1);s+=vec3(.16*exp(-sh*sh*260.)+.05*S((-p.y-p.x*.5-.06)*30.));
    s+=vec3(.55)*(1.-smoothstep(-aa,aa,length(p-vec2(0.,.155))-.003));
    c=mix(c,mix(m,s,scr),body);}
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0xFBF8FF)*1.35,C(0xEBDDFF)*1.25);
    float o=top(k,x+px*q),edge=clamp((y-o)*G.y+.5,0.,1.);if(edge>0.){vec3 before=c;vec3 m=q<.25?R(q,0.,C(0x8E5CCB),.25,C(0x6840AE)):q<.55?R(q,.25,C(0x6840AE),.55,C(0x34207A)):R(q,.55,C(0x34207A),1.,C(0x0B0722));
      c=mix(m,mix(C(0xA9B4FF),C(0xFF92C8),S(a*1.3+.5)),S((y-o)/.12)*(1.-q)*.65*exp(-abs(a)*.7));c+=C(0x7A5CFF)*(.14*(1.-q)*exp(-ring*3.));c=mix(before,c,edge);}}
  return c;}
void main(){float y=1.-(gl_FragCoord.y+off)/G.y,x=gl_FragCoord.x/G.y+x0;vec2 uv=vec2(gl_FragCoord.x/G.x,y);
  if(y>.68){o=vec4(0,0,0,1);return;}
  vec3 c=${["dusk", "aurora", "galaxy", "morning", "vault", "vitrea", "tablet"][k]}(x,y,uv);
  c=mix(c,.8+.2*(1.-exp(-(c-.8)/.2)),step(.8,c));o=vec4(c+(H(int(gl_FragCoord.x),int(gl_FragCoord.y))-.5)/160.,1);}`;
  // Pass 2: water, darker edges, crossfade
  const WATER = HEAD + `
uniform vec2 G,M; uniform float x0,t,blend,mf,px,py,off; uniform int kind,prev; uniform sampler2D a,b; uniform vec3 rings[4];
// The surfaces end at the shore, off is the height of the water below
vec3 land(sampler2D s,float X,float y){return texture(s,vec2(X,(G.y*(1.-y)-off)/(G.y-off))).rgb;}
vec3 frame(sampler2D s,int k){float y=1.-gl_FragCoord.y/G.y,X=gl_FragCoord.x/G.x,x=gl_FragCoord.x/G.y+x0,sh=.665;
  if(y<sh)return land(s,X,y);
  float z=(y-sh)/(1.-sh),p=1./(.06+z),am=.012+.075*z,w=(F(x*2.5*p+t*.05,p*26.+t*.22,4)-.47)*am;
  for(int i=0;i<4;i++){float al=t-rings[i].z;if(al<0.||al>4.)continue;vec2 e=vec2(x-rings[i].x,(y-rings[i].y)*(2.6-1.2*z));float d=length(e),fr=al*.16;w+=sin((d-fr)*95.)*exp(-pow((d-fr)*13.,2.))*.022*(1.-al/4.);}
  // the water answers to the pointer
  if(M.y>sh&&mf>.01){vec2 e=vec2(x-M.x,(y-M.y)*(2.6-1.2*z));float d=length(e);w+=sin(d*130.-t*7.)*exp(-d*17.)*.009*mf;}
  vec3 c=land(s,X+w*.35*G.y/G.x,clamp(sh-(y-sh)*1.55+w,0.,.664));
  c=mix(c,k==0?vec3(.102,.071,.22):k==1?vec3(.016,.063,.122):k==2?vec3(.035,.04,.095):k==3?vec3(.42,.56,.63):k==4?vec3(.085,.02,.13):k==5?vec3(.035,.035,.14):vec3(.05,.03,.16),.18+.42*z);// glitter below the light
  float lx=k==0?1.06:k==3?1.04:k==2?x0+G.x/G.y*.76:x0+G.x/G.y*.5;
  if(abs(x-lx)<.45){float gn=N(x*170.+sin(p*3.+t)*.6,p*46.+t*1.1),tw=gn>.77?S((gn-.77)*7.)*S((N(x*37.-t*.7,p*11.+t*.4)-.45)*4.):0.;
    c+=(k==0?vec3(1,.82,.6):k==1?vec3(.65,1,.88):k==3?vec3(1,.96,.9):k==2?vec3(.5,.45,.42):vec3(1,.8,1))*tw*max(0.,exp(-abs(x-lx)*5.5)-.084)*S(z*7.)*.46;}
  return c+(k==0?vec3(1,.784,.565):k==1?vec3(.612,1,.878):k==2?vec3(.6,.6,.8):k==3?vec3(1,.93,.86):k==4?vec3(1,.6,.84):k==5?vec3(.82,.8,1):vec3(.72,.66,1))*(.1*S((w/am-.12)*5.)*(1.-z));}
// Particles in front of everything, in three depths: fireflies, ice, stardust, pollen. They give way to the pointer
vec3 motes(float x,float y){vec3 s=vec3(0.);
  vec3 col=kind==0?vec3(1.,.8,.45):kind==1?vec3(.7,1.,.92):kind==2?vec3(.3,.3,.36):kind==3?vec3(1.,.97,.86):kind==4?vec3(1.,.55,.82):kind==5?vec3(.66,.86,1.):vec3(.78,.7,1.);
  vec2 vel=kind==0?vec2(.006,-.008):kind==1?vec2(.006,.022):kind==2?vec2(.008,-.004):kind==3?vec2(.018,-.004):vec2(.003,-.018);
  vec2 away=vec2(x,y)-M;away=mf>.01?away*(.05*mf*exp(-dot(away,away)*55.)/(length(away)+.02)):vec2(0.);
  for(int l=0;l<3;l++){float f=float(l),g=l==0?5.:l==1?9.:16.,near=1.-f*.33;
    vec2 q=(vec2(x,y)-away*near-vec2(px,py)*(1.1*near)-vel*t*(.5+near))*g;ivec2 i=ivec2(floor(q))+l*71;float h=H(i.x,i.y);
    if(h<(kind==0?.72:.66))continue;
    vec2 o=fract(q)-.3-.4*vec2(H(i.x+5,i.y),H(i.x,i.y+9))-.08*vec2(sin(t*(.5+h)+h*40.),cos(t*(.4+h)+h*70.));
    float d=length(o)/g,size=(l==0?.0042:l==1?.0026:.0016)*(.7+.6*H(i.x+2,i.y+2));if(d>size*9.)continue;
    float tw=kind==0?pow(.5+.5*sin(t*(.8+1.5*h)+h*90.),3.):.55+.45*sin(t*(.6+h)+h*90.);
    float v=(1.-smoothstep(size*.35,size*(l==0?1.5:1.),d))*(l==0?.45:.7)+.2*exp(-d/(size*1.7));
    s+=col*v*tw;}
  // fireflies stay near the shore, the rest keeps clear of the lower menu
  return s*(kind==0?S((y-.45)*5.)*S((.99-y)*9.):.75)*(kind==3?.55:.8);}
void main(){vec3 c=frame(a,kind);if(blend<1.)c=mix(frame(b,prev),c,S(blend));float y=1.-gl_FragCoord.y/G.y,x=gl_FragCoord.x/G.y+x0;
  vec2 m=vec2(x,y)-M;c+=(kind==0?vec3(1.,.75,.55):kind==1?vec3(.5,1.,.85):kind==3?vec3(1.,.95,.85):kind==2?vec3(.45,.45,.65):vec3(.75,.6,1.))*(.075*mf*exp(-dot(m,m)*28.));
  c+=motes(x,y);float v=abs(2.*gl_FragCoord.x/G.x-1.);o=vec4(c*(1.-.16*v*v*v),1);}`;
  // Galaxy: the Milky Way as a camera sees it on a clear night. Painted once, with far more detail than could be drawn every frame
  const BAKE = HEAD + `
uniform vec2 S2; uniform float x0,asp;
// Gradient noise, turned a little with every octave, so no grid shows
float D(vec2 p){vec2 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);ivec2 k=ivec2(i);float v[4];
  for(int n=0;n<4;n++){ivec2 e=ivec2(n&1,n>>1);float a=6.2832*H(k.x+e.x,k.y+e.y);v[n]=dot(vec2(cos(a),sin(a)),f-vec2(e));}
  return mix(mix(v[0],v[1],u.x),mix(v[2],v[3],u.x),u.y);}
const mat2 T=mat2(1.616,1.212,-1.212,1.616);
float fbm(vec2 p,int n,float gain){float s=0.,a=1.;for(int i=0;i<n;i++){s+=a*D(p);p=T*p+7.3;a*=gain;}return s;}
float veins(vec2 p,int n){float s=0.,a=.55,w=1.;for(int i=0;i<n;i++){float r=1.-abs(D(p)*1.9);r*=r;s+=a*r*w;w=clamp(r*1.5,0.,1.);p=T*p+3.1;a*=.55;}return s;}
void main(){
  // x, y in the coordinates of the landscape
  float y=gl_FragCoord.y/S2.y*.68,x=x0+(gl_FragCoord.x/S2.x*1.06-.03)*asp;
  vec3 c=y<.3?mix(vec3(.016,.021,.05),vec3(.052,.052,.128),S(y/.3)):mix(vec3(.052,.052,.128),vec3(.215,.17,.3),S((y-.3)/.26));
  c+=vec3(.2,.115,.075)*exp(-pow((x-x0-asp*.86)*1.5,2.))*S((y-.24)/.3)*.8; // last light of a far town behind the ridge
  // the band rises from the horizon on the right to the upper left: u along it, v across
  vec2 A=vec2(x0+asp*.9,.5),B=vec2(x0+asp*.36,-.06),e=normalize(B-A),rel=vec2(x,y)-A;
  float wide=mix(.62,1.,S(asp-.3)),u=dot(rel,e)/wide,v=dot(rel,vec2(-e.y,e.x))/wide;vec2 p=vec2(u,v);
  vec2 warp=vec2(fbm(p*3.1+4.,5,.5),fbm(p*3.1+19.,5,.5));
  float vv=v+warp.x*.045+.018*sin(u*5.),core=exp(-pow((u-.3)*3.1,2.));
  float band=exp(-vv*vv/(.011+.012*core)),inner=exp(-vv*vv/(.0022+.0042*core)),haze=exp(-abs(vv)*6.5);
  float cloud=1.+.75*fbm(p*vec2(5.,7.)+warp*1.3+31.,7,.55),grain=1.+.5*fbm(p*34.+warp*4.,4,.6);
  float light=(band*(.2+.36*core)+inner*(.12+.62*core))*max(cloud,.15)*grain+haze*.07;
  // dust: one long rift with branches that leave it at an angle. It swallows blue light first
  float rift=exp(-pow((vv-.012-.03*fbm(vec2(u*4.+2.,3.),4,.5))/(.03+.016*core),2.));
  float net=veins(p*vec2(5.2,8.)+warp*.7+vec2(0.,u*2.),8),fine=veins(p*vec2(15.,21.)+warp*1.4+50.,6);
  float patchy=S(fbm(p*vec2(3.4,6.)+warp+77.,6,.55)*1.5+.5);
  float tau=(rift*(.5+2.3*S((net-.3)*1.7))+band*2.1*S((net-.5)*2.1)*patchy+band*.75*S((fine-.52)*2.2)*patchy)*(.55+.6*core);
  vec3 tint=mix(vec3(.6,.68,.9),vec3(1.,.83,.64),clamp(core*1.15*S(1.15-abs(vv)*6.),0.,1.));
  vec3 through=exp(-tau*vec3(.86,1.08,1.36));
  float air=1.-.75*S((y-.3)/.24); // near the horizon the air swallows the stars
  c+=tint*light*through*air*.92;
  // a few faint red clouds of hydrogen, only along the band
  float gas=S((fbm(p*9.+warp*2.+120.,6,.55)-.42)*3.)*inner;c+=vec3(.4,.13,.17)*gas*through*air*.5;
  // stars: very many faint ones and very few bright ones, thickest where the band is not covered by dust
  float dens=clamp(light*through.g*1.5,0.,1.),px=max(1.,S2.y/.68/1000.);
  for(int k=0;k<4;k++){float cell=(k==0?2.6:k==1?5.:k==2?13.:38.)*px;vec2 g=gl_FragCoord.xy/cell;ivec2 i=ivec2(floor(g))+k*733;float h=H(i.x,i.y);
    if(h>(k==0?.05+.5*dens:k==1?.1+.4*dens:k==2?.2+.25*dens:.3))continue;
    vec2 q=(fract(g)-.22-.56*vec2(H(i.x+1,i.y),H(i.x,i.y+1)))*cell;float m=H(i.x+4,i.y+6),r=(k==0?.55:k==1?.62:k==2?.72:.8+.35*m)*px;
    vec3 col=mix(vec3(.72,.82,1.),vec3(1.,.84,.68),S(H(i.x+9,i.y)*.9+core*band*.3));
    c+=col*exp(-dot(q,q)/(r*r))*(k==0?.1+.16*m:k==1?.12+.4*m*m:k==2?.2+.6*m*m*m:.35+.6*m*m)*air*mix(1.,through.g,.6);}
  c=mix(c,1.-exp(-c*1.25),.6);
  o=vec4(c+(H(int(gl_FragCoord.x),int(gl_FragCoord.y))-.5)/90.,1);}`;

  // Every landscape is a program of its own. They compile in the background, meanwhile the still picture shows
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const compile = (fs) => {
    const p = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p); return { p, u: null };
  };
  const compiled = async (x) => {
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(x.p, parallel.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 30));
    if (x.u) return true;
    if (!gl.getProgramParameter(x.p, gl.LINK_STATUS)) { console.warn(...gl.getAttachedShaders(x.p).map((s) => gl.getShaderInfoLog(s))); return false; }
    const u = {}, n = gl.getProgramParameter(x.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(x.p, i); u[name] = gl.getUniformLocation(x.p, name); }
    x.u = u; return true;
  };
  const lands = [], water = compile(WATER); let bake = null;
  const land = async (k) => (await compiled(lands[k] ??= compile(LAND(k)))) && (k !== 2 || compiled(bake ??= compile(BAKE)));

  const makeTexture = (filter) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
    return t;
  };
  const word = makeTexture(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); // smaller versions make the glow
  const atlas = makeTexture(gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); // the letters one by one, for their animations
  const ridges = NAMES.map(() => makeTexture(gl.NEAREST));
  const surfaces = [0, 1].map(() => ({ tex: makeTexture(gl.LINEAR), fb: gl.createFramebuffer() }));
  const space = makeTexture(gl.LINEAR), oven = gl.createFramebuffer(); let baked = "";
  function paintOnce(tex, w, h) {
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, oven); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h); gl.useProgram(bake.p); gl.uniform2f(bake.u.S2, w, h); gl.uniform1f(bake.u.x0, x0); gl.uniform1f(bake.u.asp, aspect);
    gl.bindTexture(gl.TEXTURE_2D, null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.viewport(0, 0, B, Hh);
  }
  function galaxyTextures() {
    gl.activeTexture(gl.TEXTURE0);
    const size = `${B}x${Hh}`; if (baked !== size) { baked = size; paintOnce(space, B, Math.ceil(Hh * .68)); }
  }

  // Mountain ridges are computed up front, which saves the graphics card most of the work
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffffff) / 16777215; };
  const ease = (u) => u * u * u * (u * (u * 6 - 15) + 10);
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const crest = (x, k) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 9; i++) { const n = 1 - Math.abs(2 * noise(x * f + k * 37.7, k * 11.3 + i) - 1); s += a * n * n; a *= .47; f *= 2.07; } return s; };
  // Fir trees on the front slopes in the morning mist
  const trees = (x, k) => {
    if (k < 2) return 0; let h = 0; const w = .006 + .0035 * (k - 2);
    for (let r = 0; r < 2; r++) { const i = Math.floor(x / w + r / 2); for (let j = i - 1; j <= i + 1; j++) { const m = (j + .5 - r / 2 + (hash(j, k + 9 * r) - .5) * .7) * w, g = hash(j + 77, k + 5 * r); if (g < .22) continue; const a = 1 - Math.abs(x - m) / (w * .62); if (a > 0) h = Math.max(h, (.45 + .75 * g) * w * 2.3 * (a - .1 * Math.abs(Math.sin(a * 16)))); } }
    return h;
  };
  const HEIGHT = [
    (x, k) => { const q = k / 5; return .6 + .013 * k - (.2 - .115 * q) * crest(x * (1.15 + .35 * k) + 5.1 * k, k + 3) - (k < 3 ? .05 * Math.exp(-((x - .42) ** 2) * 14) : 0); },
    (x, k) => { const q = k / 4; return .605 + .014 * k - (.27 - .19 * q) * crest(x * (1 + .42 * k) + 8.3 * k + 2.2, k + 21) - (k < 2 ? .07 * Math.exp(-((x - 1.25) ** 2) * 12) : 0); },
    (x, k) => { const q = k / 4; return .6 + .016 * k - (.23 - .15 * q) * crest(x * (1.1 + .4 * k) + 6.7 * k + 11.4, k + 41) - (k < 2 ? .05 * Math.exp(-((x - .5) ** 2) * 16) : 0); },
    (x, k) => { const q = k / 5; return .565 + .021 * k - (.2 - .13 * q) * crest(x * (.9 + .3 * k) + 4.3 * k + 23.2, k + 61) - trees(x, k); },
    (x, k) => { const q = k / 5, m = Math.abs(x - 1.166); return .612 + .011 * k - (.19 - .1 * q) * crest(x * (1.05 + .36 * k) + 7.7 * k + 33.1, k + 81) * (.42 + .58 * Math.min(1, m * 1.5)) - (k === 1 ? .03 * Math.exp(-((x - .3) ** 2) * 30) : 0); },
    (x, k) => { const q = k / 5, m = Math.abs(x - 1.166); return .613 + .011 * k - (.21 - .12 * q) * crest(x * (1.1 + .34 * k) + 6.1 * k + 52.7, k + 103) * (.34 + .66 * Math.min(1, m * 1.35)); },
    (x, k) => { const q = k / 5, m = Math.abs(x - 1.166); return .61 + .012 * k - (.2 - .115 * q) * crest(x * (1.05 + .35 * k) + 5.9 * k + 71.3, k + 127) * (.3 + .7 * Math.min(1, m * 1.25)); },
  ];

  let wanted = 0, B = 0, Hh = 0, x0 = 0, span = [0, 1], aspect = 0, quality = 1, shrink = false, built = [];
  let logo = false, rings = new Float32Array(12).fill(-99), ringIndex = 0, kind = 0, prev = 0, blend = 1, time = 40, last = 0, began = 0, show = false, mouse = 0, px = 0, slow = 0, running = false, logoBox = [0, 0], egg = 0;
  // Pointer: m* is where it wants to be, the rest follows gently. Without a mouse the view drifts by itself
  let mouseY = 0, py = 0, mf = 0, moved = -1e9, pointer = [-1e4, -1e4]; const mw = [-9, -9];

  // The moon: seas, craters with raised rims and bright rays, painted once
  const luna = makeTexture(gl.LINEAR);
  // seas of the near side: x, y, width, height, darkness
  const SEAS = [[-.3, -.46, .3, .25, 1], [.18, -.4, .2, .19, .95], [.36, -.13, .23, .2, 1], [.7, -.26, .11, .14, .9], [.6, .14, .17, .22, .8], [.42, .32, .12, .12, .7], [-.6, -.08, .27, .4, .85], [-.22, .34, .22, .18, .75], [-.04, -.16, .12, .1, .6], [-.5, .42, .12, .11, .7]];
  function paintMoon() {
    const n = coarse ? 384 : 640, height = new Float32Array(n * n), tone = new Float32Array(n * n), px = new Uint8Array(n * n * 4), at = (i) => (i + .5) / n * 2 - 1;
    const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.03 + 17.1, y * 2.03 + 9.7) * .25 + noise(x * 4.1 + 5.3, y * 4.1 + 2.9) * .13 + noise(x * 8.3 + 1.7, y * 8.3 + 8.1) * .07 + noise(x * 17 + 4.2, y * 17 + 6.6) * .04;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = at(i), y = at(j), wx = fbm(x * 3 + 7, y * 3) - .5, wy = fbm(x * 3, y * 3 + 11) - .5; let sea = 0;
      for (const [sx, sy, rx, ry, dark] of SEAS) { const q = Math.hypot((x + wx * .42 - sx) / rx, (y + wy * .42 - sy) / ry), v = Math.min(1, Math.max(0, (1.12 - q) * 3.2)) * dark; if (v > sea) sea = v; }
      tone[j * n + i] = .76 - .36 * sea * (.8 + .4 * fbm(x * 5 + 8, y * 5)) + .2 * (fbm(x * 6 + 3, y * 6 + 5) - .5) + .14 * (fbm(x * 22, y * 22) - .5);
      height[j * n + i] = .012 * fbm(x * 14, y * 14) + .004 * fbm(x * 45, y * 45) - .008 * sea;
    }
    for (let c = 0; c < 900; c++) {
      const ray = c < 2, a = ray ? [1.72, 3.45][c] : hash(c, 1) * 6.2832, far = ray ? [.74, .34][c] : Math.sqrt(hash(c, 2)) * .98, cx = Math.cos(a) * far, cy = Math.sin(a) * far, r = ray ? [.055, .065][c] : .008 + .085 * hash(c, 3) ** 8 + .022 * hash(c, 4) ** 3;
      const depth = r * (.1 + .09 * hash(c, 5)), fresh = ray || hash(c, 6) > .975, squash = Math.sqrt(1 - far * far * .85), reach = r * (ray ? 9 : fresh ? 6 : 1.8); // craters near the edge look flat
      for (let j = Math.max(0, ((cy - reach + 1) / 2 * n) | 0); j < Math.min(n, ((cy + reach + 1) / 2 * n + 1) | 0); j++) for (let i = Math.max(0, ((cx - reach + 1) / 2 * n) | 0); i < Math.min(n, ((cx + reach + 1) / 2 * n + 1) | 0); i++) {
        const dx = at(i) - cx, dy = at(j) - cy, u = (dx * Math.cos(a) + dy * Math.sin(a)) / squash, v = dy * Math.cos(a) - dx * Math.sin(a), q = Math.hypot(u, v) / r, k = j * n + i;
        if (q < 1.8) { height[k] += depth * (q < 1 ? (q * q - 1) + .45 * q ** 6 : .45 * Math.exp(-(q - 1) * 5)); tone[k] += (q < 1 ? .03 * q : .045 * Math.exp(-(q - 1) * 4)) * (fresh ? 2.6 : 1); }
        const long = ray ? 9 : 6; if (fresh && q > 1 && q < long) tone[k] += (ray ? .34 : .2) * Math.max(0, noise(Math.atan2(v, u) * 9 + c, q * .6) - .45) * (1 - q / long);
      }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, gx = (height[j * n + Math.min(n - 1, i + 1)] - height[j * n + Math.max(0, i - 1)]) * n / 4, gy = (height[Math.min(n - 1, j + 1) * n + i] - height[Math.max(0, j - 1) * n + i]) * n / 4;
      px[k * 4] = Math.max(0, Math.min(255, tone[k] * 255)); px[k * 4 + 1] = Math.max(0, Math.min(255, 128 - gx * 170)); px[k * 4 + 2] = Math.max(0, Math.min(255, 128 - gy * 170)); px[k * 4 + 3] = 255;
    }
    gl.bindTexture(gl.TEXTURE_2D, luna); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  }
  let mooned = false;
  function ridge(k) {
    if (built[k]) return; built[k] = true;
    const n = 4096, d = new Float32Array(n * 6);
    for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) d[r * n + i] = HEIGHT[k](span[0] + (i + .5) / n / span[1], r);
    gl.bindTexture(gl.TEXTURE_2D, ridges[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, n, 6, 0, gl.RED, gl.FLOAT, d);
  }
  function name() {
    const c = document.createElement("canvas"), w = c.width = Math.min(2560, Math.round(B * 1.25)), unit = w * Hh / B, h = c.height = Math.round(unit * .75), g = c.getContext("2d");
    if (logo) { const br = Math.min(unit * .36, w * .5); logoBox = [br / w / 2, .53 - br * .71 / unit]; logoPaint(g, (w - br) / 2, unit * .53 - br * .71, br, NAMES[kind]); }
    else {
      const setFont = (gr) => { g.font = `700 ${gr}px Jost, Futura, sans-serif`; if ("letterSpacing" in g) g.letterSpacing = -gr * .02 + "px"; return g.measureText(WORD); };
      const gr = Math.min(unit * .335, w * .8 / setFont(100).width * 100), m = setFont(gr);
      const left = (w - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2, base = Math.round(unit * .535 - gr * .1);
      const at = [...WORD].map((ch, i, all) => Math.round(left + g.measureText(all.slice(0, i + 1).join("")).width - g.measureText(ch).width));
      g.fillStyle = "#fff"; [...WORD].forEach((ch, i) => g.fillText(ch, at[i], base));
      if (WORD && !still) letters.cut(g, at, base, gr, w, h, unit);
    }
    upload(word, c, logo ? gl.RGBA : gl.ALPHA);
  }
  // Letters are white, so their shape is enough. Only the logo needs colours
  function upload(tex, c, format = gl.ALPHA) {
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); c.width = c.height = 0;
  }
  // Memory for a surface, or none
  const shore = () => Math.ceil(Hh * .68);
  function room(f, on) {
    const w = on ? B : 1, h = on ? shore() : 1; if (f.w === w && f.h === h) return; f.w = w; f.h = h;
    gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0);
  }
  // Gives back what only the last landscape needed
  function tidy() {
    room(surfaces[1], false);
    if (kind !== 2 && baked) { baked = ""; gl.bindTexture(gl.TEXTURE_2D, space); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); }
  }
  function resize() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, coarse ? 1.5 : 1.75, Math.sqrt(2.1e6 / (r.width * r.height))) * quality, b = Math.round(r.width * d), h = Math.round(r.height * d);
    if (b === B && h === Hh) return;
    B = canvas.width = b; Hh = canvas.height = h;
    const a = r.width / r.height;
    if (a !== aspect) { aspect = a; x0 = 1.06 - a * .6; span = [x0 - .1, 1 / (a + .8)]; built = []; } // if only the sharpness changed, the ridges stay valid
    room(surfaces[0], true); room(surfaces[1], blend < 1);
    gl.viewport(0, 0, B, Hh); name();
  }
  function paint(k, target, ab) {
    ridge(k); if (k < 4 && k !== 2 && !mooned) { mooned = true; gl.activeTexture(gl.TEXTURE0); paintMoon(); } if (k === 2) galaxyTextures(); gl.useProgram(lands[k].p); gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb); gl.viewport(0, 0, B, shore());
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ridges[k]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, word); gl.activeTexture(gl.TEXTURE0);
    const u = lands[k].u; gl.uniform1i(u.ridge, 0); gl.uniform1i(u.word, 1); gl.uniform1i(u.logo, logo ? 1 : 0); gl.uniform2f(u.G, B, Hh); gl.uniform2f(u.gr, ...span);
    gl.uniform1f(u.x0, x0); gl.uniform1f(u.off, Hh - shore()); gl.uniform1f(u.t, time); gl.uniform1f(u.px, px); gl.uniform1f(u.ab, ab); gl.uniform1f(u.vee, logo ? 0 : 1); gl.uniform1f(u.py, py); gl.uniform1f(u.mf, mf); gl.uniform2f(u.M, mw[0], mw[1]);
    gl.uniform1i(u.luna, 5); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, luna); gl.activeTexture(gl.TEXTURE0);
    if (k === 2) { gl.uniform1i(u.space, 4); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, space); gl.activeTexture(gl.TEXTURE0); }
    const on = effect?.kind === k; gl.uniform1f(u.sh, on ? effect.t : 0); gl.uniform1f(u.en, on ? effect.power : 0); gl.uniform1f(u.dr, drift);
    const moving = !logo && letters.moving; gl.uniform1i(u.parts, moving ? letters.count : 0); gl.uniform1i(u.atlas, 2); if (moving) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.activeTexture(gl.TEXTURE0); letters.send(u); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // The landscape is only visible at the very top and the very bottom.
  // Positions are measured only when the layout changes. While scrolling, scrollY is enough.
  const startEl = document.getElementById("start"), main = document.querySelector("main"), endEl = document.getElementById("end");
  let yStart = 0, yEnd = Infinity, viewH = innerHeight;
  function measure() {
    const y = (e) => e.getBoundingClientRect().top + scrollY;
    viewH = innerHeight; yStart = startEl ? y(main) : 0; yEnd = y(endEl);
  }
  const covered = () => scrollY >= yStart && scrollY + viewH <= yEnd;
  // Frame rate without drawing, for comparison: if the browser itself is throttled, a lower resolution does not help
  let beat = 1 / 60, prevT = 0; const samples = [];
  const coarse = matchMedia("(pointer: coarse)").matches;
  let lift = 0, sy = scrollY; // follows scrollY with a slight delay, so mouse wheel steps stay invisible

  // The big name: letters come up from behind the mountains, the accent falls from the sky, and every letter has a trick of its own.
  // Lengths are in font sizes, up is negative. A letter is { x, y, r (angle), w, h (size), g (light) }.
  const letters = (() => {
    const PAD = 128, box = new Float32Array(32), move = new Float32Array(32), shape = new Float32Array(32), comet = new Float32Array(4), size = [1, 1];
    let parts = [], em = 1, deep = 2, intro = -1, acts = [], hover = -1, rest = 0, touched = false;
    const lift = [...WORD].map(() => 0), bump = (u, speed, fade) => u < 0 ? 0 : Math.exp(-u * fade) * Math.sin(u * speed), smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
    const arc = (u, height) => u <= 0 || u >= 1 ? 0 : -4 * height * u * (1 - u), press = (p, v) => { p.h *= 1 - v; p.w *= 1 + v * .7; };
    const soft = (u) => u < 0 ? 0 : Math.exp(-u * 5); // light that fades out
    // Tricks: change the letter p and its dot or accent d at the time t
    const TRICKS = [
      { time: 1.9, drops: [.93], play(p, d, t) { // N: somersault
        const u = (t - .18) / .75; if (t < .18) press(p, .26 * Math.sin(t / .18 * Math.PI / 2)); else if (u < 1) { press(p, -.12 * (1 - u)); p.y += arc(u, .56); p.r += Math.PI * 2 * smooth(u); }
        press(p, .3 * bump(t - .93, 15, 5)); p.g += .8 * smooth(t * 5) * (u < 1 ? 1 : soft(t - .93)); } },
      { time: 2.2, drops: [], play(p, d, t) { // i: juggles its dot
        press(p, t < .16 ? .24 * Math.sin(t / .16 * Math.PI / 2) : -.16 * bump(t - .16, 16, 7)); press(p, .24 * bump(t - 1.12, 18, 7) + .1 * bump(t - 1.55, 18, 8));
        if (t > .16) { d.y += arc((t - .16) / .96, 1.05) + arc((t - 1.12) / .43, .24); d.g += 1.5 * (t < 1.12 ? 1 : soft(t - 1.12)); } } },
      { time: 1.7, drops: [], play(p, d, t) { // v: spins like a top
        const u = Math.min(1, t / 1.45), a = Math.PI * 6 * (1 - (1 - u) ** 2.2), c = Math.cos(a); p.w *= Math.sign(c || 1) * Math.max(.04, Math.abs(c)); p.y -= .16 * Math.sin(Math.PI * u); p.r += .1 * Math.sin(a / 2) * (1 - u); p.g += .9 * Math.sin(Math.PI * u); } },
      { time: 2.1, drops: [], play(p, d, t) { // é: the accent flies a lap
        const u = smooth(t / 1.25), a = u * Math.PI * 2, far = 1 + .55 * Math.sin(Math.PI * u), c = Math.cos(a) * far, s = Math.sin(a) * far; d.x += d.hx * c - d.hy * s - d.hx; d.y += d.hx * s + d.hy * c - d.hy; d.r += a;
        d.g += 2 * Math.min(1, t * 6) * (t < 1.25 ? 1 : soft(t - 1.25)); p.r += .12 * Math.sin(a) * (1 - u); press(p, .22 * bump(t - 1.22, 16, 6)); p.g += t > 1.22 ? soft(t - 1.22) : 0; } },
      { time: 2.4, drops: [.62, 1.0], play(p, d, t) { // y: dives into the lake and jumps out again
        if (t < .28) p.y += arc(t / .56, .2); else if (t < .72) { const u = (t - .28) / .44; p.y += -.2 + (deep + .2) * u * u; p.r += .5 * u; }
        else if (t < .95) p.y += deep; else { const u = t - .95; p.y += deep * Math.exp(-4.6 * u) * Math.cos(6.2 * u); p.r -= .35 * Math.exp(-4 * u) * Math.cos(7 * u); p.g += 1.1 * Math.exp(-2.6 * u); } } },
      { time: 2.3, drops: [], all: true, play(p, d, t, away) { // last y: sends a wave through the whole name
        const u = t - .1 * away; if (u < 0) return; p.y += arc(u / .5, .3); p.r -= .3 * Math.exp(-3 * u) * Math.sin(7 * u); press(p, .2 * bump(u - .5, 16, 7)); p.g += 1.1 * smooth(u * 8) * soft(u - .15); } },
    ];
    const LAND = 1.75; // the accent lands
    function arrive(p, d, i, t) {
      const u = t - .1 - .1 * i, away = Math.abs(i - 3);
      if (u < 0) p.y += deep; else { p.y += deep * Math.exp(-5 * u) * Math.cos(6.4 * u); p.r += (i % 2 ? .3 : -.3) * Math.exp(-4 * u) * Math.cos(6 * u); p.g += .5 * Math.exp(-2.4 * u); }
      if (i === 1) d.y += arc((u - .22) / .62, .55);
      if (i === 3) { const v = Math.max(0, 1 - (t - LAND + .55) / .55); d.x += .62 * 3.4 * v; d.y -= .785 * 3.4 * v; if (t < LAND - .55) d.x = 99; d.g += t < LAND ? 2 : 2 * soft(t - LAND); press(p, .3 * bump(t - LAND, 16, 6)); }
      const wave = t - LAND - .07 * away; if (wave > 0) { p.g += 1.3 * soft(wave - .1) * smooth(wave * 9); if (away) p.y += arc(wave / .42, .16 / away + .04); }
    }
    return {
      get moving() { return intro >= 0 || acts.length > 0 || lift.some((v) => v > .002); },
      get count() { return parts.length; },
      // Every letter goes into its own cell of the atlas, dots and accents separately
      cut(g, at, base, gr, w, h, unit) {
        em = gr; size[0] = w; size[1] = h; parts = [];
        const font = g.font, one = document.createElement("canvas"); one.width = Math.ceil(gr * 1.2); one.height = Math.ceil(gr * 1.6);
        const o = one.getContext("2d", { willReadFrequently: true }), ox = Math.round(gr * .15), oy = Math.round(gr * 1.1), found = [];
        [...WORD].forEach((ch, i) => {
          o.clearRect(0, 0, one.width, one.height); o.font = font; o.fillStyle = "#fff"; o.fillText(ch, ox, oy);
          const a = o.getImageData(0, 0, one.width, one.height).data, bands = [];
          for (let y = 0, on = false; y < one.height; y++) { let l = -1, r = -1; for (let x = 0; x < one.width; x++) if (a[(y * one.width + x) * 4 + 3] > 0) { if (l < 0) l = x; r = x; } if (l < 0) { on = false; continue; } if (!on) { bands.push([l, y, r, y]); on = true; } const b = bands.at(-1); b[0] = Math.min(b[0], l); b[2] = Math.max(b[2], r); b[3] = y; }
          bands.sort((p, q) => q[3] - p[3]).slice(0, 2).forEach(([l, y, r, b], n) => found.push({ letter: i, child: n === 1, image: o.getImageData(l, y, r - l + 1, b - y + 1), cx: at[i] - ox + (l + r + 1) / 2, cy: base - oy + (y + b + 1) / 2, hw: (r - l + 1) / 2, hh: (b - y + 1) / 2 }));
        });
        parts = found.slice(0, 8); one.width = one.height = 0;
        const cw = Math.ceil(Math.max(...parts.map((p) => p.hw))) * 2 + PAD * 2, ch = Math.ceil(Math.max(...parts.map((p) => p.hh))) * 2 + PAD * 2, sheet = document.createElement("canvas"); sheet.width = cw * 4; sheet.height = ch * 2; const s = sheet.getContext("2d");
        parts.forEach((p, i) => { const x = i % 4 * cw + PAD, y = (i >> 2) * ch + PAD; s.putImageData(p.image, x, y); p.image = null; box.set([x + p.hw, y + p.hh, p.hw + PAD - 1, p.hh + PAD - 1], i * 4); });
        upload(atlas, sheet); deep = (unit * .74 - Math.min(...parts.map((p) => p.cy - p.hh))) / gr;
      },
      send(u) {
        gl.uniform2f(u.W, size[0], size[1]); gl.uniform1f(u.lod, Math.max(0, Math.log2(size[0] / B)));
        gl.uniform4fv(u["box[0]"], box); gl.uniform4fv(u["move[0]"], move); gl.uniform4fv(u["shape[0]"], shape); gl.uniform4fv(u.comet, comet);
      },
      start() { intro = 0; },
      step(dt) {
        lift.forEach((v, i) => { lift[i] = v + ((i === hover ? 1 : 0) - v) * Math.min(1, dt * 10); if (lift[i] < .002) lift[i] = 0; });
        const before = intro; if (intro >= 0) { intro += dt; if (before < LAND && intro >= LAND) { splash(.5, .74); splash(.38, .84); splash(.62, .84); } if (intro > 3.6) intro = -1; }
        for (const a of acts) { const t = a.t; a.t += dt; if (!a.small) for (const s of TRICKS[a.k].drops) if (t < s && a.t >= s) splash(parts.find((p) => p.letter === a.i).cx / size[0], .73 + .05 * Math.random()); }
        acts = acts.filter((a) => a.t < (a.small ? 1.2 : TRICKS[a.k].time));
        // Until somebody taps a letter, one of them hops now and then
        if (!touched && !this.moving) { rest += dt; if (rest > 7) { rest = 0; acts.push({ i: Math.floor(Math.random() * WORD.length), t: 0, small: true }); } }
        if (!this.moving) return;
        comet[2] = 0;
        const main = [], pose = () => ({ x: 0, y: 0, r: 0, w: 1, h: 1, g: 0 });
        [...WORD].forEach((ch, i) => {
          const body = parts.find((q) => q.letter === i && !q.child), extra = parts.find((q) => q.letter === i && q.child), p = pose(), d = pose(); if (!body) return;
          if (extra) { d.hx = (extra.cx - body.cx) / em; d.hy = (extra.cy - body.cy) / em; }
          p.y -= .055 * lift[i]; p.g += .45 * lift[i];
          if (intro >= 0) arrive(p, d, i, intro);
          for (const a of acts) {
            if (a.small) { if (a.i === i) { p.y += arc(a.t / .5, .13); press(p, .14 * bump(a.t - .5, 16, 7)); p.g += .5 * soft(a.t - .3) * smooth(a.t * 5); } }
            else { const k = TRICKS[a.k]; if (k.all || a.i === i) k.play(p, d, a.t, Math.abs(a.i - i)); }
          }
          p.y += (1 - p.h) * body.hh / em; main[i] = [p, d, body];
        });
        parts.forEach((q, n) => {
          const [p, d, body] = main[q.letter]; let x = p.x, y = p.y, r = p.r, w = p.w, h = p.h, g = p.g;
          if (q.child) { const c = Math.cos(p.r), s = Math.sin(p.r), hx = d.hx * p.w, hy = d.hy * p.h; x += hx * c - hy * s - d.hx + d.x; y += hx * s + hy * c - d.hy + d.y; r += d.r; w = d.w; h = d.h; g += d.g;
            if (q.letter === 3 && intro > LAND - .55 && intro < LAND + .25) comet.set([q.cx + x * em, q.cy + y * em, intro < LAND ? 1.3 : 1.3 * (1 - (intro - LAND) / .25), em]); }
          move.set([x * em, y * em, r, g], n * 4); shape.set([q.cx, q.cy, w, h], n * 4);
        });
      },
      // Which letter is at this point of the canvas (0 to 1)? -1: none
      find(x, y) {
        const qx = x * size[0], qy = (y - Math.max(0, sy / viewH) * .62) / .75 * size[1], m = em * .05; let best = -1, near = Infinity;
        if (!logo) for (const p of parts) if (Math.abs(qx - p.cx) < p.hw + m && Math.abs(qy - p.cy) < p.hh + m) { const d = Math.abs(qx - p.cx) / p.hw; if (d < near) { near = d; best = p.letter; } }
        return best;
      },
      point(i) { hover = i; },
      wave() { if (intro < 0) acts.push({ i: WORD.length - 1, k: 5, t: 0 }); },
      tap(i) { touched = true; const k = i % TRICKS.length; if (intro < 0 && !acts.some((a) => a.i === i && !a.small)) { acts = acts.filter((a) => a.i !== i); acts.push({ i, k, t: 0 }); } },
    };
  })();
  // Hidden show: the logo ducks and shoots into the sky, then egg.js takes over. It comes back with a splash
  const splash = (x, y) => rings.set([x0 + B / Hh * x, y, time], ringIndex++ % 4 * 3);
  let show2 = null, away = false;
  const fetchShow = () => show2 ??= new Promise((done, fail) => { const s = document.createElement("script"); s.src = "egg.js?v=4d228ec"; s.onload = () => done(window.Egg); s.onerror = () => { show2 = null; s.remove(); fail(); }; document.head.append(s); });
  function takeOff(dt) {
    egg += dt;
    if (egg < .5) return .05 * Math.sin(egg / .5 * Math.PI / 2);
    if (egg < 1.2) { const p = (egg - .5) / .7; return .05 - .9 * p * p * p; }
    if (!away) { away = true; openShow(); }
    return -.85;
  }
  async function openShow() {
    try {
      const Egg = await fetchShow();
      Egg.open({ word: WORD, scene: NAMES[kind], origin: [innerWidth / 2, innerHeight * .12], close: land2 });
      run(false);
    } catch { land2(); }
  }
  function land2() { egg = 0; away = false; landing = .001; run(!document.hidden); splash(.5, .74); splash(.42, .86); splash(.6, .82); }
  let landing = 0;
  // Every landscape hides an effect. It starts when you press the right thing: moon, moon, observatory, birds or sun, record, glass V, tablet.
  // time: how long it takes, peak: when the name joins in
  let effect = null, drift = 0;
  const EFFECTS = [{ time: 13, peak: 5.5 }, { time: 11, peak: .5 }, { time: 13, peak: 1.2 }, { time: 13, peak: 5.6 }, { time: 12, peak: 1.7 }, { time: 10, peak: 1.3 }, { time: 10, peak: 2.3 }];
  const SPOTS = [(a, tall) => [[x0 + a * (tall ? .19 : .122), tall ? .2 : .215, .08], [1.06, .53, .06]], (a, tall) => [[x0 + a * (tall ? .19 : .122), tall ? .2 : .215, .08]],
    (a, tall) => [[x0 + a * (tall ? .8 : .905) - .018, HEIGHT[2](x0 + a * (tall ? .8 : .905), 4) - .02, .062]], (a, tall) => [[x0 + a * (tall ? .19 : .122) + .06, tall ? .19 : .2, .12], [1.04, .4, .06]],
    (a) => [[x0 + a / 2, .342, .215]], (a) => [[x0 + a / 2, .318, .2]], (a) => [[x0 + a / 2, .29, .21]]];
  const onSpot = (x, y) => !logo && SPOTS[kind](aspect, aspect < 1).some(([sx, sy, r]) => Math.hypot(x - sx, y - sy) < r); // x, y in the coordinates of the landscape
  function react(dt) {
    const e = effect, { time, peak } = EFFECTS[e.kind], before = e.t; e.t += dt;
    if (e.t >= time || e.kind !== kind && blend >= 1) { effect = null; return; }
    const soft = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
    e.power = soft(e.t / 1.4) * soft((time - e.t) / 2.2); drift += dt * e.power;
    if (before < peak && e.t >= peak) { splash(.5, .74); splash(.3, .82); splash(.7, .82); if (WORD) letters.wave(); }
  }
  function frame(now) {
    if (running) requestAnimationFrame(frame);
    const step = (now - prevT) / 1000; prevT = now;
    if (covered()) {
      if (egg && !away) egg = 0;
      last = now; sy = scrollY;
      if (step > .004 && step < .1) { samples.push(step); if (samples.length > 30) { beat = samples.sort((a, b) => a - b)[15]; samples.length = 0; } }
      return;
    }
    if (running && now - last < 8.6) return; // above 100 Hz every second frame is enough
    if (shrink) { shrink = false; resize(); }
    const l = scrollY + viewH > yEnd && scrollY >= yStart; if (l !== logo) { logo = l; name(); }
    const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    if (!still) {
      time += dt; const ease = Math.min(1, dt * 3), idle = now - moved > 5000;
      px += ((idle ? .45 * Math.sin(time * .09) : mouse) * .05 - px) * ease * (idle ? .3 : 1); py += ((idle ? .3 * Math.sin(time * .07 + 2) : mouseY) * .016 - py) * ease * (idle ? .3 : 1);
      mf += ((now - moved < 2500 ? 1 : 0) - mf) * Math.min(1, dt * 4);
      const r = canvas.getBoundingClientRect(), to = [x0 + (pointer[0] - r.left) / r.height, (pointer[1] - r.top) / r.height];
      if (mf < .05) { mw[0] = to[0]; mw[1] = to[1]; } else { mw[0] += (to[0] - mw[0]) * Math.min(1, dt * 9); mw[1] += (to[1] - mw[1]) * Math.min(1, dt * 9); }
    }
    sy = still || Math.abs(scrollY - sy) > viewH ? scrollY : sy + (scrollY - sy) * (1 - Math.exp(-dt * 16));
    if (blend < 1) { blend = still ? 1 : Math.min(1, blend + dt / 1.1); if (blend === 1) tidy(); }
    // The name rises on load and sinks behind the mountains again while scrolling
    const e = still ? 1 : Math.min(1, (now - began) / 1700), ab = logo ? .5 * (1 - Math.min(1, Math.max(0, 1 - (yEnd - sy) / viewH) * 1.5)) ** 2 : (show ? 0 : .42 * (1 - e) ** 4) + Math.max(0, sy / viewH) * .62;
    if (WORD && !still && !logo) letters.step(dt);
    if (effect) react(dt);
    lift = egg ? takeOff(dt) : landing ? comeBack(dt) : 0;
    paint(kind, surfaces[0], ab + lift); if (blend < 1) paint(prev, surfaces[1], ab + lift);
    gl.useProgram(water.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, B, Hh);
    gl.bindTexture(gl.TEXTURE_2D, surfaces[0].tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, surfaces[1].tex); gl.activeTexture(gl.TEXTURE0);
    const u = water.u; gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1f(u.off, Hh - shore()); gl.uniform1i(u.kind, kind); gl.uniform1i(u.prev, prev); gl.uniform1f(u.blend, blend); gl.uniform3fv(u["rings[0]"], rings); gl.uniform2f(u.G, B, Hh); gl.uniform1f(u.x0, x0); gl.uniform1f(u.t, time); gl.uniform1f(u.mf, mf); gl.uniform2f(u.M, mw[0], mw[1]); gl.uniform1f(u.px, px); gl.uniform1f(u.py, py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Lower the resolution on slow devices
    slow = dt > Math.max(.024, beat * 1.5) ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && quality > .6) { quality *= .8; slow = 0; shrink = true; } // applied before the next frame, otherwise the canvas would flash empty
  }
  const single = () => { if (!running) frame(performance.now()); };
  function run(on) { if (still) return single(); if (on && away) return; if (on && !running) { running = true; last = prevT = performance.now(); requestAnimationFrame(frame); } else if (!on) running = false; }

  // Prepares the next and the previous landscape in quiet moments, so switching does not stutter, and lets go of the others
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  function near(k) {
    idle(async () => {
      for (const n of [(k + 1) % 7, (k + 6) % 7]) { if (k !== wanted) return; ridge(n); await land(n); }
      if (k !== kind || k !== wanted || blend < 1) return void (k === wanted && setTimeout(() => near(k), 1500));
      lands.forEach((l, n) => { if (l?.u && ![k, (k + 1) % 7, (k + 6) % 7].includes(n)) { gl.deleteProgram(l.p); delete lands[n]; } });
    });
  }
  const api = {
    NAMES, now,
    // Middle of the stretch where the landscape is covered
    middle: () => (yStart + yEnd - viewH) / 2,
    async start(k) {
      kind = prev = wanted = k; measure();
      const ready = land(k);
      try { await Promise.race([document.fonts.load("700 100px Jost"), new Promise((r) => setTimeout(r, 2500))]); } catch {}
      if (!(await ready) || !(await compiled(water))) return;
      while (wanted !== kind) { const n = wanted; if (!(await land(n))) break; kind = prev = n; } // another one may have been picked meanwhile
      measure(); resize(); new ResizeObserver(() => { measure(); single(); }).observe(document.body); began = performance.now();
      // The full entrance plays on the first visit and after a reload, not when coming back from another page
      const again = performance.getEntriesByType("navigation")[0]?.type !== "reload"; let seen = false; try { seen = again && sessionStorage.getItem("entrance"); sessionStorage.setItem("entrance", "1"); } catch {}
      if (WORD && !still && !seen && scrollY < viewH * .5) { show = true; letters.start(); }
      frame(began); document.documentElement.classList.add("live"); run(true);
      addEventListener("resize", () => { measure(); resize(); single(); });
      setTimeout(() => near(kind), 1800);
      if (still) addEventListener("scroll", single, { passive: true });
      const follow = (e) => { mouse = e.clientX / innerWidth * 2 - 1; mouseY = e.clientY / innerHeight * 2 - 1; pointer = [e.clientX, e.clientY]; moved = performance.now(); };
      for (const type of ["pointermove", "pointerdown"]) addEventListener(type, follow, { passive: true });
      document.documentElement.addEventListener("pointerleave", () => { moved = -1e9; });
      // A click on the logo at the very bottom starts the hidden show
      if (!still) addEventListener("click", (e) => {
        if (egg || !logo || !e.target.closest("#end") || e.target.closest("a,button") || scrollY + viewH < document.documentElement.scrollHeight - viewH * .12) return;
        const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (Math.abs(x - .5) < logoBox[0] && y > logoBox[1] && y < .55) { landing = 0; egg = .001; fetchShow().catch(() => {}); }
      });
      // Tapping a letter of the name starts its trick
      if (WORD && !still) {
        const under = (e) => { if (e.target.closest("a,button") || !e.target.closest("#start")) return -1; const r = canvas.getBoundingClientRect(); return letters.find((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); };
        startEl.addEventListener("click", (e) => { const i = under(e); if (i >= 0) letters.tap(i); });
        if (matchMedia("(hover: hover)").matches) {
          startEl.addEventListener("pointermove", (e) => { const i = under(e); letters.point(i); const r = canvas.getBoundingClientRect(); startEl.style.cursor = i >= 0 || !e.target.closest("a,button") && onSpot((e.clientX - r.left) / r.height + x0, (e.clientY - r.top) / r.height) ? "pointer" : ""; });
          startEl.addEventListener("pointerleave", () => letters.point(-1));
        }
      }
      if (!still) addEventListener("click", (e) => {
        if (logo || covered() || e.target.closest("a,button,video") || !e.target.closest("#start")) return;
        const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (!WORD || letters.find(x, y) < 0) if (!effect && onSpot(x * aspect + x0, y)) effect = { kind, t: 0, power: 0 };
      });
      // Clicking the water makes ripples
      if (!still) addEventListener("pointerdown", (e) => {
        if (e.target.closest("a,button,video") || covered() || !e.target.closest("#start,#end")) return;
        const r = canvas.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; if (y < .67) return;
        rings.set([(e.clientX - r.left) / r.height + x0, y, time], ringIndex++ % 4 * 3);
      });
      document.addEventListener("visibilitychange", () => run(!document.hidden));
      canvas.addEventListener("webglcontextlost", () => { running = false; document.documentElement.classList.remove("live"); });
    },
    async show(k, instant) {
      wanted = k; if (!B || k === kind) return;
      if (!(lands[k]?.u && (k !== 2 || bake?.u)) && !(await land(k)) || wanted !== k || k === kind) return;
      prev = kind; kind = k; blend = instant ? 1 : 0; if (blend) tidy(); else room(surfaces[1], true); if (logo) name(); single(); near(k);
    },
  };
  return api;
})();

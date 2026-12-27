// Vier Landschaften, live auf der Grafikkarte gezeichnet. Abend und Nordlicht stammen aus Vitrea (werkzeug/landschaften.ps1).
// Der Name steht zwischen den Bergketten und spiegelt sich deshalb von selbst im Wasser.
const Szene = (() => {
  const NAMEN = ["abend", "nordlicht", "galaxie", "morgen"];
  const canvas = document.getElementById("szene");
  const WORT = document.querySelector("h1")?.textContent || "";
  const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const jetzt = () => { const h = new Date().getHours(); return h >= 5 && h < 13 ? 3 : h >= 13 && h < 21 ? 0 : h >= 21 || h < 1 ? 1 : 2; }; // Morgen, Abend, Nordlicht, Galaxie
  const leer = { NAMEN, jetzt, start() {}, zeige() {}, grenze: () => { const l = document.getElementById("links"); return l ? (l.offsetTop + l.offsetParent.offsetTop) / 2 : Infinity; } };
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return leer;

  const KOPF = `#version 300 es
precision highp float; precision highp int; out vec4 o;
float S(float t){t=clamp(t,0.,1.);return t*t*(3.-2.*t);}
float H(int x,int y){uint h=uint(x)*374761393u+uint(y)*668265263u;h=(h^(h>>13))*1274126177u;return float((h^(h>>16))&0xffffffu)/16777215.;}
float N(float x,float y){float a=floor(x),b=floor(y);int i=int(a),j=int(b);float u=x-a,v=y-b;u=u*u*u*(u*(u*6.-15.)+10.);v=v*v*v*(v*(v*6.-15.)+10.);return mix(mix(H(i,j),H(i+1,j),u),mix(H(i,j+1),H(i+1,j+1),u),v);}
float F(float x,float y,int n){float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*N(x,y);x=x*2.03+17.1;y=y*2.03+9.7;a*=.5;}return s;}
`;
  // Durchgang 1: Himmel, Berge und Name
  const LAND = KOPF + `
uniform vec2 G; uniform float x0,t,px,ab; uniform int art,logo; uniform sampler2D grat,wort; uniform vec2 gr;
#define C(h) vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.
#define R(t,a,ca,b,cb) mix(ca,cb,S(((t)-(a))/((b)-(a))))
float stars(float x,float y,float d){float s=0.;for(int l=0;l<2;l++){float g=l==0?90.:170.,u=x*g,v=y*g;int i=int(floor(u)),j=int(floor(v));if(H(i+99*l,j)>d){float a=fract(u)-.2-.6*H(i,j+7),b=fract(v)-.2-.6*H(i+5,j);s+=exp(-(a*a+b*b)*(l==0?700.:260.))*(.4+H(i+3,j+3));}}return s;}
float top(int k,float x){float u=(x-gr.x)*gr.y*4096.-.5;int i=int(floor(u));return mix(texelFetch(grat,ivec2(clamp(i,0,4095),k),0).r,texelFetch(grat,ivec2(clamp(i+1,0,4095),k),0).r,fract(u));}
vec3 name(vec3 c,vec2 uv,float y,vec3 oben,vec3 unten){if(uv.y<ab)return c;vec4 w=texture(wort,vec2(uv.x,(uv.y-ab)/.75));return logo==1?c*(1.-w.a)+w.rgb*1.12:mix(c,mix(oben,unten,S((y-.34)/.26)),w.a);}
vec3 dusk(float x,float y,vec2 uv){
  float sx=1.06,d=length(vec2(x-sx,y-.545));
  vec3 c=y<.18?R(y,0.,C(0x141237),.18,C(0x3A2166)):y<.34?R(y,.18,C(0x3A2166),.34,C(0x8A3A83)):y<.47?R(y,.34,C(0x8A3A83),.47,C(0xE4686F)):y<.56?R(y,.47,C(0xE4686F),.56,C(0xFFB26B)):R(y,.56,C(0xFFB26B),.64,C(0xFFD79A));
  float cl=F(x*1.6+t*.012,y*9.+3.+t*.006,6);
  c=mix(c,y<.35?R(y,0.,C(0x4A2D77),.35,C(0xF0777C)):R(y,.35,C(0xF0777C),.6,C(0xFFE0A8)),S((cl-.5)*3.4)*.75*S((y-.06)*5.));
  c+=C(0xFFB070)*(.55*exp(-d*5.5))+C(0xFFF0C8)*(.9*exp(-d*d*260.));if(d<.034)c=mix(C(0xFFF7DF),c,S((d-.031)/.003));
  c+=stars(x,y,.93)*S((.26-y)*5.);
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0xFFF6E8)*1.35,C(0xFFE3BF)*1.2);
    float r=top(k,x+px*q),kante=clamp((y-r)*G.y+.5,0.,1.);if(kante>0.){vec3 davor=c;vec3 m=q<.25?R(q,0.,C(0xE08A86),.25,C(0xA95A83)):q<.55?R(q,.25,C(0xA95A83),.55,C(0x5E3470)):R(q,.55,C(0x5E3470),1.,C(0x1C1436));float hz=S((y-r)/.12)*(1.-q)*.8;c=mix(m,C(0xFFC08A),hz*exp(-abs(x-sx)*.9));c+=C(0xFF9A60)*(.2*(1.-q)*exp(-d*4.));c=mix(davor,c,kante);}}
  return c;}
vec3 aurora(float x,float y,vec2 uv){
  float T=t*.05;vec3 c=y<.35?R(y,0.,C(0x050A1E),.35,C(0x0A1E3C)):R(y,.35,C(0x0A1E3C),.62,C(0x1C4A5E));c+=vec3(.95,1,1)*stars(x,y,.88)*.9;
  for(int k=0;k<3;k++){float f=float(k),b=.44-.07*f+.13*sin(x*(2.+f*.7)+f*2.1+T)+.1*(F(x*2.2+f*9.,T+f,4)-.5),h=b-y;if(h<-.05)continue;
    float ray=.45+.9*F(x*26.+4.*sin(y*3.),f*7.+T*2.,4),g=S((h+.05)/.06)*exp(-max(0.,h)*(4.6+f))*ray;
    c+=(h<.12?R(h,0.,C(0x3CFFB0),.12,C(0x2BE3C0)):h<.28?R(h,.12,C(0x2BE3C0),.28,C(0x4A7BFF)):R(h,.28,C(0x4A7BFF),.45,C(0xB04BFF)))*(g*(.62-.13*f));}
  for(int k=0;k<5;k++){float q=float(k)/4.;if(k==3)c=name(c,uv,y,C(0xF4FFFB)*1.35,C(0xBFF5E4)*1.15);
    float r=top(k,x+px*q),kante=clamp((y-r)*G.y+.5,0.,1.);if(kante>0.){vec3 davor=c;vec3 m=q<.35?R(q,0.,C(0x2F8C92),.35,C(0x1B5B70)):q<.7?R(q,.35,C(0x1B5B70),.7,C(0x0D2F49)):R(q,.7,C(0x0D2F49),1.,C(0x050D1D));c=mix(m,C(0x7FF0D0),S((y-r)/.14)*(1.-q)*.55);c=mix(davor,c,kante);}}
  return c;}
vec3 galaxie(float x,float y,vec2 uv){
  vec3 c=y<.34?R(y,0.,C(0x05031A),.34,C(0x1B0F45)):y<.52?R(y,.34,C(0x1B0F45),.52,C(0x5A2479)):R(y,.52,C(0x5A2479),.64,C(0xC0528F));
  c+=C(0x3A1E8F)*(.5*S((F(x*2.+3.,y*3.,5)-.42)*4.)*(1.-y));
  vec2 p=vec2(x-x0-G.x/G.y*.73,y-.215);p=vec2(p.x*.9-p.y*.436,(p.x*.436+p.y*.9)/.4);
  float r=length(p),a=atan(p.y,p.x),l=log(r+.04),arm=pow(.5+.5*cos(2.*a-l*4.6+t*.035),1.5),dr=t*.0175,
    ca=cos(dr),sa=sin(dr);vec2 g=vec2(p.x*ca-p.y*sa,p.x*sa+p.y*ca);
  float n=F(g.x*8.+20.,g.y*8.+20.,5),staub=S((F(g.x*13.+40.,g.y*13.+7.,5)-.44)*7.)*S(r*9.)*(1.-S((r-.5)*3.)),de=exp(-r*3.7)*(.16+1.35*arm)*(.3+1.45*n);
  vec3 f=r<.16?R(r,.02,C(0xFFE3BC),.16,C(0xF06BC8)):R(r,.16,C(0xF06BC8),.46,C(0x5B74FF));
  c+=f*(de*1.25*(1.-.62*staub))+C(0xFFEBD0)*(.6*exp(-r*r*210.)+.22*exp(-r*11.));
  c+=stars(x,y,.84)*(1.-S((y-.5)*6.))*mix(vec3(1.,.9,.85),vec3(.8,.88,1.),N(x*40.,y*40.))+vec3(.9,.9,1.)*(stars(x*2.1+3.,y*2.1+5.,.9)*.6*de*3.);
  float ta=floor(t/9.),tb=fract(t/9.)*9.;if(tb<.9){float h=H(int(ta),3);vec2 s0=vec2(x0+G.x/G.y*(.15+.6*h),.05+.16*H(int(ta),5)),ri=vec2(.93,.36),q=vec2(x,y)-s0-ri*tb*.62;float u=dot(q,-ri),w=dot(q,vec2(-ri.y,ri.x));if(u>0.&&u<.17)c+=vec3(1.,.95,1.)*(exp(-w*w*900000.)*(1.-u/.17)*S(tb*6.)*S((.9-tb)*4.));}
  for(int k=0;k<5;k++){float q=float(k)/4.;if(k==3)c=name(c,uv,y,C(0xFFF7FF)*1.35,C(0xF6D3F2)*1.2);
    float o=top(k,x+px*q),kante=clamp((y-o)*G.y+.5,0.,1.);if(kante>0.){vec3 davor=c;vec3 m=q<.35?R(q,0.,C(0x7D3D8C),.35,C(0x4E2A76)):q<.7?R(q,.35,C(0x4E2A76),.7,C(0x271A52)):R(q,.7,C(0x271A52),1.,C(0x0A0720));c=mix(m,C(0xF07FB8),S((y-o)/.14)*(1.-q)*.5*exp(-abs(x-1.02)*.7));c=mix(davor,c,kante);}}
  return c;}
vec3 morgen(float x,float y,vec2 uv){
  float d=length(vec2(x-1.04,y-.4));
  vec3 c=y<.3?R(y,0.,C(0x6FA6CC),.3,C(0xB9D3E0)):y<.46?R(y,.3,C(0xB9D3E0),.46,C(0xF6D9C6)):R(y,.46,C(0xF6D9C6),.62,C(0xFFE6C9));
  c=mix(c,C(0xFFF3E6),S((F(x*1.3+t*.008,y*7.+4.,6)-.5)*3.2)*.6*S((y-.04)*5.));
  c+=C(0xFFD3A0)*(.42*exp(-d*4.6));c=mix(C(0xFFFBF0)*1.6,c,S((d-.03)/.014));
  for(int k=0;k<6;k++){float q=float(k)/5.;if(k==3)c=name(c,uv,y,C(0x17394D),C(0x2B566B));
    float o=top(k,x+px*q),kante=clamp((y-o)*G.y+.5,0.,1.);if(kante>0.){vec3 davor=c;vec3 m=q<.4?R(q,0.,C(0xA3B9C6),.4,C(0x5F889B)):q<.75?R(q,.4,C(0x5F889B),.75,C(0x2A5566)):R(q,.75,C(0x2A5566),1.,C(0x0E2A34));
      float ne=S((y-.5-.022*float(k))/(.13-.03*q))*(1.-.62*q)*(.55+.75*F(x*2.6+t*.018*(1.+q)+q*9.,y*9.+q*4.,4));c=mix(m,C(0xFBE3D2),min(ne,.96));c=mix(davor,c,kante);}}
  return c;}
void main(){float y=1.-gl_FragCoord.y/G.y,x=gl_FragCoord.x/G.y+x0;vec2 uv=vec2(gl_FragCoord.x/G.x,y);
  if(y>.68){o=vec4(0,0,0,1);return;}
  vec3 c=art==0?dusk(x,y,uv):art==1?aurora(x,y,uv):art==2?galaxie(x,y,uv):morgen(x,y,uv);
  c=mix(c,.8+.2*(1.-exp(-(c-.8)/.2)),step(.8,c));o=vec4(c+(H(int(gl_FragCoord.x),int(gl_FragCoord.y))-.5)/160.,1);}`;
  // Durchgang 2: Wasser, Randabdunklung, Überblendung
  const WASSER = KOPF + `
uniform vec2 G; uniform float x0,t,misch; uniform int art,alt; uniform sampler2D a,b; uniform vec3 ringe[4];
vec3 bild(sampler2D s,int k){float y=1.-gl_FragCoord.y/G.y,X=gl_FragCoord.x/G.x,x=gl_FragCoord.x/G.y+x0,sh=.665;
  if(y<sh)return texture(s,vec2(X,1.-y)).rgb;
  float z=(y-sh)/(1.-sh),p=1./(.06+z),am=.012+.075*z,w=(F(x*2.5*p+t*.05,p*26.+t*.22,4)-.47)*am;
  for(int i=0;i<4;i++){float al=t-ringe[i].z;if(al<0.||al>4.)continue;vec2 e=vec2(x-ringe[i].x,(y-ringe[i].y)*(2.6-1.2*z));float d=length(e),fr=al*.16;w+=sin((d-fr)*95.)*exp(-pow((d-fr)*13.,2.))*.022*(1.-al/4.);}
  vec3 c=texture(s,vec2(X+w*.35*G.y/G.x,1.-clamp(sh-(y-sh)*1.55+w,0.,.664))).rgb;
  c=mix(c,k==0?vec3(.102,.071,.22):k==1?vec3(.016,.063,.122):k==2?vec3(.05,.03,.15):vec3(.42,.56,.63),.18+.42*z);return c+(k==0?vec3(1,.784,.565):k==1?vec3(.612,1,.878):k==2?vec3(.95,.65,1):vec3(1,.93,.86))*(.1*S((w/am-.12)*5.)*(1.-z));}
void main(){vec3 c=bild(a,art);if(misch<1.)c=mix(bild(b,alt),c,S(misch));float v=abs(2.*gl_FragCoord.x/G.x-1.);o=vec4(c*(1.-.16*v*v*v),1);}`;

  const programm = (fs) => {
    const p = gl.createProgram();
    for (const [typ, text] of [[gl.VERTEX_SHADER, `#version 300 es
void main(){gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1);}`], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(typ); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
    return { p, u };
  };
  const land = programm(LAND), wasser = programm(WASSER);
  if (!land || !wasser) return leer;

  const textur = (filter) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter);
    return t;
  };
  const wort = textur(gl.LINEAR), grate = NAMEN.map(() => textur(gl.NEAREST));
  const flaechen = [0, 1].map(() => ({ tex: textur(gl.LINEAR), fb: gl.createFramebuffer() }));

  // Bergkämme vorab berechnen, das spart der Grafikkarte die meiste Arbeit
  const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffffff) / 16777215; };
  const weich = (u) => u * u * u * (u * (u * 6 - 15) + 10);
  const rausch = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = weich(x - i), v = weich(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const kamm = (x, k) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 9; i++) { const n = 1 - Math.abs(2 * rausch(x * f + k * 37.7, k * 11.3 + i) - 1); s += a * n * n; a *= .47; f *= 2.07; } return s; };
  // Tannen auf den vorderen Hängen im Morgennebel
  const baeume = (x, k) => {
    if (k < 2) return 0; let h = 0; const w = .006 + .0035 * (k - 2);
    for (let r = 0; r < 2; r++) { const i = Math.floor(x / w + r / 2); for (let j = i - 1; j <= i + 1; j++) { const m = (j + .5 - r / 2 + (hash(j, k + 9 * r) - .5) * .7) * w, g = hash(j + 77, k + 5 * r); if (g < .22) continue; const a = 1 - Math.abs(x - m) / (w * .62); if (a > 0) h = Math.max(h, (.45 + .75 * g) * w * 2.3 * (a - .1 * Math.abs(Math.sin(a * 16)))); } }
    return h;
  };
  const HOEHE = [
    (x, k) => { const q = k / 5; return .6 + .013 * k - (.2 - .115 * q) * kamm(x * (1.15 + .35 * k) + 5.1 * k, k + 3) - (k < 3 ? .05 * Math.exp(-((x - .42) ** 2) * 14) : 0); },
    (x, k) => { const q = k / 4; return .605 + .014 * k - (.27 - .19 * q) * kamm(x * (1 + .42 * k) + 8.3 * k + 2.2, k + 21) - (k < 2 ? .07 * Math.exp(-((x - 1.25) ** 2) * 12) : 0); },
    (x, k) => { const q = k / 4; return .6 + .016 * k - (.23 - .15 * q) * kamm(x * (1.1 + .4 * k) + 6.7 * k + 11.4, k + 41) - (k < 2 ? .05 * Math.exp(-((x - .5) ** 2) * 16) : 0); },
    (x, k) => { const q = k / 5; return .565 + .021 * k - (.2 - .13 * q) * kamm(x * (.9 + .3 * k) + 4.3 * k + 23.2, k + 61) - baeume(x, k); },
  ];

  let B = 0, Hh = 0, x0 = 0, spanne = [0, 1], form = 0, guete = 1, kleiner = false, gebaut = [];
  let logo = false, ringe = new Float32Array(12).fill(-99), ringNr = 0, art = 0, alt = 0, misch = 1, zeit = 40, letzte = 0, anfang = 0, maus = 0, px = 0, langsam = 0, laeuft = false;

  function grat(k) {
    if (gebaut[k]) return; gebaut[k] = true;
    const n = 4096, d = new Float32Array(n * 6);
    for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) d[r * n + i] = HOEHE[k](spanne[0] + (i + .5) / n / spanne[1], r);
    gl.bindTexture(gl.TEXTURE_2D, grate[k]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, n, 6, 0, gl.RED, gl.FLOAT, d);
  }
  function name() {
    const c = document.createElement("canvas"), w = c.width = Math.min(2560, Math.round(B * 1.25)), einheit = w * Hh / B, h = c.height = Math.round(einheit * .75), g = c.getContext("2d");
    if (logo) { const br = Math.min(einheit * .36, w * .5); logoMalen(g, (w - br) / 2, einheit * .53 - br * .71, br, NAMEN[art]); }
    else {
      const schrift = (gr) => { g.font = `700 ${gr}px Jost, Futura, sans-serif`; if ("letterSpacing" in g) g.letterSpacing = -gr * .02 + "px"; return g.measureText(WORT); };
      const gr = Math.min(einheit * .335, w * .8 / schrift(100).width * 100), m = schrift(gr);
      g.fillStyle = "#fff"; g.fillText(WORT, (w - m.actualBoundingBoxRight + m.actualBoundingBoxLeft) / 2, einheit * .535 - gr * .1);
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.bindTexture(gl.TEXTURE_2D, wort); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  }
  function groesse() {
    const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, grob ? 1.5 : 1.75, Math.sqrt(2.4e6 / (r.width * r.height))) * guete, b = Math.round(r.width * d), h = Math.round(r.height * d);
    if (b === B && h === Hh) return;
    B = canvas.width = b; Hh = canvas.height = h;
    const a = r.width / r.height;
    if (a !== form) { form = a; x0 = 1.06 - a * .6; spanne = [x0 - .1, 1 / (a + .8)]; gebaut = []; } // nur die Schärfe geändert: Kämme bleiben gültig
    for (const f of flaechen) { gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, B, Hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, f.tex, 0); }
    gl.viewport(0, 0, B, Hh); name();
  }
  function male(k, ziel, ab) {
    grat(k); gl.useProgram(land.p); gl.bindFramebuffer(gl.FRAMEBUFFER, ziel.fb);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grate[k]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, wort); gl.activeTexture(gl.TEXTURE0);
    const u = land.u; gl.uniform1i(u.grat, 0); gl.uniform1i(u.wort, 1); gl.uniform1i(u.art, k); gl.uniform1i(u.logo, logo ? 1 : 0); gl.uniform2f(u.G, B, Hh); gl.uniform2f(u.gr, ...spanne);
    gl.uniform1f(u.x0, x0); gl.uniform1f(u.t, zeit); gl.uniform1f(u.px, px); gl.uniform1f(u.ab, ab); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  // Sichtbar ist die Landschaft nur ganz oben und ganz unten
  // Die Lagen werden nur gemessen, wenn sich das Layout ändert. Beim Scrollen reicht dann scrollY.
  const eStart = document.getElementById("start"), eLinks = document.getElementById("links"), tafel = document.querySelector("#links .panel"); // die Tafel schiebt das Logo beim Scrollen nach oben
  let yStart = 0, yLinks = Infinity, yTafel = Infinity, hoehe = innerHeight;
  function vermessen() {
    const y = (e) => e.getBoundingClientRect().top + scrollY;
    hoehe = innerHeight; yStart = eStart.getBoundingClientRect().bottom + scrollY; if (eLinks) { yLinks = y(eLinks); yTafel = y(tafel); }
  }
  const verdeckt = () => scrollY >= yStart && scrollY + hoehe <= yLinks;
  // Bildrate ohne Zeichnen, als Vergleich: Ist der Browser selbst gedrosselt, hilft weniger Auflösung nicht
  let takt = 1 / 60, vor = 0; const proben = [];
  const grob = matchMedia("(pointer: coarse)").matches;
  let sy = scrollY; // folgt scrollY ganz leicht verzögert, damit Mausrad-Stufen nicht zu sehen sind
  function bild(jetzt) {
    if (laeuft) requestAnimationFrame(bild);
    const schritt = (jetzt - vor) / 1000; vor = jetzt;
    if (verdeckt()) {
      letzte = jetzt; sy = scrollY;
      if (schritt > .004 && schritt < .1) { proben.push(schritt); if (proben.length > 30) { takt = proben.sort((a, b) => a - b)[15]; proben.length = 0; } }
      return;
    }
    if (laeuft && jetzt - letzte < 8.6) return; // über 100 Hz reicht jedes zweite Bild
    if (kleiner) { kleiner = false; groesse(); }
    const l = scrollY + hoehe > yLinks && scrollY >= yStart; if (l !== logo) { logo = l; name(); }
    const dt = Math.min(.1, (jetzt - letzte) / 1000 || 0); letzte = jetzt;
    if (!ruhig) { zeit += dt; px += (maus * .05 - px) * Math.min(1, dt * 3); }
    sy = ruhig || Math.abs(scrollY - sy) > hoehe ? scrollY : sy + (scrollY - sy) * (1 - Math.exp(-dt * 16));
    misch = ruhig ? 1 : Math.min(1, misch + dt / 1.1);
    // Name steigt beim Laden auf und versinkt beim Scrollen wieder hinter den Bergen
    const e = ruhig ? 1 : Math.min(1, (jetzt - anfang) / 1700), ab = logo ? Math.min(0, (yTafel - sy) / hoehe - .575) + .5 * (1 - Math.min(1, Math.max(0, 1 - (yLinks - sy) / hoehe) * 1.5)) ** 2 : .42 * (1 - e) ** 4 + Math.max(0, sy / hoehe) * .62;
    male(art, flaechen[0], ab); if (misch < 1) male(alt, flaechen[1], ab);
    gl.useProgram(wasser.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, flaechen[0].tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, flaechen[1].tex); gl.activeTexture(gl.TEXTURE0);
    const u = wasser.u; gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1i(u.art, art); gl.uniform1i(u.alt, alt); gl.uniform1f(u.misch, misch); gl.uniform3fv(u["ringe[0]"], ringe); gl.uniform2f(u.G, B, Hh); gl.uniform1f(u.x0, x0); gl.uniform1f(u.t, zeit);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Auf langsamen Geräten die Auflösung senken
    langsam = dt > Math.max(.024, takt * 1.5) ? langsam + 1 : Math.max(0, langsam - 1);
    if (langsam > 40 && guete > .6) { guete *= .8; langsam = 0; kleiner = true; } // greift vor dem nächsten Bild, sonst blitzt die Fläche leer auf
  }
  const einzeln = () => { if (!laeuft) bild(performance.now()); };
  function lauf(an) { if (ruhig) return einzeln(); if (an && !laeuft) { laeuft = true; letzte = vor = performance.now(); requestAnimationFrame(bild); } else if (!an) laeuft = false; }

  return {
    NAMEN, jetzt,
    // Mitte des Stücks, in dem die Landschaft verdeckt ist
    grenze: () => (yStart + yLinks - hoehe) / 2,
    async start(k) {
      art = alt = k;
      try { await Promise.race([document.fonts.load("700 100px Jost"), new Promise((r) => setTimeout(r, 2500))]); } catch {}
      vermessen(); groesse(); new ResizeObserver(() => { vermessen(); einzeln(); }).observe(document.body); anfang = performance.now(); bild(anfang); document.documentElement.classList.add("live"); lauf(true);
      addEventListener("resize", () => { vermessen(); groesse(); einzeln(); });
      // Die übrigen Landschaften in ruhigen Momenten vorbereiten, damit der Wechsel nicht hakt
      const ruhe = window.requestIdleCallback || ((f) => setTimeout(f, 300)), rest = [1, 3, 2].map((n) => (k + n) % 4);
      const vorab = () => { if (rest.length) { grat(rest.shift()); ruhe(vorab); } }; setTimeout(() => ruhe(vorab), 1800);
      if (ruhig) addEventListener("scroll", einzeln, { passive: true });
      if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", (e) => { maus = e.clientX / innerWidth * 2 - 1; }, { passive: true });
      // Klick ins Wasser zieht Kreise
      if (!ruhig) addEventListener("pointerdown", (e) => {
        if (e.target.closest("a,button,.panel,video") || verdeckt() || !e.target.closest("#start,#links")) return;
        const r = canvas.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; if (y < .67) return;
        ringe.set([(e.clientX - r.left) / r.height + x0, y, zeit], ringNr++ % 4 * 3);
      });
      document.addEventListener("visibilitychange", () => lauf(!document.hidden));
      canvas.addEventListener("webglcontextlost", () => { laeuft = false; document.documentElement.classList.remove("live"); });
    },
    zeige(k, sofort) { if (k === art) return; alt = art; art = k; misch = sofort ? 1 : 0; if (B) { if (logo) name(); einzeln(); } },
  };
})();

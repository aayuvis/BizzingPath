"use client";
/**
 * The moving picture behind a film. Every still has a depth map and a cut-out of its people (tools/watch/depth.py),
 * so the camera can travel into it, or its people can stand in another world. All of it is a function of the film's
 * clock: scrubbing, speed and the clip maker (tools/watch/clip.cjs) get the same frame for the same second.
 */
import { useEffect, useRef } from "react";
import type { Beat } from "./Film";

/** What a shot looks like, and how the camera moves: "look move tone". */
const LOOKS = ["deep", "paint", "collage", "night", "sky", "print", "map", "steam"] as const;
const MOVES: Record<string, (p: number) => [number, number, number, number]> = {
  // x, y: how far the camera slides; zoom; how much of the way it goes to the face
  push: (p) => [0.012 * p, 0, 1.02 + 0.16 * p, 0.55 * p],
  pull: (p) => [-0.01 * p, 0, 1.24 - 0.18 * p, 0.6 * (1 - p)],
  left: (p) => [0.05 - 0.1 * p, 0, 1.1, 0.2],
  right: (p) => [-0.05 + 0.1 * p, 0, 1.1, 0.2],
  rise: (p) => [0, 0.045 - 0.09 * p, 1.12, 0.15],
  close: (p) => [-0.014 + 0.028 * p, 0, 1.62 + 0.1 * p, 1],
};
export interface Shot { s: number; e: number; pic: string; look: number; move: string; tone: number; say: boolean }

export function shotsOf(beats: Beat[], dur: number): Shot[] {
  const out: Shot[] = [];
  for (const b of beats) {
    const last = out.at(-1);
    const [look, move, tone] = (b.c ?? "").split(" ");
    if (last && !b.c && last.pic === b.i) continue;
    if (last) last.e = b.s - 0.45;
    out.push({ s: out.length ? b.s - 0.45 : 0, e: dur, pic: b.i ?? last!.pic, look: Math.max(0, LOOKS.indexOf(look as never)), move: move ?? "push", tone: Number(tone ?? 0), say: b.g?.k === "say" });
  }
  return out;
}

const VERT = `#version 300 es
in vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; in vec2 v; out vec4 o;
uniform vec2 res; uniform float t,dim,k; uniform sampler2D iA,mA,iB,mB,world;
uniform ivec2 look; uniform vec4 camA,camB,boxA,boxB; uniform vec2 headA,headB; uniform vec3 ageA,ageB; // age, tone, strip
const vec3 LIME=vec3(.831,1.,.247), NIGHT=vec3(.02,.024,.03);
const float IA=1080./1341.;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*ns(p); p=p*2.03+7.1; a*=.5; } return s; }
float lum(vec3 c){ return dot(c,vec3(.3,.59,.11)); }
float dep(sampler2D m,vec2 u){ u=clamp(u,.004,.996); return texture(m,vec2(u.x,u.y*.5)).r; }
float who(sampler2D m,vec2 u){ if(u.x<.002||u.x>.998||u.y<.002||u.y>.998) return 0.; return texture(m,vec2(u.x,.5+clamp(u.y,.004,.996)*.5)).r; }
// where a point of the screen falls in the picture: fill the screen, then move the camera
vec2 place(vec2 p,vec4 cam,vec2 head){
  float ca=res.x/res.y; vec2 span=ca<IA?vec2(ca/IA,1.):vec2(1.,IA/ca);
  vec2 c=ca<IA?vec2(.5,.5):vec2(.5,span.y*.5+(1.-span.y)*.14);
  vec2 goal=vec2(head.x,ca<IA?head.y+.17:head.y+.05);
  span/=cam.z; c=mix(c,goal,cam.w); c=clamp(c,span*.5+vec2(.03,.012),1.-span*.5-vec2(.03,.012));
  return c+(p-.5)*span; }
vec3 deep(sampler2D im,sampler2D mp,vec2 p,vec4 cam,vec2 head,float age,out float d){
  vec2 u0=place(p,cam,head),u=u0; float f=dep(mp,head+vec2(0,.03));
  for(int i=0;i<7;i++){ d=dep(mp,u); u=u0-cam.xy*(d-f)*1.5; }
  d=dep(mp,u); float off=abs(d-f), soft=mix(3.2,1.4,smoothstep(0.,2.4,age));  // the focus settles on the face
  return textureLod(im,u,clamp((off-.16)*soft*2.2,0.,3.4)).rgb; }
// people, taken out of their picture and stood in the middle of the screen
vec2 stand(vec2 p,vec4 box,float foot,float lift,float turn,float grow){
  float ca=res.x/res.y; vec2 bs=vec2((box.z-box.x)*IA,box.w-box.y);
  float s=min((ca<1.?.98:.6)*ca/bs.x,(foot-.13)/bs.y)*grow; s=min(s,2.6);
  vec2 q=vec2((p.x-.5)*ca,p.y-foot-lift); q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*q; q/=s;
  return vec2((box.x+box.z)*.5+q.x/IA,box.w+q.y); }
vec3 lights(vec2 p,float z,float drift){ // a street at night, out of focus, going by
  float ca=res.x/res.y; vec3 c=mix(vec3(.015,.03,.07),vec3(.09,.05,.10),p.y); vec2 q=vec2(p.x*ca,p.y);
  for(int l=0;l<4;l++){ float fl=float(l),sc=2.6+fl*1.5; vec2 g=q*sc+vec2(t*drift*(.5-.1*fl)+fl*13.7,fl*3.3+z*.2); vec2 i=floor(g),f=fract(g)-.5;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 n=vec2(x,y); float r=h1(i+n+fl*17.); if(r<.55) continue; vec2 o2=n+vec2(h1(i+n+3.1),h1(i+n+8.7))*.7-.35;
      float R=.2+.2*h1(i+n+5.); float dd=length(f-o2); float a=smoothstep(R,R-.05,dd)*(.55+.45*smoothstep(R-.13,R,dd));
      vec3 hue=r>.9?vec3(1.,.22,.16):r>.78?vec3(.35,.62,1.):r>.62?vec3(1.,.72,.36):vec3(.86,1.,.5);
      a*=.72+.28*sin(t*(1.+r*2.)+r*40.); c+=hue*a*(.30-.045*fl)*smoothstep(1.,.25,p.y); } }
  return c; }
vec3 rain(vec3 c,vec2 p,float amt){ float ca=res.x/res.y; for(int l=0;l<3;l++){ float fl=float(l); vec2 g=vec2((p.x*ca+p.y*.13)*(26.+fl*16.),p.y*(2.2-.4*fl)-t*(2.3+fl*.5)); vec2 i=floor(g); float r=h1(i+fl*9.); float x=abs(fract(g.x)-.5); c+=vec3(.62,.72,.85)*amt*step(.72,r)*smoothstep(.09,.0,x)*smoothstep(0.,.5,fract(g.y))*smoothstep(1.,.8,fract(g.y))*(.42-.1*fl); } return c; }
vec3 tones(float n){ return n<.5?vec3(.925,.905,.86):n<1.5?LIME:n<2.5?vec3(1.,.45,.32):n<3.5?vec3(.45,.74,1.):vec3(1.,.8,.28); }
float torn(float x,float s){ return (ns(vec2(x*7.,s))-.5)*.035+(ns(vec2(x*42.,s+4.))-.5)*.010; }
float dots(vec2 px,float size,float ang){ px=mat2(cos(ang),-sin(ang),sin(ang),cos(ang))*px/size; return length(fract(px)-.5); }
vec3 scene(int L,sampler2D im,sampler2D mp,vec2 p,vec4 cam,vec4 box,vec2 head,vec3 ag){
  float age=ag.x,tone=ag.y,strip=ag.z,ca=res.x/res.y,d; vec2 px=p*vec2(ca,1.); vec3 c;
  if(L==2){ // collage: paper, scissors, twelve pictures a second
    float st=floor(age*9.),j=h1(vec2(st,tone)); vec3 pa=tones(tone);
    c=pa*(.94+.09*fbm(px*9.+tone)+.05*(ns(px*320.)-.5));
    vec3 ink=tone<.5?vec3(.12,.13,.15):mix(pa,vec3(0),.78);
    float a=floor(t*3.)*.012; vec2 s=px-vec2(ca*.5,.32); s=mat2(cos(a),-sin(a),sin(a),cos(a))*s; // sun rays, turning in steps
    float ray=step(.5,fract(atan(s.y,s.x)*2.8648)); c=mix(c,mix(pa,vec3(1),.42),ray*.55);
    vec2 q=px-vec2(ca*(.5+.03*sin(st*.4)),.33); float disc=step(length(q)+torn(atan(q.y,q.x),2.)*.7,.235*min(1.,.4+age*2.4)); c=mix(c,tone>.5&&tone<1.5?vec3(.96):LIME,disc);
    c=mix(c,ink,disc*step(dots(px,.0135,.4),.30*smoothstep(.12,.45,p.y)));
    float in1=1.-exp(-age*6.5); vec2 u=stand(p,box,strip+.055,(1.-in1)*.42+.004*(j-.5),.035*(tone>1.5?-1.:1.)+.012*(j-.5),1.+.012*age);
    float m=who(mp,u),edge=0.,sh=0.; vec2 e=.0115*vec2(1./IA,1.)*(box.z-box.x>.6?1.4:.8);
    for(int i=0;i<16;i++){ float w=6.2832*float(i)/16.; vec2 dv=vec2(cos(w),sin(w))*e; edge=max(edge,who(mp,u+dv)); sh=max(sh,who(mp,u+dv-vec2(.022,.018))); }
    c*=1.-.42*smoothstep(.3,.7,sh); c=mix(c,vec3(.985),smoothstep(.35,.6,edge));
    vec3 ph=textureLod(im,u,0.).rgb; ph=pow(ph*1.22,vec3(.86)); ph=mix(vec3(lum(ph)),ph,1.18); ph*=1.-.16*step(dots(px,.0075,.7),.62-lum(ph)); c=mix(c,ph,smoothstep(.35,.65,m));
    float y=p.y-strip-torn(px.x,floor(age*3.)*0.+tone); c=mix(c,vec3(.95),smoothstep(-.001,.001,y)); c=mix(c,NIGHT+.03*ns(px*190.),smoothstep(.0085,.0105,y+torn(px.x*1.7,9.)*.35));
    return c; }
  if(L==3||L==4){ // their people in another place: a street going by, or a morning sky
    float in1=1.-exp(-age*1.6); vec2 u=stand(p+vec2(cam.x*.9,0.),box,strip+.075,.02*(1.-in1),0.,.97+.055*in1+.004*age);
    if(L==3) c=rain(lights(p+vec2(cam.x*2.,0),age,.22),p,.55);
    else { vec2 q=vec2(px.x*1.5+t*.028,p.y*2.6); float cl=fbm(q+fbm(q*1.3+t*.02)); vec3 up=mix(vec3(.10,.25,.47),vec3(.98,.63,.40),smoothstep(-.05,.62,p.y)); up=mix(up,vec3(1.,.86,.66),smoothstep(.36,.64,p.y)*.6);
      c=mix(up,mix(vec3(1.,.80,.64),vec3(1.),1.-p.y),smoothstep(.46,.78,cl)*.9); vec2 pl=vec2(-.1+age*.05,.30-age*.013); vec2 r=vec2(p.x-pl.x,(p.y-pl.y-(p.x-pl.x)*-.26)); // a plane and its trail
      c=mix(c,vec3(1),smoothstep(.0032,.0,abs(r.y))*step(r.x,0.)*smoothstep(-.4,0.,r.x)*.9); c=mix(c,vec3(1),smoothstep(.006,.003,length(vec2(r.x*ca,r.y)))); }
    float m=smoothstep(.42,.72,who(mp,u)); vec3 ph=textureLod(im,u,0.).rgb; float rim=m-smoothstep(.42,.72,min(who(mp,u+vec2(.012,-.004)),who(mp,u-vec2(.012,.004))));
    ph=L==4?pow(ph,vec3(.74))*vec3(1.12,1.02,.94)+rim*vec3(1.,.7,.42)*.4:pow(ph,vec3(.88))*vec3(.98,.98,1.05)+rim*vec3(1.,.62,.3)*.35*(.7+.3*sin(t*2.1));
    c=mix(c,ph,m); if(L==3) c=rain(c,p*1.0+vec2(.3,.2),.22);
    return mix(c,NIGHT,smoothstep(strip-.10,strip+.06,p.y)); }
  if(L==6){ // the world in dots; the camera follows the flight
    float e=smoothstep(0.,1.,clamp(age/6.5,0.,1.)); vec2 A=vec2(77.,28.),B=vec2(-74.,41.); vec2 M=mix(A,B,e); float z=mix(mix(58.,96.,sin(e*3.1416)),62.,e*.4); // degrees across
    vec2 ll=vec2(M.x+(p.x-.5)*z*max(ca,.56)*1.6,M.y+(.36-p.y)*z*1.6); float g=z/46.; vec2 ce=(floor(ll/g)+.5)*g;
    float land=texture(world,vec2(fract((ce.x+180.)/360.),(90.-ce.y)/180.)).r; float dd=length(ll-ce)/g;
    c=mix(vec3(.02,.05,.085),vec3(.03,.10,.15),fbm(ll*.06+t*.02)); c+=vec3(.32,.42,.50)*step(.5,land)*smoothstep(.40,.30,dd)*(.75+.35*ns(ce*.3+t*.4));
    float bx=clamp((ll.x-A.x)/(B.x-A.x),0.,1.); float arc=mix(A.y,B.y,bx)+sin(bx*3.1416)*24.; float w=z*.0042;
    float sl=(B.y-A.y)/(B.x-A.x)+cos(bx*3.1416)*3.1416*24./(B.x-A.x); float near=abs(ll.y-arc)/sqrt(1.+sl*sl);
    float fly=step(bx,e)*step(ll.x,A.x)*step(B.x,ll.x); c=mix(c,LIME,smoothstep(w,w*.5,near)*fly); c+=LIME*.30*exp(-near/(w*4.))*fly;
    c=mix(c,c+.16,smoothstep(w*.6,0.,near)*(1.-fly)*step(.5,fract(ll.x*.35))*step(ll.x,A.x)*step(B.x,ll.x));
    vec2 P=vec2(M.x,mix(A.y,B.y,e)+sin(e*3.1416)*24.); float pd=length(ll-P); c=mix(c,vec3(1),smoothstep(w*2.6,w*2.2,pd)); c+=LIME*.5*smoothstep(w*1.6,0.,abs(pd-w*(3.+9.*fract(t*.7))))*(1.-fract(t*.7));
    c=mix(c,vec3(1),smoothstep(w*2.,w*1.6,length(ll-A)));
    return mix(c,NIGHT,smoothstep(.56,.86,p.y)*.9); }
  if(L==5){ // print: two inks, dots; the people in black, the room in colour
    vec2 u=place(p,cam,head); c=deep(im,mp,p,cam,head,9.,d); float g=smoothstep(.02,.62,pow(lum(c),.72)); float m=smoothstep(.35,.65,who(mp,u)); vec3 pa=vec3(.94,.93,.89),in2=tones(tone);
    vec2 slip=vec2(.004*sin(floor(t*4.)*2.1),.003*cos(floor(t*4.)*1.7)); vec3 bg=deep(im,mp,p+slip,cam,head,9.,d); float gb=smoothstep(.02,.70,pow(lum(bg),.75));
    float aa=.05; float a1=smoothstep(-aa,aa,(1.-g)*.80-dots(px,.0085,.52)),a2=smoothstep(-aa,aa,(1.-gb)*.86-dots(px+slip,.0150,1.2));
    vec3 room=mix(in2,mix(in2,vec3(0),.86),a2); vec3 man=mix(pa,vec3(.05),a1); c=mix(room,man,m); c*=.95+.07*ns(px*260.);
    return mix(c,NIGHT,smoothstep(.50,.72,p.y)); }
  if(L==1){ // a painting that is awake: sky drifting, grass moving, light coming and going
    vec2 q=p; float f0=dep(mp,place(p,cam,head)); float far=smoothstep(.34,.10,f0); float ph=fract(t*.045),pg=fract(ph+.5); vec2 fl=vec2(.075,.004)*far;
    q.x+=(1.-far)*smoothstep(.3,1.,f0)*.0028*sin(p.y*38.+p.x*22.+t*1.7)*smoothstep(.4,.8,p.y);
    vec3 a=deep(im,mp,q-fl*(ph-.5),cam,head,age,d); vec3 b=deep(im,mp,q-fl*(pg-.5),cam,head,age,d); c=mix(a,b,abs(ph*2.-1.));
    float fog=fbm(vec2(px.x*2.2-t*.05,p.y*5.+t*.01)); c=mix(c,vec3(1.,.83,.58),smoothstep(.45,.85,fog)*smoothstep(.62,.25,d)*smoothstep(.02,.3,d)*.42);
    vec2 s=p-vec2(.42,.12); float r=ns(vec2(atan(s.x,s.y)*7.+t*.05,t*.07)); c+=vec3(1.,.74,.36)*pow(r,3.)*smoothstep(.75,.0,length(s))*.42; c*=.97+.05*sin(t*1.1)+.03*sin(t*2.7);
    return c; }
  c=deep(im,mp,p,cam,head,age,d);
  if(L==7){ vec2 q=vec2(px.x*3.1+.25*sin(p.y*7.+t*.5),p.y*2.7+t*.23); float s=fbm(q+fbm(q*1.6+t*.07)*.9); c+=vec3(1.,.88,.74)*smoothstep(.44,.86,s)*smoothstep(.72,.30,p.y)*smoothstep(-.05,.16,p.y)*.55; c*=1.+.05*sin(t*7.)*ns(vec2(t*3.,1.)); }
  else { float sw=p.x+p.y*.35-fract(t*.05)*2.6+.6; c+=c*vec3(1.,.86,.62)*exp(-sw*sw*14.)*.45; } // light crossing the room
  vec2 du=px*7.+vec2(t*.05,-t*.09); vec2 di=floor(du); float r=h1(di); vec2 dp=fract(du)-.5-vec2(sin(t*.5+r*30.),cos(t*.4+r*20.))*.3; c+=vec3(1.,.9,.75)*step(.72,r)*smoothstep(.05*r,.0,length(dp))*.34*smoothstep(.75,.3,p.y); // dust in it
  return c; }
void main(){
  vec3 c=scene(look.x,iA,mA,v,camA,boxA,headA,ageA);
  if(k<1.){ vec3 b=scene(look.y,iB,mB,v,camB,boxB,headB,ageB); float ca=res.x/res.y,w; vec2 px=v*vec2(ca,1.);
    if(look.x==2) w=step(v.x+torn(v.y*1.3,k*0.+3.)*1.6,k*1.12-.05);
    else if(look.x==5) w=step(dots(px,.045,.5),k*1.05-.12*v.y);
    else if(look.x==6||look.x==4) w=smoothstep(-.12,.12,k*1.3-.15-(1.-v.y));
    else w=smoothstep(0.,.35,k*1.35-dep(mB,place(v,camB,headB)));
    c=mix(b,c,clamp(w,0.,1.)); }
  c=mix(c,c*.16+NIGHT,dim); c+=(h1(v*res+fract(t)*91.)-.5)*.028; o=vec4(c,1.); }`;

type Pic = { im: WebGLTexture; mp: WebGLTexture };
/** `heads`: the first head, then the box round everyone, for each picture. */
export type Heads = Record<string, number[]>;

export function Stage({ shots, t, dim, img, map, world, heads, onFail }: { shots: Shot[]; t: number; dim: boolean; img: (k: string) => string; map: (k: string) => string; world: string; heads: Heads; onFail: () => void }) {
  const el = useRef<HTMLCanvasElement>(null);
  const draw = useRef<((t: number, dim: boolean) => void) | null>(null);
  useEffect(() => {
    const c = el.current!, gl = c.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return onFail();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pr = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return onFail(); }
      gl.attachShader(pr, s);
    }
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(pr)); return onFail(); }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(pr, "a"));
    gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(pr, n);
    const U = Object.fromEntries(["res", "t", "dim", "k", "look", "camA", "camB", "boxA", "boxB", "headA", "headB", "ageA", "ageB"].map((n) => [n, at(n)]));
    ["iA", "mA", "iB", "mB", "world"].forEach((n, i) => gl.uniform1i(at(n), i));

    let gone = false, shade = 0, was = -1, lean = 1, beat = 0, slow: number[] = [], last: [number, boolean] = [0, false];
    const tex = (src: string, repeat = false) => new Promise<WebGLTexture>((ok, no) => {
      const x = new Image();
      x.onload = () => {
        if (gone) return;
        const id = gl.createTexture()!;
        gl.activeTexture(gl.TEXTURE7);
        gl.bindTexture(gl.TEXTURE_2D, id);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        ok(id);
      };
      x.onerror = no;
      x.src = src;
    });
    const pics: Record<string, Pic> = {};
    let globe: WebGLTexture | null = null;
    const keys = [...new Set(shots.map((s) => s.pic))];
    const all = [
      ...keys.map(async (k) => { const [im, mp] = await Promise.all([tex(img(k)), tex(map(k))]); pics[k] = { im, mp }; paint(...last); }),
      ...(shots.some((s) => s.look === 6) ? [tex(world, true).then((x) => { globe = x; })] : []),
    ];
    Promise.all(all).then(() => { c.dataset.ready = "1"; paint(...last); }).catch(() => { if (!gone) onFail(); });

    const size = () => {
      const s = lean * Math.min(devicePixelRatio || 1, 1.75, 1500 / Math.max(innerWidth, innerHeight));
      c.width = Math.round(c.clientWidth * s);
      c.height = Math.round(c.clientHeight * s);
      gl.viewport(0, 0, c.width, c.height);
      paint(...last);
    };
    // An older phone: two seconds of film at under 20 pictures a second, and the picture gets smaller; still slow at the
    // smallest, and the film goes on with its still pictures. (Not in a driven browser: the clip maker is slow on purpose.)
    const pace = (step: number) => {
      const t = performance.now(), took = t - beat;
      beat = t;
      if (navigator.webdriver || document.hidden || step <= 0 || step > 1 || took > 1000) return;
      slow.push(took);
      if (slow.reduce((a, b) => a + b) < 2000) return;
      const mid = slow.sort((a, b) => a - b)[slow.length >> 1];
      slow = [];
      if (mid < 50) return;
      if (lean < 0.4) return onFail();
      lean *= 0.6;
      size();
    };
    const paint = (now: number, dark: boolean) => {
      const step = Math.abs(now - was); // the shade follows the film's clock, so a clip gets the same fade
      last = [now, dark];
      if (step > 1 || was < 0) shade = dark ? 1 : 0;
      else shade += ((dark ? 1 : 0) - shade) * Math.min(1, step * 3.2);
      was = now;
      let i = shots.length - 1;
      while (i > 0 && shots[i].s > now) i--;
      const A = shots[i], B = shots[Math.max(0, i - 1)];
      if (!pics[A.pic] || !pics[B.pic]) return;
      const bind = (u: number, x: WebGLTexture | null) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); };
      bind(0, pics[A.pic].im); bind(1, pics[A.pic].mp); bind(2, pics[B.pic].im); bind(3, pics[B.pic].mp); bind(4, globe);
      const put = (n: "A" | "B", s: Shot) => {
        const h = heads[s.pic] ?? [0.5, 0.35, 0.2, 0.1, 0.8, 0.6], p = still ? 0.5 : Math.min(1.08, Math.max(0, (now - s.s) / Math.max(5, s.e - s.s)));
        const [x, y, z, w] = MOVES[s.move](p);
        gl.uniform4f(U[`cam${n}`], x, y, z, w);
        gl.uniform2f(U[`head${n}`], h[0], h[1]);
        gl.uniform4f(U[`box${n}`], h[2], h[3], h[4], h[5]);
        gl.uniform3f(U[`age${n}`], still ? 4 : now - s.s, s.tone, s.say ? 0.53 : 0.59);
      };
      put("A", A); put("B", B);
      gl.uniform2f(U.res, c.width, c.height);
      gl.uniform1f(U.t, still ? 4 : now);
      gl.uniform1f(U.dim, shade);
      gl.uniform1f(U.k, i === 0 || still ? 1 : Math.min(1, (now - A.s) / 1.1));
      gl.uniform2i(U.look, A.look, B.look);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const lost = () => onFail(); // the phone took the graphics back
    c.addEventListener("webglcontextlost", lost);
    draw.current = (now, dark) => { const step = now - was; paint(now, dark); pace(step); };
    size();
    addEventListener("resize", size);
    return () => { gone = true; c.removeEventListener("webglcontextlost", lost); draw.current = null; removeEventListener("resize", size); for (const p of Object.values(pics)) { gl.deleteTexture(p.im); gl.deleteTexture(p.mp); } if (globe) gl.deleteTexture(globe); gl.deleteProgram(pr); };
  }, [shots, img, map, world, heads, onFail]);
  useEffect(() => { draw.current?.(t, dim); }, [t, dim]);
  return <canvas ref={el} aria-hidden data-testid="stage" className="absolute inset-0 h-full w-full" />;
}

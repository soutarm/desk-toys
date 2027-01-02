// Puts the picture together: backdrop, liquid, toys and glass
in vec2 uv;out vec4 o;
// a: the particles, b: softened, c: very soft (how deep a point is). a.r liquid, a.g speed, a.b froth
uniform sampler2D a,b,c,vid,toy,beach;uniform float toys;uniform vec2 inset,size,px,g;uniform mat2 fitv;uniform float time,cam;
vec2 up,L;float reach;
// whatever stands behind the glass: the camera picture, or the painted beach
vec3 behind(vec2 p){
  p=clamp(p,0.,1.);
  return cam>.5?texture(vid,fitv*(p-.5)+.5).rgb:texture(beach,p).rgb;
}
float wave(vec2 w){return sin(w.x*1.7+time*.6+sin(w.y*1.3-time*.4)*1.6)+sin(w.y*2.1-time*.5+sin(w.x*1.1+time*.3)*1.8);}
void main(){
  vec2 q=clamp(uv,inset,1.-inset);
  vec3 fa=texture(a,q).rgb;float B=texture(b,q).r,C=texture(c,q).r;
  float raw=max(fa.r,.05);fa.r=mix(fa.r,B,.6);
  float gm=min(length(g),1.),st=smoothstep(.05,.4,gm);up=gm>.02?-g/length(g):vec2(0,1);
  up=normalize(mix(vec2(0,1),up,st)+1e-4);
  L=normalize(up+vec2(-up.y,up.x)*.35);
  vec2 cell=(uv-.5)*size;reach=.5*(abs(up.x)*size.x+abs(up.y)*size.y);
  float hgt=mix(.5,dot(cell,up)/reach*.5+.5,st);
  vec3 bg=behind(uv);
  bg=mix(bg,bg*dye(vec3(.62,.86,1.)),smoothstep(.0,.7,C)*.55);
  if(toys>.5){vec4 T=texture(toy,uv);bg=bg*(1.-T.a)+T.rgb;}

  vec2 s=1./size;
  vec2 gr=vec2(texture(b,clamp(q+vec2(s.x,0),inset,1.-inset)).r-texture(b,clamp(q-vec2(s.x,0),inset,1.-inset)).r,
               texture(b,clamp(q+vec2(0,s.y),inset,1.-inset)).r-texture(b,clamp(q-vec2(0,s.y),inset,1.-inset)).r);
  float gm2=length(gr);vec2 N=-gr/max(gm2,1e-4);
  float deep=smoothstep(.38,1.,C);

  // light bends through the liquid, more so at its curved edge and over ripples
  vec2 w=cell*.16+gr*3.;float ca=wave(w);
  vec2 rip=vec2(wave(w+vec2(.12,0))-ca,wave(w+vec2(0,.12))-ca);
  vec2 bend=(-gr*5.+rip*1.5)/size;
  vec2 rp=.5+(uv-.5)*.93+bend;
  vec3 seen=vec3(behind(rp+bend*.10).r,behind(rp).g,behind(rp-bend*.10).b);
  // red is swallowed first, blue passes: deeper liquid is a deeper blue
  float thick=mix(.45,1.,deep)*mix(1.45,.85,smoothstep(0.,.8,hgt))*mix(.80,1.,cam);
  vec3 pass=pow(dye(exp(-vec3(2.3,.62,.10))),vec3(thick));
  // the painted reef keeps some of its own strong colour, the pale backdrop takes the liquid's
  float vivid=max(seen.r,max(seen.g,seen.b))-min(seen.r,min(seen.g,seen.b))+max(seen.r-seen.b-.2,0.);
  pass=mix(pass,vec3(.88),.5*smoothstep(.38,.7,vivid)*(1.-cam));
  vec3 col=seen*pass+dye(vec3(.0,.10,.24))*thick*mix(1.,1.5,cam);
  float sp=fa.g/raw;
  col=mix(col,dye(vec3(.40,.82,1.)),clamp(sp,0.,1.)*.28*(1.-deep*.4));
  col+=dye(vec3(.16,.27,.30))*pow(clamp(ca*.25+.5,0.,1.),5.)*(1.-deep*.45);
  // toys sit near the front of the tank, so only a little liquid tints them
  float held=0.;
  if(toys>.5){vec4 T=texture(toy,uv+bend*.35);held=T.a;col=col*(1.-T.a)+(T.rgb*pow(dye(exp(-vec3(.30,.10,.0))),vec3(thick))+dye(vec3(0.,.03,.09))*thick*T.a);}
  // milky water where fine air is mixed in
  float milk=clamp(fa.b/raw,0.,1.);milk=milk*milk*(3.-2.*milk);
  col=mix(col,dye(vec3(.86,.96,1.)),milk*.72*(1.-held*.5));
  // curved edge catches the light
  float rim=smoothstep(.10,.30,gm2)*(1.-smoothstep(.62,.95,B)),lit=dot(N,L);
  col+=(1.-held*.85)*rim*(pow(max(lit,0.),3.)*vec3(.42,.48,.42)-max(-lit,0.)*vec3(.05,.12,.12));
  col=mix(col,dye(vec3(.02,.24,.66)),(1.-smoothstep(.28,.42,fa.r))*.5);

  float aa=max(fwidth(fa.r),.01);
  vec3 k=mix(bg,col,smoothstep(.28-aa,.28+aa,fa.r));

  // glass front
  vec2 P=(uv-.5)*px;float m=min(px.x,px.y);
  float band=dot(P/m,normalize(vec2(1,.55)))+.18;
  k+=.028*(smoothstep(.0,.01,band)-smoothstep(.13,.14,band)+smoothstep(.17,.18,band)-smoothstep(.20,.21,band));
  k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5)-.5)/255.;
  o=vec4(k,1);
}

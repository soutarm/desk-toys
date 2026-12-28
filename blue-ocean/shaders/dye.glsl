// Turns the hue of a colour that was chosen for blue water. tint is in turns: 0 leaves it blue.
uniform float tint;
vec3 dye(vec3 c){
  float M=max(c.r,max(c.g,c.b)),m=min(c.r,min(c.g,c.b)),d=M-m;if(d<1e-5||abs(tint)<1e-4)return c;
  float h=M==c.r?(c.g-c.b)/d:M==c.g?2.+(c.b-c.r)/d:4.+(c.r-c.g)/d;
  vec3 r=m+d*clamp(abs(mod(h+tint*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.),w=vec3(.3,.59,.11);return r*mix(1.,clamp(dot(c,w)/dot(r,w),.4,1.3),.45);
}

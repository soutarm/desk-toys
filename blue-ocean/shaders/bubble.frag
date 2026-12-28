in float a;
in float r;
out vec4 o;
uniform vec2 L;             // where the light comes from
void main() {
  vec2 q = (gl_PointCoord * 2. - 1.) * vec2(1, -1) * (r + 1.) / r;
  float d = length(q), aa = 1.4 / r;
  if (d > 1. + aa) discard;
  float edge = 1. - smoothstep(1. - aa, 1. + aa * .3, d), rim = smoothstep(.55, .98, d), li = dot(q, L);
  float spot = smoothstep(.34, .12, length(q - L * .5)), back = smoothstep(.3, .95, d) * smoothstep(.2, 1., -li);
  vec3 c = mix(dye(vec3(.55, .86, 1.)), vec3(1.), clamp(.5 + li * .5 + spot, 0., 1.));
  float al = (.13 + rim * (.30 + .35 * max(li, 0.)) + spot * .75 + back * .35) * edge * a;
  o = vec4(c * al, al);
}

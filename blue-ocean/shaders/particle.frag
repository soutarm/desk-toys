in vec2 s;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  float w = exp(-r * 4.5) * .135;
  o = vec4(w, w * s, 1);
}

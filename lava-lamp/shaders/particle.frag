// Dots add up to about a half inside a blob: red counts wax, green counts wax times warmth, blue wax times how far back it is
in vec2 is;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float r = dot(q, q);
  if (r > 1.) discard;
  float w = exp(-r * 4.5) * .0992;
  o = vec4(w, w * is, 1);
}

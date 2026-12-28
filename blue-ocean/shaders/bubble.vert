// p: x, y, radius, how solid
in vec4 p;
uniform vec2 size, px;
out float a;
out float r;
void main() {
  a = p.w;
  gl_Position = vec4((p.xy - 1.) / size * 2. - 1., 0, 1);
  r = max(p.z * px.y / size.y, 1.2);
  gl_PointSize = r * 2. + 2.;
}

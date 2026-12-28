// Each bit of liquid is a soft dot. p: x, y, speed, froth
in vec4 p;
uniform vec2 size;
uniform float ps;
out vec2 s;
void main() {
  s = p.zw;
  gl_Position = vec4((p.xy - 1.) / size * 2. - 1., 0, 1);
  gl_PointSize = ps;
}

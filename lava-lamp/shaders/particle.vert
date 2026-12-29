// Each bit of wax is a soft dot. p: x, y, warmth, how far back in the lamp
in vec4 p;
uniform vec2 size;
uniform float dot;
out vec2 is;
void main() {
  is = p.zw;
  gl_Position = vec4(p.xy / size * 2. - 1., 0, 1);
  gl_PointSize = dot;
}

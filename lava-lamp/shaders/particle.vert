// Each bit of wax is a soft dot. p: x, y, warmth
in vec3 p;
uniform vec2 size;
uniform float dot;
out float warmth;
void main() {
  warmth = p.z;
  gl_Position = vec4(p.xy / size * 2. - 1., 0, 1);
  gl_PointSize = dot;
}

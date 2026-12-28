// A toy is a strip of 24 slices, so fish can swim and the banner can flap
uniform vec4 at, uvr;       // at: x, y, cos, sin of the angle. uvr: part of the image to show
uniform vec3 half_;         // half width, half height, how far the middle sits above the origin
uniform vec2 size, wag;     // wag: strength, beat
uniform float flap;
out vec2 uv;
void main() {
  float c = float(gl_VertexID / 2) / 24., w = float(gl_VertexID & 1);
  vec2 l = vec2(c * 2. - 1., w * 2. - 1.);
  float tail = (1. - c) * (1. - c) * wag.x;
  uv = vec2(uvr.x + uvr.z * c, uvr.y + uvr.w * (1. - w));
  l.y += sin(wag.y - c * 2.4) * .07 * wag.x * (1.2 - c) + flap * sin(wag.y + c * 11.) * .22 * (1.05 - c);
  l.x += tail * (.17 + .17 * sin(wag.y));
  l *= half_.xy;
  l.y += half_.z;
  vec2 q = at.xy + vec2(l.x * at.z - l.y * at.w, l.x * at.w + l.y * at.z);
  gl_Position = vec4((q - 1.) / size * 2. - 1., 0, 1);
}

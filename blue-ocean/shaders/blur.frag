// One direction of a soft blur. d is the reach, inset keeps clear of the glass.
in vec2 uv;
out vec4 o;
uniform sampler2D t;
uniform vec2 d, inset;
void main() {
  vec4 a = vec4(0);
  float n = 0.;
  for (int i = -6; i <= 6; i++) {
    float x = float(i) / 3., w = exp(-x * x * .5);
    a += w * texture(t, clamp(uv + d * x, inset, 1. - inset));
    n += w;
  }
  o = a / n;
}

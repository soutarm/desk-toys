// One direction of a soft blur
in vec2 uv;
out vec4 o;
uniform sampler2D picture;
uniform vec2 reach;
void main() {
  vec4 a = vec4(0);
  float n = 0.;
  for (int i = -6; i <= 6; i++) {
    float x = float(i) / 3., w = exp(-x * x * .5);
    vec2 at = uv + reach * x;
    // there is no wax beyond the glass
    if (at.x > 0. && at.x < 1. && at.y > 0. && at.y < 1.) a += w * texture(picture, at);
    n += w;
  }
  o = a / n;
}

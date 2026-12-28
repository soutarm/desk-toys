in vec2 uv;
out vec4 o;
uniform sampler2D t;
void main() {
  o = texture(t, uv);
}

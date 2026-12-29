// A square round one rock
uniform vec4 place;                 // x, y, radius, height above the sand
uniform vec2 size, slide;           // the garden, and how far to move the square, both in units
out vec2 spot;                      // from the middle of the rock, in units
void main() {
  spot = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.) * place.z * 1.7;
  vec2 at = (place.xy + spot + slide) / size;
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0, 1);
}

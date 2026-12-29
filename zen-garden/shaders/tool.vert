// A tool, or its shadow, which leans further away the higher that part of the tool is held
uniform vec4 box;                   // the picture's edges in units: back, left, front, right
uniform vec4 pose;                  // x, y, angle, how much larger it looks
uniform vec2 size, slide, climb;    // garden, how far a shadow slides for each unit of height, height at the middle and how it climbs forward
out vec2 at; out float high;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1), p = mix(box.xy, box.zw, corner);
  float c = cos(pose.z), s = sin(pose.z);
  high = climb.x + climb.y * max(p.x, 0.);
  vec2 spot = (pose.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c) * pose.w + slide * (climb.x + climb.y * p.x)) / size;
  at = corner; gl_Position = vec4(spot.x * 2. - 1., 1. - spot.y * 2., 0, 1);
}

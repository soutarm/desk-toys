// Adds up the loose beads, so that those close together melt into one. Nothing of this is seen: wax.frag makes a surface of it.
in vec2 on; in vec3 colours; in float near, big;
layout(location = 0) out vec4 front;         // the colour, and how near its surface is. Both count for more the nearer they are, so that the nearest wins, and two that are alike run together
layout(location = 1) out vec4 much;          // how much of it there is, which gives the outline
void main() {
  float r = dot(on, on), m = max(0., 1. - r / 3.06); if (m <= 0.) discard; float w = m * m * exp(min(NEARER * (near + big * (1. - 1.1 * r) - MIDDLE), 9.5));
  front = vec4(colours * w, w); much = vec4(m * m * m);
}

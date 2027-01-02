// The first look at the loose beads: how near the nearest of them is, at each point
in vec2 on; in vec3 colours; in float near, big;
layout(location = 0) out vec4 front;
void main() { float r = dot(on, on), m = 1. - r / 3.06; if (m <= .02) discard; front = vec4(near + big * (1. - 1.1 * r) + 2. * log(m) / NEARER); }

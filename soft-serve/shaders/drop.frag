// Adds up the loose beads, so that those close together melt into one. Nothing of this is seen: melt.frag makes a surface of it.
// Each counts for more the nearer it is, so that the nearest wins, and two that are alike run together. It is measured from the nearest (see near.frag), because a phone rounds very small numbers to nothing, and then loses colours.
in vec2 on; in vec3 colours; in float near, big;
uniform sampler2D nearest;
layout(location = 0) out vec4 front;         // the colour, and how much it counts
layout(location = 1) out vec4 much;          // how much of it there is, which gives the outline
void main() {
  float r = dot(on, on), m = 1. - r / 3.06; if (m <= .02) discard; float w = min(1.05, exp(NEARER * (near + big * (1. - 1.1 * r) + 2. * log(m) / NEARER - texelFetch(nearest, ivec2(gl_FragCoord.xy), 0).r)));
  front = vec4(colours * w, w); much = vec4(m * m * m);
}

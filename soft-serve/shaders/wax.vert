// The whole window
in vec3 place; out vec2 on;
void main() { on = place.xy * .5 + .5; gl_Position = vec4(place.xy, 0, 1); }

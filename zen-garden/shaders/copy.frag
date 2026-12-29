// Puts the finished sand on the screen
in vec2 uv; out vec4 colour;
uniform sampler2D picture;
void main() { colour = vec4(texelFetch(picture, ivec2(gl_FragCoord.xy), 0).rgb, 1); }

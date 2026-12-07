
uniform sampler2D uCharacters;
uniform float uCharactersCount;
uniform vec2 uCellSize;



const vec2 SIZE = vec2(16.);

vec3 greyscale(vec3 color, float strength) {
    float g = dot(color, vec3(0.299, 0.587, 0.114));
    return mix(color, vec3(g), strength);
}

vec3 greyscale(vec3 color) {
    return greyscale(color, 1.0);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 cell = resolution / uCellSize;
    vec2 grid = 1.0 / cell;
    vec2 pixelizedUV = grid * (0.5 + floor(uv / grid));
    vec4 pixelized = texture2D(image, clamp(pixelizedUV, 0.0, 1.0));
    float greyscaled = pow(max(greyscale(pixelized.rgb).r,0.0),0.57);
    vec2 d = uCellSize / resolution;
    float contour = abs(l(pixelizedUV+vec2(d.x,0.))-l(pixelizedUV-vec2(d.x,0.)))+abs(l(pixelizedUV+vec2(0.,d.y))-l(pixelizedUV-vec2(0.,d.y)));
    greyscaled = clamp(greyscaled + contour*.22,0.,.999);
    float h = fract(sin(dot(mod(floor(uv/grid),251.),vec2(12.9898,78.233)))*43758.5453);
    greyscaled = clamp(greyscaled+(h-.5)*.045*smoothstep(.10,.35,greyscaled),0.,.999);



    float characterIndex = floor((uCharactersCount - 1.0) * greyscaled);
    vec2 characterPosition = vec2(mod(characterIndex, SIZE.x), floor(characterIndex / SIZE.y));
    vec2 offset = vec2(characterPosition.x, -characterPosition.y) / SIZE;
    vec2 charUV = mod(uv * (cell / SIZE), 1.0 / SIZE) - vec2(0., 1.0 / SIZE) + offset;
    vec4 asciiCharacter = texture2D(uCharacters, charUV);

    float ink = asciiCharacter.r*smoothstep(.13,.36,greyscaled);
    float tone = pow(max(l(uv),0.),.48);
    float shade = mix(greyscaled*.30+.006,min(1.,greyscaled*.85+.40),ink);
    outputColor = vec4(vec3(max(shade,tone*.60)),1.);
}

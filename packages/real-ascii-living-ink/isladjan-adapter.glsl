// Isladjan zero-ink transparency, adapted to a luminance-preserving in-pass composite.
if (widlundMode > 1.5) {
    asciiCharacter = vec4(vec3(asciiCharacter.r), 1.0);
    if(asciiCharacter.r == 0.0 && asciiCharacter.g == 0.0 && asciiCharacter.b == 0.0) {
          asciiCharacter = vec4(0.0, 0.0, 0.0, 0.0);
      }
    float originalTone = pow(max(l(uv),0.),.48);
    float visibleInk = asciiCharacter.r * asciiCharacter.a * smoothstep(.09,.32,greyscaled);
    float baseTone = originalTone * .58;
    float highlight = min(1.,greyscaled*.68+.32);
    outputColor = vec4(vec3(mix(baseTone,max(baseTone,highlight),visibleInk*.88)),1.);
    return;
}

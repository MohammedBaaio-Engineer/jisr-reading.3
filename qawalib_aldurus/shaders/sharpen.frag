#version 460 core
// معاينة الحدّة: مكافئ تقريبي لمرشّح unsharp في FFmpeg (على الإضاءة فقط).
#include <flutter/runtime_effect.glsl>

precision highp float;

uniform vec2 uSize;     // يضبطها Flutter تلقائياً
uniform float uAmount;
uniform float uStep;    // بكسل واحد من القالب مقاساً ببكسلات الشاشة
uniform sampler2D uTexture; // يضبطها Flutter تلقائياً

out vec4 fragColor;

const vec3 kLuma = vec3(0.2126, 0.7152, 0.0722);

float luma(vec2 uv) {
  return dot(texture(uTexture, clamp(uv, vec2(0.0), vec2(1.0))).rgb, kLuma);
}

void main() {
  vec2 uv = FlutterFragCoord().xy / uSize;
#ifdef IMPELLER_TARGET_OPENGLES
  uv.y = 1.0 - uv.y;
#endif
  vec4 c = texture(uTexture, uv);
  vec2 s = uStep / uSize;
  float sum = 0.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      sum += luma(uv + vec2(float(x), float(y)) * s);
    }
  }
  float detail = dot(c.rgb, kLuma) - sum / 25.0;
  vec3 rgb = clamp(c.rgb + vec3(detail * uAmount), vec3(0.0), vec3(c.a));
  fragColor = vec4(rgb, c.a);
}

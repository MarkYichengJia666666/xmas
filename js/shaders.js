/**
 * 车载 3K OLED 双联屏星环座舱 - WebGL2 着色器管线 (v2 电影级流光拖尾礼花 & 全息线框升级版)
 */

export const TREE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 a_posA;
layout(location = 1) in vec3 a_posB;
layout(location = 2) in vec3 a_posNebula;
layout(location = 3) in vec4 a_meta; // [role, size, phase, kind]

uniform mat4 u_proj;
uniform mat4 u_view;
uniform float u_time;
uniform float u_morph;
uniform float u_scatter;
uniform float u_intro;
uniform float u_spinAngle;
uniform float u_dpr;
uniform float u_viewportH;
uniform float u_audioPulse;
uniform float u_showRightExt;

// 四大场景专属物理修正权重 (0..1)
uniform float u_forestMode; // 北欧雪林：暴风雪斜吹 + 地形不旋转
uniform float u_cyberMode;  // 全息晶塔：粒子向上矩阵升腾 + 呼吸扫描波
uniform float u_heartMode;  // 双心奇境：立体爱心树冠真实心跳律动

uniform vec3 u_pal0;
uniform vec3 u_pal1;
uniform vec3 u_pal2;
uniform vec3 u_pal3;
uniform vec3 u_pal4;
uniform vec3 u_starColor;
uniform vec3 u_ringColor;

out vec3 v_color;
out float v_alpha;
out float v_sparkle;

vec3 getRoleColor(float role) {
  if (role < 0.5) return u_pal0;
  if (role < 1.5) return u_pal1;
  if (role < 2.5) return u_pal2;
  if (role < 3.5) return u_pal3;
  if (role < 4.5) return u_pal4;
  if (role < 5.5) return u_starColor;
  return u_ringColor;
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

void main() {
  float role = a_meta.x;
  float baseSize = a_meta.y;
  float phase = a_meta.z;
  float kind = a_meta.w;

  if (kind > 3.5 && u_showRightExt < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    v_alpha = 0.0;
    v_color = vec3(0.0);
    v_sparkle = 0.0;
    return;
  }

  float m = smoothstep(0.0, 1.0, u_morph);
  vec3 treePos = mix(a_posA, a_posB, m);

  // 双心奇境：巨型 3D 爱心树冠双拍心跳律动
  if (u_heartMode > 0.01 && kind < 1.5 && treePos.y > -0.15) {
    float beat = 1.0 + u_heartMode * (0.055 * pow(max(0.0, sin(u_time * 3.6)), 3.0) + 0.025 * sin(u_time * 7.2));
    vec3 hc = vec3(0.0, 1.02, 0.0);
    treePos = hc + (treePos - hc) * beat;
  }

  // 自转控制（雪林模式下三棵树和雪丘保持稳重微摆，不整体乱转）
  if (kind < 1.5 || (kind > 2.5 && kind < 3.5)) {
    float forestDamp = 1.0 - u_forestMode * 0.88;
    float spin = u_spinAngle * forestDamp * (kind > 2.5 ? -0.35 : 1.0);
    if (u_forestMode > 0.5) {
      spin = sin(u_time * 0.35) * 0.12; // 雪林微风轻拂
    }
    treePos.xz = rot2(spin) * treePos.xz;
  } else if (kind > 3.5) {
    treePos.y += sin(u_time * 0.9 + treePos.x * 0.8 + phase) * 0.06;
  }

  // 大气粒子物理：普通飘雪 vs 北欧斜吹暴风雪 vs 赛博向上升腾矩阵数字粒子！
  if (kind > 1.5 && kind < 2.5) {
    float speed = 0.34 + 0.26 * fract(phase * 1.37);
    float ySpan = 6.2;
    if (u_cyberMode > 0.5) {
      // 全息模式：向天际垂直升腾的量子数据流！
      treePos.y = mod(treePos.y + u_time * (speed * 1.5) + 2.5, ySpan) - 2.5;
      treePos.x += sin(u_time * 1.8 + phase) * 0.03;
    } else {
      // 飘雪 / 北欧斜风雪
      treePos.y = mod(treePos.y - u_time * speed * (1.0 + u_forestMode * 0.85) + 2.5, ySpan) - 2.5;
      float windX = u_forestMode * (u_time * 0.85);
      treePos.x = mod(treePos.x + windX + sin(u_time * 0.6 + phase * 2.0) * 0.24 + 5.5, 15.5) - 5.5;
      treePos.z += cos(u_time * 0.48 + phase * 1.7) * 0.18;
    }
  }

  // 星云散开涡旋
  vec3 nebPos = a_posNebula;
  nebPos.xz = rot2(u_spinAngle * 0.45) * nebPos.xz;
  float sc = smoothstep(0.0, 1.0, u_scatter);
  vec3 pos = mix(treePos, nebPos, (kind > 1.5 && kind < 2.5) ? sc * 0.3 : sc);

  // 开场螺旋生长
  float heightNorm = clamp((pos.y + 1.95) / 4.65, 0.0, 1.0);
  float reveal = smoothstep(heightNorm * 0.72, heightNorm * 0.72 + 0.28, u_intro);
  if (kind < 1.5 && u_intro < 0.999) {
    float swirl = (1.0 - reveal) * 3.4;
    pos.xz = rot2(swirl) * pos.xz * mix(0.08, 1.0, reveal);
    pos.y = mix(-1.85, pos.y, reveal);
  }

  float twinkle = 0.74 + 0.26 * sin(u_time * (2.3 + fract(phase) * 2.5) + phase * 3.0);
  // 全息晶塔垂直激光扫描高亮波
  float cyberScan = 1.0;
  if (u_cyberMode > 0.05 && kind < 1.5) {
    float scanY = mod(u_time * 1.65, 5.2) - 2.1;
    cyberScan = 1.0 + u_cyberMode * 0.95 * exp(-abs(pos.y - scanY) * 5.5);
  }

  float pulseBoost = 1.0 + u_audioPulse * 0.36;
  float ringWave = 1.0;
  if (role > 5.5) {
    float sweep = sin(atan(pos.z, pos.x) * 2.0 - u_time * 2.2) * 0.5 + 0.5;
    ringWave = 0.8 + 0.55 * pow(sweep, 3.0);
  }

  vec4 mvPos = u_view * vec4(pos, 1.0);
  gl_Position = u_proj * mvPos;

  float dist = max(0.8, -mvPos.z);
  float perspectiveScale = (u_viewportH * 0.0052) / dist;
  float finalSize = baseSize * perspectiveScale * (0.88 + 0.26 * twinkle) * pulseBoost;
  if (kind < 1.5) finalSize *= mix(0.2, 1.0, reveal);

  float maxPt = (kind > 1.5 && kind < 2.5) ? (13.0 * u_dpr) : (34.0 * u_dpr);
  gl_PointSize = clamp(finalSize, 1.0, maxPt);

  vec3 col = getRoleColor(role) * twinkle * ringWave * cyberScan * pulseBoost;
  float flash = pow(max(0.0, sin(u_time * 3.8 + phase * 7.1)), 15.0);
  col += vec3(1.15, 1.1, 1.0) * flash * (kind > 0.5 && kind < 1.5 ? 1.5 : 0.4);

  v_color = col;
  v_sparkle = (role > 4.5 || (kind > 0.5 && kind < 1.5)) ? 1.0 : flash;
  v_alpha = (kind < 1.5 ? reveal : 1.0) * smoothstep(19.0, 6.0, dist);
}
`;

export const TREE_FRAG = `#version 300 es
precision highp float;

in vec3 v_color;
in float v_alpha;
in float v_sparkle;
out vec4 outColor;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0 || v_alpha <= 0.002) discard;

  float r = sqrt(r2);
  float core = exp(-r2 * 12.0);
  float halo = exp(-r * 3.5) * 0.50;

  float crossRay = 0.0;
  if (v_sparkle > 0.08) {
    float ax = exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 2.6);
    float ay = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 2.6);
    crossRay = (ax + ay) * 0.48 * v_sparkle * (1.0 - r);
  }

  float intensity = (core + halo + crossRay) * (1.0 - smoothstep(0.68, 1.0, r)) * v_alpha;
  outColor = vec4(v_color * intensity, intensity);
}
`;

/**
 * 流光线条着色器 (gl.LINES)：
 * 同时驱动：
 * 1) 电影级金柳垂丝礼花的弯曲流光长拖尾 (Willow Streamer Ribbon Trails)
 * 2) 「03 · 全息晶塔」的立体多面体激光棱线骨架
 */
export const LINE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 a_pos;
layout(location = 1) in vec4 a_col; // [r, g, b, alpha]

uniform mat4 u_proj;
uniform mat4 u_view;

out vec4 v_col;

void main() {
  gl_Position = u_proj * u_view * vec4(a_pos, 1.0);
  v_col = a_col;
}
`;

export const LINE_FRAG = `#version 300 es
precision highp float;
in vec4 v_col;
out vec4 outColor;

void main() {
  if (v_col.a <= 0.002) discard;
  outColor = vec4(v_col.rgb * v_col.a, v_col.a);
}
`;

/**
 * 礼花星核、频闪银星与高清双层文字烟花点着色器
 */
export const FX_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 a_posSize;
layout(location = 1) in vec4 a_colAlpha;

uniform mat4 u_proj;
uniform mat4 u_view;
uniform float u_viewportH;
uniform float u_dpr;

out vec3 v_color;
out float v_alpha;

void main() {
  if (a_colAlpha.a <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    v_alpha = 0.0;
    v_color = vec3(0.0);
    return;
  }
  vec4 mv = u_view * vec4(a_posSize.xyz, 1.0);
  gl_Position = u_proj * mv;
  float dist = max(0.8, -mv.z);
  gl_PointSize = clamp(a_posSize.w * (u_viewportH * 0.0068) / dist, 1.2, 76.0 * u_dpr);
  v_color = a_colAlpha.rgb;
  v_alpha = a_colAlpha.a;
}
`;

export const FX_FRAG = `#version 300 es
precision highp float;

in vec3 v_color;
in float v_alpha;
out vec4 outColor;

void main() {
  vec2 uv = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(uv, uv);
  if (r2 > 1.0) discard;
  float r = sqrt(r2);
  float core = exp(-r2 * 11.0);
  float crossRay = (exp(-abs(uv.y) * 17.0) * exp(-abs(uv.x) * 2.5) +
                    exp(-abs(uv.x) * 17.0) * exp(-abs(uv.y) * 2.5)) * 0.55 * (1.0 - r);
  float w = (core + exp(-r * 3.0) * 0.52 + crossRay) * (1.0 - smoothstep(0.68, 1.0, r)) * v_alpha;
  outColor = vec4(v_color * w, w);
}
`;

export const QUAD_VERT = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  v_uv = pos;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const BLOOM_PREFILTER_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_texelSize;
out vec4 outColor;

void main() {
  vec3 c = texture(u_tex, v_uv).rgb * 0.5;
  c += texture(u_tex, v_uv + u_texelSize * vec2( 0.75,  0.75)).rgb * 0.125;
  c += texture(u_tex, v_uv + u_texelSize * vec2(-0.75,  0.75)).rgb * 0.125;
  c += texture(u_tex, v_uv + u_texelSize * vec2( 0.75, -0.75)).rgb * 0.125;
  c += texture(u_tex, v_uv + u_texelSize * vec2(-0.75, -0.75)).rgb * 0.125;

  float lum = max(c.r, max(c.g, c.b));
  float knee = smoothstep(0.30, 1.20, lum);
  outColor = vec4(c * knee, 1.0);
}
`;

export const BLOOM_BLUR_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_offset;
out vec4 outColor;

void main() {
  vec3 sum = texture(u_tex, v_uv).rgb * 4.0;
  sum += texture(u_tex, v_uv + vec2(-u_offset.x, -u_offset.y)).rgb;
  sum += texture(u_tex, v_uv + vec2( u_offset.x, -u_offset.y)).rgb;
  sum += texture(u_tex, v_uv + vec2(-u_offset.x,  u_offset.y)).rgb;
  sum += texture(u_tex, v_uv + vec2( u_offset.x,  u_offset.y)).rgb;
  sum += texture(u_tex, v_uv + vec2(-u_offset.x * 1.5, 0.0)).rgb * 0.5;
  sum += texture(u_tex, v_uv + vec2( u_offset.x * 1.5, 0.0)).rgb * 0.5;
  sum += texture(u_tex, v_uv + vec2(0.0, -u_offset.y * 1.5)).rgb * 0.5;
  sum += texture(u_tex, v_uv + vec2(0.0,  u_offset.y * 1.5)).rgb * 0.5;
  outColor = vec4(sum / 10.0, 1.0);
}
`;

export const COMPOSITE_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_scene;
uniform sampler2D u_bloom;
uniform float u_bloomStrength;
out vec4 outColor;

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec3 hdr = texture(u_scene, v_uv).rgb + texture(u_bloom, v_uv).rgb * u_bloomStrength;
  vec3 mapped = acesToneMap(hdr * 0.90);
  mapped = pow(mapped, vec3(1.0 / 2.15));
  mapped = max(vec3(0.0), mapped - vec3(0.0035)) * (1.0 / 0.9965);
  outColor = vec4(mapped, 1.0);
}
`;

/**
 * 3K OLED 车载双联屏星河圣诞树 - 原生 WebGL2 GLSL ES 3.00 着色器管线
 * 包含：
 * 1. 四形态 GPU 平滑插值 + 星云散开涡旋 + 螺旋开场生长 + 声控音乐律动顶点着色器
 * 2. 抗锯齿十字星芒核 + 丝滑高斯光晕片元着色器
 * 3. 动态烟花 / 跨屏流星雨 / 3-2-1 粒子文字烟花着色器
 * 4. Dual-Kawase HDR Bloom 泛光提取、模糊与 ACES 电影级色调映射（True #000000 OLED 纯黑底）
 */

export const TREE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec3 a_posA;      // 当前起始形态
layout(location = 1) in vec3 a_posB;      // 目标过渡形态
layout(location = 2) in vec3 a_posNebula; // 星云散开形态
layout(location = 3) in vec4 a_meta;      // [colorRole, size, phase, kind]

uniform mat4 u_proj;
uniform mat4 u_view;
uniform float u_time;
uniform float u_morph;       // 0..1 形态平滑插值
uniform float u_scatter;     // 0..1 圣诞树 <-> 星云散开
uniform float u_intro;       // 0..1 螺旋生长开场进度
uniform float u_spinAngle;   // 确定性时间轴旋转角
uniform float u_dpr;
uniform float u_viewportH;
uniform float u_audioPulse;  // 0..1 声控/八音盒节拍脉冲
uniform float u_showRightExt;// 0 或 1：是否显示 32:9 副驾全景扩展景物
uniform float u_heartMode;   // 0..1 爱心树顶冠心跳系数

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

  // 单屏模式下隐藏专为 32:9 右半屏生成的远端扩展粒子，节省算力且构图纯净
  if (kind > 3.5 && u_showRightExt < 0.5) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    v_alpha = 0.0;
    v_color = vec3(0.0);
    v_sparkle = 0.0;
    return;
  }

  // 1. 基础形态插值
  float m = smoothstep(0.0, 1.0, u_morph);
  vec3 treePos = mix(a_posA, a_posB, m);

  // 爱心树顶冠柔和心跳
  if (u_heartMode > 0.01 && kind > 0.5 && kind < 1.5 && treePos.y > 2.05) {
    float beat = 1.0 + u_heartMode * (0.075 * sin(u_time * 4.2) + 0.035 * sin(u_time * 8.4));
    vec3 hc = vec3(0.0, 2.38, 0.0);
    treePos = hc + (treePos - hc) * beat;
  }

  // 主树与底座随确定性时钟优雅自转
  if (kind < 1.5 || (kind > 2.5 && kind < 3.5)) {
    float spin = u_spinAngle * (kind > 2.5 ? -0.35 : 1.0);
    treePos.xz = rot2(spin) * treePos.xz;
  } else if (kind > 3.5) {
    // 副驾右屏极光轻柔起伏波动
    treePos.y += sin(u_time * 0.9 + treePos.x * 0.8 + phase) * 0.06;
    treePos.z += cos(u_time * 0.7 + treePos.x * 0.6) * 0.05;
  }

  // 2. 飘雪循环下落（覆盖整个 32:9 宽视界）
  if (kind > 1.5 && kind < 2.5) {
    float fallSpeed = 0.28 + 0.22 * fract(phase * 1.37);
    float ySpan = 6.2;
    float yWrapped = mod(treePos.y - u_time * fallSpeed + 2.6, ySpan) - 2.6;
    treePos.y = yWrapped;
    treePos.x += sin(u_time * 0.55 + phase * 2.0) * 0.22;
    treePos.z += cos(u_time * 0.45 + phase * 1.7) * 0.18;
  }

  // 3. 星云散开涡旋混合
  vec3 nebPos = a_posNebula;
  nebPos.xz = rot2(u_spinAngle * 0.45 + length(nebPos.xz) * 0.12 * sin(u_time * 0.2)) * nebPos.xz;
  float sc = smoothstep(0.0, 1.0, u_scatter);
  vec3 pos = mix(treePos, nebPos, (kind > 1.5 && kind < 2.5) ? sc * 0.35 : sc);

  // 4. 螺旋生长开场动画 (u_intro: 0 -> 1)
  float heightNorm = clamp((pos.y + 1.95) / 4.65, 0.0, 1.0);
  float reveal = smoothstep(heightNorm * 0.72, heightNorm * 0.72 + 0.28, u_intro);
  if (kind < 1.5 && u_intro < 0.999) {
    float swirl = (1.0 - reveal) * 3.8;
    pos.xz = rot2(swirl) * pos.xz * mix(0.08, 1.0, reveal);
    pos.y = mix(-1.85, pos.y, reveal);
  }

  // 5. 微风呼吸与音乐节拍律动
  float twinkle = 0.72 + 0.28 * sin(u_time * (2.2 + fract(phase) * 2.4) + phase * 3.0);
  float pulseBoost = 1.0 + u_audioPulse * (kind > 2.5 && kind < 3.5 ? 0.55 : 0.28);
  pos.xz *= (1.0 + u_audioPulse * 0.028 * sin(pos.y * 3.0 + u_time * 6.0));

  // 理想星环底座呼吸流光扫掠
  float ringWave = 1.0;
  if (role > 5.5) {
    float sweep = sin(atan(pos.z, pos.x) * 2.0 - u_time * 2.2) * 0.5 + 0.5;
    ringWave = 0.78 + 0.55 * pow(sweep, 3.0);
  }

  vec4 mvPos = u_view * vec4(pos, 1.0);
  gl_Position = u_proj * mvPos;

  float dist = max(0.8, -mvPos.z);
  float perspectiveScale = (u_viewportH * 0.0054) / dist;
  float finalSize = baseSize * perspectiveScale * (0.88 + 0.26 * twinkle) * pulseBoost;
  if (kind < 1.5) finalSize *= mix(0.2, 1.0, reveal);

  float maxPt = (kind > 1.5 && kind < 2.5) ? (14.0 * u_dpr) : (36.0 * u_dpr);
  gl_PointSize = clamp(finalSize, 1.0, maxPt);

  vec3 col = getRoleColor(role) * twinkle * ringWave * pulseBoost;
  // 极亮高光闪烁星点
  float flash = pow(max(0.0, sin(u_time * 3.6 + phase * 7.1)), 14.0);
  col += vec3(1.1, 1.05, 0.95) * flash * (kind > 0.5 && kind < 1.5 ? 1.6 : 0.45);

  v_color = col;
  v_sparkle = (role > 4.5 || kind > 0.5 && kind < 1.5) ? 1.0 : flash;
  v_alpha = (kind < 1.5 ? reveal : 1.0) * smoothstep(18.0, 6.0, dist);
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
  // 锐利高亮晶核 + 丝滑指数衰减光晕（彻底解决竞品糊成一团的问题）
  float core = exp(-r2 * 11.5);
  float halo = exp(-r * 3.4) * 0.52;

  // 树顶星、彩球与闪烁粒子叠加精致十字星芒
  float crossRay = 0.0;
  if (v_sparkle > 0.08) {
    float ax = exp(-abs(uv.y) * 18.0) * exp(-abs(uv.x) * 2.6);
    float ay = exp(-abs(uv.x) * 18.0) * exp(-abs(uv.y) * 2.6);
    crossRay = (ax + ay) * 0.48 * v_sparkle * (1.0 - r);
  }

  float intensity = core + halo + crossRay;
  // 平滑边缘归零，确保 OLED 纯黑底色绝无方形切边
  float edgeFade = 1.0 - smoothstep(0.68, 1.0, r);
  intensity *= edgeFade * v_alpha;

  outColor = vec4(v_color * intensity, intensity);
}
`;

/**
 * 动态特效粒子着色器（跨屏流星雨、圣诞星鹿光迹、触屏烟花、3-2-1 文字粒子烟花）
 */
export const FX_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec4 a_posSize; // [x, y, z, size]
layout(location = 1) in vec4 a_colAlpha;// [r, g, b, alpha]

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
  gl_PointSize = clamp(a_posSize.w * (u_viewportH * 0.0072) / dist, 1.2, 72.0 * u_dpr);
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
  float core = exp(-r2 * 10.0);
  float crossRay = (exp(-abs(uv.y) * 16.0) * exp(-abs(uv.x) * 2.8) +
                    exp(-abs(uv.x) * 16.0) * exp(-abs(uv.y) * 2.8)) * 0.42 * (1.0 - r);
  float w = (core + exp(-r * 3.1) * 0.55 + crossRay) * (1.0 - smoothstep(0.7, 1.0, r)) * v_alpha;
  outColor = vec4(v_color * w, w);
}
`;

/**
 * 全屏后处理顶点着色器
 */
export const QUAD_VERT = `#version 300 es
precision highp float;
out vec2 v_uv;
void main() {
  vec2 pos = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  v_uv = pos;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}
`;

/**
 * HDR 高亮提取 + 降采样
 */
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
  float knee = smoothstep(0.32, 1.25, lum);
  outColor = vec4(c * knee, 1.0);
}
`;

/**
 * Dual-Kawase 丝滑泛光模糊
 */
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

/**
 * 最终合成：ACES 电影级色调映射 + True OLED Pure Black (#000000) 底色裁切
 */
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

  // ACES 映射 + Gamma 校正
  vec3 mapped = acesToneMap(hdr * 0.88);
  mapped = pow(mapped, vec3(1.0 / 2.15));

  // OLED 纯黑净底阈值：消除一切微弱底灰，让理想 OLED 大屏暗部像素彻底关闭发光！
  mapped = max(vec3(0.0), mapped - vec3(0.0035)) * (1.0 / 0.9965);

  outColor = vec4(mapped, 1.0);
}
`;

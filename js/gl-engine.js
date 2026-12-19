/**
 * 车载 3K OLED 双联屏星环座舱 - WebGL2 HDR 渲染与电影级多级拖尾礼花引擎 (v2)
 */

import {
  THEMES,
  SHAPES,
  QUALITY_LEVELS,
  buildParticleBuffers,
  buildElsaSnowflakeLaceLines,
  buildChristmasSkyArt,
  rasterizeTextToPoints,
} from './presets.js?v=20261219v25';
import {
  TREE_VERT,
  TREE_FRAG,
  LINE_VERT,
  LINE_FRAG,
  FX_VERT,
  FX_FRAG,
  QUAD_VERT,
  BLOOM_PREFILTER_FRAG,
  BLOOM_BLUR_FRAG,
  COMPOSITE_FRAG,
} from './shaders.js?v=20261219v25';

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error('Shader compile error: ' + info);
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const p = gl.createProgram();
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error('Program link error: ' + gl.getProgramInfoLog(p));
  }
  return p;
}

function perspectiveOffCenter(out, left, right, bottom, top, near, far) {
  const x = (2 * near) / (right - left);
  const y = (2 * near) / (top - bottom);
  const a = (right + left) / (right - left);
  const b = (top + bottom) / (top - bottom);
  const c = -(far + near) / (far - near);
  const d = (-2 * far * near) / (far - near);

  out[0] = x;  out[1] = 0;  out[2] = 0;  out[3] = 0;
  out[4] = 0;  out[5] = y;  out[6] = 0;  out[7] = 0;
  out[8] = a;  out[9] = b;  out[10] = c; out[11] = -1;
  out[12] = 0; out[13] = 0; out[14] = d; out[15] = 0;
  return out;
}

function lookAt(out, eye, center, up) {
  let zx = eye[0] - center[0], zy = eye[1] - center[1], zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

const DUAL_SEAM_X = 4.80;     // 16:9 双联屏物理中缝世界坐标（主驾中心 0.0，副驾中心 9.6）
const CODRIVER_CENTER_X = 9.60; // 副驾右屏正中央世界坐标

function mulMat4(out, a, b) {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4], b1 = b[col * 4 + 1], b2 = b[col * 4 + 2], b3 = b[col * 4 + 3];
    out[col * 4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function invertMat4(m) {
  const inv = new Float32Array(16);
  inv[0]  =  m[5]*m[10]*m[15] - m[5]*m[11]*m[14] - m[9]*m[6]*m[15] + m[9]*m[7]*m[14] + m[13]*m[6]*m[11] - m[13]*m[7]*m[10];
  inv[4]  = -m[4]*m[10]*m[15] + m[4]*m[11]*m[14] + m[8]*m[6]*m[15] - m[8]*m[7]*m[14] - m[12]*m[6]*m[11] + m[12]*m[7]*m[10];
  inv[8]  =  m[4]*m[9]*m[15]  - m[4]*m[11]*m[13] - m[8]*m[5]*m[15] + m[8]*m[7]*m[13] + m[12]*m[5]*m[11] - m[12]*m[7]*m[9];
  inv[12] = -m[4]*m[9]*m[14]  + m[4]*m[10]*m[13] + m[8]*m[5]*m[14] - m[8]*m[6]*m[13] - m[12]*m[5]*m[10] + m[12]*m[6]*m[9];
  inv[1]  = -m[1]*m[10]*m[15] + m[1]*m[11]*m[14] + m[9]*m[2]*m[15] - m[9]*m[3]*m[14] - m[13]*m[2]*m[11] + m[13]*m[3]*m[10];
  inv[5]  =  m[0]*m[10]*m[15] - m[0]*m[11]*m[14] - m[8]*m[2]*m[15] + m[8]*m[3]*m[14] + m[12]*m[2]*m[11] - m[12]*m[3]*m[10];
  inv[9]  = -m[0]*m[9]*m[15]  + m[0]*m[11]*m[13] + m[8]*m[1]*m[15] - m[8]*m[3]*m[13] - m[12]*m[1]*m[11] + m[12]*m[3]*m[9];
  inv[13] =  m[0]*m[9]*m[14]  - m[0]*m[10]*m[13] - m[8]*m[1]*m[14] + m[8]*m[2]*m[13] + m[12]*m[1]*m[10] - m[12]*m[2]*m[9];
  inv[2]  =  m[1]*m[6]*m[15]  - m[1]*m[7]*m[14]  - m[5]*m[2]*m[15] + m[5]*m[3]*m[14] + m[13]*m[2]*m[7]  - m[13]*m[3]*m[6];
  inv[6]  = -m[0]*m[6]*m[15]  + m[0]*m[7]*m[14]  + m[4]*m[2]*m[15] - m[4]*m[3]*m[14] - m[12]*m[2]*m[7]  + m[12]*m[3]*m[6];
  inv[10] =  m[0]*m[5]*m[15]  - m[0]*m[7]*m[13]  - m[4]*m[1]*m[15] + m[4]*m[3]*m[13] + m[12]*m[1]*m[7]  - m[12]*m[3]*m[5];
  inv[14] = -m[0]*m[5]*m[14]  + m[0]*m[6]*m[13]  + m[4]*m[1]*m[14] - m[4]*m[2]*m[13] - m[12]*m[1]*m[6]  + m[12]*m[2]*m[5];
  inv[3]  = -m[1]*m[6]*m[11]  + m[1]*m[7]*m[10]  + m[5]*m[2]*m[11] - m[5]*m[3]*m[10] - m[9]*m[2]*m[7]   + m[9]*m[3]*m[6];
  inv[7]  =  m[0]*m[6]*m[11]  - m[0]*m[7]*m[10]  - m[4]*m[2]*m[11] + m[4]*m[3]*m[10] + m[8]*m[2]*m[7]   - m[8]*m[3]*m[6];
  inv[11] = -m[0]*m[5]*m[11]  + m[0]*m[7]*m[9]   + m[4]*m[1]*m[11] - m[4]*m[3]*m[9]  - m[8]*m[1]*m[7]   + m[8]*m[3]*m[5];
  inv[15] =  m[0]*m[5]*m[10]  - m[0]*m[6]*m[9]   - m[4]*m[1]*m[10] + m[4]*m[2]*m[9]  + m[8]*m[1]*m[6]   - m[8]*m[2]*m[5];
  let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
  if (Math.abs(det) < 1e-8) return null;
  det = 1.0 / det;
  for (let i = 0; i < 16; i++) inv[i] *= det;
  return inv;
}

export class CarXmasEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    if (!gl) throw new Error('当前浏览器不支持 WebGL2');
    this.gl = gl;
    this.extFloat = gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');

    this.viewMode = 'single';
    this.preferredShell = 'auto';
    this.quality = QUALITY_LEVELS.ultra3k;
    this.autoRotate = true;
    this.manualYaw = 0;
    this.manualPitch = 0.06;
    this.zoom = 1.0;

    this.shapeIdxA = 0;
    this.shapeIdxB = 0;
    this.morphProgress = 1.0;

    this.scatterTarget = 0.0;
    this.scatterValue = 0.0;
    this.introProgress = 0.0;
    this.introStartWall = Date.now();

    this.currentTheme = this._cloneThemeColors(THEMES[0]);
    this.targetTheme = THEMES[0];

    this.projMat = new Float32Array(16);
    this.viewMat = new Float32Array(16);

    // 电影级多级礼花引擎缓冲：
    // 1) 点精灵池 (爆心闪光核、频闪银星、高清双层文字粒子)
    this.maxFxPoints = 9500;
    this.fxPosSize = new Float32Array(this.maxFxPoints * 4);
    this.fxColAlpha = new Float32Array(this.maxFxPoints * 4);
    this.fxPoints = [];

    // 2) 流光长拖尾丝带池 (gl.LINES：升空火箭光尾、金柳垂丝弧线、跨屏流星拖尾、全息几何线框)
    this.maxLineVerts = 28000;
    this.linePosBuf = new Float32Array(this.maxLineVerts * 3);
    this.lineColBuf = new Float32Array(this.maxLineVerts * 4);
    this.streamers = []; // 带 8 节历史空间轨迹节点的流光丝
    this.rockets = [];   // 升空礼花弹
    this.showQueue = [];

    this.elsaSnowflakeLines = buildElsaSnowflakeLaceLines();
    this.skyArt = buildChristmasSkyArt();

    this.fpsFrames = 0;
    this.fpsLastCheck = performance.now();
    this.currentFps = 60;
    this.dynamicDprCap = 2.0;

    this._initPrograms();
    this._initTreeGeometry();
    this._initFxAndLineGeometry();
    this.resize();
  }

  _cloneThemeColors(t) {
    return {
      palette: t.palette.map((c) => [...c]),
      starColor: [...t.starColor],
      ringColor: [...t.ringColor],
    };
  }

  _initPrograms() {
    const gl = this.gl;
    this.progTree = createProgram(gl, TREE_VERT, TREE_FRAG);
    this.progLine = createProgram(gl, LINE_VERT, LINE_FRAG);
    this.progFx = createProgram(gl, FX_VERT, FX_FRAG);
    this.progPrefilter = createProgram(gl, QUAD_VERT, BLOOM_PREFILTER_FRAG);
    this.progBlur = createProgram(gl, QUAD_VERT, BLOOM_BLUR_FRAG);
    this.progComposite = createProgram(gl, QUAD_VERT, COMPOSITE_FRAG);
    this.quadVao = gl.createVertexArray();
  }

  _initTreeGeometry() {
    const gl = this.gl;
    const data = buildParticleBuffers(60000);
    this.totalParticles = data.totalCount;

    const makeBuf = (arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return b;
    };

    this.shapeBuffers = [
      makeBuf(data.posRibbon),
      makeBuf(data.posForest),
      makeBuf(data.posAurora),
      makeBuf(data.posPinkBow),
    ];
    this.bufNebula = makeBuf(data.posNebula);
    this.bufMeta = makeBuf(data.meta);

    this.treeVao = gl.createVertexArray();
    gl.bindVertexArray(this.treeVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufNebula);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufMeta);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 0, 0);

    this._bindMorphBuffers();
    gl.bindVertexArray(null);
  }

  _bindMorphBuffers() {
    const gl = this.gl;
    gl.bindVertexArray(this.treeVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.shapeBuffers[this.shapeIdxA]);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.shapeBuffers[this.shapeIdxB]);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  }

  _initFxAndLineGeometry() {
    const gl = this.gl;

    // 点特效 VAO
    this.fxVao = gl.createVertexArray();
    gl.bindVertexArray(this.fxVao);
    this.bufFxPos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxPos);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxPosSize.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

    this.bufFxCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxCol);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxColAlpha.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

    // 流光长拖尾与全息线框 VAO
    this.lineVao = gl.createVertexArray();
    gl.bindVertexArray(this.lineVao);
    this.bufLinePos = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufLinePos);
    gl.bufferData(gl.ARRAY_BUFFER, this.linePosBuf.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    this.bufLineCol = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bufLineCol);
    gl.bufferData(gl.ARRAY_BUFFER, this.lineColBuf.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
  }

  _createFBO(w, h) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    const internalFormat = this.extFloat ? gl.RGBA16F : gl.RGBA8;
    const type = this.extFloat ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, gl.RGBA, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && this.extFloat) {
      this.extFloat = null;
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return this._createFBO(w, h);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }

  _disposeFBO(t) {
    if (!t) return;
    this.gl.deleteFramebuffer(t.fbo);
    this.gl.deleteTexture(t.tex);
  }

  resize() {
    const cssW = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const cssH = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = Math.min(window.devicePixelRatio || 1, Math.min(this.quality.maxDpr, this.dynamicDprCap));

    const w = Math.max(2, Math.round(cssW * this.dpr));
    const h = Math.max(2, Math.round(cssH * this.dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.width = w;
    this.height = h;

    const bw = Math.max(2, Math.round(w * this.quality.bloomScale));
    const bh = Math.max(2, Math.round(h * this.quality.bloomScale));

    if (!this.sceneFbo || this.sceneFbo.w !== w || this.sceneFbo.h !== h) {
      this._disposeFBO(this.sceneFbo);
      this._disposeFBO(this.bloomA);
      this._disposeFBO(this.bloomB);
      this.sceneFbo = this._createFBO(w, h);
      this.bloomA = this._createFBO(bw, bh);
      this.bloomB = this._createFBO(bw, bh);
    }
  }

  setShape(shapeId) {
    const idx = SHAPES.findIndex((s) => s.id === shapeId);
    if (idx < 0 || idx === this.shapeIdxB) return;
    this.shapeIdxA = this.shapeIdxB;
    this.shapeIdxB = idx;
    this.morphProgress = 0.0;
    this._bindMorphBuffers();
  }

  setTheme(themeId) {
    const t = THEMES.find((x) => x.id === themeId);
    if (t) this.targetTheme = t;
  }

  setViewMode(mode) {
    this.viewMode = mode;
  }

  setPreferredShell(shellId) {
    this.preferredShell = shellId || 'auto';
  }

  toggleScatter(forceVal) {
    this.scatterTarget = typeof forceVal === 'number' ? forceVal : (this.scatterTarget > 0.5 ? 0.0 : 1.0);
    return this.scatterTarget > 0.5;
  }

  replayIntro(syncTimestamp = Date.now()) {
    this.introStartWall = syncTimestamp;
    this.introProgress = 0.0;
  }

  resetCamera() {
    this.manualYaw = 0;
    this.manualPitch = 0.06;
    this.zoom = 1.0;
  }

  // ==================== 电影级多级流光拖尾礼花系统 ====================

  _pushStreamer(x, y, z, vx, vy, vz, col, life, drag = 1.85, gravity = 1.65, strobeEnd = true, behavior = 'normal') {
    if (this.streamers.length >= 1650) this.streamers.shift();
    const trail = [];
    for (let k = 0; k < 8; k++) trail.push(x, y, z);
    this.streamers.push({
      x, y, z, vx, vy, vz,
      r: col[0], g: col[1], b: col[2],
      age: 0,
      life,
      drag,
      gravity,
      strobeEnd,
      behavior,
      seed: Math.random() * Math.PI * 2,
      trail,
      trailAcc: 0,
    });
  }

  _pushPoint(pt) {
    if (this.fxPoints.length >= this.maxFxPoints - 10) this.fxPoints.shift();
    this.fxPoints.push(pt);
  }

  getCurrentShapeId() {
    return SHAPES[this.shapeIdxB]?.id || 'ribbon';
  }

  launchMortar(targetX, targetY, targetZ = 0.15, shellType = 'goldCascade', scale = 1.0, customStartX = null) {
    const boostedScale = scale * 1.35;
    const startX = customStartX !== null ? customStartX : (targetX + (Math.random() - 0.5) * 0.45);
    const startY = -1.92;
    const flightDur = 0.50 + Math.random() * 0.14;
    const trail = [];
    for (let k = 0; k < 8; k++) trail.push(startX, startY, targetZ);

    this.rockets.push({
      sx: startX, sy: startY, sz: targetZ,
      tx: targetX, ty: targetY, tz: targetZ,
      x: startX, y: startY, z: targetZ,
      age: 0,
      dur: flightDur,
      wobblePhase: Math.random() * Math.PI * 2,
      spiralMode: shellType === 'snowflake' || shellType === 'fireflyBerry',
      shellType,
      scale: boostedScale,
      trail,
    });
    this.callbacks.onSfx?.('launch');
  }

  detonateShell(wx, wy, wz = 0.15, shellType = 'goldCascade', scale = 1.0) {
    this.callbacks.onSfx?.('firework');
    const pal = this.targetTheme.palette;
    const gold = [4.1, 3.05, 1.35];
    const TAU = Math.PI * 2;

    this._pushPoint({
      kind: 'flash',
      x: wx, y: wy, z: wz,
      vx: 0, vy: 0, vz: 0,
      size: 23.0 * scale,
      r: 5.2, g: 4.8, b: 4.4,
      age: 0,
      life: 0.24,
    });

    // 新增 1：🦋 幻彩蝶恋花雨 (butterflySwarm)
    if (shellType === 'butterflySwarm') {
      const cols = [[4.4, 1.3, 2.8], [1.4, 3.6, 4.6], [4.5, 3.4, 1.5], [3.6, 1.5, 4.5]];
      for (let b = 0; b < 6; b++) {
        const ang = (b / 6) * TAU + Math.random() * 0.4;
        const bx = wx + Math.cos(ang) * 0.35;
        const by = wy + Math.sin(ang) * 0.25;
        const c = cols[b % cols.length];
        for (let i = 0; i < 24; i++) {
          const t = (i / 24) * TAU;
          const r = (Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5)) * 0.55;
          const vx = Math.sin(t) * r * 1.45 * scale + Math.cos(ang) * 1.35;
          const vy = Math.cos(t) * r * 1.45 * scale + Math.sin(ang) * 1.15 + 0.35;
          this._pushStreamer(
            bx, by, wz, vx, vy, (Math.random() - 0.5) * 0.4,
            c, 1.85 + Math.random() * 0.4, 2.0, 0.55, true, 'petal'
          );
        }
      }
      return;
    }

    // 新增 2：☄️ 满屏流行流星雨 (meteorShower)
    if (shellType === 'meteorShower') {
      const cols = [[1.4, 3.9, 4.8], [4.6, 3.6, 1.8], [4.2, 1.5, 3.4], [4.5, 4.4, 4.2]];
      for (let i = 0; i < 42; i++) {
        const ox = wx + (Math.random() - 0.5) * 3.8;
        const oy = wy + (Math.random() - 0.2) * 1.2;
        const spd = (2.8 + Math.random() * 2.2) * scale;
        this._pushStreamer(
          ox, oy, wz + (Math.random() - 0.5) * 0.3,
          -spd * 0.72, -spd * 0.68, 0.0,
          cols[i % cols.length],
          1.35 + Math.random() * 0.55, 0.85, 0.45, true
        );
      }
      return;
    }

    // 04 专属 A：空中立体丝绸蝴蝶结礼花 (skyBow)
    if (shellType === 'skyBow') {
      const pink = [4.2, 1.35, 2.35];
      const champagne = [4.4, 3.55, 2.25];
      for (let i = 0; i < 96; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const tLoop = ((i >> 1) / 48) * TAU;
        const reach = Math.sin(tLoop * 0.5);
        const lobeY = Math.sin(tLoop) * 0.48;
        const tilt = 0.2 * side;
        const lx = side * (0.1 + reach * 1.05);
        const ly = lobeY + reach * 0.15;
        const vx = (lx * Math.cos(tilt) - ly * Math.sin(tilt)) * 2.55 * scale;
        const vy = (lx * Math.sin(tilt) + ly * Math.cos(tilt)) * 2.55 * scale + 0.35;
        this._pushStreamer(
          wx, wy, wz, vx, vy, (Math.random() - 0.5) * 0.35,
          i % 4 === 0 ? champagne : pink,
          1.75 + Math.random() * 0.35, 2.15, 0.72, true, 'petal'
        );
      }
      for (let i = 0; i < 44; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        const s = (i >> 1) / 22;
        const vx = side * (0.45 + s * 1.65) * scale;
        const vy = (-0.35 - s * 2.35) * scale;
        this._pushStreamer(
          wx, wy, wz, vx, vy, (Math.random() - 0.5) * 0.25,
          champagne, 1.95, 1.95, 0.85, true, 'petal'
        );
      }
      return;
    }

    // 04 专属 B：双层同心粉金套心礼花 + 漫天樱花雨 (doubleHeart)
    if (shellType === 'doubleHeart' || shellType === 'heart') {
      for (const layer of [
        { count: 78, mult: 1.05, col: [4.3, 1.25, 2.25] },
        { count: 52, mult: 0.58, col: [4.5, 3.45, 2.05] },
      ]) {
        for (let i = 0; i < layer.count; i++) {
          const t = (i / layer.count) * TAU;
          const hx = 16 * Math.pow(Math.sin(t), 3) / 16.0;
          const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.0;
          const spd = 2.45 * scale * layer.mult;
          this._pushStreamer(
            wx, wy, wz,
            hx * spd, hy * spd + 0.32, (Math.random() - 0.5) * 0.35,
            layer.col,
            1.85 + Math.random() * 0.45, 2.1, 0.68, true, 'petal'
          );
        }
      }
      return;
    }

    // 02 专属 A：巨型六角冰晶雪花绽放礼花 (snowflake)
    if (shellType === 'snowflake') {
      const iceWhite = [3.9, 4.3, 4.6];
      const emerald = [0.65, 3.6, 1.95];
      const arms = 6;
      for (let k = 0; k < arms; k++) {
        const baseA = (k / arms) * TAU;
        for (let step = 1; step <= 14; step++) {
          const frac = step / 14;
          const spd = frac * 3.15 * scale;
          this._pushStreamer(
            wx, wy, wz,
            Math.cos(baseA) * spd, Math.sin(baseA) * spd + 0.18, (Math.random() - 0.5) * 0.2,
            step > 10 ? iceWhite : emerald,
            1.65 + frac * 0.4, 2.25, 0.45, true
          );
          if (step === 6 || step === 10) {
            for (const sign of [-1, 1]) {
              const branchA = baseA + sign * (Math.PI / 3);
              for (let b = 1; b <= 4; b++) {
                const bSpd = (b / 4) * 0.95 * scale;
                const vx = Math.cos(baseA) * spd + Math.cos(branchA) * bSpd;
                const vy = Math.sin(baseA) * spd + Math.sin(branchA) * bSpd + 0.18;
                this._pushStreamer(
                  wx, wy, wz, vx, vy, (Math.random() - 0.5) * 0.18,
                  iceWhite, 1.65, 2.25, 0.45, true
                );
              }
            }
          }
        }
      }
      return;
    }

    // 02 专属 B：童话森林流萤浆果弹 (fireflyBerry)
    if (shellType === 'fireflyBerry') {
      const palette3 = [[4.2, 3.1, 1.1], [0.55, 3.4, 1.55], [4.4, 1.15, 0.85]];
      for (let i = 0; i < 115; i++) {
        const theta = Math.random() * TAU;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (1.35 + Math.random() * 1.65) * scale;
        this._pushStreamer(
          wx, wy, wz,
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 0.25,
          Math.sin(phi) * Math.sin(theta) * spd,
          palette3[i % 3],
          2.15 + Math.random() * 0.65, 2.4, 0.22, true, 'firefly'
        );
      }
      return;
    }

    // 03 专属 A：艾莎八芒钻石冰晶星芒礼花 (elsaDiamond)
    if (shellType === 'elsaDiamond') {
      const tiffany = [0.85, 3.65, 4.85];
      const auroraViolet = [3.15, 1.45, 4.65];
      const diamondWhite = [4.2, 4.5, 5.0];
      const spikes = 8;
      for (let k = 0; k < spikes; k++) {
        const a = (k / spikes) * TAU;
        const maxSpd = (k % 2 === 0 ? 3.55 : 2.35) * scale;
        for (let s = 1; s <= 12; s++) {
          const u = s / 12;
          const ang = a + (Math.random() - 0.5) * (1.0 - u) * 0.08;
          const c = u > 0.75 ? diamondWhite : (k % 2 === 0 ? tiffany : auroraViolet);
          this._pushStreamer(
            wx, wy, wz,
            Math.cos(ang) * maxSpd * u,
            Math.sin(ang) * maxSpd * u + 0.2,
            (Math.random() - 0.5) * 0.35,
            c,
            1.65 + u * 0.45, 2.05, 0.55, true
          );
        }
      }
      return;
    }

    // 03 专属 B / 01 星环：双层极光星环 (auroraCrown / saturn)
    if (shellType === 'auroraCrown' || shellType === 'saturn') {
      const cA = pal[0];
      const cB = pal[3];
      for (let i = 0; i < 82; i++) {
        const theta = Math.random() * TAU;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (1.65 + Math.random() * 1.1) * scale;
        const c = i % 2 === 0 ? cA : cB;
        this._pushStreamer(
          wx, wy, wz,
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 0.3,
          Math.sin(phi) * Math.sin(theta) * spd,
          [c[0] * 1.45, c[1] * 1.45, c[2] * 1.45],
          1.6 + Math.random() * 0.45, 1.95, 1.25, true
        );
      }
      const rings = shellType === 'auroraCrown' ? [0.46, -0.46] : [0.42];
      for (const tilt of rings) {
        for (let i = 0; i < 48; i++) {
          const a = (i / 48) * TAU;
          const rSpd = 3.25 * scale;
          const rx = Math.cos(a) * rSpd, rz = Math.sin(a) * rSpd;
          const rc = shellType === 'auroraCrown' ? (tilt > 0 ? [1.2, 3.8, 4.8] : [3.4, 1.7, 4.6]) : gold;
          this._pushStreamer(
            wx, wy, wz,
            rx, rz * Math.sin(tilt) + 0.22, rz * Math.cos(tilt),
            rc, 1.85, 2.1, 0.82, true
          );
        }
      }
      return;
    }

    // 01 专属：黑金高奢「皇家超长流瀑金柳锦冠 (goldCascade)」
    const count = 136;
    for (let i = 0; i < count; i++) {
      const yDir = 1 - (i / (count - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - yDir * yDir));
      const theta = i * 2.39996323;
      const spd = 2.95 * scale * (0.86 + Math.random() * 0.28);
      const c = i % 6 === 0 ? [4.6, 4.4, 3.9] : gold;

      this._pushStreamer(
        wx, wy, wz,
        Math.cos(theta) * radiusAtY * spd,
        yDir * spd + 0.62,
        Math.sin(theta) * radiusAtY * spd,
        c,
        2.35 + Math.random() * 0.65,
        1.62,
        2.05,
        true
      );
    }
  }

  spawnBurst(wx, wy, wz = 0.2, explicitType = null) {
    const shapeId = this.getCurrentShapeId();
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
    const isCoDriverSide = isWide && wx >= DUAL_SEAM_X;

    // 双联屏模式下：主驾左屏放宏大守护型主礼花，副驾右屏放浪漫偏爱型礼花！
    const driverPools = {
      ribbon:  ['goldCascade'],
      forest:  ['snowflake'],
      aurora:  ['elsaDiamond'],
      pinkBow: ['saturn', 'goldCascade'],
    };
    const codriverPools = {
      ribbon:  ['doubleHeart', 'skyBow'],
      forest:  ['fireflyBerry', 'doubleHeart'],
      aurora:  ['auroraCrown', 'skyBow'],
      pinkBow: ['skyBow', 'doubleHeart'],
    };
    const singlePools = {
      ribbon:  ['goldCascade', 'saturn'],
      forest:  ['snowflake', 'fireflyBerry'],
      aurora:  ['elsaDiamond', 'auroraCrown'],
      pinkBow: ['skyBow', 'doubleHeart'],
    };

    const table = !isWide ? singlePools : (isCoDriverSide ? codriverPools : driverPools);
    const pool = table[shapeId] || singlePools.ribbon;
    const autoPick = pool[Math.floor(Math.random() * pool.length)];
    const pick = explicitType || (this.preferredShell && this.preferredShell !== 'auto' ? this.preferredShell : autoPick);
    const startX = wx;

    if (wy > -1.35) {
      this.launchMortar(wx, wy, wz, pick, 1.42, startX);
    } else {
      this.detonateShell(wx, wy, wz, pick, 1.38);
    }
    return pick;
  }

  /**
   * 高定双层描边 + 垂落流金火星文字礼花（永远正对当前相机屏幕，不随视角转动歪斜）
   */
  spawnTextFirework(text, screenFracX = 0.22, screenFracY = 0.36, scale = 1.05) {
    const pts = rasterizeTextToPoints(text, 1600);
    const accentC = this.targetTheme.palette[1];

    const rw = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const rh = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const [centerX, centerY, centerZ] = this.screenToWorld(rw * screenFracX, rh * screenFracY);

    // 提取当前相机右向量与上向量，确保文字永远正对屏幕
    const rx = this.viewMat[0], ry = this.viewMat[4], rz = this.viewMat[8];
    const ux = this.viewMat[1], uy = this.viewMat[5], uz = this.viewMat[9];

    // 中心过曝冲击闪白
    this._pushPoint({
      kind: 'flash',
      x: centerX, y: centerY, z: centerZ,
      vx: 0, vy: 0, vz: 0,
      size: 28.0,
      r: 5.5, g: 4.8, b: 3.6,
      age: 0,
      life: 0.28,
    });

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const lx = p.nx * scale;
      const ly = p.ny * scale;
      const tx = centerX + rx * lx + ux * ly;
      const ty = centerY + ry * lx + uy * ly;
      const tz = centerZ + rz * lx + uz * ly + (Math.random() - 0.5) * 0.04;
      const c = p.isEdge ? [4.6, 4.2, 3.3] : [accentC[0] * 1.35, accentC[1] * 1.25, accentC[2] * 1.15];

      this._pushPoint({
        kind: 'glyph',
        x: centerX + (Math.random() - 0.5) * 0.22,
        y: centerY + (Math.random() - 0.5) * 0.22,
        z: centerZ,
        tx,
        ty,
        tz,
        isEdge: p.isEdge,
        dripDelay: 2.4 + Math.random() * 0.9,
        size: p.isEdge ? (2.05 + Math.random() * 0.55) : (1.45 + Math.random() * 0.45),
        r: c[0],
        g: c[1],
        b: c[2],
        phase: Math.random() * Math.PI * 2,
        age: 0,
        life: 4.5 + Math.random() * 0.8,
      });

      if (p.isEdge && i % 28 === 0) {
        const ang = Math.atan2(p.ny, p.nx) + (Math.random() - 0.5) * 0.5;
        const spd = 1.35 + Math.random() * 1.2;
        this._pushStreamer(
          tx, ty, tz,
          Math.cos(ang) * spd, Math.sin(ang) * spd + 0.4, (Math.random() - 0.5) * 0.8,
          this.targetTheme.starColor,
          1.35 + Math.random() * 0.4,
          2.1,
          1.6,
          true
        );
      }
    }
  }

  /**
   * 四大树种专属礼花盛典编排（双屏模式下主驾左屏与副驾右屏采用截然不同的分屏花型对照！）
   * 主驾左屏：宏大仪式守护花型（皇家金瀑 / 六角冰晶雪花 / 八芒钻星 / 香槟金环）
   * 副驾右屏：浪漫少女心偏爱花型（立体丝绸蝴蝶结 / 双层粉金套心 / 盘旋森林萤火 / 极光紫双冕 + 定制专属大字）
   */
  triggerFireworkShow(leftText = '平安喜乐', rightText = '圣诞快乐', startAtWall = Date.now()) {
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
    const leftCx = -2.85;
    const rightCx = isWide ? (CODRIVER_CENTER_X + 2.65) : 2.85;
    const shapeId = this.getCurrentShapeId();

    if (shapeId === 'aurora') {
      if (isWide) {
        // 主驾 (正中心 ~0.0)：城堡斜射八芒冰晶钻星 | 副驾 (正中心 ~9.6)：极光紫粉双皇冠 + 空中蝴蝶结 + 定制字
        this.showQueue = [
          { at: startAtWall + 40,   fn: () => this.launchMortar(-3.45, 1.62, -0.2,  'elsaDiamond', 0.98, -0.2) },
          { at: startAtWall + 140,  fn: () => this.launchMortar(6.25,  1.86, -0.15, 'auroraCrown', 0.98, CODRIVER_CENTER_X) },
          { at: startAtWall + 260,  fn: () => this.launchMortar(0.0,   2.28, -0.2,  'elsaDiamond', 1.02, 0.0) },
          { at: startAtWall + 380,  fn: () => this.launchMortar(12.85, 1.82, -0.15, 'skyBow',      0.98, CODRIVER_CENTER_X) },
          { at: startAtWall + 520,  fn: () => this.launchMortar(3.35,  1.68, -0.2,  'elsaDiamond', 0.98, 0.2) },
          { at: startAtWall + 1180, fn: () => this.launchMortar(leftCx, 1.24, 0.1,  'auroraCrown', 1.05, leftCx) },
          { at: startAtWall + 1720, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.08); this.spawnTextFirework(rightText, 0.78, 0.36, 1.08); } },
          { at: startAtWall + 2580, fn: () => this.launchMortar(-2.65, 2.02, -0.2,  'elsaDiamond', 1.04, 0.0) },
          { at: startAtWall + 2720, fn: () => this.launchMortar(11.95, 2.06, -0.2,  'doubleHeart', 1.02, CODRIVER_CENTER_X) },
        ];
      } else {
        const fanTargets = [[-3.6, 1.45], [-1.8, 1.95], [0.0, 2.25], [1.8, 1.95], [3.6, 1.45]];
        this.showQueue = fanTargets.map(([tx, ty], idx) => ({
          at: startAtWall + idx * 90,
          fn: () => this.launchMortar(tx, ty, -0.2, idx % 2 === 0 ? 'elsaDiamond' : 'auroraCrown', 0.95, 0.0),
        }));
        this.showQueue.push(
          { at: startAtWall + 1150, fn: () => this.launchMortar(0.0, 1.22, 0.1, 'elsaDiamond', 1.05) },
          { at: startAtWall + 1700, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.05); this.spawnTextFirework(rightText, 0.78, 0.36, 1.05); } },
          { at: startAtWall + 2550, fn: () => this.launchMortar(-2.8, 1.95, -0.2, 'auroraCrown', 1.02, 0.0) },
          { at: startAtWall + 2650, fn: () => this.launchMortar(2.8,  1.95, -0.2, 'elsaDiamond', 1.02, 0.0) }
        );
      }
      return;
    }

    if (shapeId === 'pinkBow') {
      if (isWide) {
        // 主驾 (正中心 ~0.0)：香槟流金星环冕与金瀑拱卫粉树 | 副驾 (正中心 ~9.6)：满屏巨型丝绸蝴蝶结 + 双层粉金套心花雨！
        this.showQueue = [
          { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.72, -0.2,  'saturn',      0.98, -3.35) },
          { at: startAtWall + 200,  fn: () => this.launchMortar(6.35,  1.82, -0.15, 'skyBow',      1.0,  6.35) },
          { at: startAtWall + 420,  fn: () => this.launchMortar(3.25,  1.85, -0.2,  'goldCascade', 0.96, 3.25) },
          { at: startAtWall + 600,  fn: () => this.launchMortar(12.75, 1.82, -0.15, 'doubleHeart', 1.04, 12.75) },
          { at: startAtWall + 1180, fn: () => this.launchMortar(leftCx, 1.24, 0.1,  'skyBow',      1.05, leftCx) },
          { at: startAtWall + 1740, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.08); this.spawnTextFirework(rightText, 0.78, 0.36, 1.08); } },
          { at: startAtWall + 2600, fn: () => this.launchMortar(-1.80, 2.05, -0.2,  'goldCascade', 1.0,  -1.80) },
          { at: startAtWall + 2760, fn: () => this.launchMortar(6.85,  2.05, -0.15, 'doubleHeart', 1.02, 6.85) },
          { at: startAtWall + 2920, fn: () => this.launchMortar(12.25, 2.05, -0.15, 'skyBow',      1.02, 12.25) },
        ];
      } else {
        this.showQueue = [
          { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.72, -0.15, 'skyBow', 0.98) },
          { at: startAtWall + 320,  fn: () => this.launchMortar(3.35,  1.75, -0.15, 'doubleHeart', 1.0) },
          { at: startAtWall + 1150, fn: () => this.launchMortar(0.0,   1.22, 0.1,   'skyBow', 1.05) },
          { at: startAtWall + 1720, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.05); this.spawnTextFirework(rightText, 0.78, 0.36, 1.05); } },
          { at: startAtWall + 2600, fn: () => this.launchMortar(-2.6,  2.0,  -0.2,  'doubleHeart', 1.02) },
          { at: startAtWall + 2820, fn: () => this.launchMortar(2.6,   2.05, -0.2,  'skyBow', 1.02) },
        ];
      }
      return;
    }

    if (shapeId === 'forest') {
      if (isWide) {
        // 主驾 (正中心 ~0.0)：纯净巨型六角冰晶白雪花 | 副驾 (正中心 ~9.6)：盘旋暖光森林萤火虫 + 浪漫双心！
        this.showQueue = [
          { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.72, -0.15, 'snowflake',    1.0,  -3.35) },
          { at: startAtWall + 220,  fn: () => this.launchMortar(6.35,  1.78, -0.15, 'fireflyBerry', 1.04, 6.35) },
          { at: startAtWall + 460,  fn: () => this.launchMortar(3.25,  1.98, -0.2,  'snowflake',    0.98, 3.25) },
          { at: startAtWall + 680,  fn: () => this.launchMortar(12.75, 1.82, -0.15, 'doubleHeart',  0.98, 12.75) },
          { at: startAtWall + 1180, fn: () => this.launchMortar(leftCx, 1.24, 0.1,  'fireflyBerry', 1.05, leftCx) },
          { at: startAtWall + 1740, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.08); this.spawnTextFirework(rightText, 0.78, 0.36, 1.08); } },
          { at: startAtWall + 2620, fn: () => this.launchMortar(-2.15, 2.04, -0.2,  'snowflake',    1.04, -2.15) },
          { at: startAtWall + 2820, fn: () => this.launchMortar(11.45, 2.04, -0.2,  'fireflyBerry', 1.06, 11.45) },
        ];
      } else {
        this.showQueue = [
          { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.72, -0.15, 'snowflake', 1.0) },
          { at: startAtWall + 340,  fn: () => this.launchMortar(3.35,  1.75, -0.15, 'fireflyBerry', 1.02) },
          { at: startAtWall + 1150, fn: () => this.launchMortar(0.0,   1.22, 0.1,   'fireflyBerry', 1.05) },
          { at: startAtWall + 1720, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.05); this.spawnTextFirework(rightText, 0.78, 0.36, 1.05); } },
          { at: startAtWall + 2600, fn: () => this.launchMortar(-2.65, 2.0, -0.2,   'fireflyBerry', 1.02) },
          { at: startAtWall + 2820, fn: () => this.launchMortar(2.65,  2.0, -0.2,   'snowflake', 1.04) },
        ];
      }
      return;
    }

    // [01 流金星缎] 主驾 (正中心 ~0.0)：皇家超长黑金流瀑垂柳 | 副驾 (正中心 ~9.6)：粉金双心套心 + 空中丝绸蝴蝶结惊喜撞色！
    if (isWide) {
      this.showQueue = [
        { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.75, -0.2,  'goldCascade', 1.04, -3.35) },
        { at: startAtWall + 220,  fn: () => this.launchMortar(6.35,  1.82, -0.15, 'doubleHeart', 1.02, 6.35) },
        { at: startAtWall + 460,  fn: () => this.launchMortar(3.25,  1.92, -0.2,  'goldCascade', 1.0,  3.25) },
        { at: startAtWall + 680,  fn: () => this.launchMortar(12.75, 1.82, -0.15, 'skyBow',      1.0,  12.75) },
        { at: startAtWall + 1180, fn: () => this.launchMortar(leftCx, 1.24, 0.1,  'doubleHeart', 1.06, leftCx) },
        { at: startAtWall + 1740, fn: () => { this.spawnTextFirework(leftText, leftCx, 1.25, 1.08); this.spawnTextFirework(rightText, rightCx, 1.25, 1.08); } },
        { at: startAtWall + 2650, fn: () => this.launchMortar(-2.10, 2.08, -0.25, 'goldCascade', 1.08, -2.10) },
        { at: startAtWall + 2850, fn: () => this.launchMortar(11.60, 2.06, -0.2,  'doubleHeart', 1.06, 11.60) },
      ];
    } else {
      this.showQueue = [
        { at: startAtWall + 40,   fn: () => this.launchMortar(-3.35, 1.72, -0.2, 'goldCascade', 1.02) },
        { at: startAtWall + 300,  fn: () => this.launchMortar(3.35,  1.75, -0.2, 'goldCascade', 1.02) },
        { at: startAtWall + 580,  fn: () => this.launchMortar(0.0,   2.05, -0.2, 'saturn',      0.98) },
        { at: startAtWall + 1150, fn: () => this.launchMortar(0.0,   1.22, 0.1,  'goldCascade', 1.12) },
        { at: startAtWall + 1720, fn: () => { this.spawnTextFirework(leftText, 0.22, 0.36, 1.05); this.spawnTextFirework(rightText, 0.78, 0.36, 1.05); } },
        { at: startAtWall + 2650, fn: () => this.launchMortar(-2.55, 2.1,  -0.25,'goldCascade', 1.08) },
        { at: startAtWall + 2880, fn: () => this.launchMortar(2.55,  2.1,  -0.25,'goldCascade', 1.08) },
      ];
    }
  }

  /**
   * 精确 4x4 视图投影逆矩阵反投影：确保在任意全屏分辨率、主驾左屏/副驾右屏、任意视角下，手指点哪礼花就在哪一像素炸开，绝不跨屏错位！
   */
  screenToWorld(clientX, clientY) {
    this._updateCamera();
    const rect = this.canvas.getBoundingClientRect();
    const rw = Math.max(1, rect.width || this.canvas.clientWidth || window.innerWidth);
    const rh = Math.max(1, rect.height || this.canvas.clientHeight || window.innerHeight);
    const ndcX = ((clientX - rect.left) / rw) * 2.0 - 1.0;
    const ndcY = 1.0 - ((clientY - rect.top) / rh) * 2.0;

    const pv = new Float32Array(16);
    mulMat4(pv, this.projMat, this.viewMat);
    const invPV = invertMat4(pv);
    const targetZ = 0.2;

    if (invPV) {
      const unproj = (z) => {
        const x = invPV[0] * ndcX + invPV[4] * ndcY + invPV[8]  * z + invPV[12];
        const y = invPV[1] * ndcX + invPV[5] * ndcY + invPV[9]  * z + invPV[13];
        const zp = invPV[2] * ndcX + invPV[6] * ndcY + invPV[10] * z + invPV[14];
        const w = invPV[3] * ndcX + invPV[7] * ndcY + invPV[11] * z + invPV[15] || 1e-6;
        return [x / w, y / w, zp / w];
      };
      const p0 = unproj(-1.0);
      const p1 = unproj(1.0);
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz) || 1.0;
      // 沿当前相机视线的固定前方距离发射，无论 360° 怎么旋转视角，侧面与角落点击都 100% 精准炸在眼前
      const rayDist = 6.8 * this.zoom;
      return [
        p0[0] + (dx / len) * rayDist,
        p0[1] + (dy / len) * rayDist,
        p0[2] + (dz / len) * rayDist,
      ];
    }

    return [0.0, 1.2, targetZ];
  }

  _updateCamera() {
    const fovRad = (46 * Math.PI) / 180;
    const near = 0.2;
    const far = 42.0;
    const top = Math.tan(fovRad * 0.5) * near;
    const bottom = -top;

    const isPanoramic = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';

    if (!isPanoramic) {
      const aspect = this.width / Math.max(1, this.height);
      const right = top * aspect;
      perspectiveOffCenter(this.projMat, -right, right, bottom, top, near, far);

      const dist = 7.05 * this.zoom;
      const ex = Math.sin(this.manualYaw) * Math.cos(this.manualPitch) * dist;
      const ey = 0.48 + Math.sin(this.manualPitch) * dist;
      const ez = Math.cos(this.manualYaw) * Math.cos(this.manualPitch) * dist;
      lookAt(this.viewMat, [ex, ey, ez], [0, 0.20, 0], [0, 1, 0]);
    } else {
      const singleScreenAspect = this.viewMode === 'preview'
        ? (this.width * 0.5) / Math.max(1, this.height)
        : this.width / Math.max(1, this.height);
      const fullRight = top * singleScreenAspect * 2.0;

      if (this.viewMode === 'left') {
        perspectiveOffCenter(this.projMat, -fullRight, 0.0, bottom, top, near, far);
      } else if (this.viewMode === 'right') {
        perspectiveOffCenter(this.projMat, 0.0, fullRight, bottom, top, near, far);
      } else {
        const previewAspect = this.width / Math.max(1, this.height);
        const pRight = top * previewAspect;
        perspectiveOffCenter(this.projMat, -pRight, pRight, bottom, top, near, far);
      }

      const centerX = DUAL_SEAM_X;
      const dist = (this.viewMode === 'preview' ? 7.35 : 6.45) * this.zoom;
      const ex = centerX + Math.sin(this.manualYaw) * 1.6;
      const ey = 0.44 + Math.sin(this.manualPitch) * 2.0;
      lookAt(this.viewMat, [ex, ey, dist], [centerX, 0.22, 0], [0, 1, 0]);
    }
  }

  _updateFxAndLines(dt, wallNowMs, spinAngle, cyberWeight) {
    if (this.showQueue.length > 0) {
      this.showQueue = this.showQueue.filter((item) => {
        if (wallNowMs >= item.at) {
          item.fn();
          return false;
        }
        return true;
      });
    }

    let lineVertCursor = 0;
    const pushLineSeg = (x1, y1, z1, r1, g1, b1, a1, x2, y2, z2, r2, g2, b2, a2) => {
      if (lineVertCursor + 2 > this.maxLineVerts) return;
      let p = lineVertCursor * 3;
      let c = lineVertCursor * 4;
      this.linePosBuf[p] = x1; this.linePosBuf[p + 1] = y1; this.linePosBuf[p + 2] = z1;
      this.lineColBuf[c] = r1; this.lineColBuf[c + 1] = g1; this.lineColBuf[c + 2] = b1; this.lineColBuf[c + 3] = a1;

      p += 3; c += 4;
      this.linePosBuf[p] = x2; this.linePosBuf[p + 1] = y2; this.linePosBuf[p + 2] = z2;
      this.lineColBuf[c] = r2; this.lineColBuf[c + 1] = g2; this.lineColBuf[c + 2] = b2; this.lineColBuf[c + 3] = a2;
      lineVertCursor += 2;
    };

    // 1) 若处于「03 · 冰雪极光」模式，在树底旋转绘制精致的迪士尼艾莎六角冰晶雪花蕾丝法阵！
    if (cyberWeight > 0.01 && this.scatterValue < 0.85) {
      const laceSpin = -spinAngle * 0.55;
      const ca = Math.cos(laceSpin), sa = Math.sin(laceSpin);
      const pal0 = this.currentTheme.palette[0];
      const pal4 = this.currentTheme.palette[4];
      const alphaBase = cyberWeight * (1.0 - this.scatterValue) * this.introProgress * 0.58;
      const arr = this.elsaSnowflakeLines;
      for (let i = 0; i < arr.length; i += 8) {
        const x1 = arr[i] * ca - arr[i + 2] * sa;
        const y1 = arr[i + 1];
        const z1 = arr[i] * sa + arr[i + 2] * ca;
        const w1 = arr[i + 3];

        const x2 = arr[i + 4] * ca - arr[i + 6] * sa;
        const y2 = arr[i + 5];
        const z2 = arr[i + 4] * sa + arr[i + 6] * ca;

        const col = w1 > 1.1 ? pal4 : pal0;
        const a = alphaBase * w1;
        pushLineSeg(x1, y1, z1, col[0], col[1], col[2], a, x2, y2, z2, col[0], col[1], col[2], a);
      }
    }

    // 2) 确定性跨屏流星光梭（每 8.5 秒横穿主副驾双联屏，带丝滑长流光尾巴！）
    const cycleMs = 8500;
    const phaseMs = wallNowMs % cycleMs;
    if (phaseMs < 2800) {
      const u = phaseMs / 2800;
      const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
      const xStart = isWide ? -5.0 : -3.5;
      const xEnd = isWide ? 14.1 : 3.7;
      const sc = this.currentTheme.starColor;
      const segs = 10;
      for (let s = 0; s < segs; s++) {
        const u0 = Math.max(0, u - s * 0.016);
        const u1 = Math.max(0, u - (s + 1) * 0.016);
        const x0 = xStart + (xEnd - xStart) * u0;
        const y0 = 1.65 + Math.sin(u0 * Math.PI) * 0.68;
        const z0 = -0.35;
        const x1 = xStart + (xEnd - xStart) * u1;
        const y1 = 1.65 + Math.sin(u1 * Math.PI) * 0.68;
        const a0 = (1.0 - s / segs) * 0.95;
        const a1 = (1.0 - (s + 1) / segs) * 0.95;
        pushLineSeg(x0, y0, z0, sc[0] * 1.4, sc[1] * 1.3, sc[2], a0, x1, y1, z0, sc[0], sc[1], sc[2], a1);
      }
    }

    // 3) 夜空高密度发光粒子版「飞翔圣诞天马」星尘尾迹生成
    const tSec = wallNowMs / 1000;
    const rw = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const rh = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const camRx = this.viewMat[0], camRy = this.viewMat[4], camRz = this.viewMat[8];
    const camUx = this.viewMat[1], camUy = this.viewMat[5], camUz = this.viewMat[9];

    const pegasusFracX = ((tSec * 0.065) % 1.18) - 0.09;
    const pegasusFracY = 0.19 + Math.sin(tSec * 1.45) * 0.032;
    const [pegX, pegY, pegZ] = this.screenToWorld(rw * pegasusFracX, rh * pegasusFracY);

    // 圣诞双铃铛随风轻盈飘荡（柔和 8 字轨迹 + 轻微摇曳）
    const bellFracX = 0.78 + Math.sin(tSec * 0.34) * 0.10 + Math.cos(tSec * 0.19) * 0.04;
    const bellFracY = 0.22 + Math.sin(tSec * 0.52 + 0.8) * 0.065;
    const [bellX, bellY, bellZ] = this.screenToWorld(rw * bellFracX, rh * bellFracY);

    // 飞翔天马身后拖曳细碎星尘
    if (Math.random() < 0.75) {
      this._pushPoint({
        kind: 'spark',
        x: pegX - camRx * 0.45,
        y: pegY - camRy * 0.45 + (Math.random() - 0.5) * 0.16,
        z: pegZ - camRz * 0.45,
        vx: -camRx * (0.45 + Math.random() * 0.55),
        vy: (Math.random() - 0.5) * 0.25,
        vz: 0,
        size: 1.7 + Math.random() * 1.1,
        r: 4.5, g: 3.7, b: 1.9,
        phase: Math.random() * Math.PI * 2,
        age: 0,
        life: 0.85 + Math.random() * 0.4,
      });
    }

    // 3) 更新升空礼花火箭弹
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.age += dt;
      const u = Math.min(1.0, rk.age / rk.dur);
      const ease = 1.0 - Math.pow(1.0 - u, 2.1);
      const amp = rk.spiralMode ? 0.22 : 0.06;
      const freq = rk.spiralMode ? 28.0 : 18.0;
      const wobble = Math.sin(u * freq + rk.wobblePhase) * amp * (1.0 - u * 0.65);

      rk.x = rk.sx + (rk.tx - rk.sx) * ease + wobble;
      rk.y = rk.sy + (rk.ty - rk.sy) * ease;
      rk.z = rk.sz;

      rk.trail.unshift(rk.x, rk.y, rk.z);
      rk.trail.length = 24;

      for (let k = 0; k < 7; k++) {
        const idx0 = k * 3, idx1 = (k + 1) * 3;
        const a0 = (1.0 - k / 7) * 0.95;
        const a1 = (1.0 - (k + 1) / 7) * 0.95;
        pushLineSeg(
          rk.trail[idx0], rk.trail[idx0 + 1], rk.trail[idx0 + 2], 4.5, 3.4, 1.6, a0,
          rk.trail[idx1], rk.trail[idx1 + 1], rk.trail[idx1 + 2], 3.2, 1.6, 0.5, a1
        );
      }

      if (rk.age >= rk.dur) {
        this.detonateShell(rk.tx, rk.ty, rk.tz, rk.shellType, rk.scale);
        this.rockets.splice(i, 1);
      }
    }

    // 4) 更新爆炸后的金柳长拖尾流光丝 (Streamers)
    let pointCursor = 0;
    const writePoint = (x, y, z, size, r, g, b, a) => {
      if (pointCursor >= this.maxFxPoints) return;
      const o = pointCursor * 4;
      this.fxPosSize[o] = x; this.fxPosSize[o + 1] = y; this.fxPosSize[o + 2] = z; this.fxPosSize[o + 3] = size;
      this.fxColAlpha[o] = r; this.fxColAlpha[o + 1] = g; this.fxColAlpha[o + 2] = b; this.fxColAlpha[o + 3] = a;
      pointCursor++;
    };

    for (let i = this.streamers.length - 1; i >= 0; i--) {
      const s = this.streamers[i];
      s.age += dt;
      if (s.age >= s.life) {
        this.streamers.splice(i, 1);
        continue;
      }

      const damp = Math.exp(-s.drag * dt);
      s.vx *= damp;
      s.vz *= damp;
      s.vy = s.vy * damp - s.gravity * dt;

      if (s.behavior === 'firefly' && s.age > 0.35) {
        s.vx += Math.sin(s.age * 9.5 + s.seed) * 2.4 * dt;
        s.vy += Math.cos(s.age * 8.2 + s.seed * 1.3) * 1.9 * dt;
      } else if (s.behavior === 'petal' && s.age > 0.32) {
        s.vx += Math.sin(s.age * 5.2 + s.seed) * 1.45 * dt;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;

      s.trailAcc += dt;
      if (s.trailAcc >= 0.018) {
        s.trailAcc = 0;
        s.trail.unshift(s.x, s.y, s.z);
        s.trail.length = 24;
      } else {
        s.trail[0] = s.x; s.trail[1] = s.y; s.trail[2] = s.z;
      }

      const lifeLeft = 1.0 - s.age / s.life;
      const fade = Math.pow(lifeLeft, 1.25);

      // 绘制 7 节丝滑弯曲渐变长尾线！
      for (let k = 0; k < 7; k++) {
        const i0 = k * 3, i1 = (k + 1) * 3;
        const w0 = (1.0 - k / 7) * fade;
        const w1 = (1.0 - (k + 1) / 7) * fade;
        // 头部炽白金 -> 尾部深琥珀红金渐变
        const cool0 = 1.0 - k * 0.08;
        const cool1 = 1.0 - (k + 1) * 0.08;
        pushLineSeg(
          s.trail[i0], s.trail[i0 + 1], s.trail[i0 + 2], s.r, s.g * cool0, s.b * cool0 * 0.85, w0,
          s.trail[i1], s.trail[i1 + 1], s.trail[i1 + 2], s.r * 0.85, s.g * cool1 * 0.75, s.b * 0.5, w1
        );
      }

      // 丝带尖端晶亮星核 + 尾段高频银色闪烁星 (Strobe Crackle!)
      const isStrobePhase = s.strobeEnd && s.age > s.life * 0.52;
      if (isStrobePhase) {
        const blink = Math.sin(s.age * 46.0 + i * 3.7) > 0.35 ? 1.0 : 0.08;
        writePoint(s.x, s.y, s.z, 2.25 * blink, 4.8, 4.7, 4.5, fade * blink);
      } else {
        writePoint(s.x, s.y, s.z, 1.65, s.r * 1.25, s.g * 1.2, s.b * 1.15, fade);
      }
    }

    // 5) 更新爆心闪光核与高清双层文字礼花点
    for (let i = this.fxPoints.length - 1; i >= 0; i--) {
      const p = this.fxPoints[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.fxPoints.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;

      if (p.kind === 'flash') {
        const a = Math.pow(1.0 - t, 2.2);
        writePoint(p.x, p.y, p.z, p.size * (0.6 + t * 0.9), p.r, p.g, p.b, a);
      } else if (p.kind === 'glyph') {
        const snap = Math.min(1.0, dt * 11.5);
        p.x += (p.tx - p.x) * snap;
        p.y += (p.ty - p.y) * snap;
        p.z += (p.tz - p.z) * snap;

        // 后期文字笔画底部化作金色火星微垂飘落
        if (p.age > p.dripDelay) {
          p.ty -= dt * 0.28;
          p.tx += Math.sin(p.age * 3.0 + p.phase) * dt * 0.08;
        }
        const shimmer = 0.84 + 0.24 * Math.sin(p.age * 8.5 + p.phase);
        const alpha = Math.sin(Math.min(1.0, t * 6.5) * Math.PI * 0.5) * (1.0 - Math.pow(Math.max(0, (t - 0.62) / 0.38), 1.7));
        writePoint(p.x, p.y, p.z, p.size * shimmer, p.r * shimmer, p.g * shimmer, p.b * shimmer, Math.max(0, alpha));
      }
    }

    // 6) 追加绘制高密度发光粒子版「飞翔圣诞天马」与「圣诞双铃铛蝴蝶结」
    const appendMascot = (pts, cx, cy, cz, scaleMult, shimmerPhase, tiltRad = 0.0) => {
      const ct = Math.cos(tiltRad);
      const st = Math.sin(tiltRad);
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const rx = pt.x * ct - pt.y * st;
        const ry = pt.x * st + pt.y * ct;
        const lx = rx * scaleMult;
        const ly = ry * scaleMult;
        const wx = cx + camRx * lx + camUx * ly;
        const wy = cy + camRy * lx + camUy * ly;
        const wz = cz + camRz * lx + camUz * ly;
        const tw = 0.86 + 0.22 * Math.sin(tSec * 4.5 + i * 0.37 + shimmerPhase);
        writePoint(wx, wy, wz, 2.25 * tw, pt.r * 3.9 * tw, pt.g * 3.9 * tw, pt.b * 3.9 * tw, 0.94);
      }
    };
    if (this.skyArt) {
      appendMascot(this.skyArt.pegasus, pegX, pegY, pegZ, 1.0, 0.0, Math.sin(tSec * 1.45) * 0.08);
      appendMascot(this.skyArt.bells, bellX, bellY, bellZ, 0.9, 1.8, Math.sin(tSec * 0.85) * 0.16);
    }

    this.activeLineVerts = lineVertCursor;
    this.activeFxPoints = pointCursor;
  }

  _lerpColors(dt) {
    const k = Math.min(1.0, dt * 3.8);
    for (let i = 0; i < 5; i++) {
      for (let c = 0; c < 3; c++) {
        this.currentTheme.palette[i][c] += (this.targetTheme.palette[i][c] - this.currentTheme.palette[i][c]) * k;
      }
    }
    for (let c = 0; c < 3; c++) {
      this.currentTheme.starColor[c] += (this.targetTheme.starColor[c] - this.currentTheme.starColor[c]) * k;
      this.currentTheme.ringColor[c] += (this.targetTheme.ringColor[c] - this.currentTheme.ringColor[c]) * k;
    }
  }

  render(dt, audioPulse = 0) {
    const cw = this.canvas.clientWidth;
    const ch = this.canvas.clientHeight;
    if (cw > 0 && ch > 0 && (cw !== this.cssW || ch !== this.cssH)) {
      this.resize();
    }
    const gl = this.gl;
    const wallNow = Date.now();
    const wallSec = (wallNow % 86400000) / 1000.0;

    this.fpsFrames++;
    const nowPerf = performance.now();
    if (nowPerf - this.fpsLastCheck >= 1500) {
      this.currentFps = Math.round((this.fpsFrames * 1000) / (nowPerf - this.fpsLastCheck));
      this.fpsFrames = 0;
      this.fpsLastCheck = nowPerf;
      if (this.currentFps < 42 && document.hasFocus() && !document.hidden && this.dynamicDprCap > 1.25) {
        this.dynamicDprCap = Math.max(1.25, this.dynamicDprCap - 0.25);
        this.resize();
      }
      this.callbacks.onFps?.(this.currentFps, this.width, this.height);
    }

    this.introProgress = Math.min(1.0, (wallNow - this.introStartWall) / 2400.0);
    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1.0, this.morphProgress + dt * 1.25);
    }
    this.scatterValue += (this.scatterTarget - this.scatterValue) * Math.min(1.0, dt * 3.2);

    const m = this.morphProgress;
    const idA = SHAPES[this.shapeIdxA].id;
    const idB = SHAPES[this.shapeIdxB].id;
    const weightOf = (targetId) => (idA === targetId ? 1 - m : 0) + (idB === targetId ? m : 0);

    const forestMode = weightOf('forest');
    const auroraMode = weightOf('aurora');
    const bowMode = weightOf('pinkBow');

    const spinAngle = this.autoRotate ? wallSec * 0.26 : 0.0;
    const isPanoramic = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';

    this._lerpColors(dt);
    this._updateCamera();
    this._updateFxAndLines(dt, wallNow, spinAngle, auroraMode);

    // ========== PASS 1: HDR 场景渲染 ==========
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo.fbo);
    gl.viewport(0, 0, this.sceneFbo.w, this.sceneFbo.h);
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // 1A) 渲染主雕塑粒子
    gl.useProgram(this.progTree);
    gl.bindVertexArray(this.treeVao);

    const u = (name) => gl.getUniformLocation(this.progTree, name);
    gl.uniformMatrix4fv(u('u_proj'), false, this.projMat);
    gl.uniformMatrix4fv(u('u_view'), false, this.viewMat);
    gl.uniform1f(u('u_time'), wallSec);
    gl.uniform1f(u('u_morph'), m);
    gl.uniform1f(u('u_scatter'), this.scatterValue);
    gl.uniform1f(u('u_intro'), this.introProgress);
    gl.uniform1f(u('u_spinAngle'), spinAngle);
    gl.uniform1f(u('u_dpr'), this.dpr);
    gl.uniform1f(u('u_viewportH'), this.sceneFbo.h);
    gl.uniform1f(u('u_audioPulse'), audioPulse);
    gl.uniform1f(u('u_showRightExt'), isPanoramic ? 1.0 : 0.0);
    gl.uniform3f(u('u_treeOffset'), 0.0, 0.0, 0.0);
    gl.uniform1f(u('u_forestMode'), forestMode);
    gl.uniform1f(u('u_auroraMode'), auroraMode);
    gl.uniform1f(u('u_bowMode'), bowMode);

    gl.uniform3fv(u('u_pal0'), this.currentTheme.palette[0]);
    gl.uniform3fv(u('u_pal1'), this.currentTheme.palette[1]);
    gl.uniform3fv(u('u_pal2'), this.currentTheme.palette[2]);
    gl.uniform3fv(u('u_pal3'), this.currentTheme.palette[3]);
    gl.uniform3fv(u('u_pal4'), this.currentTheme.palette[4]);
    gl.uniform3fv(u('u_starColor'), this.currentTheme.starColor);
    gl.uniform3fv(u('u_ringColor'), this.currentTheme.ringColor);

    const drawCount = isPanoramic ? this.totalParticles : 52000;
    gl.drawArrays(gl.POINTS, 0, Math.floor(drawCount * this.quality.activeRatio));

    // 双屏模式下：在副驾屏幕正中央 (x = 9.6) 同步渲染同款奇境主树，确保副驾也能看见完整居中的圣诞树
    if (isPanoramic) {
      gl.uniform3f(u('u_treeOffset'), CODRIVER_CENTER_X, 0.0, 0.0);
      gl.drawArrays(gl.POINTS, 0, Math.floor(40000 * this.quality.activeRatio));
    }

    // 1B) 渲染电影级流光礼花长拖尾 & 全息几何线框 (gl.LINES)
    if (this.activeLineVerts > 0) {
      gl.useProgram(this.progLine);
      gl.bindVertexArray(this.lineVao);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufLinePos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.linePosBuf.subarray(0, this.activeLineVerts * 3));

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufLineCol);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lineColBuf.subarray(0, this.activeLineVerts * 4));

      gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, 'u_proj'), false, this.projMat);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progLine, 'u_view'), false, this.viewMat);

      gl.drawArrays(gl.LINES, 0, this.activeLineVerts);
    }

    // 1C) 渲染礼花爆心闪光、银星频闪与高清双层文字粒子
    if (this.activeFxPoints > 0) {
      gl.useProgram(this.progFx);
      gl.bindVertexArray(this.fxVao);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxPosSize.subarray(0, this.activeFxPoints * 4));

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxCol);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxColAlpha.subarray(0, this.activeFxPoints * 4));

      gl.uniformMatrix4fv(gl.getUniformLocation(this.progFx, 'u_proj'), false, this.projMat);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progFx, 'u_view'), false, this.viewMat);
      gl.uniform1f(gl.getUniformLocation(this.progFx, 'u_viewportH'), this.sceneFbo.h);
      gl.uniform1f(gl.getUniformLocation(this.progFx, 'u_dpr'), this.dpr);

      gl.drawArrays(gl.POINTS, 0, this.activeFxPoints);
    }

    gl.disable(gl.BLEND);

    // ========== PASS 2: HDR Dual-Kawase Bloom ==========
    gl.bindVertexArray(this.quadVao);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.viewport(0, 0, this.bloomA.w, this.bloomA.h);
    gl.useProgram(this.progPrefilter);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFbo.tex);
    gl.uniform1i(gl.getUniformLocation(this.progPrefilter, 'u_tex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progPrefilter, 'u_texelSize'), 1 / this.sceneFbo.w, 1 / this.sceneFbo.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.useProgram(this.progBlur);
    gl.uniform1i(gl.getUniformLocation(this.progBlur, 'u_tex'), 0);
    const tx = 1 / this.bloomA.w;
    const ty = 1 / this.bloomA.h;

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform2f(gl.getUniformLocation(this.progBlur, 'u_offset'), tx * 1.5, ty * 1.5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
    gl.uniform2f(gl.getUniformLocation(this.progBlur, 'u_offset'), tx * 3.2, ty * 3.2);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // ========== PASS 3: ACES 色调映射 + True #000000 OLED 纯黑输出 ==========
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.progComposite);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFbo.tex);
    gl.uniform1i(gl.getUniformLocation(this.progComposite, 'u_scene'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progComposite, 'u_bloom'), 1);

    gl.uniform1f(gl.getUniformLocation(this.progComposite, 'u_bloomStrength'), 0.68 + audioPulse * 0.25);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
  }
}

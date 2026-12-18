/**
 * 车载 3K OLED 双联屏星环座舱 - WebGL2 HDR 渲染与电影级多级拖尾礼花引擎 (v2)
 */

import {
  THEMES,
  SHAPES,
  QUALITY_LEVELS,
  buildParticleBuffers,
  buildElsaSnowflakeLaceLines,
  rasterizeTextToPoints,
} from './presets.js';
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
} from './shaders.js';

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
    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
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

  _pushStreamer(x, y, z, vx, vy, vz, col, life, drag = 1.85, gravity = 1.65, strobeEnd = true) {
    if (this.streamers.length >= 1500) this.streamers.shift();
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
      trail,
      trailAcc: 0,
    });
  }

  _pushPoint(pt) {
    if (this.fxPoints.length >= this.maxFxPoints - 10) this.fxPoints.shift();
    this.fxPoints.push(pt);
  }

  /**
   * 发射一枚带摇曳金尾的升空礼花弹，抵达顶点后轰然绽放不同花型！
   * shellType: 'willow' (金柳垂丝) | 'saturn' (双层牡丹星环) | 'heart' (立体玫瑰心)
   */
  launchMortar(targetX, targetY, targetZ = 0.15, shellType = 'willow', scale = 1.0) {
    const startX = targetX + (Math.random() - 0.5) * 0.55;
    const startY = -1.92;
    const flightDur = 0.52 + Math.random() * 0.14;
    const trail = [];
    for (let k = 0; k < 8; k++) trail.push(startX, startY, targetZ);

    this.rockets.push({
      sx: startX, sy: startY, sz: targetZ,
      tx: targetX, ty: targetY, tz: targetZ,
      x: startX, y: startY, z: targetZ,
      age: 0,
      dur: flightDur,
      wobblePhase: Math.random() * Math.PI * 2,
      shellType,
      scale,
      trail,
    });
    this.callbacks.onSfx?.('launch');
  }

  /**
   * 空中爆裂核心：HDR 过曝闪白核 + 冲击波星环 + 120 束长拖尾弯曲流光丝 + 二次频闪银星！
   */
  detonateShell(wx, wy, wz = 0.15, shellType = 'willow', scale = 1.0) {
    this.callbacks.onSfx?.('firework');
    const pal = this.targetTheme.palette;
    const gold = [3.9, 2.95, 1.35];
    const starC = this.targetTheme.starColor;

    // 1) 爆炸瞬间中心 HDR 炽白闪光球 (Flash Core)
    this._pushPoint({
      kind: 'flash',
      x: wx, y: wy, z: wz,
      vx: 0, vy: 0, vz: 0,
      size: 22.0 * scale,
      r: 5.5, g: 5.0, b: 4.2,
      age: 0,
      life: 0.24,
    });

    if (shellType === 'heart') {
      // 立体玫瑰金爱心礼花弹
      const count = 110;
      for (let i = 0; i < count; i++) {
        const t = (i / count) * Math.PI * 2;
        const hx = 16 * Math.pow(Math.sin(t), 3) / 16.0;
        const hy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16.0;
        const spd = (2.25 + (Math.random() - 0.5) * 0.22) * scale;
        const col = i % 3 === 0 ? [4.2, 2.2, 2.9] : [3.8, 1.3, 2.1];
        this._pushStreamer(
          wx, wy, wz,
          hx * spd, hy * spd + 0.35, (Math.random() - 0.5) * 0.55,
          col,
          1.65 + Math.random() * 0.45,
          2.05,
          1.15,
          true
        );
      }
      return;
    }

    if (shellType === 'saturn') {
      // 内层高饱和双色牡丹球 + 外圈倾斜土星金环
      const innerCount = 85;
      for (let i = 0; i < innerCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = (1.75 + Math.random() * 1.15) * scale;
        const c = pal[i % 2 === 0 ? 0 : 3];
        this._pushStreamer(
          wx, wy, wz,
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd + 0.3,
          Math.sin(phi) * Math.sin(theta) * spd,
          [c[0] * 1.45, c[1] * 1.45, c[2] * 1.45],
          1.55 + Math.random() * 0.5,
          1.95,
          1.45,
          true
        );
      }
      // 外层金色行星光环
      const ringCount = 64;
      const tilt = 0.45;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const rSpd = 3.35 * scale;
        const rx = Math.cos(a) * rSpd;
        const rz = Math.sin(a) * rSpd;
        this._pushStreamer(
          wx, wy, wz,
          rx, rz * Math.sin(tilt) + 0.25, rz * Math.cos(tilt),
          gold,
          1.85,
          2.1,
          0.95,
          true
        );
      }
      return;
    }

    // 默认王牌花型：迪士尼级「金柳锦冠垂丝礼花 (Golden Brocade Willow)」
    const count = 128;
    for (let i = 0; i < count; i++) {
      // 斐波那契球面均匀分布，告别杂乱空洞！
      const yDir = 1 - (i / (count - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - yDir * yDir));
      const theta = i * 2.39996323;
      const jitter = 0.86 + Math.random() * 0.28;
      const spd = 2.95 * scale * jitter;
      const isAccent = i % 5 === 0;
      const c = isAccent ? starC : gold;

      this._pushStreamer(
        wx, wy, wz,
        Math.cos(theta) * radiusAtY * spd,
        yDir * spd + 0.55,
        Math.sin(theta) * radiusAtY * spd,
        [c[0] * 1.25, c[1] * 1.15, c[2] * 1.05],
        1.95 + Math.random() * 0.65,
        1.72,  // 空气阻力让爆开迅速悬停并转为柔美垂柳下落！
        1.85,  // 垂柳重力弧线
        true
      );
    }
  }

  // 兼容同步接口（触屏指尖直接升空或原地炸开一朵精致礼花）
  spawnBurst(wx, wy, wz = 0.2) {
    const types = ['willow', 'saturn', 'heart'];
    const pick = types[Math.floor(Math.random() * types.length)];
    if (wy > -0.6) {
      this.launchMortar(wx, wy, wz, pick, 0.82);
    } else {
      this.detonateShell(wx, wy, wz, pick, 0.78);
    }
  }

  /**
   * 高定双层描边 + 垂落流金火星文字礼花
   */
  spawnTextFirework(text, centerX = 0.0, centerY = 1.15, scale = 1.25) {
    const pts = rasterizeTextToPoints(text, 3000);
    const starC = this.targetTheme.starColor;
    const accentC = this.targetTheme.palette[1];

    // 中心过曝冲击闪白
    this._pushPoint({
      kind: 'flash',
      x: centerX, y: centerY, z: 0.2,
      vx: 0, vy: 0, vz: 0,
      size: 28.0,
      r: 5.5, g: 4.8, b: 3.6,
      age: 0,
      life: 0.28,
    });

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const tx = centerX + p.nx * scale;
      const ty = centerY + p.ny * scale;
      const tz = (Math.random() - 0.5) * 0.06;
      const c = p.isEdge ? [4.6, 4.2, 3.3] : [accentC[0] * 1.35, accentC[1] * 1.25, accentC[2] * 1.15];

      this._pushPoint({
        kind: 'glyph',
        x: centerX + (Math.random() - 0.5) * 0.22,
        y: centerY + (Math.random() - 0.5) * 0.22,
        z: 0.1,
        tx,
        ty,
        tz,
        isEdge: p.isEdge,
        dripDelay: 1.8 + Math.random() * 1.6,
        size: p.isEdge ? (1.85 + Math.random() * 0.65) : (1.2 + Math.random() * 0.5),
        r: c[0],
        g: c[1],
        b: c[2],
        phase: Math.random() * Math.PI * 2,
        age: 0,
        life: 3.9 + Math.random() * 0.8,
      });

      // 笔画外沿随机迸射出几束流金垂柳长丝，彻底消除呆板电子屏字幕感！
      if (p.isEdge && i % 28 === 0) {
        const ang = Math.atan2(p.ny, p.nx) + (Math.random() - 0.5) * 0.5;
        const spd = 1.35 + Math.random() * 1.2;
        this._pushStreamer(
          tx, ty, tz,
          Math.cos(ang) * spd, Math.sin(ang) * spd + 0.4, (Math.random() - 0.5) * 0.8,
          starC,
          1.35 + Math.random() * 0.4,
          2.1,
          1.6,
          true
        );
      }
    }
  }

  /**
   * 交响级多发齐射礼花大秀（告别廉价单发散点！）
   */
  triggerFireworkShow(blessingText = '星河常明', startAtWall = Date.now()) {
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
    const textCx = isWide ? 4.95 : 0.0;

    if (isWide) {
      this.showQueue = [
        // 第一波：主驾与副驾左右交错升空金柳垂丝礼花
        { at: startAtWall + 40,   fn: () => this.launchMortar(-1.65, 1.65, -0.2, 'willow', 0.95) },
        { at: startAtWall + 280,  fn: () => this.launchMortar(6.65, 1.72, -0.1, 'saturn', 0.95) },
        { at: startAtWall + 550,  fn: () => this.launchMortar(1.48, 1.85, -0.2, 'heart', 0.92) },
        // 第二波：主火箭直冲副驾夜空正中央，轰然炸出双层描边流金星愿大字！
        {
          at: startAtWall + 1150,
          fn: () => {
            this.callbacks.onSfx?.('launch');
            this.launchMortar(textCx, 1.22, 0.1, 'willow', 1.12);
          },
        },
        {
          at: startAtWall + 1720,
          fn: () => {
            this.callbacks.onSfx?.('firework');
            this.spawnTextFirework(blessingText, textCx, 1.18, 1.38);
          },
        },
        // 第三波：主副驾双屏齐射锦冠谢幕礼炮
        { at: startAtWall + 2650, fn: () => this.launchMortar(-1.25, 2.05, -0.25, 'saturn', 1.02) },
        { at: startAtWall + 2850, fn: () => this.launchMortar(3.35, 2.08, -0.2, 'willow', 1.0) },
        { at: startAtWall + 3050, fn: () => this.launchMortar(6.85, 2.02, -0.2, 'heart', 0.98) },
      ];
    } else {
      this.showQueue = [
        { at: startAtWall + 40,   fn: () => this.launchMortar(-1.75, 1.55, -0.2, 'willow', 0.92) },
        { at: startAtWall + 320,  fn: () => this.launchMortar(1.75, 1.62, -0.2, 'saturn', 0.92) },
        { at: startAtWall + 950,  fn: () => this.launchMortar(0.0, 1.25, 0.1, 'willow', 1.08) },
        {
          at: startAtWall + 1520,
          fn: () => {
            this.callbacks.onSfx?.('firework');
            this.spawnTextFirework(blessingText, 0.0, 1.22, 1.22);
          },
        },
        { at: startAtWall + 2450, fn: () => this.launchMortar(-1.35, 2.05, -0.2, 'heart', 0.95) },
        { at: startAtWall + 2680, fn: () => this.launchMortar(1.35, 2.05, -0.2, 'willow', 0.98) },
      ];
    }
  }

  screenToWorld(clientX, clientY) {
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = 1 - (clientY / Math.max(1, window.innerHeight)) * 2;
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';

    if (!isWide) {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const halfH = Math.tan((46 * Math.PI) / 360) * (7.05 * this.zoom);
      const halfW = halfH * aspect;
      return [nx * halfW, 0.25 + ny * halfH, 0.25];
    }

    const dist = (this.viewMode === 'preview' ? 7.35 : 6.45) * this.zoom;
    const halfH = Math.tan((46 * Math.PI) / 360) * dist;
    const singleAspect = this.viewMode === 'preview'
      ? (window.innerWidth * 0.5) / Math.max(1, window.innerHeight)
      : window.innerWidth / Math.max(1, window.innerHeight);
    const totalHalfW = halfH * singleAspect * 2.0;

    let worldX = 2.42;
    if (this.viewMode === 'left') {
      worldX = 2.42 + ((clientX / Math.max(1, window.innerWidth)) - 1.0) * totalHalfW;
    } else if (this.viewMode === 'right') {
      worldX = 2.42 + (clientX / Math.max(1, window.innerWidth)) * totalHalfW;
    } else {
      worldX = 2.42 + nx * totalHalfW;
    }
    return [worldX, 0.25 + ny * halfH, 0.25];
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

      const centerX = 2.42;
      const dist = (this.viewMode === 'preview' ? 7.35 : 6.45) * this.zoom;
      const ex = centerX + Math.sin(this.manualYaw) * 1.8;
      const ey = 0.44 + Math.sin(this.manualPitch) * 2.2;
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
      const xStart = isWide ? -3.8 : -3.5;
      const xEnd = isWide ? 9.0 : 3.7;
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

    // 3) 更新升空礼花火箭弹
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rk = this.rockets[i];
      rk.age += dt;
      const u = Math.min(1.0, rk.age / rk.dur);
      const ease = 1.0 - Math.pow(1.0 - u, 2.1); // 升空减速至最高点悬停爆裂
      const wobble = Math.sin(u * 18.0 + rk.wobblePhase) * 0.06 * (1.0 - u);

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
        const shimmer = 0.82 + 0.28 * Math.sin(p.age * 9.0 + p.phase);
        const alpha = Math.sin(Math.min(1.0, t * 6.0) * Math.PI * 0.5) * (1.0 - Math.pow(Math.max(0, (t - 0.58) / 0.42), 1.8));
        writePoint(p.x, p.y, p.z, p.size * shimmer, p.r * shimmer, p.g * shimmer, p.b * shimmer, Math.max(0, alpha));
      }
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

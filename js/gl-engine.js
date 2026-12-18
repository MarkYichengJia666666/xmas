/**
 * 3K OLED 车载双联屏星河圣诞树 - WebGL2 HDR 渲染与物理粒子特效引擎
 */

import {
  THEMES,
  SHAPES,
  QUALITY_LEVELS,
  buildParticleBuffers,
  rasterizeTextToPoints,
} from './presets.js';
import {
  TREE_VERT,
  TREE_FRAG,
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

// 非对称透视投影矩阵（用于 32:9 左/右分屏零畸变无缝拼接）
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
    if (!gl) {
      throw new Error('当前浏览器不支持 WebGL2');
    }
    this.gl = gl;
    this.extFloat = gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');

    // 状态
    this.viewMode = 'single'; // 'single' | 'left' | 'right' | 'mirror' | 'preview'
    this.quality = QUALITY_LEVELS.ultra3k;
    this.autoRotate = true;
    this.manualYaw = 0;
    this.manualPitch = 0.05;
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

    // 相机矩阵
    this.projMat = new Float32Array(16);
    this.viewMat = new Float32Array(16);
    this.lastWorldCenter = [0, 0.22, 0];
    this.lastEye = [0, 0.42, 6.2];

    // 动态特效粒子池（最大 9,000 颗：文字烟花 + 触屏烟花 + 跨屏星鹿流星轨迹）
    this.maxFx = 9000;
    this.fxPosSize = new Float32Array(this.maxFx * 4);
    this.fxColAlpha = new Float32Array(this.maxFx * 4);
    this.fxParticles = [];
    this.showQueue = [];
    this.lastCometSlot = -1;

    // 帧率自适应稳帧器
    this.fpsFrames = 0;
    this.fpsLastCheck = performance.now();
    this.currentFps = 60;
    this.dynamicDprCap = 2.0;

    this._initPrograms();
    this._initTreeGeometry();
    this._initFxGeometry();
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
    this.progFx = createProgram(gl, FX_VERT, FX_FRAG);
    this.progPrefilter = createProgram(gl, QUAD_VERT, BLOOM_PREFILTER_FRAG);
    this.progBlur = createProgram(gl, QUAD_VERT, BLOOM_BLUR_FRAG);
    this.progComposite = createProgram(gl, QUAD_VERT, COMPOSITE_FRAG);
    this.quadVao = gl.createVertexArray();
  }

  _initTreeGeometry() {
    const gl = this.gl;
    const data = buildParticleBuffers(64000);
    this.totalParticles = data.totalCount;

    const makeBuf = (arr) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
      return b;
    };

    this.shapeBuffers = [
      makeBuf(data.posHelix),
      makeBuf(data.posPine),
      makeBuf(data.posSpire),
      makeBuf(data.posHeart),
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

  _initFxGeometry() {
    const gl = this.gl;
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

    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE && this.extFloat) {
      // 回退 RGBA8 确保所有安卓车机 WebView 100% 兼容
      this.extFloat = null;
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      return this._createFBO(w, h);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, tex, w, h };
  }

  _disposeFBO(target) {
    if (!target) return;
    this.gl.deleteFramebuffer(target.fbo);
    this.gl.deleteTexture(target.tex);
  }

  resize() {
    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
    const maxAllowedDpr = Math.min(this.quality.maxDpr, this.dynamicDprCap);
    this.dpr = Math.min(window.devicePixelRatio || 1, maxAllowedDpr);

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

  setQuality(qId) {
    if (QUALITY_LEVELS[qId]) {
      this.quality = QUALITY_LEVELS[qId];
      this.dynamicDprCap = this.quality.maxDpr;
      this.resize();
    }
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
    this.manualPitch = 0.05;
    this.zoom = 1.0;
  }

  // 在 3D 世界坐标生成绚丽星光爆裂烟花
  spawnBurst(wx, wy, wz = 0.2, count = 200, customColor = null, speedScale = 1.0) {
    const pal = this.targetTheme.palette;
    for (let i = 0; i < count; i++) {
      if (this.fxParticles.length >= this.maxFx - 20) this.fxParticles.shift();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = (0.65 + Math.random() * 2.15) * speedScale;
      const col = customColor || pal[i % pal.length];
      this.fxParticles.push({
        kind: 'spark',
        x: wx,
        y: wy,
        z: wz,
        vx: Math.sin(phi) * Math.cos(theta) * spd,
        vy: Math.cos(phi) * spd + 0.35,
        vz: Math.sin(phi) * Math.sin(theta) * spd,
        size: 1.45 + Math.random() * 1.95,
        r: col[0] * 1.35,
        g: col[1] * 1.35,
        b: col[2] * 1.35,
        age: 0,
        life: 1.25 + Math.random() * 1.05,
      });
    }
  }

  // 将文字点阵化为悬空 3D 粒子烟花绽放
  spawnTextFirework(text, centerX = 0.0, centerY = 1.15, scale = 1.28) {
    const pts = rasterizeTextToPoints(text, 2600);
    const num = pts.length / 3;
    const pal = this.targetTheme.palette;
    const starC = this.targetTheme.starColor;

    for (let i = 0; i < num; i++) {
      if (this.fxParticles.length >= this.maxFx - 10) this.fxParticles.shift();
      const tx = centerX + pts[i * 3] * scale;
      const ty = centerY + pts[i * 3 + 1] * scale;
      const tz = pts[i * 3 + 2] * scale;
      const c = i % 4 === 0 ? starC : pal[1];
      this.fxParticles.push({
        kind: 'glyph',
        x: centerX + (Math.random() - 0.5) * 0.16,
        y: centerY - 0.25 + (Math.random() - 0.5) * 0.16,
        z: 0,
        tx,
        ty,
        tz,
        size: 1.35 + Math.random() * 0.9,
        r: c[0] * 1.3,
        g: c[1] * 1.3,
        b: c[2] * 1.3,
        age: 0,
        life: 3.6 + Math.random() * 0.7,
      });
    }
  }

  /**
   * 触发完整的 3 → 2 → 1 专属文字粒子烟花大秀
   */
  triggerFireworkShow(blessingText = '平安喜乐', startAtWall = Date.now()) {
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
    // 双联屏模式下将文字烟花居中在副驾右屏星空上方 (x=4.95)，彻底避开物理双屏中缝切字！主驾同步绽放双礼花拱卫主树！
    const textCx = isWide ? 4.95 : 0.0;
    this.showQueue = [
      { at: startAtWall + 50, fn: () => { this._spawnCountdownDigit('3', textCx); this.callbacks.onSfx?.('tick'); } },
      { at: startAtWall + 1050, fn: () => { this._spawnCountdownDigit('2', textCx); this.callbacks.onSfx?.('tick'); } },
      { at: startAtWall + 2050, fn: () => { this._spawnCountdownDigit('1', textCx); this.callbacks.onSfx?.('tick'); } },
      {
        at: startAtWall + 3050,
        fn: () => {
          this.callbacks.onSfx?.('firework');
          this.spawnTextFirework(blessingText, textCx, 1.18, isWide ? 1.38 : 1.18);
          if (isWide) {
            this.spawnBurst(-1.55, 1.55, -0.2, 240, this.targetTheme.starColor, 1.28);
            this.spawnBurst(1.45, 1.65, -0.2, 240, null, 1.28);
          } else {
            this.spawnBurst(-1.65, 1.35, -0.3, 220, null, 1.25);
            this.spawnBurst(1.65, 1.35, -0.3, 220, null, 1.25);
          }
        },
      },
      {
        at: startAtWall + 4350,
        fn: () => {
          this.callbacks.onSfx?.('firework');
          if (isWide) {
            this.spawnBurst(0.0, 2.25, -0.2, 220, this.targetTheme.starColor, 1.32);
            this.spawnBurst(6.6, 1.85, 0.1, 220, null, 1.28);
          } else {
            this.spawnBurst(-0.95, 1.85, 0.1, 220, this.targetTheme.starColor, 1.3);
            this.spawnBurst(0.95, 1.75, 0.1, 220, null, 1.3);
          }
        },
      },
    ];
  }

  _spawnCountdownDigit(digit, cx) {
    const pts = rasterizeTextToPoints(digit, 900);
    const num = pts.length / 3;
    const sc = this.targetTheme.starColor;
    for (let i = 0; i < num; i++) {
      if (this.fxParticles.length >= this.maxFx - 10) this.fxParticles.shift();
      this.fxParticles.push({
        kind: 'glyph',
        x: cx,
        y: 0.75,
        z: 0.2,
        tx: cx + pts[i * 3] * 1.15,
        ty: 0.75 + pts[i * 3 + 1] * 1.15,
        tz: 0.2 + pts[i * 3 + 2],
        size: 1.65,
        r: sc[0] * 1.35,
        g: sc[1] * 1.35,
        b: sc[2] * 1.35,
        age: 0,
        life: 0.92,
      });
    }
  }

  /**
   * 屏幕点击坐标转换为 3D 世界坐标并绽放星光
   */
  screenToWorld(clientX, clientY) {
    const nx = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = 1 - (clientY / Math.max(1, window.innerHeight)) * 2;
    const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';

    if (!isWide) {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const halfH = Math.tan((46 * Math.PI) / 360) * (6.2 * this.zoom);
      const halfW = halfH * aspect;
      return [nx * halfW, 0.32 + ny * halfH, 0.35];
    }

    // 32:9 全景视口逆映射
    const dist = 6.25 * this.zoom;
    const halfH = Math.tan((46 * Math.PI) / 360) * dist;
    const singleAspect = this.viewMode === 'preview'
      ? (window.innerWidth * 0.5) / Math.max(1, window.innerHeight)
      : window.innerWidth / Math.max(1, window.innerHeight);
    const totalHalfW = halfH * singleAspect * 2.0;

    let worldX = 2.42;
    if (this.viewMode === 'left') {
      const u = (clientX / Math.max(1, window.innerWidth)) - 1.0; // -1..0
      worldX = 2.42 + u * totalHalfW;
    } else if (this.viewMode === 'right') {
      const u = clientX / Math.max(1, window.innerWidth); // 0..+1
      worldX = 2.42 + u * totalHalfW;
    } else {
      worldX = 2.42 + nx * totalHalfW;
    }
    return [worldX, 0.32 + ny * halfH, 0.35];
  }

  _updateCamera() {
    const fovRad = (46 * Math.PI) / 180;
    const near = 0.2;
    const far = 40.0;
    const top = Math.tan(fovRad * 0.5) * near;
    const bottom = -top;

    const isPanoramic = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';

    if (!isPanoramic) {
      // 单屏 / 双屏镜像同树模式
      const aspect = this.width / Math.max(1, this.height);
      const right = top * aspect;
      perspectiveOffCenter(this.projMat, -right, right, bottom, top, near, far);

      const dist = 7.05 * this.zoom;
      const ex = Math.sin(this.manualYaw) * Math.cos(this.manualPitch) * dist;
      const ey = 0.46 + Math.sin(this.manualPitch) * dist;
      const ez = Math.cos(this.manualYaw) * Math.cos(this.manualPitch) * dist;
      this.lastEye = [ex, ey, ez];
      this.lastWorldCenter = [0, 0.18, 0];
      lookAt(this.viewMat, this.lastEye, this.lastWorldCenter, [0, 1, 0]);
    } else {
      // 32:9 无畸变非对称视锥拼接：左屏 [-fullRight, 0]，右屏 [0, +fullRight]
      const singleScreenAspect = this.viewMode === 'preview'
        ? (this.width * 0.5) / Math.max(1, this.height)
        : this.width / Math.max(1, this.height);
      const fullRight = top * singleScreenAspect * 2.0;

      if (this.viewMode === 'left') {
        perspectiveOffCenter(this.projMat, -fullRight, 0.0, bottom, top, near, far);
      } else if (this.viewMode === 'right') {
        perspectiveOffCenter(this.projMat, 0.0, fullRight, bottom, top, near, far);
      } else {
        // 单屏完整预览 32:9 双联屏画卷
        const previewAspect = this.width / Math.max(1, this.height);
        const pRight = top * previewAspect;
        perspectiveOffCenter(this.projMat, -pRight, pRight, bottom, top, near, far);
      }

      const centerX = 2.42;
      const dist = (this.viewMode === 'preview' ? 7.35 : 6.25) * this.zoom;
      const ex = centerX + Math.sin(this.manualYaw) * 1.8;
      const ey = 0.34 + Math.sin(this.manualPitch) * 2.2;
      const ez = dist;
      this.lastEye = [ex, ey, ez];
      this.lastWorldCenter = [centerX, 0.24, 0];
      lookAt(this.viewMat, this.lastEye, this.lastWorldCenter, [0, 1, 0]);
    }
  }

  _updateDeterministicCrossScreenComet(wallNowMs, dt) {
    // 每 9 秒一趟从主驾左屏 (-3.8) 飞跃中缝进入副驾右屏 (+8.8) 的流金星鹿光迹
    // 完全基于设备时钟 Date.now() 计算，主副驾即使离线也 100% 毫秒级无缝跨屏！
    const cycleMs = 9000;
    const phaseMs = wallNowMs % cycleMs;
    if (phaseMs < 3600) {
      const u = phaseMs / 3600; // 0 -> 1
      const isWide = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
      const xStart = isWide ? -3.6 : -3.4;
      const xEnd = isWide ? 8.8 : 3.6;
      const headX = xStart + (xEnd - xStart) * u;
      const headY = 1.55 + Math.sin(u * Math.PI) * 0.72 + Math.sin(u * 12.0) * 0.06;
      const headZ = -0.35 + Math.cos(u * Math.PI * 1.5) * 0.45;

      // 产生彗星头部与拖尾流金星尘
      const sc = this.targetTheme.starColor;
      for (let k = 0; k < 3; k++) {
        if (this.fxParticles.length >= this.maxFx - 5) this.fxParticles.shift();
        this.fxParticles.push({
          kind: 'spark',
          x: headX - k * 0.06 + (Math.random() - 0.5) * 0.05,
          y: headY + (Math.random() - 0.5) * 0.05,
          z: headZ + (Math.random() - 0.5) * 0.05,
          vx: -0.65 - Math.random() * 0.5,
          vy: (Math.random() - 0.5) * 0.35,
          vz: (Math.random() - 0.5) * 0.25,
          size: k === 0 ? 3.2 : 1.45 + Math.random() * 1.0,
          r: sc[0] * 1.4,
          g: sc[1] * 1.35,
          b: sc[2] * 1.25,
          age: 0,
          life: 0.55 + Math.random() * 0.45,
        });
      }
    }
    void dt;
  }

  _updateFx(dt, wallNowMs) {
    // 执行定时烟花秀队列
    if (this.showQueue.length > 0) {
      this.showQueue = this.showQueue.filter((item) => {
        if (wallNowMs >= item.at) {
          item.fn();
          return false;
        }
        return true;
      });
    }

    this._updateDeterministicCrossScreenComet(wallNowMs, dt);

    let writeCount = 0;
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.fxParticles.splice(i, 1);
        continue;
      }
      const t = p.age / p.life;

      if (p.kind === 'glyph') {
        const ease = 1.0 - Math.pow(1.0 - Math.min(1.0, p.age * 2.8), 3.0);
        p.x += (p.tx - p.x) * Math.min(1.0, dt * 8.5 + ease * 0.25);
        p.y += (p.ty - p.y) * Math.min(1.0, dt * 8.5 + ease * 0.25);
        p.z += (p.tz - p.z) * Math.min(1.0, dt * 8.5);
        if (t > 0.72) {
          p.y -= dt * 0.35 * ((t - 0.72) / 0.28);
        }
      } else {
        p.vy -= 1.45 * dt; // 柔和重力抛物线
        p.vx *= (1.0 - 0.85 * dt);
        p.vz *= (1.0 - 0.85 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }

      if (writeCount < this.maxFx) {
        const alpha = p.kind === 'glyph'
          ? Math.sin(Math.min(1.0, t * 5.0) * Math.PI * 0.5) * (1.0 - Math.pow(Math.max(0, (t - 0.55) / 0.45), 2.0))
          : Math.pow(1.0 - t, 1.55);

        const o = writeCount * 4;
        this.fxPosSize[o] = p.x;
        this.fxPosSize[o + 1] = p.y;
        this.fxPosSize[o + 2] = p.z;
        this.fxPosSize[o + 3] = p.size * (p.kind === 'glyph' ? 1.0 : (1.0 - t * 0.35));

        this.fxColAlpha[o] = p.r;
        this.fxColAlpha[o + 1] = p.g;
        this.fxColAlpha[o + 2] = p.b;
        this.fxColAlpha[o + 3] = Math.max(0, alpha);
        writeCount++;
      }
    }
    this.activeFxCount = writeCount;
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
    // 使用确定性系统时间秒数（模 86400 保持 float32 高精度且主副驾绝对同相！）
    const wallSec = ((wallNow % 86400000) / 1000.0);

    // 帧率巡航监控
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

    // 状态推进
    this.introProgress = Math.min(1.0, (wallNow - this.introStartWall) / 2600.0);
    if (this.morphProgress < 1.0) {
      this.morphProgress = Math.min(1.0, this.morphProgress + dt * 1.15);
    }
    this.scatterValue += (this.scatterTarget - this.scatterValue) * Math.min(1.0, dt * 3.2);
    this._lerpColors(dt);
    this._updateCamera();
    this._updateFx(dt, wallNow);

    const spinAngle = this.autoRotate ? wallSec * 0.26 : 0.0;
    const isPanoramic = this.viewMode === 'left' || this.viewMode === 'right' || this.viewMode === 'preview';
    const isHeartA = SHAPES[this.shapeIdxA].id === 'heartTree' ? 1.0 : 0.0;
    const isHeartB = SHAPES[this.shapeIdxB].id === 'heartTree' ? 1.0 : 0.0;
    const heartMode = isHeartA * (1.0 - this.morphProgress) + isHeartB * this.morphProgress;

    // ========== PASS 1: 渲染 HDR 3D 粒子场景 -> sceneFbo ==========
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFbo.fbo);
    gl.viewport(0, 0, this.sceneFbo.w, this.sceneFbo.h);
    gl.clearColor(0.0, 0.0, 0.0, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // 纯正 HDR 光子叠加混合

    gl.useProgram(this.progTree);
    gl.bindVertexArray(this.treeVao);

    const u = (name) => gl.getUniformLocation(this.progTree, name);
    gl.uniformMatrix4fv(u('u_proj'), false, this.projMat);
    gl.uniformMatrix4fv(u('u_view'), false, this.viewMat);
    gl.uniform1f(u('u_time'), wallSec);
    gl.uniform1f(u('u_morph'), this.morphProgress);
    gl.uniform1f(u('u_scatter'), this.scatterValue);
    gl.uniform1f(u('u_intro'), this.introProgress);
    gl.uniform1f(u('u_spinAngle'), spinAngle);
    gl.uniform1f(u('u_dpr'), this.dpr);
    gl.uniform1f(u('u_viewportH'), this.sceneFbo.h);
    gl.uniform1f(u('u_audioPulse'), audioPulse);
    gl.uniform1f(u('u_showRightExt'), isPanoramic ? 1.0 : 0.0);
    gl.uniform1f(u('u_heartMode'), heartMode);

    gl.uniform3fv(u('u_pal0'), this.currentTheme.palette[0]);
    gl.uniform3fv(u('u_pal1'), this.currentTheme.palette[1]);
    gl.uniform3fv(u('u_pal2'), this.currentTheme.palette[2]);
    gl.uniform3fv(u('u_pal3'), this.currentTheme.palette[3]);
    gl.uniform3fv(u('u_pal4'), this.currentTheme.palette[4]);
    gl.uniform3fv(u('u_starColor'), this.currentTheme.starColor);
    gl.uniform3fv(u('u_ringColor'), this.currentTheme.ringColor);

    const drawCount = isPanoramic ? this.totalParticles : 55000;
    gl.drawArrays(gl.POINTS, 0, Math.floor(drawCount * this.quality.activeRatio));

    // 渲染动态烟花与跨屏星鹿粒子
    if (this.activeFxCount > 0) {
      gl.useProgram(this.progFx);
      gl.bindVertexArray(this.fxVao);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxPos);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxPosSize.subarray(0, this.activeFxCount * 4));

      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufFxCol);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fxColAlpha.subarray(0, this.activeFxCount * 4));

      gl.uniformMatrix4fv(gl.getUniformLocation(this.progFx, 'u_proj'), false, this.projMat);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progFx, 'u_view'), false, this.viewMat);
      gl.uniform1f(gl.getUniformLocation(this.progFx, 'u_viewportH'), this.sceneFbo.h);
      gl.uniform1f(gl.getUniformLocation(this.progFx, 'u_dpr'), this.dpr);

      gl.drawArrays(gl.POINTS, 0, this.activeFxCount);
    }

    gl.disable(gl.BLEND);

    // ========== PASS 2: HDR Bloom 提取与 Dual-Kawase 模糊 ==========
    gl.bindVertexArray(this.quadVao);

    // 2a. Prefilter -> bloomA
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.viewport(0, 0, this.bloomA.w, this.bloomA.h);
    gl.useProgram(this.progPrefilter);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFbo.tex);
    gl.uniform1i(gl.getUniformLocation(this.progPrefilter, 'u_tex'), 0);
    gl.uniform2f(gl.getUniformLocation(this.progPrefilter, 'u_texelSize'), 1 / this.sceneFbo.w, 1 / this.sceneFbo.h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // 2b. Kawase 迭代模糊 (bloomA -> bloomB -> bloomA)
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

    // ========== PASS 3: ACES 色调映射 + True #000000 OLED 纯黑合成 ==========
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.progComposite);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFbo.tex);
    gl.uniform1i(gl.getUniformLocation(this.progComposite, 'u_scene'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progComposite, 'u_bloom'), 1);

    gl.uniform1f(gl.getUniformLocation(this.progComposite, 'u_bloomStrength'), 0.62 + audioPulse * 0.25);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindVertexArray(null);
  }
}

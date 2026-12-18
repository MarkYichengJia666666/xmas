/**
 * 3K OLED 车载双联屏星河圣诞树 - 主控制器
 */

import { THEMES, SHAPES } from './presets.js';
import { CarXmasEngine } from './gl-engine.js';
import { CockpitAudio } from './audio.js';
import { DualScreenSync, loadConfig, saveConfig } from './sync.js';

const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(msg, duration = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function getChristmasCountdownText() {
  const now = new Date();
  const yr = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const target = new Date(yr, 11, 25, 0, 0, 0);
  const diffDays = Math.ceil((target - now) / 86400000);
  if (diffDays === 0 || (now.getMonth() === 11 && now.getDate() === 25)) return '🎄 Merry Christmas!';
  if (diffDays > 0 && diffDays <= 30) return `🎄 距圣诞还有 ${diffDays} 天`;
  return '❄️ 冬日星愿季';
}

function main() {
  const canvas = $('gl-canvas');
  const cfg = loadConfig();

  // URL 查询参数也支持直接指定屏幕角色 (?role=left / ?role=right / ?role=preview)
  const urlQuery = new URLSearchParams(location.search);
  const initialRole = urlQuery.get('role') || 'single';

  const audio = new CockpitAudio(() => {
    // 拍手声控触发烟花并跨屏广播
    triggerLocalAndRemoteFirework(false);
  });

  const engine = new CarXmasEngine(canvas, {
    onSfx: (type) => audio.playSfx(type),
    onFps: (fps, w, h) => updateStatusPill(fps, w, h),
  });

  const sync = new DualScreenSync((type, payload) => {
    if (type === 'peerStatus') {
      updateStatusPill(engine.currentFps, engine.width, engine.height);
    } else if (type === 'setShape') {
      cfg.shape = payload.shape;
      engine.setShape(cfg.shape);
      refreshShapeButtons();
    } else if (type === 'setTheme') {
      cfg.theme = payload.theme;
      applyThemeUI(cfg.theme);
      engine.setTheme(cfg.theme);
    } else if (type === 'setScatter') {
      const scattered = engine.toggleScatter(payload.val);
      $('btn-scatter').textContent = scattered ? '🎄 聚合成树' : '🌌 星云散开';
    } else if (type === 'fireworkShow') {
      engine.triggerFireworkShow(payload.text || cfg.fireworkText, payload.at || Date.now());
    } else if (type === 'burst') {
      engine.spawnBurst(payload.x, payload.y, payload.z || 0.25, 190);
      audio.playSfx('spark');
    } else if (type === 'updateConfig') {
      Object.assign(cfg, payload);
      applyTextConfigToDOM();
      engine.setTheme(cfg.theme);
      engine.setShape(cfg.shape);
      applyThemeUI(cfg.theme);
      refreshShapeButtons();
    }
  });

  function updateStatusPill(fps = 60, w = engine.width, h = engine.height) {
    const connected = sync.isPeerConnected();
    const resLabel = `${w}×${h}`;
    if (engine.viewMode === 'left' || engine.viewMode === 'right') {
      $('sync-pill').textContent = connected
        ? `🟢 双屏已实时同频 · ${resLabel} (${fps}fps)`
        : `🕒 双屏时钟同步就绪 · ${resLabel} (${fps}fps)`;
    } else if (engine.viewMode === 'preview') {
      $('sync-pill').textContent = `🚘 32:9 双联屏拼接预览 · ${resLabel} (${fps}fps)`;
    } else {
      $('sync-pill').textContent = `✦ OLED 纯黑渲染 · ${resLabel} (${fps}fps)`;
    }
  }

  // 构建四大树形按钮
  const shapeGroup = $('shape-group');
  SHAPES.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dock-btn';
    btn.dataset.shape = s.id;
    btn.textContent = s.name;
    btn.addEventListener('click', () => {
      cfg.shape = s.id;
      engine.setShape(s.id);
      refreshShapeButtons();
      saveConfig(cfg);
      sync.broadcast('setShape', { shape: s.id });
    });
    shapeGroup.appendChild(btn);
  });

  function refreshShapeButtons() {
    shapeGroup.querySelectorAll('.dock-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.shape === cfg.shape);
    });
  }

  // 构建五套主题色卡圆点
  const themeGroup = $('theme-group');
  THEMES.forEach((t) => {
    const sw = document.createElement('button');
    sw.type = 'button';
    sw.className = 'swatch-btn';
    sw.dataset.theme = t.id;
    sw.title = t.name;
    sw.style.background = t.swatch;
    sw.addEventListener('click', () => {
      cfg.theme = t.id;
      engine.setTheme(t.id);
      applyThemeUI(t.id);
      saveConfig(cfg);
      sync.broadcast('setTheme', { theme: t.id });
      showToast(`已切换主题：${t.name}`);
    });
    themeGroup.appendChild(sw);
  });

  function applyThemeUI(themeId) {
    const t = THEMES.find((x) => x.id === themeId) || THEMES[0];
    document.documentElement.style.setProperty('--accent', t.accent);
    document.documentElement.style.setProperty('--text-glow', t.textGlow);
    themeGroup.querySelectorAll('.swatch-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === t.id);
    });
  }

  function applyTextConfigToDOM() {
    const badgeBtn = $('btn-edit-quick');
    if (cfg.badge && cfg.badge.trim()) {
      $('badge-text').textContent = cfg.badge.trim();
      badgeBtn.classList.remove('hidden');
    } else {
      badgeBtn.classList.add('hidden');
    }
    $('hero-title').textContent = cfg.title || 'Merry Christmas';
    $('hero-subtitle').textContent = cfg.subtitle || '';
    $('codriver-to').textContent = cfg.codriverTo || '致副驾专属';
    $('codriver-note').textContent = cfg.codriverNote || '';
    $('xmas-countdown').textContent = getChristmasCountdownText();
  }

  function applyViewMode(mode) {
    engine.setViewMode(mode);
    $('select-view-mode').value = mode;

    // 副驾右屏隐藏主驾左上角重复大标题，展示副驾专属星愿卡，且自动静音防回声
    const isRight = mode === 'right';
    const isPreview = mode === 'preview';

    $('hero-header').classList.toggle('hidden', isRight);
    $('codriver-card').classList.toggle('hidden', !(isRight || isPreview));
    $('preview-bezel').classList.toggle('hidden', !isPreview);
    document.body.classList.toggle('has-codriver-card', isRight || isPreview);

    audio.setRoleMuted(isRight);
    updateStatusPill(engine.currentFps, engine.width, engine.height);

    if (mode === 'left') {
      showToast('主驾左屏就绪：在副驾打开同一网址并选「副驾右屏」即可跨屏联动');
    } else if (mode === 'right') {
      showToast('副驾右屏就绪：已自动静音避免双屏回声，画面与主驾实时同步');
    } else if (mode === 'preview') {
      showToast('32:9 双联屏拼接预览：模拟理想主驾+副驾双屏完整跨屏效果');
    }
  }

  // 初始化配置
  engine.setShape(cfg.shape);
  engine.setTheme(cfg.theme);
  applyThemeUI(cfg.theme);
  refreshShapeButtons();
  applyTextConfigToDOM();
  if (['single', 'left', 'right', 'mirror', 'preview'].includes(initialRole)) {
    applyViewMode(initialRole);
  }

  // 控制栏按钮事件
  $('btn-scatter').addEventListener('click', () => {
    const scattered = engine.toggleScatter();
    $('btn-scatter').textContent = scattered ? '🎄 聚合成树' : '🌌 星云散开';
    sync.broadcast('setScatter', { val: scattered ? 1.0 : 0.0 });
  });

  function triggerLocalAndRemoteFirework(withCountdown = true) {
    if (withCountdown) {
      const startAt = Date.now() + 80;
      engine.triggerFireworkShow(cfg.fireworkText, startAt);
      sync.broadcast('fireworkShow', { text: cfg.fireworkText, at: startAt });
    } else {
      const isWide = ['left', 'right', 'preview'].includes(engine.viewMode);
      const wx = (isWide ? 2.42 : 0) + (Math.random() - 0.5) * (isWide ? 4.5 : 2.2);
      const wy = 0.8 + Math.random() * 1.1;
      engine.spawnBurst(wx, wy, 0.25, 240);
      audio.playSfx('firework');
      sync.broadcast('burst', { x: wx, y: wy, z: 0.25 });
    }
  }

  $('btn-fireworks').addEventListener('click', () => triggerLocalAndRemoteFirework(true));
  $('btn-card-firework').addEventListener('click', () => triggerLocalAndRemoteFirework(true));

  $('select-view-mode').addEventListener('change', (e) => {
    applyViewMode(e.target.value);
  });

  $('btn-music').addEventListener('click', () => {
    const on = audio.toggleMusic();
    $('btn-music').classList.toggle('active', on);
    if (on) showToast(`正在播放：${audio.getCurrentSongName()}`);
  });

  $('btn-next-song').addEventListener('click', () => {
    const name = audio.nextSong();
    $('btn-music').classList.add('active');
    showToast(`切歌：${name}`);
  });

  $('btn-clap').addEventListener('click', async () => {
    const res = await audio.toggleMicClap();
    $('btn-clap').classList.toggle('active', res.active);
    showToast(res.msg, 3400);
  });

  $('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        showToast('请点击车机浏览器右上角自带的全屏图标进入沉浸全屏');
      });
    } else {
      document.exitFullscreen?.();
    }
  });

  // 纯净出片模式 & 7秒无操作自动隐身底部栏
  let pureMode = false;
  let idleTimer = null;

  function resetIdleTimer() {
    document.body.classList.remove('ui-auto-idle');
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if ($('modal-backdrop').classList.contains('hidden')) {
        document.body.classList.add('ui-auto-idle');
      }
    }, 7500);
  }

  function setPureMode(on) {
    pureMode = on;
    document.body.classList.toggle('pure-shot-mode', pureMode);
    $('btn-wake-ui').classList.toggle('hidden', !pureMode);
    if (pureMode) showToast('已进入纯净出片模式：按钮已全部隐身，轻点右下角可唤回');
  }

  $('btn-pure-toggle').addEventListener('click', () => setPureMode(true));
  $('btn-wake-ui').addEventListener('click', () => {
    setPureMode(false);
    resetIdleTimer();
  });

  window.addEventListener('pointermove', resetIdleTimer, { passive: true });
  window.addEventListener('pointerdown', resetIdleTimer, { passive: true });
  resetIdleTimer();

  // 定制弹窗
  function openModal() {
    $('inp-badge').value = cfg.badge;
    $('inp-title').value = cfg.title;
    $('inp-subtitle').value = cfg.subtitle;
    $('inp-firework').value = cfg.fireworkText;
    $('inp-codriver-to').value = cfg.codriverTo;
    $('inp-codriver-note').value = cfg.codriverNote;
    $('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('modal-backdrop').classList.add('hidden');
  }

  function collectModalInputs() {
    cfg.badge = $('inp-badge').value.trim();
    cfg.title = $('inp-title').value.trim() || 'Merry Christmas';
    cfg.subtitle = $('inp-subtitle').value.trim();
    cfg.fireworkText = $('inp-firework').value.trim() || '平安喜乐';
    cfg.codriverTo = $('inp-codriver-to').value.trim() || '致副驾专属';
    cfg.codriverNote = $('inp-codriver-note').value.trim();
    applyTextConfigToDOM();
    const shareUrl = saveConfig(cfg);
    sync.broadcast('updateConfig', cfg);
    return shareUrl;
  }

  $('btn-customize').addEventListener('click', openModal);
  $('btn-edit-quick').addEventListener('click', openModal);
  $('btn-modal-close').addEventListener('click', closeModal);
  $('modal-backdrop').addEventListener('click', (e) => {
    if (e.target === $('modal-backdrop')) closeModal();
  });

  $('btn-copy-link').addEventListener('click', async () => {
    const url = collectModalInputs();
    try {
      await navigator.clipboard.writeText(url);
      showToast('专属配置链接已复制！可用理想 App 扫码直接发送到车机浏览器');
    } catch (_e) {
      showToast('配置已写入当前浏览器地址栏，直接复制网址即可');
    }
  });

  $('btn-save-fire').addEventListener('click', () => {
    collectModalInputs();
    closeModal();
    triggerLocalAndRemoteFirework(true);
  });

  // 画布触控 / 拖拽旋转 / 轻点指尖放烟花
  let dragging = false;
  let downX = 0;
  let downY = 0;
  let lastX = 0;
  let lastY = 0;
  let movedDist = 0;

  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    movedDist = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    movedDist += Math.hypot(dx, dy);

    engine.manualYaw -= dx * 0.0045;
    engine.manualPitch = Math.max(-0.38, Math.min(0.65, engine.manualPitch + dy * 0.0035));
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (movedDist < 10 && Math.hypot(e.clientX - downX, e.clientY - downY) < 10) {
      const [wx, wy, wz] = engine.screenToWorld(e.clientX, e.clientY);
      engine.spawnBurst(wx, wy, wz, 210);
      audio.playSfx('spark');
      sync.broadcast('burst', { x: wx, y: wy, z: wz });
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    engine.zoom = Math.max(0.58, Math.min(1.65, engine.zoom + e.deltaY * 0.0008));
  }, { passive: false });

  // 键盘快捷键（方便电脑端调试录屏）
  window.addEventListener('keydown', (e) => {
    if (!$('modal-backdrop').classList.contains('hidden')) return;
    const k = e.key.toLowerCase();
    if (k === 'h') setPureMode(!pureMode);
    else if (k === 'f') $('btn-fullscreen').click();
    else if (k === 'm') $('btn-music').click();
    else if (k === 'n') $('btn-next-song').click();
    else if (k === 'x') $('btn-scatter').click();
    else if (k === ' ') { e.preventDefault(); engine.autoRotate = !engine.autoRotate; }
    else if (k === 'r') { engine.resetCamera(); engine.replayIntro(); }
  });

  window.addEventListener('resize', () => engine.resize());

  // 主渲染循环
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const pulse = audio.update(dt);
    engine.render(dt, pulse);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();

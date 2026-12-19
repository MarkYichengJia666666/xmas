/**
 * 车载 3K OLED 双联屏光影装置 - Bento 座舱中控交互逻辑 (v2)
 */

import { THEMES, SHAPES } from './presets.js?v=20261219v4';
import { CarXmasEngine } from './gl-engine.js?v=20261219v4';
import { CockpitAudio } from './audio.js?v=20261219v4';
import { DualScreenSync, loadConfig, saveConfig } from './sync.js?v=20261219v4';

const $ = (id) => document.getElementById(id);

let toastTimer = null;
function showToast(msg, duration = 2600) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function updateCockpitClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const clockEl = $('hud-clock');
  if (clockEl) clockEl.textContent = `${hh}:${mm}`;
}

function getCountdownBadge() {
  const now = new Date();
  const yr = now.getMonth() === 11 && now.getDate() > 25 ? now.getFullYear() + 1 : now.getFullYear();
  const target = new Date(yr, 11, 25, 0, 0, 0);
  const diffDays = Math.ceil((target - now) / 86400000);
  if (diffDays === 0 || (now.getMonth() === 11 && now.getDate() === 25)) return 'DEC 25 · TODAY';
  if (diffDays > 0 && diffDays <= 30) return `T-${diffDays} DAYS · DEC 25`;
  return 'WINTER EDITION';
}

function main() {
  const canvas = $('gl-canvas');
  const cfg = loadConfig();
  if (!SHAPES.some((s) => s.id === cfg.shape)) cfg.shape = SHAPES[0].id;
  if (!THEMES.some((t) => t.id === cfg.theme)) cfg.theme = THEMES[0].id;

  updateCockpitClock();
  window.setInterval(updateCockpitClock, 15000);

  const urlQuery = new URLSearchParams(location.search);
  let savedTabRole = null;
  try {
    savedTabRole = sessionStorage.getItem('li_car_xmas_tab_role');
  } catch (_e) {}
  const initialRole = urlQuery.get('role') || savedTabRole || 'single';

  const audio = new CockpitAudio(() => {
    triggerLocalAndRemoteFirework(false);
    showToast('👏 感应到拍手声！已发射专属礼花', 1500);
  });

  const engine = new CarXmasEngine(canvas, {
    onSfx: (type) => audio.playSfx(type),
    onFps: (fps, w, h) => updateTelemetry(fps, w, h),
  });

  const sync = new DualScreenSync((type, payload) => {
    if (type === 'peerStatus') {
      updateTelemetry(engine.currentFps, engine.width, engine.height);
    } else if (type === 'setShape') {
      cfg.shape = payload.shape;
      if (payload.theme) {
        cfg.theme = payload.theme;
        engine.setTheme(cfg.theme);
        applyThemeUI(cfg.theme);
      }
      engine.setShape(cfg.shape);
      refreshShapeTiles();
    } else if (type === 'setTheme') {
      cfg.theme = payload.theme;
      applyThemeUI(cfg.theme);
      engine.setTheme(cfg.theme);
    } else if (type === 'setScatter') {
      const scattered = engine.toggleScatter(payload.val);
      syncScatterButtonUI(scattered);
    } else if (type === 'fireworkShow') {
      engine.triggerFireworkShow(payload.leftText || payload.text || cfg.fireworkText, payload.rightText || cfg.rightText, payload.at || Date.now());
    } else if (type === 'burst') {
      engine.spawnBurst(payload.x, payload.y, payload.z ?? 0.2, payload.pick || null);
    } else if (type === 'setPure') {
      applyLocalPureMode(!!payload.on, false);
    } else if (type === 'updateConfig') {
      Object.assign(cfg, payload);
      applyTextConfigToDOM();
      engine.setTheme(cfg.theme);
      engine.setShape(cfg.shape);
      applyThemeUI(cfg.theme);
      refreshShapeTiles();
    }
  });

  function updateTelemetry(fps = 60, w = engine.width, h = engine.height) {
    const connected = sync.isPeerConnected();
    const res = `${w}×${h}`;
    if (engine.viewMode === 'left' || engine.viewMode === 'right') {
      $('sync-pill').textContent = connected
        ? `SYNC LINKED · ${res} · ${fps}FPS`
        : `CLOCK SYNC · ${res} · ${fps}FPS`;
    } else if (engine.viewMode === 'preview') {
      $('sync-pill').textContent = `32:9 COCKPIT · ${res} · ${fps}FPS`;
    } else {
      $('sync-pill').textContent = `OLED ${res} · ${fps}FPS`;
    }
  }

  // 构建 2x2 四大奇境 Bento 方砖（切换奇境时自动联动该奇境专属代表光谱，视觉差异最大化！）
  const shapeGroup = $('shape-group');
  SHAPES.forEach((s) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'sculpture-tile';
    tile.dataset.shape = s.id;
    tile.innerHTML = `<span class="tile-idx">${s.index} · SCENE</span><span class="tile-name">${s.name}</span>`;
    tile.title = s.desc;
    tile.addEventListener('click', () => {
      cfg.shape = s.id;
      if (s.defaultTheme) {
        cfg.theme = s.defaultTheme;
        engine.setTheme(cfg.theme);
        applyThemeUI(cfg.theme);
      }
      engine.setShape(s.id);
      refreshShapeTiles();
      saveConfig(cfg);
      sync.broadcast('setShape', { shape: s.id, theme: cfg.theme });
      showToast(`${s.index} ${s.name} — ${s.desc}`);
    });
    shapeGroup.appendChild(tile);
  });

  const FIREWORK_META = {
    ribbon:  { short: '皇家金瀑垂柳', dual: '主驾皇家金瀑 × 副驾粉金双心蝴蝶结', full: '👑 皇家金瀑垂柳 + 星环金冕' },
    forest:  { short: '六角冰晶雪花', dual: '主驾六角雪花 × 副驾森林流萤双心', full: '❄️ 六角冰晶雪花 + 森林流萤' },
    aurora:  { short: '艾莎扇射钻星', dual: '主驾八芒钻星 × 副驾极光双冕蝴蝶结', full: '💎 城堡五发扇射 + 八芒钻星' },
    pinkBow: { short: '空中蝴蝶结双心', dual: '主驾香槟星环 × 副驾满屏蝴蝶结双心', full: '🎀 空中立体蝴蝶结 + 双心花雨' },
  };

  function syncScatterButtonUI(scattered) {
    $('btn-form-tree')?.classList.toggle('active', !scattered);
    $('btn-form-galaxy')?.classList.toggle('active', scattered);
  }

  function refreshShapeTiles() {
    shapeGroup.querySelectorAll('.sculpture-tile').forEach((b) => {
      b.classList.toggle('active', b.dataset.shape === cfg.shape);
    });
    const meta = FIREWORK_META[cfg.shape] || FIREWORK_META.ribbon;
    const fwWord = (cfg.fireworkText || '平安喜乐').slice(0, 8);
    const isWide = ['left', 'right', 'preview'].includes(engine.viewMode);
    const badgeEl = $('fw-exclusive-badge');
    if (badgeEl) {
      badgeEl.textContent = isWide
        ? `双屏分区：${meta.dual} +「${fwWord}」`
        : `专属花型：${meta.full} +「${fwWord}」`;
    }
    const singleSub = $('single-fw-sub');
    if (singleSub) singleSub.textContent = isWide ? '主副屏同时各放一发' : `立放：${meta.short}`;
    const guideText = $('touch-guide-text');
    if (guideText) {
      guideText.textContent = isWide
        ? `👆 轻点夜空连发专属礼花 · 左右拖拽可 360° 环视`
        : `👆 轻点夜空连发「${meta.short}」礼花 · 左右拖拽可 360° 环视`;
    }
  }

  // 构建五道金属光谱长条带（替代圆点）
  const themeGroup = $('theme-group');
  THEMES.forEach((t) => {
    const bar = document.createElement('button');
    bar.type = 'button';
    bar.className = 'spectrum-bar-btn';
    bar.dataset.theme = t.id;
    bar.title = `${t.code} ${t.name}`;
    bar.innerHTML = `<span class="bar-fill" style="background:${t.barGradient}"></span>`;
    bar.addEventListener('click', () => {
      cfg.theme = t.id;
      engine.setTheme(t.id);
      applyThemeUI(t.id);
      saveConfig(cfg);
      sync.broadcast('setTheme', { theme: t.id });
      showToast(`光谱切换：${t.name}`);
    });
    themeGroup.appendChild(bar);
  });

  function applyThemeUI(themeId) {
    const t = THEMES.find((x) => x.id === themeId) || THEMES[0];
    document.documentElement.style.setProperty('--accent', t.accent);
    themeGroup.querySelectorAll('.spectrum-bar-btn').forEach((b) => {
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
    $('hero-title').textContent = cfg.title || '星 河 入 座 舱';
    $('hero-subtitle').textContent = cfg.subtitle || '';
    const leftEl = $('side-text-left');
    const rightEl = $('side-text-right');
    if (leftEl) leftEl.textContent = cfg.fireworkText || '';
    if (rightEl) rightEl.textContent = cfg.rightText || '';
    $('codriver-to').textContent = cfg.codriverTo || 'CO-DRIVER · 副驾专属铭牌';
    $('codriver-note').textContent = cfg.codriverNote || '';
    $('xmas-countdown').textContent = getCountdownBadge();
    refreshShapeTiles();
  }

  function applyViewMode(mode) {
    engine.setViewMode(mode);
    $('select-view-mode').value = mode;
    document.querySelectorAll('.role-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.role === mode);
    });
    try {
      sessionStorage.setItem('li_car_xmas_tab_role', mode);
    } catch (_e) {}

    const isRight = mode === 'right';
    const isPreview = mode === 'preview';

    $('hud-topbar').classList.toggle('hidden', isRight);
    $('codriver-card').classList.toggle('hidden', !(isRight || isPreview));
    $('preview-bezel').classList.toggle('hidden', !isPreview);

    audio.setRoleMuted(isRight);
    updateTelemetry(engine.currentFps, engine.width, engine.height);
    refreshShapeTiles();

    if (mode === 'left') {
      showToast('已切换「副驾专属」模式：专属视角与烟花已就绪');
    } else if (mode === 'preview') {
      showToast('已切换 32:9 双联屏全景拼接预览');
    }
  }

  document.querySelectorAll('.role-pill').forEach((btn) => {
    btn.addEventListener('click', () => applyViewMode(btn.dataset.role));
  });

  // 折叠与展开左侧中控坞
  const consoleEl = $('bento-console');
  const expandBtn = $('btn-expand-console');
  $('btn-collapse-console').addEventListener('click', () => {
    consoleEl.classList.add('collapsed');
    expandBtn.classList.remove('hidden');
  });
  expandBtn.addEventListener('click', () => {
    consoleEl.classList.remove('collapsed');
    expandBtn.classList.add('hidden');
  });

  // 初始化状态
  engine.setShape(cfg.shape);
  engine.setTheme(cfg.theme);
  applyThemeUI(cfg.theme);
  refreshShapeTiles();
  applyTextConfigToDOM();
  if (['single', 'left', 'preview'].includes(initialRole)) {
    applyViewMode(initialRole);
  }

  function setScatterMode(wantGalaxy) {
    const val = wantGalaxy ? 1.0 : 0.0;
    engine.toggleScatter(val);
    syncScatterButtonUI(wantGalaxy);
    sync.broadcast('setScatter', { val });
    showToast(wantGalaxy ? '🌌 已散成 360° 漫天星河（拖拽画面可漫游）' : '🎄 已重新聚回立体圣诞树');
  }

  $('btn-form-tree')?.addEventListener('click', () => setScatterMode(false));
  $('btn-form-galaxy')?.addEventListener('click', () => setScatterMode(true));

  $('btn-single-shell')?.addEventListener('click', () => {
    triggerLocalAndRemoteFirework(false);
  });

  function selectFireworkStyle(shellId) {
    engine.setPreferredShell(shellId);
    document.querySelectorAll('.fw-style-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.shell === shellId);
    });
    if (shellId !== 'auto') {
      triggerLocalAndRemoteFirework(false);
    }
  }

  document.querySelectorAll('.fw-style-pill').forEach((btn) => {
    btn.addEventListener('click', () => selectFireworkStyle(btn.dataset.shell));
  });

  function triggerLocalAndRemoteFirework(fullShow = true, forceSide = null) {
    if (fullShow) {
      const startAt = Date.now() + 60;
      engine.triggerFireworkShow(cfg.fireworkText, cfg.rightText, startAt);
      sync.broadcast('fireworkShow', { leftText: cfg.fireworkText, rightText: cfg.rightText, at: startAt });
    } else {
      const isWide = ['left', 'right', 'preview'].includes(engine.viewMode);
      if (isWide) {
        // 主驾正中心 (~0.0) 放一发主驾礼花 + 副驾正中心 (~9.35) 放一发浪漫偏爱礼花，严丝合缝居中，绝不跨屏错位！
        if (forceSide !== 'right') {
          const lx = -1.1 + Math.random() * 2.0;
          const ly = 1.45 + Math.random() * 0.55;
          const lPick = engine.spawnBurst(lx, ly, 0.2);
          sync.broadcast('burst', { x: lx, y: ly, z: 0.2, pick: lPick });
        }
        if (forceSide !== 'left') {
          const rx = 8.15 + Math.random() * 2.4;
          const ry = 1.45 + Math.random() * 0.55;
          const rPick = engine.spawnBurst(rx, ry, 0.2);
          sync.broadcast('burst', { x: rx, y: ry, z: 0.2, pick: rPick });
        }
      } else {
        const wx = (Math.random() - 0.5) * 2.6;
        const wy = 0.9 + Math.random() * 1.15;
        const pick = engine.spawnBurst(wx, wy, 0.2);
        sync.broadcast('burst', { x: wx, y: wy, z: 0.2, pick });
      }
    }
  }

  $('btn-fireworks').addEventListener('click', () => triggerLocalAndRemoteFirework(true));
  $('btn-card-firework').addEventListener('click', () => {
    const isWide = ['left', 'right', 'preview'].includes(engine.viewMode);
    if (isWide) {
      triggerLocalAndRemoteFirework(false, 'right');
      window.setTimeout(() => triggerLocalAndRemoteFirework(false, 'right'), 260);
    } else {
      triggerLocalAndRemoteFirework(true);
    }
  });

  $('select-view-mode').addEventListener('change', (e) => applyViewMode(e.target.value));

  $('btn-music').addEventListener('click', () => {
    const on = audio.toggleMusic();
    $('btn-music').classList.toggle('active', on);
    if (on) showToast(`八音盒播放中：${audio.getCurrentSongName()}`);
  });

  $('btn-next-song').addEventListener('click', () => {
    const name = audio.nextSong();
    $('btn-music').classList.add('active');
    showToast(`切换曲目：${name}`);
  });

  $('btn-clap').addEventListener('click', async () => {
    const res = await audio.toggleMicClap();
    $('btn-clap').classList.toggle('active', res.active);
    $('clap-title').textContent = res.active ? '👏 正在听拍手' : '👏 拍手放烟花';
    $('clap-sub').textContent = res.active ? '拍一下手即炸烟花' : '点击开启麦克风感应';
    if (!res.active && $('clap-meter-bar')) {
      $('clap-meter-bar').style.width = '0%';
    }
    showToast(res.msg, 3200);
  });

  // 车机 Chromium / WebKit 全兼容全屏引擎（对齐 livis.shop 与 zwxll 全套标准 + webkit 前缀）
  function getFullscreenElement() {
    return (
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement ||
      null
    );
  }

  function isFullscreenSupported() {
    const el = document.documentElement;
    if (!el) return false;
    if (document.fullscreenEnabled === false && document.webkitFullscreenEnabled !== true) {
      return false;
    }
    return !!(
      el.requestFullscreen ||
      el.webkitRequestFullscreen ||
      el.webkitRequestFullScreen ||
      el.mozRequestFullScreen ||
      el.msRequestFullscreen
    );
  }

  async function enterFullscreen() {
    if (getFullscreenElement()) return true;
    const candidates = [document.documentElement, document.body];
    for (const el of candidates) {
      if (!el) continue;
      const fn =
        el.requestFullscreen ||
        el.webkitRequestFullscreen ||
        el.webkitRequestFullScreen ||
        el.mozRequestFullScreen ||
        el.msRequestFullscreen;
      if (typeof fn === 'function') {
        try {
          await fn.call(el);
          return true;
        } catch (_err) {
          // 继续尝试下一个节点
        }
      }
    }
    return false;
  }

  async function exitFullscreen() {
    if (!getFullscreenElement()) return true;
    const fn =
      document.exitFullscreen ||
      document.webkitExitFullscreen ||
      document.webkitCancelFullScreen ||
      document.mozCancelFullScreen ||
      document.msExitFullscreen;
    if (typeof fn !== 'function') return false;
    try {
      await fn.call(document);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function syncFullscreenButtons() {
    const on = !!getFullscreenElement();
    const topBtn = $('btn-top-fullscreen');
    const headBtn = $('btn-console-fullscreen');
    const utilBtn = $('btn-fullscreen');
    if (topBtn) {
      topBtn.classList.toggle('active', on);
      topBtn.textContent = on ? '⛶ 退出全屏' : '⛶ 全屏';
    }
    if (headBtn) {
      headBtn.classList.toggle('active', on);
      headBtn.textContent = on ? '退出全屏' : '⛶ 全屏';
    }
    if (utilBtn) {
      utilBtn.classList.toggle('active', on);
      utilBtn.textContent = on ? '⛶ 退出全屏' : '⛶ 全屏显示';
    }
    // 车机地址栏收起动画期间多帧重算 3K 视口尺寸，杜绝底部黑边
    engine.resize();
    window.setTimeout(() => engine.resize(), 120);
    window.setTimeout(() => engine.resize(), 360);
  }

  async function toggleFullscreen() {
    if (getFullscreenElement()) {
      await exitFullscreen();
      syncFullscreenButtons();
      return;
    }
    if (!isFullscreenSupported()) {
      document.body.classList.add('pure-shot-mode');
      pureMode = true;
      $('btn-wake-ui').classList.remove('hidden');
      showToast('已隐藏网页菜单！请点击副驾浏览器地址栏右侧自带的「全屏」图标收起地址栏', 4500);
      return;
    }
    const ok = await enterFullscreen();
    syncFullscreenButtons();
    if (!ok) {
      // 理想双屏同开 Chromium 时，第二块屏可能被单实例 Fullscreen 锁拦截（同 tank-laoqu 双屏源码机制）
      document.body.classList.add('pure-shot-mode');
      pureMode = true;
      $('btn-wake-ui').classList.remove('hidden');
      showToast('网页菜单已自动隐藏！请点副驾浏览器顶部地址栏右侧自带的「全屏」图标', 4800);
    }
  }

  $('btn-top-fullscreen')?.addEventListener('click', toggleFullscreen);
  $('btn-console-fullscreen')?.addEventListener('click', toggleFullscreen);
  $('btn-fullscreen')?.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenButtons);
  document.addEventListener('webkitfullscreenchange', syncFullscreenButtons);

  // 一键隐藏/显示全部操作按键（主副驾双屏联动隐藏，面板打开时不乱自动消失）
  let pureMode = false;

  function applyLocalPureMode(on, showTip = true) {
    pureMode = on;
    document.body.classList.toggle('pure-shot-mode', pureMode);
    $('btn-wake-ui').classList.toggle('hidden', !pureMode);
    if (pureMode && showTip) {
      showToast('已隐藏全部操作按键（轻点夜空仍可放烟花 · 点右下角「👁 显示按键」恢复）', 2600);
    }
  }

  function setPureMode(on) {
    applyLocalPureMode(on, true);
    sync.broadcast('setPure', { on });
  }

  $('btn-pure-toggle')?.addEventListener('click', () => setPureMode(true));
  $('btn-console-hide')?.addEventListener('click', () => setPureMode(true));
  $('btn-wake-ui')?.addEventListener('click', () => setPureMode(false));

  // 铭文定制弹窗
  function openModal() {
    $('inp-badge').value = cfg.badge;
    $('inp-title').value = cfg.title;
    $('inp-subtitle').value = cfg.subtitle;
    $('inp-firework').value = cfg.fireworkText;
    if ($('inp-right-text')) $('inp-right-text').value = cfg.rightText || '圣诞快乐';
    $('inp-codriver-to').value = cfg.codriverTo;
    $('inp-codriver-note').value = cfg.codriverNote;
    $('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('modal-backdrop').classList.add('hidden');
  }

  function collectModalInputs() {
    cfg.badge = $('inp-badge').value.trim();
    cfg.title = $('inp-title').value.trim() || '星 河 入 座 舱';
    cfg.subtitle = $('inp-subtitle').value.trim();
    cfg.fireworkText = $('inp-firework').value.trim() || '平安喜乐';
    cfg.rightText = $('inp-right-text')?.value.trim() ?? '圣诞快乐';
    cfg.codriverTo = $('inp-codriver-to').value.trim() || 'CO-DRIVER · 副驾专属铭牌';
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
      showToast('专属车机链接已复制，支持理想 App 扫码直接发送上车');
    } catch (_e) {
      showToast('参数已更新至地址栏，直接复制网址即可');
    }
  });

  $('btn-save-fire').addEventListener('click', () => {
    collectModalInputs();
    closeModal();
    triggerLocalAndRemoteFirework(true);
  });

  // 画布拖拽运镜 + 轻点/连点夜空连发礼花弹（已移除双击切换全屏，避免连点放烟花误退出全屏）
  let dragging = false;
  let downX = 0, downY = 0, lastX = 0, lastY = 0, movedDist = 0;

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
    engine.manualPitch = Math.max(-0.36, Math.min(0.62, engine.manualPitch + dy * 0.0035));
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (movedDist < 10 && Math.hypot(e.clientX - downX, e.clientY - downY) < 10) {
      const [wx, wy, wz] = engine.screenToWorld(e.clientX, e.clientY);
      const pick = engine.spawnBurst(wx, wy, wz);
      sync.broadcast('burst', { x: wx, y: wy, z: wz, pick });
    }
  });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    engine.zoom = Math.max(0.58, Math.min(1.65, engine.zoom + e.deltaY * 0.0008));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!$('modal-backdrop').classList.contains('hidden')) return;
    const k = e.key.toLowerCase();
    if (k === 'h') setPureMode(!pureMode);
    else if (k === '1') selectFireworkStyle('auto');
    else if (k === '2') selectFireworkStyle('goldCascade');
    else if (k === '3') selectFireworkStyle('skyBow');
    else if (k === '4') selectFireworkStyle('snowflake');
    else if (k === '5') selectFireworkStyle('butterflySwarm');
    else if (k === '6') selectFireworkStyle('meteorShower');
    else if (k === 'f') toggleFullscreen();
    else if (k === 'm') $('btn-music').click();
    else if (k === 'n') $('btn-next-song').click();
    else if (k === 'x') setScatterMode(engine.scatterTarget < 0.5);
    else if (k === ' ') { e.preventDefault(); engine.autoRotate = !engine.autoRotate; }
    else if (k === 'r') { engine.resetCamera(); engine.replayIntro(); }
  });

  window.addEventListener('resize', () => engine.resize());

  const clapBarEl = $('clap-meter-bar');
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    const pulse = audio.update(dt);
    if (audio.micActive && clapBarEl) {
      clapBarEl.style.width = `${Math.min(100, Math.round(pulse * 100))}%`;
    }
    engine.render(dt, pulse);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

main();

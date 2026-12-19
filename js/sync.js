/**
 * 3K OLED 车载双联屏星河圣诞树 - 主副驾双屏同步与 URL 专属配置编码器
 * 三重保障：
 * 1. BroadcastChannel 同源毫秒级实时同步
 * 2. localStorage storage 事件跨标签兜底
 * 3. 即使跨屏 Storage 隔离，所有旋转/跨屏流星也由 gl-engine 基于 Date.now() 确定性同步
 */

const CHANNEL_NAME = 'li-car-xmas-3k-sync-v1';
const STORAGE_EVT_KEY = 'li_car_xmas_evt_v1';
const STORAGE_PREF_KEY = 'li_car_xmas_pref_v2';

export class DualScreenSync {
  constructor(onRemoteCommand) {
    this.id = Math.random().toString(36).slice(2, 10);
    this.onRemoteCommand = onRemoteCommand;
    this.peerLastSeen = 0;
    this.channel = null;

    if ('BroadcastChannel' in window) {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.onmessage = (e) => this._handleIncoming(e.data);
      } catch (_e) {
        this.channel = null;
      }
    }

    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_EVT_KEY && e.newValue) {
        try {
          this._handleIncoming(JSON.parse(e.newValue));
        } catch (_err) {}
      }
    });

    // 定期发送心跳，自动探测另一块车机屏幕是否已打开
    this.heartbeatTimer = window.setInterval(() => {
      this.broadcast('ping', {});
    }, 2000);
    window.setTimeout(() => this.broadcast('ping', {}), 150);
  }

  _handleIncoming(msg) {
    if (!msg || msg.sender === this.id) return;
    this.peerLastSeen = Date.now();
    if (msg.type === 'ping') {
      this.onRemoteCommand?.('peerStatus', { connected: true });
      return;
    }
    this.onRemoteCommand?.(msg.type, msg.payload || {});
  }

  isPeerConnected() {
    return Date.now() - this.peerLastSeen < 5000;
  }

  broadcast(type, payload = {}) {
    const packet = { sender: this.id, ts: Date.now(), type, payload };
    if (this.channel) {
      try {
        this.channel.postMessage(packet);
      } catch (_e) {}
    }
    try {
      localStorage.setItem(STORAGE_EVT_KEY, JSON.stringify(packet));
    } catch (_e) {}
  }
}

export function loadConfig() {
  const defaults = {
    badge: 'LI AUTO L8 · COCKPIT EDITION',
    title: '星 河 入 座 舱',
    subtitle: '窗外京城风雪 · 窗内一方暖境',
    fireworkText: '平安喜乐',
    rightText: '圣诞快乐',
    codriverTo: 'CO-DRIVER · 副驾专属铭牌',
    codriverNote: '凛冬雪落长街，幸有一方温暖座舱，陪你奔赴每一程有光的归途。',
    theme: 'starRingAmber',
    shape: 'ribbon',
  };

  // 1. 先读本地上次保存的偏好
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_PREF_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      Object.assign(defaults, saved);
    }
  } catch (_e) {}

  // 2. URL Hash 参数优先级更高（方便手机配好后扫码一键推上车机！）
  if (location.hash && location.hash.length > 1) {
    try {
      const params = new URLSearchParams(location.hash.slice(1));
      for (const key of Object.keys(defaults)) {
        if (params.has(key)) {
          defaults[key] = params.get(key);
        }
      }
    } catch (_e) {}
  }

  return defaults;
}

export function saveConfig(cfg) {
  try {
    localStorage.setItem(STORAGE_PREF_KEY, JSON.stringify(cfg));
  } catch (_e) {}

  const params = new URLSearchParams();
  params.set('theme', cfg.theme);
  params.set('shape', cfg.shape);
  params.set('badge', cfg.badge);
  params.set('title', cfg.title);
  params.set('subtitle', cfg.subtitle);
  params.set('fireworkText', cfg.fireworkText);
  params.set('rightText', cfg.rightText);
  params.set('codriverTo', cfg.codriverTo);
  params.set('codriverNote', cfg.codriverNote);

  const newUrl = `${location.pathname}${location.search}#${params.toString()}`;
  history.replaceState(null, '', newUrl);
  return location.href;
}

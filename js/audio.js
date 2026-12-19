/**
 * 3K OLED 车载双联屏星河圣诞树 - Web Audio 纯合成八音盒、立体声烟花音效与可选拍手检测
 * 零外部 MP3 依赖，支持副驾右屏自动静音防回声
 */

const NOTE_FREQ = {
  D3: 146.83, E3: 164.81, Fs3: 185.00, G3: 196.00, A3: 220.00, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77, C6: 1046.50,
};

export const SONGS = [
  {
    name: '🎧 Last Christmas · 流行圣诞电钢',
    bpm: 108,
    hasBell: true,
    notes: [
      ['E5', 1, ['D3', 'A3', 'Fs4']], ['E5', 0.5], ['D5', 1.5], ['A4', 0.5],
      ['E5', 0.5], ['E5', 0.5], ['Fs5', 0.5], ['D5', 2, ['D3', 'A3', 'Fs4']],
      ['B4', 0.5, ['B3', 'Fs4']], ['B4', 0.5], ['E5', 0.5], ['E5', 0.5],
      ['Fs5', 0.5], ['D5', 1.5], ['B4', 0.5], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['B4', 1.5, ['B3', 'D4', 'Fs4']],
      ['Fs5', 1, ['E3', 'B3', 'G4']], ['Fs5', 0.5], ['E5', 1.5], ['B4', 0.5],
      ['G5', 0.5], ['Fs5', 0.5], ['E5', 0.5], ['D5', 2, ['G3', 'D4', 'B4']],
      ['D5', 0.5, ['A3', 'E4', 'A4']], ['E5', 0.5], ['Fs5', 0.5], ['E5', 0.5],
      ['D5', 1], ['B4', 1], ['A4', 2, ['A3', 'E4', 'G4']],
    ],
  },
  {
    name: '💃 All I Want For Christmas · 欢快圣诞',
    bpm: 150,
    hasBell: true,
    notes: [
      ['G4', 0.5, ['G3', 'D4', 'B4']], ['B4', 0.5], ['D5', 0.5], ['Fs5', 0.5], ['G5', 1], ['Fs5', 0.5], ['E5', 0.5], ['D5', 1.5, ['G3', 'D4']],
      ['A4', 0.5, ['E3', 'B3', 'G4']], ['B4', 0.5], ['C5', 0.5], ['E5', 0.5], ['D5', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1.5, ['D3', 'A3', 'Fs4']],
      ['G4', 0.5, ['G3', 'D4', 'B4']], ['B4', 0.5], ['D5', 0.5], ['Fs5', 0.5], ['G5', 1], ['A5', 0.5], ['G5', 0.5], ['Fs5', 1, ['E3', 'B3']], ['E5', 1],
      ['D5', 1, ['D3', 'A3', 'Fs4']], ['E5', 0.5], ['D5', 0.5], ['B4', 1], ['G4', 2, ['G3', 'D4', 'B4']],
    ],
  },
  {
    name: '🔔 Jingle Bells · 星铃轻响',
    bpm: 132,
    notes: [
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['E5', 1], ['E5', 2],
      ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
      ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5],
      ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5],
      ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ],
  },
  {
    name: '✨ Silent Night · 平安星夜',
    bpm: 88,
    notes: [
      ['G5', 1.5], ['A5', 0.5], ['G5', 1], ['E5', 3],
      ['G5', 1.5], ['A5', 0.5], ['G5', 1], ['E5', 3],
      ['D5', 2], ['D5', 1], ['B4', 3],
      ['C5', 2], ['C5', 1], ['G4', 3],
      ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1],
      ['G5', 1.5], ['A5', 0.5], ['G5', 1], ['E5', 3],
    ],
  },
  {
    name: '🎄 We Wish You · 冬日暖愿',
    bpm: 124,
    notes: [
      ['D5', 1], ['G5', 1], ['G5', 0.5], ['A5', 0.5], ['G5', 0.5], ['Fs5', 0.5],
      ['E5', 1], ['E5', 1], ['E5', 1],
      ['A5', 1], ['A5', 0.5], ['B5', 0.5], ['A5', 0.5], ['G5', 0.5],
      ['Fs5', 1], ['D5', 1], ['D5', 1],
      ['B5', 1], ['B5', 0.5], ['C6', 0.5], ['B5', 0.5], ['A5', 0.5],
      ['G5', 1], ['E5', 1], ['D5', 0.5], ['D5', 0.5],
      ['E5', 1], ['A5', 1], ['Fs5', 1], ['G5', 3],
    ],
  },
];

export class CockpitAudio {
  constructor(onClapTrigger = null) {
    this.ctx = null;
    this.master = null;
    this.enabled = false;
    this.roleMuted = false; // 副驾右屏自动静音，避免双屏回声
    this.songIdx = 0;
    this.noteCursor = 0;
    this.timerId = null;
    this.beatPulse = 0;

    // 拍手声控
    this.onClapTrigger = onClapTrigger;
    this.micStream = null;
    this.analyser = null;
    this.micData = null;
    this.micActive = false;
    this.lastClapTime = 0;
  }

  _ensureCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setRoleMuted(muted) {
    this.roleMuted = muted;
    if (this.master && this.ctx) {
      const target = (!this.enabled || this.roleMuted) ? 0.0 : 0.42;
      this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  toggleMusic(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !this.enabled;
    this.enabled = next;
    if (this.enabled) {
      this._ensureCtx();
      this.setRoleMuted(this.roleMuted);
      this._startSequencer();
    } else {
      this._stopSequencer();
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(0.0, this.ctx.currentTime, 0.06);
      }
    }
    return this.enabled;
  }

  nextSong() {
    this.songIdx = (this.songIdx + 1) % SONGS.length;
    this.noteCursor = 0;
    if (!this.enabled) {
      this.toggleMusic(true);
    } else {
      this._stopSequencer();
      this._startSequencer();
    }
    return SONGS[this.songIdx].name;
  }

  getCurrentSongName() {
    return SONGS[this.songIdx].name;
  }

  _startSequencer() {
    this._stopSequencer();
    const step = () => {
      if (!this.enabled) return;
      const song = SONGS[this.songIdx];
      const [noteName, beats, chord] = song.notes[this.noteCursor % song.notes.length];
      this.noteCursor++;

      const durSec = (60 / song.bpm) * beats;
      if (!this.roleMuted) {
        this._playCelestaNote(NOTE_FREQ[noteName] || 523.25, durSec);
        if (Array.isArray(chord)) {
          chord.forEach((cn, idx) => {
            if (NOTE_FREQ[cn]) this._playWarmPadNote(NOTE_FREQ[cn], durSec * 1.9, idx === 0 ? 0.14 : 0.08);
          });
          if (song.hasBell) this._playSleighBell();
        }
      }
      this.beatPulse = Math.min(1.0, this.beatPulse + 0.55);
      this.timerId = window.setTimeout(step, durSec * 1000);
    };
    step();
  }

  _stopSequencer() {
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  _playCelestaNote(freq, durSec) {
    const ctx = this._ensureCtx();
    if (!ctx || this.roleMuted) return;
    const now = ctx.currentTime;

    // 晶莹钟琴主音 + 泛音倍频
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.14, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.45, durSec * 1.45));

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(this.master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durSec * 1.5 + 0.1);
    osc2.stop(now + 0.3);
  }

  _playWarmPadNote(freq, durSec, peak = 0.11) {
    const ctx = this._ensureCtx();
    if (!ctx || this.roleMuted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(0.75, durSec));
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + Math.max(0.8, durSec) + 0.08);
  }

  _playSleighBell() {
    const ctx = this._ensureCtx();
    if (!ctx || this.roleMuted) return;
    const now = ctx.currentTime;
    [3200, 4450].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.025, now);
      g.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.13);
    });
  }

  playSfx(type) {
    if (this.roleMuted) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'launch') {
      // 礼花弹咻——升空呼啸声
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.46);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'spark') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880 + Math.random() * 620, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.18);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === 'tick') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      g.gain.setValueAtTime(0.22, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.28);
      this.beatPulse = 0.85;
    } else if (type === 'firework') {
      this.beatPulse = 1.0;
      // 低频礼花胸腔共鸣轰鸣 + 璀璨金粉噼啪尾音
      const boomOsc = ctx.createOscillator();
      const boomGain = ctx.createGain();
      boomOsc.type = 'sine';
      boomOsc.frequency.setValueAtTime(135, now);
      boomOsc.frequency.exponentialRampToValueAtTime(34, now + 0.65);
      boomGain.gain.setValueAtTime(0.45, now);
      boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      boomOsc.connect(boomGain);
      boomGain.connect(ctx.destination);
      boomOsc.start(now);
      boomOsc.stop(now + 0.75);

      // 白噪声噼啪金星声
      const bufSize = Math.floor(ctx.sampleRate * 0.85);
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const output = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const env = Math.pow(1 - i / bufSize, 1.8);
        const crackle = Math.random() > 0.92 ? (Math.random() * 2 - 1) : (Math.random() * 2 - 1) * 0.18;
        output[i] = crackle * env;
      }
      const white = ctx.createBufferSource();
      white.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.28, now);
      ng.gain.exponentialRampToValueAtTime(0.002, now + 0.85);
      white.connect(filter);
      filter.connect(ng);
      ng.connect(ctx.destination);
      white.start(now);
    }
  }

  /**
   * 可选本机麦克风拍手检测（若车机 WebView 拦截权限则优雅提示降级，绝不报错）
   */
  async toggleMicClap() {
    if (this.micActive) {
      this.micActive = false;
      if (this.micStream) {
        this.micStream.getTracks().forEach((t) => t.stop());
        this.micStream = null;
      }
      return { ok: true, active: false, msg: '已关闭拍手声控' };
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return { ok: false, active: false, msg: '当前车机浏览器未开放麦克风接口，轻触屏幕任意处即可放烟花' };
    }

    try {
      const ctx = this._ensureCtx();
      this.micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const src = ctx.createMediaStreamSource(this.micStream);
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.micData = new Uint8Array(this.analyser.frequencyBinCount);
      src.connect(this.analyser);
      this.micActive = true;
      return { ok: true, active: true, msg: '拍手声控已开启：拍手或音乐鼓点可绽放星光烟花' };
    } catch (_err) {
      this.micActive = false;
      return { ok: false, active: false, msg: '车机系统已保护麦克风给理想同学，直接点屏幕即可绽放烟花' };
    }
  }

  update(dt) {
    this.beatPulse = Math.max(0, this.beatPulse - dt * 2.4);

    if (this.micActive && this.analyser && this.micData) {
      this.analyser.getByteTimeDomainData(this.micData);
      let peak = 0;
      let sumSq = 0;
      for (let i = 0; i < this.micData.length; i++) {
        const v = (this.micData[i] - 128) / 128;
        const av = Math.abs(v);
        if (av > peak) peak = av;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / this.micData.length);
      this.beatPulse = Math.max(this.beatPulse, Math.min(1.0, rms * 3.2));

      // 瞬态脉冲拍手判定
      const now = performance.now();
      if (peak > 0.58 && peak > rms * 2.35 && now - this.lastClapTime > 750) {
        this.lastClapTime = now;
        this.beatPulse = 1.0;
        this.onClapTrigger?.();
      }
    }

    return this.beatPulse;
  }
}

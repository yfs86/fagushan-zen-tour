// Web Audio API 禪意聲景與法器合成引擎（零外部音檔）

(function () {
  class ZenAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.muted = false;
      this.ambientLevels = {
        creek: 0,
        wind: 0,
        water: 0,
        birds: 0
      };
      this.ambientNodes = null;
      this.birdTimer = null;
      this.dropTimer = null;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.85;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : 0.85,
          this.ctx.currentTime,
          0.08
        );
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    // 法華鐘：低沉厚實的多泛音銅鐘共振 + 撞木輕擊聲
    playTempleBell() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // 撞木初擊柔和悶響
      const strikeOsc = ctx.createOscillator();
      const strikeGain = ctx.createGain();
      strikeOsc.type = 'triangle';
      strikeOsc.frequency.setValueAtTime(145, now);
      strikeOsc.frequency.exponentialRampToValueAtTime(58, now + 0.14);
      strikeGain.gain.setValueAtTime(0.32, now);
      strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
      strikeOsc.connect(strikeGain);
      strikeGain.connect(this.masterGain);
      strikeOsc.start(now);
      strikeOsc.stop(now + 0.25);

      // 銅鐘非諧波泛音群
      const partials = [
        { freq: 110, amp: 0.34, decay: 6.2 },
        { freq: 165.4, amp: 0.2, decay: 5.1 },
        { freq: 218.2, amp: 0.22, decay: 4.5 },
        { freq: 332.5, amp: 0.14, decay: 3.4 },
        { freq: 446.8, amp: 0.09, decay: 2.6 },
        { freq: 588.1, amp: 0.05, decay: 1.9 }
      ];

      partials.forEach((p) => {
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc2.type = 'sine';
        osc.frequency.setValueAtTime(p.freq, now);
        // 微微拍頻（beating）營造真實青銅鐘餘韻
        osc2.frequency.setValueAtTime(p.freq + 0.7, now);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(p.amp, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

        osc.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc2.start(now);
        osc.stop(now + p.decay + 0.1);
        osc2.stop(now + p.decay + 0.1);
      });
    }

    // 引磬 / 頌缽清響（禮佛、打坐起收香、抽籤）
    playQing(pitch = 660) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const freqs = [pitch, pitch * 2.756, pitch * 5.404];
      const amps = [0.22, 0.07, 0.025];
      const decays = [2.8, 1.4, 0.7];

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(amps[i], now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + decays[i]);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + decays[i] + 0.05);
      });
    }

    // 溫潤木魚聲（經行與拜佛節奏）
    playWoodenFish() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(260, now + 0.07);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, now);
      filter.Q.setValueAtTime(3.5, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 0.18);
    }

    // 清澈水滴 / 茶水音
    playWaterDrop(baseFreq = 780) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.48, now + 0.09);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.26);
    }

    createNoiseBuffer(seconds = 3) {
      const ctx = this.ensureContext();
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        // 柔化為近似粉紅/棕噪聲
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      return buffer;
    }

    ensureAmbientGraph() {
      if (this.ambientNodes) return this.ambientNodes;
      const ctx = this.ensureContext();
      if (!ctx) return null;

      const noiseBuf = this.createNoiseBuffer(4);

      // 1. 聽溪 (creek): 兩層濾波溪流 + 慢速起伏 LFO
      const creekSrc = ctx.createBufferSource();
      creekSrc.buffer = noiseBuf;
      creekSrc.loop = true;
      const creekFilter = ctx.createBiquadFilter();
      creekFilter.type = 'bandpass';
      creekFilter.frequency.value = 620;
      creekFilter.Q.value = 0.75;
      const creekLfo = ctx.createOscillator();
      creekLfo.frequency.value = 0.17;
      const creekLfoGain = ctx.createGain();
      creekLfoGain.gain.value = 180;
      creekLfo.connect(creekLfoGain);
      creekLfoGain.connect(creekFilter.frequency);
      const creekGain = ctx.createGain();
      creekGain.gain.value = 0;
      creekSrc.connect(creekFilter);
      creekFilter.connect(creekGain);
      creekGain.connect(this.masterGain);
      creekSrc.start();
      creekLfo.start();

      // 2. 聽風 (wind): 低頻山風吹拂竹林，隨 LFO 舒緩起落
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 340;
      windFilter.Q.value = 1.1;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.09;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 160;
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);
      const windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.masterGain);
      windSrc.start();
      windLfo.start();

      // 3. 聽水 (water): 清澈細雨/山泉微瀾
      const waterSrc = ctx.createBufferSource();
      waterSrc.buffer = noiseBuf;
      waterSrc.loop = true;
      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'highpass';
      waterFilter.frequency.value = 1200;
      const waterGain = ctx.createGain();
      waterGain.gain.value = 0;
      waterSrc.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(this.masterGain);
      waterSrc.start();

      this.ambientNodes = {
        creekGain,
        windGain,
        waterGain
      };

      this.startAmbientEvents();
      return this.ambientNodes;
    }

    startAmbientEvents() {
      if (!this.birdTimer) {
        this.birdTimer = window.setInterval(() => {
          if (this.muted || !this.ctx || this.ambientLevels.birds <= 0.02) return;
          if (Math.random() < 0.55) {
            this.playSoftBirdChirp(this.ambientLevels.birds);
          }
        }, 2800);
      }
      if (!this.dropTimer) {
        this.dropTimer = window.setInterval(() => {
          if (this.muted || !this.ctx || this.ambientLevels.water <= 0.05) return;
          if (Math.random() < 0.5) {
            const notes = [680, 760, 880, 960, 1080];
            const f = notes[Math.floor(Math.random() * notes.length)];
            this.playSoftWaterPing(f, this.ambientLevels.water * 0.07);
          }
        }, 1600);
      }
    }

    playSoftWaterPing(freq, vol) {
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    playSoftBirdChirp(level) {
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;
      const pentatonic = [1760, 1975, 2349, 2637];
      const base = pentatonic[Math.floor(Math.random() * pentatonic.length)];
      const chirps = Math.random() > 0.45 ? 2 : 1;

      for (let i = 0; i < chirps; i++) {
        const t = now + i * 0.16;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * 1.18, t + 0.06);
        osc.frequency.exponentialRampToValueAtTime(base * 0.96, t + 0.12);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.035 * level, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.15);
      }
    }

    setAmbientLayer(type, volume) {
      const clamped = Math.max(0, Math.min(1, Number(volume) || 0));
      this.ambientLevels[type] = clamped;

      if (clamped > 0) {
        const nodes = this.ensureAmbientGraph();
        if (!nodes || !this.ctx) return;
        const t = this.ctx.currentTime;
        if (type === 'creek') nodes.creekGain.gain.setTargetAtTime(clamped * 0.35, t, 0.2);
        if (type === 'wind') nodes.windGain.gain.setTargetAtTime(clamped * 0.42, t, 0.2);
        if (type === 'water') nodes.waterGain.gain.setTargetAtTime(clamped * 0.18, t, 0.2);
      } else if (this.ambientNodes && this.ctx) {
        const t = this.ctx.currentTime;
        if (type === 'creek') this.ambientNodes.creekGain.gain.setTargetAtTime(0, t, 0.2);
        if (type === 'wind') this.ambientNodes.windGain.gain.setTargetAtTime(0, t, 0.2);
        if (type === 'water') this.ambientNodes.waterGain.gain.setTargetAtTime(0, t, 0.2);
      }
    }

    getActiveAmbientCount() {
      return Object.values(this.ambientLevels).filter((v) => v > 0.02).length;
    }

    stopAllAmbient() {
      ['creek', 'wind', 'water', 'birds'].forEach((k) => this.setAmbientLayer(k, 0));
    }
  }

  window.ZenAudio = new ZenAudioEngine();
})();

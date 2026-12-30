(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  const AMBIENT_SCENES = [
    {
      id: 'weather',
      name: 'Theo thời tiết ngoài cửa',
      desc: 'Tự đổi theo tỉnh, tháng, mái nhà và đóng/mở cửa sổ',
    },
    {
      id: 'morning_class',
      name: 'Sáng trong lớp',
      desc: 'Gió nhẹ qua cửa sổ & tiếng ve râm ran xa xa',
    },
    {
      id: 'summer_noon',
      name: 'Trưa hè ở nhà',
      desc: 'Tiếng quạt máy quay đều êm ái',
    },
    {
      id: 'night_study',
      name: 'Tối học bài',
      desc: 'Mưa rào nhẹ trên mái tôn & tiếng dế đêm',
    },
  ];

  const PAPER_SOUNDS = ['lat-1', 'lat-2', 'lat-3', 'lat-4', 'mo-bia', 'gap-sach'];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.whiteBuffer = null;
      this.pinkBuffer = null;
      this.brownBuffer = null;

      // Saved settings
      const saved = BanHoc.Storage.getAudioSettings();
      this.flipEnabled = saved.flipEnabled;
      this.flipVolume = saved.flipVolume;
      this.ambientEnabled = saved.ambientEnabled;
      this.ambientScene = saved.ambientScene;
      this.ambientVolume = saved.ambientVolume;

      // Weather & room context for dynamic outdoor soundscape
      this.weatherKind = 'breeze_birds';
      this.houseKind = 'la';
      this.timeKind = 'sang';
      this.windowOpen = true;

      // Active ambient graph references
      this.ambientMaster = null;
      this.windowFilter = null;
      this.windowTrim = null;
      this.ambientNodes = [];
      this.ambientTimers = [];
      this.activeSceneRunning = null;
      this.sceneGeneration = 0;
      this._loadPaper();
    }

    getScenes() {
      return AMBIENT_SCENES;
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this._buildNoiseBuffers();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _buildNoiseBuffers() {
      const ctx = this.ctx;
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;

      const white = ctx.createBuffer(2, length, sampleRate);
      const pink = ctx.createBuffer(2, length, sampleRate);
      const brown = ctx.createBuffer(2, length, sampleRate);

      for (let ch = 0; ch < 2; ch++) {
        const w = white.getChannelData(ch);
        const p = pink.getChannelData(ch);
        const b = brown.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let lastBrown = 0;

        for (let i = 0; i < length; i++) {
          const rnd = Math.random() * 2 - 1;
          w[i] = rnd;

          b0 = 0.99886 * b0 + rnd * 0.0555179;
          b1 = 0.99332 * b1 + rnd * 0.0750759;
          b2 = 0.96900 * b2 + rnd * 0.1538520;
          b3 = 0.86650 * b3 + rnd * 0.3104856;
          b4 = 0.55000 * b4 + rnd * 0.5329522;
          b5 = -0.7616 * b5 - rnd * 0.0168980;
          p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + rnd * 0.5362) * 0.11;
          b6 = rnd * 0.115926;

          lastBrown = (lastBrown + 0.02 * rnd) / 1.02;
          b[i] = lastBrown * 3.2;
        }

        const fadeLen = Math.min(2048, Math.floor(length / 8));
        for (let i = 0; i < fadeLen; i++) {
          const t = i / fadeLen;
          const tailIdx = length - fadeLen + i;
          p[tailIdx] = p[tailIdx] * (1 - t) + p[i] * t;
          b[tailIdx] = b[tailIdx] * (1 - t) + b[i] * t;
        }
      }

      this.whiteBuffer = white;
      this.pinkBuffer = pink;
      this.brownBuffer = brown;
    }

    // =========================================================================
    // LAYER 1: PAGE FLIP & COVER SOUNDS (RECORDED PAPER)
    // =========================================================================

    // Tiếng giấy thu âm thật, giấy phép CC0 (nguồn ghi trong assets/sounds/NGUON.txt).
    // Tải sẵn khi mở app, chỉ giải mã khi trình duyệt cho phát tiếng.
    _loadPaper() {
      if (!this.paperFiles) {
        this.paperFiles = PAPER_SOUNDS.map((name) =>
          fetch(`./assets/sounds/${name}.mp3`)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .catch(() => null)
        );
      }
      if (this.ctx && !this.paper) {
        this.paper = {};
        PAPER_SOUNDS.forEach((name, i) => {
          this.paper[name] = this.paperFiles[i]
            .then((file) => (file ? this.ctx.decodeAudioData(file) : null))
            .catch(() => null);
        });
      }
    }

    async _playPaper(name, { rate = 1, from = 0, to = 0 } = {}) {
      if (!this.flipEnabled || this.flipVolume <= 0) return;
      const ctx = this._ensureContext();
      if (!ctx) return;
      this._loadPaper();
      const asked = performance.now();
      const buffer = await this.paper[name];
      // tải chậm quá thì thôi, kêu trễ còn khó chịu hơn không kêu
      if (!buffer || performance.now() - asked > 700) return;

      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = BanHoc.loudness(this.flipVolume);
      src.connect(gain);
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(from, now);
        pan.pan.linearRampToValueAtTime(to, now + buffer.duration / rate);
        gain.connect(pan);
        pan.connect(ctx.destination);
      } else gain.connect(ctx.destination);
      src.start(now);
    }

    playPageFlip(direction = 1) {
      // đổi tiếng mỗi lần lật, không lặp lại tiếng vừa kêu
      let n;
      do n = 1 + Math.floor(Math.random() * 4); while (n === this.lastFlip);
      this.lastFlip = n;
      const side = direction >= 0 ? 0.25 : -0.25;
      this._playPaper(`lat-${n}`, { rate: 0.95 + Math.random() * 0.1, from: side, to: -side });
    }

    playCoverFlip(isClosing = false) {
      this._playPaper(isClosing ? 'gap-sach' : 'mo-bia');
    }

    // =========================================================================
    // LAYER 2: CHILDHOOD AMBIENT SOUNDSCAPES (3 PROCEDURAL SCENES)
    // =========================================================================

    setFlipEnabled(enabled) {
      this.flipEnabled = !!enabled;
      BanHoc.Storage.updateAudioSettings({ flipEnabled: this.flipEnabled });
    }

    setFlipVolume(v) {
      this.flipVolume = Math.max(0, Math.min(1, Number(v)));
      BanHoc.Storage.updateAudioSettings({ flipVolume: this.flipVolume });
    }

    setAmbientEnabled(enabled) {
      this.ambientEnabled = !!enabled;
      BanHoc.Storage.updateAudioSettings({ ambientEnabled: this.ambientEnabled });
      if (this.ambientEnabled) {
        this._startAmbientScene(this.ambientScene);
      } else {
        this._stopAmbientScene();
      }
    }

    setAmbientScene(sceneId) {
      this.ambientScene = sceneId;
      BanHoc.Storage.updateAudioSettings({ ambientScene: sceneId });
      if (this.ambientEnabled) {
        this._startAmbientScene(sceneId);
      }
    }

    setAmbientVolume(v) {
      this.ambientVolume = Math.max(0, Math.min(1, Number(v)));
      BanHoc.Storage.updateAudioSettings({ ambientVolume: this.ambientVolume });
      if (this.ambientMaster && this.ctx) {
        this.ambientMaster.gain.setTargetAtTime(
          this.ambientEnabled ? BanHoc.loudness(this.ambientVolume) * 0.72 : 0,
          this.ctx.currentTime,
          0.04
        );
      }
    }

    setWeatherContext(next = {}) {
      const prevKind = this.weatherKind;
      const prevHouse = this.houseKind;
      const prevTime = this.timeKind;
      if (next.soundKind) this.weatherKind = next.soundKind;
      if (next.house) this.houseKind = next.house;
      if (next.time) this.timeKind = next.time;
      if (typeof next.windowOpen === 'boolean') this.setWindowOpen(next.windowOpen);

      const changed =
        this.weatherKind !== prevKind ||
        this.houseKind !== prevHouse ||
        this.timeKind !== prevTime;

      if (changed && this.ambientEnabled && this.ambientScene === 'weather') {
        this._startAmbientScene('weather');
      }
    }

    setWindowOpen(isOpen) {
      this.windowOpen = Boolean(isOpen);
      if (!this.ctx || !this.windowFilter || !this.windowTrim) return;
      const now = this.ctx.currentTime;
      const muffle = this.activeSceneRunning === 'weather' && !this.windowOpen;
      const freq = muffle ? 1050 : 18000;
      const gain = muffle ? 0.72 : 1.0;
      try {
        this.windowFilter.frequency.setTargetAtTime(freq, now, 0.18);
        this.windowTrim.gain.setTargetAtTime(gain, now, 0.18);
      } catch (_e) {}
    }

    triggerThunder(intensity = 1) {
      if (!this.ambientEnabled || this.ambientScene !== 'weather' || !this.ctx || !this.windowFilter || !this.brownBuffer) {
        return;
      }
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const dur = 2.6 + Math.random() * 2.2;
      const amp = Math.min(0.65, 0.34 * Math.max(0.5, intensity));

      const src = ctx.createBufferSource();
      src.buffer = this.brownBuffer;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240 + Math.random() * 140, now);
      lp.frequency.exponentialRampToValueAtTime(62, now + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.12);
      g.gain.exponentialRampToValueAtTime(amp * 0.42, now + 0.55);
      g.gain.linearRampToValueAtTime(amp * 0.72, now + 0.92);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.windowFilter);
      src.start(now, Math.random() * 1.5, dur + 0.08);
    }

    _stopAmbientScene() {
      this.sceneGeneration++;
      this.ambientTimers.forEach((id) => clearTimeout(id));
      this.ambientTimers = [];

      const oldMaster = this.ambientMaster;
      const oldNodes = this.ambientNodes;
      this.ambientMaster = null;
      this.windowFilter = null;
      this.windowTrim = null;
      this.ambientNodes = [];
      this.activeSceneRunning = null;

      if (oldMaster && this.ctx) {
        const now = this.ctx.currentTime;
        try {
          oldMaster.gain.cancelScheduledValues(now);
          oldMaster.gain.setValueAtTime(Math.max(0.0001, oldMaster.gain.value), now);
          oldMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        } catch (_e) {}
        setTimeout(() => {
          oldNodes.forEach((node) => {
            try {
              if (typeof node.stop === 'function') node.stop();
            } catch (_e) {}
            try {
              node.disconnect();
            } catch (_e) {}
          });
          try {
            oldMaster.disconnect();
          } catch (_e) {}
        }, 420);
      }
    }

    _startAmbientScene(sceneId) {
      const ctx = this._ensureContext();
      if (!ctx) return;

      this._stopAmbientScene();
      const gen = this.sceneGeneration;
      this.activeSceneRunning = sceneId;

      const master = ctx.createGain();
      const now = ctx.currentTime;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(Math.max(0.0001, BanHoc.loudness(this.ambientVolume) * 0.72), now + 0.7);
      master.connect(ctx.destination);
      this.ambientMaster = master;

      const winFilter = ctx.createBiquadFilter();
      winFilter.type = 'lowpass';
      const applyMuffle = sceneId === 'weather';
      winFilter.frequency.setValueAtTime(applyMuffle && !this.windowOpen ? 1050 : 18000, now);

      const winTrim = ctx.createGain();
      winTrim.gain.setValueAtTime(applyMuffle && !this.windowOpen ? 0.72 : 1.0, now);

      winFilter.connect(winTrim);
      winTrim.connect(master);
      this.windowFilter = winFilter;
      this.windowTrim = winTrim;
      this.ambientNodes.push(winFilter, winTrim);

      if (sceneId === 'weather') {
        this._buildWeatherScene(ctx, winFilter, gen);
      } else if (sceneId === 'morning_class') {
        this._buildMorningClassScene(ctx, winFilter, gen);
      } else if (sceneId === 'summer_noon') {
        this._buildSummerNoonFanScene(ctx, winFilter);
      } else if (sceneId === 'night_study') {
        this._buildNightStudyRainScene(ctx, winFilter, gen);
      }
    }

    _buildWeatherScene(ctx, target, gen) {
      const kind = this.weatherKind || 'breeze_birds';
      const house = this.houseKind || 'la';
      const isNight = this.timeKind === 'toi';

      if (kind === 'breeze_birds' || kind === 'spring_birds') {
        this._addWindLayer(ctx, target, {
          freq: 330,
          modDepth: 140,
          lfoRate: 0.11,
          gain: 0.24,
        });
        if (isNight) {
          this._scheduleLoop(gen, () => this._playNightCricket(ctx, target), 2200, 3400);
        } else {
          const minMs = kind === 'spring_birds' ? 2400 : 3800;
          const spanMs = kind === 'spring_birds' ? 4200 : 5800;
          this._scheduleLoop(gen, () => this._playDistantBirdChirp(ctx, target), minMs, spanMs);
        }
        return;
      }

      if (kind === 'summer_cicada' || kind === 'hot_cicada') {
        this._addWindLayer(ctx, target, {
          freq: 380,
          modDepth: 165,
          lfoRate: 0.13,
          gain: kind === 'hot_cicada' ? 0.28 : 0.24,
        });
        if (isNight) {
          this._scheduleLoop(gen, () => this._playNightCricket(ctx, target), 1700, 2600);
        } else {
          this._addCicadaLayer(ctx, target, kind === 'hot_cicada' ? 0.088 : 0.062);
          this._scheduleLoop(gen, () => this._playDistantBirdChirp(ctx, target), 5200, 7000);
        }
        return;
      }

      if (kind === 'hot_wind') {
        // Gió Lào khô nóng: gió giật từng cơn mạnh qua hàng cây khô
        this._addWindLayer(ctx, target, {
          freq: 460,
          q: 0.85,
          modDepth: 260,
          lfoRate: 0.19,
          gain: 0.44,
        });
        this._addWindLayer(ctx, target, {
          buffer: this.brownBuffer,
          freq: 190,
          q: 0.6,
          modDepth: 85,
          lfoRate: 0.12,
          gain: 0.34,
        });
        if (!isNight) this._addCicadaLayer(ctx, target, 0.045);
        this._scheduleLoop(gen, () => this._playDryLeafRustle(ctx, target, 0.14), 2000, 3600);
        return;
      }

      if (kind === 'autumn_breeze') {
        this._addWindLayer(ctx, target, {
          freq: 360,
          q: 0.75,
          modDepth: 170,
          lfoRate: 0.14,
          gain: 0.3,
        });
        this._scheduleLoop(gen, () => this._playDryLeafRustle(ctx, target, 0.09), 3400, 5600);
        if (isNight) {
          this._scheduleLoop(gen, () => this._playNightCricket(ctx, target), 2600, 3800);
        } else {
          this._scheduleLoop(gen, () => this._playDistantBirdChirp(ctx, target), 5000, 7500);
        }
        return;
      }

      if (kind === 'mist_morning') {
        this._addWindLayer(ctx, target, {
          freq: 260,
          q: 0.6,
          modDepth: 80,
          lfoRate: 0.08,
          gain: 0.2,
        });
        if (isNight) {
          this._scheduleLoop(gen, () => this._playNightCricket(ctx, target), 3400, 4800);
        } else {
          this._scheduleLoop(gen, () => this._playDistantBirdChirp(ctx, target), 5400, 8200);
        }
        return;
      }

      if (kind === 'winter_wind') {
        // Gió mùa Đông Bắc thổi lạnh và tiếng rít khẽ qua khe cửa
        this._addWindLayer(ctx, target, {
          freq: 310,
          q: 0.85,
          modDepth: 185,
          lfoRate: 0.16,
          gain: 0.38,
        });
        this._addWindLayer(ctx, target, {
          freq: 740,
          q: 4.2,
          modDepth: 190,
          lfoRate: 0.13,
          gain: 0.095,
        });
        return;
      }

      if (kind === 'drizzle') {
        // Mưa phùn / nồm ẩm: màn mưa bụi mịn + giọt nhỏ giọt đều ngoài hiên
        this._addWindLayer(ctx, target, {
          freq: 290,
          q: 0.65,
          modDepth: 95,
          lfoRate: 0.09,
          gain: 0.2,
        });
        this._addDrizzleLayer(ctx, target, 0.19);
        this._scheduleLoop(gen, () => this._playEavesDrip(ctx, target, 0.045), 900, 2200);
        return;
      }

      // Các kiểu mưa rào / mưa dầm / mưa lớn / mưa bão theo đúng chất liệu mái từng kiểu nhà
      const cfg =
        kind === 'storm'
          ? { rain: 0.56, wash: 0.44, dropMin: 32, dropSpan: 65, wind: 0.44, whistle: true }
          : kind === 'rain_heavy'
          ? { rain: 0.5, wash: 0.38, dropMin: 40, dropSpan: 80, wind: 0.28, whistle: false }
          : kind === 'rain_steady'
          ? { rain: 0.4, wash: 0.3, dropMin: 65, dropSpan: 130, wind: 0.16, whistle: false }
          : { rain: 0.35, wash: 0.25, dropMin: 75, dropSpan: 165, wind: 0.14, whistle: false };

      this._addHouseRainLayer(ctx, target, house, cfg.rain, cfg.wash);
      if (cfg.wind > 0) {
        this._addWindLayer(ctx, target, {
          freq: cfg.whistle ? 420 : 320,
          q: 0.8,
          modDepth: cfg.whistle ? 240 : 140,
          lfoRate: cfg.whistle ? 0.21 : 0.14,
          gain: cfg.wind,
        });
      }
      if (cfg.whistle) {
        this._addWindLayer(ctx, target, {
          freq: 680,
          q: 3.6,
          modDepth: 210,
          lfoRate: 0.17,
          gain: 0.085,
        });
      }

      this._scheduleLoop(
        gen,
        () => this._playRoofDrop(ctx, target, house, kind === 'storm' || kind === 'rain_heavy' ? 1.2 : 0.9),
        cfg.dropMin,
        cfg.dropSpan
      );

      if (house === 'tuong' || house === 'go') {
        this._scheduleLoop(gen, () => this._playEavesDrip(ctx, target, 0.042), 580, 1450);
      }

      if (isNight && (kind === 'rain_shower' || kind === 'rain_steady')) {
        this._scheduleLoop(gen, () => this._playNightCricket(ctx, target), 2600, 3800);
      }
    }

    _scheduleLoop(gen, fn, minMs, spanMs) {
      const tick = () => {
        if (this.sceneGeneration !== gen || !this.ambientMaster) return;
        const tid = setTimeout(() => {
          if (this.sceneGeneration !== gen || !this.ambientMaster) return;
          fn();
          tick();
        }, minMs + Math.random() * spanMs);
        this.ambientTimers.push(tid);
      };
      tick();
    }

    _addWindLayer(ctx, target, { buffer, freq = 340, q = 0.65, modDepth = 150, lfoRate = 0.11, gain = 0.3 }) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = buffer || this.pinkBuffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(freq, now);
      bp.Q.setValueAtTime(q, now);

      const lfo = ctx.createOscillator();
      lfo.frequency.setValueAtTime(lfoRate, now);
      const lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(modDepth, now);
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);

      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, now);

      src.connect(bp);
      bp.connect(g);
      g.connect(target);

      src.start(now, Math.random() * 2);
      lfo.start(now);
      this.ambientNodes.push(src, bp, lfo, lfoGain, g);
    }

    _addCicadaLayer(ctx, target, level = 0.065) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.pinkBuffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(4650, now);
      bp.Q.setValueAtTime(6.0, now);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(6200, now);

      const pulseGain = ctx.createGain();
      pulseGain.gain.setValueAtTime(level, now);
      const pulseLfo = ctx.createOscillator();
      pulseLfo.frequency.setValueAtTime(16.5, now);
      const pulseDepth = ctx.createGain();
      pulseDepth.gain.setValueAtTime(level * 0.38, now);
      pulseLfo.connect(pulseDepth);
      pulseDepth.connect(pulseGain.gain);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.62, now);
      const swellLfo = ctx.createOscillator();
      swellLfo.frequency.setValueAtTime(0.085, now);
      const swellDepth = ctx.createGain();
      swellDepth.gain.setValueAtTime(0.35, now);
      swellLfo.connect(swellDepth);
      swellDepth.connect(swellGain.gain);

      src.connect(bp);
      bp.connect(lp);
      lp.connect(pulseGain);
      pulseGain.connect(swellGain);
      swellGain.connect(target);

      src.start(now);
      pulseLfo.start(now);
      swellLfo.start(now);
      this.ambientNodes.push(src, bp, lp, pulseGain, pulseLfo, pulseDepth, swellGain, swellLfo, swellDepth);
    }

    _addDrizzleLayer(ctx, target, level = 0.18) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.pinkBuffer;
      src.loop = true;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(900, now);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(3600, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(level, now);

      src.connect(hp);
      hp.connect(lp);
      lp.connect(g);
      g.connect(target);
      src.start(now);
      this.ambientNodes.push(src, hp, lp, g);
    }

    _addHouseRainLayer(ctx, target, house, rainLevel, washLevel) {
      const now = ctx.currentTime;
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.pinkBuffer;
      rainSrc.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      const peak = ctx.createBiquadFilter();
      peak.type = 'peaking';

      if (house === 'ton') {
        lp.frequency.setValueAtTime(2300, now);
        peak.frequency.setValueAtTime(820, now);
        peak.Q.setValueAtTime(1.5, now);
        peak.gain.setValueAtTime(5.5, now);
      } else if (house === 'la') {
        lp.frequency.setValueAtTime(1450, now);
        peak.frequency.setValueAtTime(540, now);
        peak.Q.setValueAtTime(0.9, now);
        peak.gain.setValueAtTime(3.2, now);
      } else {
        // Nhà tường & Nhà gỗ: tiếng mưa qua mái ngói/mái hiên ấm và trầm hơn
        lp.frequency.setValueAtTime(1200, now);
        peak.frequency.setValueAtTime(420, now);
        peak.Q.setValueAtTime(0.85, now);
        peak.gain.setValueAtTime(2.0, now);
      }

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(rainLevel, now);

      rainSrc.connect(lp);
      lp.connect(peak);
      peak.connect(rainGain);
      rainGain.connect(target);

      const washSrc = ctx.createBufferSource();
      washSrc.buffer = this.brownBuffer;
      washSrc.loop = true;
      const washLP = ctx.createBiquadFilter();
      washLP.type = 'lowpass';
      washLP.frequency.setValueAtTime(house === 'ton' ? 360 : 280, now);
      const washGain = ctx.createGain();
      washGain.gain.setValueAtTime(washLevel, now);

      washSrc.connect(washLP);
      washLP.connect(washGain);
      washGain.connect(target);

      rainSrc.start(now);
      washSrc.start(now);
      this.ambientNodes.push(rainSrc, lp, peak, rainGain, washSrc, washLP, washGain);
    }

    _playRoofDrop(ctx, target, house, scale = 1) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.whiteBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      const g = ctx.createGain();

      let amp = (0.028 + Math.random() * 0.055) * scale;
      let decay = 0.028 + Math.random() * 0.022;

      if (house === 'ton') {
        bp.frequency.setValueAtTime(1050 + Math.random() * 2200, now);
        bp.Q.setValueAtTime(4.5, now);
      } else if (house === 'la') {
        bp.frequency.setValueAtTime(460 + Math.random() * 680, now);
        bp.Q.setValueAtTime(2.1, now);
        amp *= 0.92;
        decay = 0.036 + Math.random() * 0.028;
      } else {
        bp.frequency.setValueAtTime(680 + Math.random() * 920, now);
        bp.Q.setValueAtTime(2.8, now);
        amp *= 0.72;
      }

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      src.connect(bp);
      bp.connect(g);
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.random() * 1.4 - 0.7, now);
        g.connect(pan);
        pan.connect(target);
      } else {
        g.connect(target);
      }
      src.start(now, Math.random() * 2, 0.075);
    }

    _playEavesDrip(ctx, target, amp = 0.045) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const base = 920 + Math.random() * 680;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.055);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp * (0.65 + Math.random() * 0.6), now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      osc.connect(g);
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.random() * 1.2 - 0.6, now);
        g.connect(pan);
        pan.connect(target);
      } else {
        g.connect(target);
      }
      osc.start(now);
      osc.stop(now + 0.08);
    }

    _playDryLeafRustle(ctx, target, amp = 0.1) {
      const now = ctx.currentTime;
      const dur = 0.45 + Math.random() * 0.55;
      const src = ctx.createBufferSource();
      src.buffer = this.pinkBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1600 + Math.random() * 1100, now);
      bp.Q.setValueAtTime(1.8, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + dur * 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(target);
      src.start(now, Math.random() * 2, dur + 0.05);
    }

    _buildMorningClassScene(ctx, master, gen) {
      const now = ctx.currentTime;
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.pinkBuffer;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.setValueAtTime(340, now);
      windFilter.Q.setValueAtTime(0.65, now);

      const windLfo = ctx.createOscillator();
      windLfo.frequency.setValueAtTime(0.11, now);
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.setValueAtTime(160, now);
      windLfo.connect(windLfoGain);
      windLfoGain.connect(windFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.setValueAtTime(0.32, now);

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);

      windSrc.start(now);
      windLfo.start(now);
      this.ambientNodes.push(windSrc, windFilter, windLfo, windLfoGain, windGain);

      const cicadaSrc = ctx.createBufferSource();
      cicadaSrc.buffer = this.pinkBuffer;
      cicadaSrc.loop = true;

      const cicadaBP1 = ctx.createBiquadFilter();
      cicadaBP1.type = 'bandpass';
      cicadaBP1.frequency.setValueAtTime(4650, now);
      cicadaBP1.Q.setValueAtTime(6.0, now);

      const cicadaLP = ctx.createBiquadFilter();
      cicadaLP.type = 'lowpass';
      cicadaLP.frequency.setValueAtTime(6200, now);

      const pulseGain = ctx.createGain();
      pulseGain.gain.setValueAtTime(0.065, now);
      const pulseLfo = ctx.createOscillator();
      pulseLfo.frequency.setValueAtTime(16.5, now);
      const pulseDepth = ctx.createGain();
      pulseDepth.gain.setValueAtTime(0.025, now);
      pulseLfo.connect(pulseDepth);
      pulseDepth.connect(pulseGain.gain);

      const swellGain = ctx.createGain();
      swellGain.gain.setValueAtTime(0.62, now);
      const swellLfo = ctx.createOscillator();
      swellLfo.frequency.setValueAtTime(0.085, now);
      const swellDepth = ctx.createGain();
      swellDepth.gain.setValueAtTime(0.35, now);
      swellLfo.connect(swellDepth);
      swellDepth.connect(swellGain.gain);

      cicadaSrc.connect(cicadaBP1);
      cicadaBP1.connect(cicadaLP);
      cicadaLP.connect(pulseGain);
      pulseGain.connect(swellGain);
      swellGain.connect(master);

      cicadaSrc.start(now);
      pulseLfo.start(now);
      swellLfo.start(now);
      this.ambientNodes.push(
        cicadaSrc, cicadaBP1, cicadaLP, pulseGain, pulseLfo, pulseDepth, swellGain, swellLfo, swellDepth
      );

      this._scheduleLoop(gen, () => this._playDistantBirdChirp(ctx, master), 3800, 6200);
    }

    _playDistantBirdChirp(ctx, master) {
      const now = ctx.currentTime;
      const notes = Math.random() > 0.45 ? 2 : 3;
      const baseFreq = 2500 + Math.random() * 850;
      for (let i = 0; i < notes; i++) {
        const start = now + i * 0.14;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, start);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, start + 0.055);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, start + 0.1);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.linearRampToValueAtTime(0.024, start + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);

        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + 0.12);
      }
    }

    _buildSummerNoonFanScene(ctx, master) {
      const now = ctx.currentTime;
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.brownBuffer;
      airSrc.loop = true;

      const airLP = ctx.createBiquadFilter();
      airLP.type = 'lowpass';
      airLP.frequency.setValueAtTime(340, now);
      airLP.Q.setValueAtTime(1.1, now);

      const bladeLfo = ctx.createOscillator();
      bladeLfo.frequency.setValueAtTime(3.2, now);
      const bladeFilterMod = ctx.createGain();
      bladeFilterMod.gain.setValueAtTime(48, now);
      bladeLfo.connect(bladeFilterMod);
      bladeFilterMod.connect(airLP.frequency);

      const airGain = ctx.createGain();
      airGain.gain.setValueAtTime(0.55, now);

      const oscLfo = ctx.createOscillator();
      oscLfo.frequency.setValueAtTime(0.075, now);
      const oscGainDepth = ctx.createGain();
      oscGainDepth.gain.setValueAtTime(0.11, now);
      oscLfo.connect(oscGainDepth);
      oscGainDepth.connect(airGain.gain);

      airSrc.connect(airLP);
      airLP.connect(airGain);
      airGain.connect(master);

      const breezeSrc = ctx.createBufferSource();
      breezeSrc.buffer = this.pinkBuffer;
      breezeSrc.loop = true;

      const breezeBP = ctx.createBiquadFilter();
      breezeBP.type = 'bandpass';
      breezeBP.frequency.setValueAtTime(520, now);
      breezeBP.Q.setValueAtTime(0.7, now);

      const breezeGain = ctx.createGain();
      breezeGain.gain.setValueAtTime(0.18, now);

      breezeSrc.connect(breezeBP);
      breezeBP.connect(breezeGain);
      breezeGain.connect(master);

      const hum50 = ctx.createOscillator();
      hum50.type = 'sine';
      hum50.frequency.setValueAtTime(50, now);
      const hum100 = ctx.createOscillator();
      hum100.type = 'sine';
      hum100.frequency.setValueAtTime(100, now);

      const humGain = ctx.createGain();
      humGain.gain.setValueAtTime(0.045, now);
      const hum100Gain = ctx.createGain();
      hum100Gain.gain.setValueAtTime(0.018, now);

      hum50.connect(humGain);
      hum100.connect(hum100Gain);
      humGain.connect(master);
      hum100Gain.connect(master);

      airSrc.start(now);
      breezeSrc.start(now);
      bladeLfo.start(now);
      oscLfo.start(now);
      hum50.start(now);
      hum100.start(now);

      this.ambientNodes.push(
        airSrc, airLP, bladeLfo, bladeFilterMod, airGain, oscLfo, oscGainDepth,
        breezeSrc, breezeBP, breezeGain, hum50, hum100, humGain, hum100Gain
      );
    }

    _buildNightStudyRainScene(ctx, master, gen) {
      const now = ctx.currentTime;
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = this.pinkBuffer;
      rainSrc.loop = true;

      const rainLP = ctx.createBiquadFilter();
      rainLP.type = 'lowpass';
      rainLP.frequency.setValueAtTime(1650, now);

      const rainTinPeak = ctx.createBiquadFilter();
      rainTinPeak.type = 'peaking';
      rainTinPeak.frequency.setValueAtTime(780, now);
      rainTinPeak.Q.setValueAtTime(1.4, now);
      rainTinPeak.gain.setValueAtTime(4.5, now);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.42, now);

      rainSrc.connect(rainLP);
      rainLP.connect(rainTinPeak);
      rainTinPeak.connect(rainGain);
      rainGain.connect(master);

      const washSrc = ctx.createBufferSource();
      washSrc.buffer = this.brownBuffer;
      washSrc.loop = true;
      const washLP = ctx.createBiquadFilter();
      washLP.type = 'lowpass';
      washLP.frequency.setValueAtTime(320, now);
      const washGain = ctx.createGain();
      washGain.gain.setValueAtTime(0.28, now);

      washSrc.connect(washLP);
      washLP.connect(washGain);
      washGain.connect(master);

      rainSrc.start(now);
      washSrc.start(now);
      this.ambientNodes.push(rainSrc, rainLP, rainTinPeak, rainGain, washSrc, washLP, washGain);

      this._scheduleLoop(gen, () => this._playTinRaindrop(ctx, master), 55, 145);
      this._scheduleLoop(gen, () => this._playNightCricket(ctx, master), 1900, 2800);
    }

    _playTinRaindrop(ctx, master) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.whiteBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 + Math.random() * 2100, now);
      bp.Q.setValueAtTime(4.2, now);

      const g = ctx.createGain();
      const amp = 0.03 + Math.random() * 0.065;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.026 + Math.random() * 0.02);

      src.connect(bp);
      bp.connect(g);
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.random() * 1.4 - 0.7, now);
        g.connect(pan);
        pan.connect(master);
      } else {
        g.connect(master);
      }
      src.start(now, Math.random() * 2, 0.06);
    }

    _playNightCricket(ctx, master) {
      const now = ctx.currentTime;
      const freq = 3950 + Math.random() * 380;
      const chirps = Math.random() > 0.3 ? 3 : 4;
      const panVal = Math.random() > 0.5 ? 0.45 : -0.45;

      let target = master;
      if (typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(panVal, now);
        pan.connect(master);
        target = pan;
      }

      for (let i = 0; i < chirps; i++) {
        const t = now + i * 0.088;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.026, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.056);

        osc.connect(g);
        g.connect(target);
        osc.start(t);
        osc.stop(t + 0.065);
      }
    }

    destroy() {
      this._stopAmbientScene();
    }
  }

  BanHoc.AudioEngine = AudioEngine;
})(window);

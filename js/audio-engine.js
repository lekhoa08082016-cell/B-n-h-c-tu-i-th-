(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  const AMBIENT_SCENES = [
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

      // Active ambient graph references
      this.ambientMaster = null;
      this.ambientNodes = [];
      this.ambientTimers = [];
      this.activeSceneRunning = null;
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

    _stopAmbientScene() {
      this.ambientTimers.forEach((id) => clearTimeout(id));
      this.ambientTimers = [];

      const oldMaster = this.ambientMaster;
      const oldNodes = this.ambientNodes;
      this.ambientMaster = null;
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
      this.activeSceneRunning = sceneId;

      const master = ctx.createGain();
      const now = ctx.currentTime;
      master.gain.setValueAtTime(0.0001, now);
      master.gain.linearRampToValueAtTime(Math.max(0.0001, BanHoc.loudness(this.ambientVolume) * 0.72), now + 0.7);
      master.connect(ctx.destination);
      this.ambientMaster = master;

      if (sceneId === 'morning_class') {
        this._buildMorningClassScene(ctx, master);
      } else if (sceneId === 'summer_noon') {
        this._buildSummerNoonFanScene(ctx, master);
      } else if (sceneId === 'night_study') {
        this._buildNightStudyRainScene(ctx, master);
      }
    }

    _buildMorningClassScene(ctx, master) {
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

      const scheduleBird = () => {
        if (this.activeSceneRunning !== 'morning_class' || !this.ambientMaster) return;
        const tid = setTimeout(() => {
          if (this.activeSceneRunning !== 'morning_class' || !this.ambientMaster) return;
          this._playDistantBirdChirp(ctx, master);
          scheduleBird();
        }, 3800 + Math.random() * 6200);
        this.ambientTimers.push(tid);
      };
      scheduleBird();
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

    _buildNightStudyRainScene(ctx, master) {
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

      const scheduleDrop = () => {
        if (this.activeSceneRunning !== 'night_study' || !this.ambientMaster) return;
        const tid = setTimeout(() => {
          if (this.activeSceneRunning !== 'night_study' || !this.ambientMaster) return;
          this._playTinRaindrop(ctx, master);
          scheduleDrop();
        }, 55 + Math.random() * 145);
        this.ambientTimers.push(tid);
      };
      scheduleDrop();

      const scheduleCricket = () => {
        if (this.activeSceneRunning !== 'night_study' || !this.ambientMaster) return;
        const tid = setTimeout(() => {
          if (this.activeSceneRunning !== 'night_study' || !this.ambientMaster) return;
          this._playNightCricket(ctx, master);
          scheduleCricket();
        }, 1900 + Math.random() * 2800);
        this.ambientTimers.push(tid);
      };
      scheduleCricket();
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

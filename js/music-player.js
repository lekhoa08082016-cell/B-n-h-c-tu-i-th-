(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  // Built-in nostalgic Vietnamese childhood YouTube playlist
  const BUILTIN_TRACKS = [
    // A. Nhạc theo 3 bối cảnh đọc sách
    {
      id: 'yt-morning',
      videoId: 'v9q5nLObrpo',
      title: 'Sáng trong lớp (Buổi sáng những năm 2000)',
      group: 'scene',
      sceneKey: 'morning',
      source: 'youtube',
    },
    {
      id: 'yt-noon',
      videoId: 'jyEyUr3yBGs',
      title: 'Trưa hè ở nhà (Piano & Sáo trúc)',
      group: 'scene',
      sceneKey: 'vintage',
      source: 'youtube',
    },
    {
      id: 'yt-night',
      videoId: 'tddKxQYCNlM',
      title: 'Tối học bài (Piano & Tiếng mưa)',
      group: 'scene',
      sceneKey: 'lamp',
      source: 'youtube',
    },
    // B. Nhạc lẻ tuổi học trò
    {
      id: 'yt-giac-mo-trua',
      videoId: 'CYDTITSh4j4',
      title: 'Giấc Mơ Trưa (Sáo trúc)',
      group: 'nostalgia',
      source: 'youtube',
    },
    {
      id: 'yt-xe-dap',
      videoId: 'sFRCjanqbkw',
      title: 'Xe Đạp (Piano)',
      group: 'nostalgia',
      source: 'youtube',
    },
    {
      id: 'yt-phuong-hong',
      videoId: '3NH1EhOKeCE',
      title: 'Phượng Hồng (Piano)',
      group: 'nostalgia',
      source: 'youtube',
    },
    {
      id: 'yt-mau-nang',
      videoId: 'F78uqULgIc0',
      title: 'Màu Nắng Học Trò (Piano)',
      group: 'nostalgia',
      source: 'youtube',
    },
    {
      id: 'yt-nam-thang-ay',
      videoId: 'o3EAy282el0',
      title: 'Năm Tháng Ấy (Lofi)',
      group: 'nostalgia',
      source: 'youtube',
    },
  ];

  const LIGHTING_TO_TRACK_ID = {
    morning: 'yt-morning',
    vintage: 'yt-noon',
    lamp: 'yt-night',
  };

  /**
   * Extract 11-char YouTube videoId from watch, youtu.be, shorts, embed, music.youtube, or raw ID
   */
  function parseYoutubeVideoId(rawInput) {
    const input = String(rawInput || '').trim();
    if (!input) return null;

    // Raw 11-character YouTube ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
      return input;
    }

    try {
      const normalized = /^https?:\/\//i.test(input) ? input : 'https://' + input;
      const u = new URL(normalized);
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();

      if (host === 'youtu.be') {
        const seg = u.pathname.replace(/^\/+/, '').split('/')[0];
        if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
      }

      if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
        const vParam = u.searchParams.get('v');
        if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

        const parts = u.pathname.replace(/^\/+/, '').split('/');
        if (['embed', 'shorts', 'live', 'v'].includes(parts[0]) && parts[1]) {
          if (/^[a-zA-Z0-9_-]{11}$/.test(parts[1])) return parts[1];
        }
      }
    } catch (_err) {
      // Fallback regex
      const m = input.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }

    return null;
  }

  // Shared loader for official YouTube IFrame Player API
  let ytApiPromise = null;
  function loadYoutubeIframeApi() {
    if (global.YT && typeof global.YT.Player === 'function') {
      return Promise.resolve(global.YT);
    }
    if (ytApiPromise) return ytApiPromise;

    ytApiPromise = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        ytApiPromise = null;
        reject(new Error('Không tải được YouTube IFrame API (kiểm tra kết nối mạng).'));
      }, 12000);

      const prevReady = global.onYouTubeIframeAPIReady;
      global.onYouTubeIframeAPIReady = () => {
        clearTimeout(timeout);
        if (typeof prevReady === 'function') {
          try {
            prevReady();
          } catch (_e) {}
        }
        resolve(global.YT);
      };

      const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => {
          clearTimeout(timeout);
          ytApiPromise = null;
          reject(new Error('Không kết nối được YouTube (đang ngoại tuyến).'));
        };
        document.head.appendChild(tag);
      }
    });

    return ytApiPromise;
  }

  // File nhạc chọn trong máy được cất vào kho riêng của app, để lần sau mở lên vẫn còn
  function fileStore(mode, run) {
    return new Promise((resolve, reject) => {
      const open = global.indexedDB.open('ban_hoc_tuoi_tho_nhac', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('files', { keyPath: 'id' });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        const tx = db.transaction('files', mode);
        const req = run(tx.objectStore('files'));
        tx.oncomplete = () => { db.close(); resolve(req.result); };
        tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
  }

  class MusicPlayer {
    constructor(hostElementId) {
      this.hostElementId = hostElementId || 'yt-hidden-player';

      const saved = BanHoc.Storage.getMusicSettings();
      this.volume = saved.volume; // 0..100
      this.repeatMode = saved.repeatMode || 'all'; // 'all' | 'one'
      this.syncWithLighting = false;

      // Combine built-in tracks + persisted custom YouTube tracks + session offline MP3s
      this.customYoutubeTracks = Array.isArray(saved.customYoutubeTracks)
        ? saved.customYoutubeTracks.map((t) => ({ ...t, group: 'custom', source: 'youtube' }))
        : [];
      this.localMp3Tracks = []; // { id, title, objectUrl, group: 'local', source: 'local' }

      this.currentTrackId = saved.lastTrackId || BUILTIN_TRACKS[0].id;
      this.state = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused' | 'error'
      this.statusMessage = 'Chọn một bản nhạc hoặc bấm Phát';

      // YouTube player internals
      this.ytPlayer = null;
      this.ytReady = false;
      this.ytInitPromise = null;
      this.loadedYtVideoId = null;
      this.failedVideoIds = new Set();
      this.consecutiveErrors = 0;

      // Local offline MP3 audio element (completely separate from Ambient & Read-Aloud)
      this.localAudio = new Audio();
      this.localAudio.preload = 'auto';
      this.localAudio.volume = this._level();
      this._bindLocalAudioEvents();

      this.onStateChange = null;
      this.onNotice = null;
      this._restoreLocalTracks();
    }

    async _restoreLocalTracks() {
      try {
        const saved = await fileStore('readonly', (files) => files.getAll());
        for (const f of saved.sort((a, b) => a.added - b.added)) {
          if (this.localMp3Tracks.some((t) => t.id === f.id)) continue;
          this.localMp3Tracks.push({ id: f.id, title: f.title, objectUrl: URL.createObjectURL(f.file), group: 'local', source: 'local' });
        }
        if (saved.length) this._emit();
      } catch (_err) {
        // trình duyệt chặn lưu trữ thì vẫn nghe được trong lần mở này
      }
    }

    _bindLocalAudioEvents() {
      this.localAudio.addEventListener('playing', () => {
        this.consecutiveErrors = 0;
        this.state = 'playing';
        this.statusMessage = 'Đang phát nhạc MP3 cục bộ';
        this._emit();
      });
      this.localAudio.addEventListener('pause', () => {
        if (this.state === 'playing') {
          this.state = 'paused';
          this.statusMessage = 'Đã tạm dừng';
          this._emit();
        }
      });
      this.localAudio.addEventListener('ended', () => {
        if (this.repeatMode === 'one') {
          this.localAudio.currentTime = 0;
          this.localAudio.play().catch(() => {});
        } else {
          this.nextTrack(true);
        }
      });
      this.localAudio.addEventListener('error', () => {
        if (this.getCurrentTrack()?.source !== 'local') return;
        this._notify('File MP3 hiện tại không phát được, chuyển sang bài tiếp theo.');
        this.nextTrack(true);
      });
    }

    getPlaylist() {
      return [...BUILTIN_TRACKS, ...this.customYoutubeTracks, ...this.localMp3Tracks];
    }

    getCurrentTrack() {
      const list = this.getPlaylist();
      return list.find((t) => t.id === this.currentTrackId) || list[0];
    }

    isPlaying() {
      return this.state === 'playing' || this.state === 'loading';
    }

    _level() {
      return BanHoc.loudness(this.volume / 100);
    }

    // YouTube chỉ nhận số nguyên 0 tới 100, nên thanh chưa về 0 thì không để tắt hẳn
    _ytLevel() {
      return this.volume > 0 ? Math.max(1, Math.round(this._level() * 100)) : 0;
    }

    setVolume(vol0to100) {
      this.volume = Math.max(0, Math.min(100, Math.round(Number(vol0to100) || 0)));
      BanHoc.Storage.updateMusicSettings({ volume: this.volume });
      this.localAudio.volume = this._level();
      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.setVolume(this._ytLevel());
        } catch (_e) {}
      }
      this._emit();
    }

    toggleRepeatMode() {
      this.repeatMode = this.repeatMode === 'one' ? 'all' : 'one';
      BanHoc.Storage.updateMusicSettings({ repeatMode: this.repeatMode });
      this._emit();
      return this.repeatMode;
    }

    setSyncWithLighting(enabled) {
      this.syncWithLighting = !!enabled;
      BanHoc.Storage.updateMusicSettings({ syncWithLighting: this.syncWithLighting });
      this._emit();
    }

    /**
     * Lighting and Music are strictly decoupled: changing lighting never switches tracks.
     */
    handleLightingChange(_lightingMode) {
      return;
    }

    async _ensureYtPlayer(initialVideoId) {
      if (this.ytPlayer && this.ytReady) return this.ytPlayer;
      if (this.ytInitPromise) return this.ytInitPromise;

      this.ytInitPromise = loadYoutubeIframeApi()
        .then((YT) => {
          return new Promise((resolve, reject) => {
            const mountEl = document.getElementById(this.hostElementId);
            if (!mountEl) {
              reject(new Error('Thiếu khung nhúng YouTube.'));
              return;
            }

            const playerVars = {
              autoplay: 0,
              controls: 0,
              disablekb: 1,
              fs: 0,
              iv_load_policy: 3,
              modestbranding: 1,
              playsinline: 1,
              rel: 0,
            };
            if (global.location.protocol === 'http:' || global.location.protocol === 'https:') {
              playerVars.origin = global.location.origin;
            }

            this.ytPlayer = new YT.Player(this.hostElementId, {
              width: '200',
              height: '200',
              videoId: initialVideoId || BUILTIN_TRACKS[0].videoId,
              playerVars,
              events: {
                onReady: (ev) => {
                  this.ytReady = true;
                  try {
                    ev.target.setVolume(this._ytLevel());
                  } catch (_e) {}
                  resolve(ev.target);
                },
                onStateChange: (ev) => this._handleYtStateChange(ev),
                onError: (ev) => this._handleYtError(ev),
              },
            });
          });
        })
        .catch((err) => {
          this.ytInitPromise = null;
          throw err;
        });

      return this.ytInitPromise;
    }

    _handleYtStateChange(ev) {
      const YT = global.YT;
      if (!YT || !YT.PlayerState) return;
      const track = this.getCurrentTrack();
      if (!track || track.source !== 'youtube') return;

      const s = ev.data;
      if (s === YT.PlayerState.PLAYING) {
        this.failedVideoIds.delete(track.videoId);
        this.consecutiveErrors = 0;
        this.state = 'playing';
        this.statusMessage = 'Đang phát từ YouTube';
        // Auto-upgrade fallback title of custom YouTube track from live player metadata
        if (track.group === 'custom' && /^Nhạc YouTube \(/.test(track.title)) {
          try {
            const vData = this.ytPlayer && typeof this.ytPlayer.getVideoData === 'function'
              ? this.ytPlayer.getVideoData()
              : null;
            if (vData && vData.title && vData.title.trim()) {
              track.title = vData.title.trim();
              this._persistCustomTracks();
            }
          } catch (_e) {}
        }
        this._emit();
      } else if (s === YT.PlayerState.PAUSED) {
        if (this.state !== 'idle') {
          this.state = 'paused';
          this.statusMessage = 'Đã tạm dừng';
          this._emit();
        }
      } else if (s === YT.PlayerState.BUFFERING) {
        this.state = 'loading';
        this.statusMessage = 'Đang tải nhạc từ YouTube...';
        this._emit();
      } else if (s === YT.PlayerState.ENDED) {
        if (this.repeatMode === 'one') {
          try {
            this.ytPlayer.seekTo(0, true);
            this.ytPlayer.playVideo();
          } catch (_e) {}
        } else {
          this.nextTrack(true);
        }
      }
    }

    _handleYtError(ev) {
      const code = ev && ev.data;
      const track = this.getCurrentTrack();
      if (!track || track.source !== 'youtube') return;

      this.failedVideoIds.add(track.videoId);
      this.consecutiveErrors += 1;

      const list = this.getPlaylist();
      const reason =
        code === 101 || code === 150
          ? 'bị chủ kênh chặn nhúng'
          : code === 100
          ? 'không còn tồn tại hoặc riêng tư'
          : 'không thể phát lúc này';

      if (this.consecutiveErrors >= list.length) {
        this.state = 'error';
        this.statusMessage = 'Không phát được nhạc YouTube. Bạn có thể chọn file MP3 offline từ máy.';
        this._notify('Các bài YouTube hiện không phát được — thử chọn file MP3 từ máy nhé.');
        this._emit();
        return;
      }

      this._notify(`Bài "${track.title}" ${reason} — đang tự chuyển sang bài tiếp theo...`);
      setTimeout(() => {
        this.nextTrack(true);
      }, 350);
    }

    // mạng yếu thì YouTube cứ báo đang tải mãi. Quá 20 giây thì báo thật là chưa phát được
    _watchLoading() {
      if (this.state !== 'loading') {
        clearTimeout(this.loadTimer);
        this.loadTimer = 0;
      } else if (!this.loadTimer) {
        this.loadTimer = setTimeout(() => {
          this.loadTimer = 0;
          if (this.state !== 'loading') return;
          this._pauseYoutube();
          this.state = 'error';
          this.statusMessage = 'Mạng yếu hoặc mất mạng nên chưa phát được nhạc. Bấm Phát để thử lại.';
          this._emit();
        }, 20000);
      }
    }

    _pauseLocalAudio() {
      try {
        this.localAudio.pause();
      } catch (_e) {}
    }

    _pauseYoutube() {
      if (this.ytPlayer && this.ytReady) {
        try {
          this.ytPlayer.pauseVideo();
        } catch (_e) {}
      }
    }

    async playTrackById(trackId) {
      const list = this.getPlaylist();
      const track = list.find((t) => t.id === trackId) || list[0];
      if (!track) return;

      this.currentTrackId = track.id;
      BanHoc.Storage.updateMusicSettings({ lastTrackId: track.id });

      if (track.source === 'local') {
        this._pauseYoutube();
        this.state = 'loading';
        this.statusMessage = 'Đang mở file MP3 cục bộ...';
        this._emit();

        if (this.localAudio.src !== track.objectUrl) {
          this.localAudio.src = track.objectUrl;
        }
        this.localAudio.volume = this._level();
        try {
          await this.localAudio.play();
        } catch (_err) {
          this.state = 'paused';
          this.statusMessage = 'Bấm nút Phát để bắt đầu nghe MP3.';
          this._emit();
        }
        return;
      }

      // YouTube track via hidden IFrame Player API
      this._pauseLocalAudio();
      this.state = 'loading';
      this.statusMessage = 'Đang kết nối trình phát YouTube...';
      this._emit();

      try {
        const player = await this._ensureYtPlayer(track.videoId);
        // Verify track wasn't changed while waiting for API init
        if (this.currentTrackId !== track.id) return;
        this.loadedYtVideoId = track.videoId;
        player.setVolume(this._ytLevel());
        player.loadVideoById({ videoId: track.videoId, startSeconds: 0 });
      } catch (err) {
        this.state = 'error';
        this.statusMessage = err && err.message ? err.message : 'Không tải được YouTube.';
        this._notify('Chưa kết nối được YouTube — bạn có thể nghe file MP3 từ máy khi đọc offline.');
        this._emit();
      }
    }

    togglePlayPause() {
      const track = this.getCurrentTrack();
      if (!track) return;

      if (this.state === 'playing' || this.state === 'loading') {
        this.pause();
        return;
      }

      if (track.source === 'local') {
        if (this.state === 'paused' && this.localAudio.src === track.objectUrl) {
          this.localAudio.volume = this._level();
          this.localAudio.play().catch(() => {});
        } else {
          this.playTrackById(track.id);
        }
        return;
      }

      // YouTube track resume (only if same videoId is still loaded) or fresh load
      if (
        this.ytPlayer &&
        this.ytReady &&
        this.state === 'paused' &&
        this.loadedYtVideoId === track.videoId
      ) {
        try {
          this.ytPlayer.setVolume(this._ytLevel());
          this.ytPlayer.playVideo();
          return;
        } catch (_e) {}
      }

      this.consecutiveErrors = 0;
      this.playTrackById(track.id);
    }

    pause() {
      this._pauseLocalAudio();
      this._pauseYoutube();
      this.state = 'paused';
      this.statusMessage = 'Đã tạm dừng';
      this._emit();
    }

    nextTrack(autoPlay = true) {
      const list = this.getPlaylist();
      if (list.length === 0) return;
      const idx = list.findIndex((t) => t.id === this.currentTrackId);
      const next = list[(idx + 1 + list.length) % list.length];
      if (autoPlay || this.isPlaying()) {
        this.playTrackById(next.id);
      } else {
        this.currentTrackId = next.id;
        BanHoc.Storage.updateMusicSettings({ lastTrackId: next.id });
        this.statusMessage = 'Bấm Phát để nghe bản nhạc này';
        this._emit();
      }
    }

    prevTrack(autoPlay = true) {
      const list = this.getPlaylist();
      if (list.length === 0) return;
      const idx = list.findIndex((t) => t.id === this.currentTrackId);
      const prev = list[(idx - 1 + list.length) % list.length];
      if (autoPlay || this.isPlaying()) {
        this.playTrackById(prev.id);
      } else {
        this.currentTrackId = prev.id;
        BanHoc.Storage.updateMusicSettings({ lastTrackId: prev.id });
        this.statusMessage = 'Bấm Phát để nghe bản nhạc này';
        this._emit();
      }
    }

    /**
     * Add a custom YouTube track from URL/ID, fetch title via oEmbed if online, persist to localStorage
     */
    async addCustomYoutubeUrl(rawUrl, customTitle) {
      const videoId = parseYoutubeVideoId(rawUrl);
      if (!videoId) {
        return { ok: false, error: 'Link YouTube không hợp lệ (hỗ trợ youtube.com/watch?v=... hoặc youtu.be/...).' };
      }

      // Check duplicate
      const existing = this.getPlaylist().find(
        (t) => t.source === 'youtube' && t.videoId === videoId
      );
      if (existing) {
        this.playTrackById(existing.id);
        return { ok: true, track: existing, duplicate: true };
      }

      let title = (customTitle || '').trim();
      if (!title) {
        try {
          const resp = await fetch(
            `https://noembed.com/embed?url=${encodeURIComponent('https://www.youtube.com/watch?v=' + videoId)}`
          );
          if (resp.ok) {
            const meta = await resp.json();
            if (meta && meta.title && !meta.error && !/^https?:\/\//i.test(meta.title.trim())) {
              title = meta.title.trim();
            }
          }
        } catch (_e) {}
      }
      if (!title) {
        title = `Nhạc YouTube (${videoId})`;
      }

      const track = {
        id: `yt-custom-${videoId}`,
        videoId,
        title,
        group: 'custom',
        source: 'youtube',
      };

      this.customYoutubeTracks.push(track);
      this._persistCustomTracks();
      this._emit();
      this.playTrackById(track.id);
      return { ok: true, track };
    }

    removeCustomTrack(trackId) {
      const ytIdx = this.customYoutubeTracks.findIndex((t) => t.id === trackId);
      if (ytIdx !== -1) {
        this.customYoutubeTracks.splice(ytIdx, 1);
        this._persistCustomTracks();
      } else {
        const mp3Idx = this.localMp3Tracks.findIndex((t) => t.id === trackId);
        if (mp3Idx !== -1) {
          const [removed] = this.localMp3Tracks.splice(mp3Idx, 1);
          fileStore('readwrite', (files) => files.delete(trackId)).catch(() => {});
          if (removed && removed.objectUrl) {
            URL.revokeObjectURL(removed.objectUrl);
          }
        }
      }

      if (this.currentTrackId === trackId) {
        this.pause();
        this.currentTrackId = BUILTIN_TRACKS[0].id;
        BanHoc.Storage.updateMusicSettings({ lastTrackId: this.currentTrackId });
      }
      this._emit();
    }

    addLocalAudioFiles(fileList) {
      const files = Array.from(fileList || []).filter(
        (f) => f && (/^audio\//i.test(f.type) || /\.(mp3|m4a|wav|ogg|aac|flac)$/i.test(f.name))
      );
      if (files.length === 0) return [];

      const added = [];
      for (const file of files) {
        const id = `local-${file.name}-${file.size}`;
        const existing = this.localMp3Tracks.find((t) => t.id === id);
        if (existing) {
          added.push(existing);
          continue;
        }
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
        const track = {
          id,
          title: cleanTitle || 'Nhạc MP3 từ máy',
          objectUrl: URL.createObjectURL(file),
          group: 'local',
          source: 'local',
        };
        this.localMp3Tracks.push(track);
        added.push(track);
        fileStore('readwrite', (files) => files.put({ id, title: track.title, file, added: Date.now() + added.length })).catch(() => {
          this._notify(`Máy không đủ chỗ để giữ bài "${track.title}", tắt app là phải chọn lại.`);
        });
      }

      if (added.length > 0) {
        this.playTrackById(added[0].id);
      }
      this._emit();
      return added;
    }

    _persistCustomTracks() {
      BanHoc.Storage.updateMusicSettings({
        customYoutubeTracks: this.customYoutubeTracks.map((t) => ({
          id: t.id,
          videoId: t.videoId,
          title: t.title,
        })),
      });
    }

    _notify(msg) {
      if (typeof this.onNotice === 'function') {
        this.onNotice(msg);
      }
    }

    _emit() {
      this._watchLoading();
      if (typeof this.onStateChange === 'function') {
        this.onStateChange({
          state: this.state,
          track: this.getCurrentTrack(),
          playlist: this.getPlaylist(),
          volume: this.volume,
          repeatMode: this.repeatMode,
          syncWithLighting: this.syncWithLighting,
          statusMessage: this.statusMessage,
          failedVideoIds: this.failedVideoIds,
        });
      }
    }
  }

  BanHoc.MusicPlayer = MusicPlayer;
  BanHoc.parseYoutubeVideoId = parseYoutubeVideoId;
})(window);

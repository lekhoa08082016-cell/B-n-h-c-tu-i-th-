(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  // Danh sách 8 bản nhạc tuổi thơ Việt Nam mặc định
  const BUILTIN_TRACKS = [
    // A. Nhạc không lời theo bối cảnh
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

  /**
   * Extract 11-char YouTube videoId from watch, youtu.be, shorts, live, embed, music.youtube, mobile share text, or raw ID
   */
  function parseYoutubeVideoId(rawInput) {
    const cleaned = String(rawInput || '')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .trim();
    if (!cleaned) return null;

    // Raw 11-character YouTube ID
    if (/^[a-zA-Z0-9_-]{11}$/.test(cleaned)) {
      return cleaned;
    }

    // Extract embedded URL if user pasted share text like "Tên bài hát https://youtu.be/..."
    const urlMatch = cleaned.match(/https?:\/\/[^\s"'<>]+/i);
    const input = urlMatch ? urlMatch[0] : cleaned;

    try {
      const normalized = /^https?:\/\//i.test(input) ? input : 'https://' + input;
      const u = new URL(normalized);
      const host = u.hostname.replace(/^(www|m|music)\./i, '').toLowerCase();

      if (host === 'youtu.be') {
        const seg = u.pathname.replace(/^\/+/, '').split('/')[0];
        if (/^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
      }

      if (host === 'youtube.com' || host.endsWith('.youtube.com') || host.endsWith('youtube-nocookie.com')) {
        const vParam = u.searchParams.get('v');
        if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam;

        // Handle YouTube attribution_link (?u=/watch%3Fv%3D...)
        const nestedU = u.searchParams.get('u');
        if (nestedU) {
          const inner = parseYoutubeVideoId('https://www.youtube.com' + nestedU);
          if (inner) return inner;
        }

        const parts = u.pathname.replace(/^\/+/, '').split('/');
        if (['embed', 'shorts', 'live', 'v'].includes(parts[0]) && parts[1]) {
          if (/^[a-zA-Z0-9_-]{11}$/.test(parts[1])) return parts[1];
        }
      }
    } catch (_err) {}

    // Fallback regex for unusual share formats
    const m = cleaned.match(/(?:[?&]v=|youtu\.be\/|shorts\/|embed\/|live\/|\/v\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : null;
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

      const allInitIds = new Set([...BUILTIN_TRACKS, ...this.customYoutubeTracks].map((t) => t.id));
      this.currentTrackId =
        saved.lastTrackId && (allInitIds.has(saved.lastTrackId) || saved.lastTrackId.startsWith('local-'))
          ? saved.lastTrackId
          : BUILTIN_TRACKS[0].id;
      this.state = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused' | 'error'
      this.statusMessage = 'Chọn một bản nhạc hoặc bấm Phát';

      // YouTube player internals
      this.ytPlayer = null;
      this.ytReady = false;
      this.ytInitPromise = null;
      this.loadedYtVideoId = null;
      this.failedVideoIds = new Set();
      this.consecutiveErrors = 0;
      this.adPlaying = false;
      this.needsTap = false;
      this.lastYtErrorCode = null;
      this._loadCheckTimer = 0;
      this._loadStartAt = 0;
      this._lastProgressTime = 0;
      this._lastProgressAt = 0;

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
        const cur = this.getCurrentTrack();
        this.statusMessage = cur && cur.source === 'builtin' ? 'Đang phát nhạc có sẵn' : 'Đang phát nhạc trong máy';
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
        const cur = this.getCurrentTrack();
        if (!cur || (cur.source !== 'local' && cur.source !== 'builtin')) return;
        this.state = 'error';
        this.statusMessage = 'Không mở được file nhạc này.';
        this._emit();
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

    /**
     * Khởi tạo sẵn YouTube IFrame API khi người dùng mở bảng âm thanh,
     * giúp cú bấm Phát / Thêm link ngay sau đó chạy đồng bộ trong cùng thao tác tay (không bị chặn autoplay trên điện thoại).
     */
    prewarm() {
      if (this.ytReady || this.ytInitPromise) return;
      const track = this.getCurrentTrack();
      const seedId = track && track.source === 'youtube' ? track.videoId : BUILTIN_TRACKS[0].videoId;
      this._ensureYtPlayer(seedId, false).catch(() => {});
    }

    async _ensureYtPlayer(initialVideoId, autoStart = false) {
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
              autoplay: autoStart ? 1 : 0,
              controls: 1,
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

            const vid = initialVideoId || BUILTIN_TRACKS[0].videoId;
            this.ytPlayer = new YT.Player(this.hostElementId, {
              width: '320',
              height: '180',
              videoId: vid,
              playerVars,
              events: {
                onReady: (ev) => {
                  this.ytReady = true;
                  this.loadedYtVideoId = vid;
                  try {
                    const ifr = ev.target.getIframe && ev.target.getIframe();
                    if (ifr) {
                      ifr.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
                      ifr.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                    }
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
        this.adPlaying = false;
        this.needsTap = false;
        this.lastYtErrorCode = null;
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
        this.adPlaying = false;
        if (this.state !== 'idle') {
          this.state = 'paused';
          this.statusMessage = 'Đã tạm dừng';
          this._emit();
        }
      } else if (s === YT.PlayerState.BUFFERING) {
        if (this.state !== 'idle' && this.state !== 'paused') {
          this.state = 'loading';
          this.statusMessage = this.adPlaying
            ? 'YouTube đang phát quảng cáo, bấm Hiện khung YouTube nếu muốn bỏ qua.'
            : 'Đang tải nhạc từ YouTube...';
          this._emit();
        }
      } else if (s === YT.PlayerState.CUED) {
        this.adPlaying = false;
        if (this.state === 'playing') {
          this.state = 'paused';
          this.statusMessage = 'Đã tạm dừng';
          this._emit();
        }
      } else if (s === YT.PlayerState.ENDED) {
        this.adPlaying = false;
        this.needsTap = false;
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

      this.adPlaying = false;
      this.needsTap = false;
      this.lastYtErrorCode = code;
      this.failedVideoIds.add(track.videoId);
      this.consecutiveErrors += 1;

      const list = this.getPlaylist();
      const reason =
        code === 101 || code === 150
          ? 'bị chủ kênh tắt quyền phát trên web ngoài'
          : code === 100
          ? 'không còn tồn tại hoặc đang để riêng tư'
          : code === 153
          ? 'bị YouTube từ chối cấu hình nhúng'
          : 'không thể phát lúc này';

      // Báo lỗi rõ ràng trên đúng bài vừa chọn, không tự ý nhảy sang video khác gây rối
      this.state = 'error';
      this.statusMessage = `Video này ${reason}. Hãy thử link bản khác hoặc nghe nhạc có sẵn.`;
      this._notify(`"${track.title}" ${reason}.`);
      this._emit();
    }

    // Theo dõi trạng thái tải YouTube:
    // - Nếu YouTube đang phát quảng cáo đầu video (playerState === -1 nhưng currentTime tăng dần): KHÔNG cắt ngang!
    // - Nếu trình duyệt điện thoại / máy khác chặn tự phát (đứng yên ở 0s sau ~4 giây): hiện khung YouTube để người dùng chạm trực tiếp.
    // - Chỉ báo lỗi khi thực sự mất mạng / đứng hoàn toàn quá 25 giây.
    _watchLoading() {
      const track = this.getCurrentTrack();
      const watchingYt = this.state === 'loading' && track && track.source === 'youtube';
      if (!watchingYt) {
        clearInterval(this._loadCheckTimer);
        this._loadCheckTimer = 0;
        clearTimeout(this.loadTimer);
        this.loadTimer = 0;
        return;
      }

      if (!this._loadCheckTimer) {
        this._loadStartAt = Date.now();
        this._lastProgressTime = -1;
        this._lastProgressAt = Date.now();
        this._loadCheckTimer = setInterval(() => {
          if (this.state !== 'loading') {
            this._watchLoading();
            return;
          }
          const now = Date.now();
          let ytState = null;
          let ct = 0;
          if (this.ytPlayer && this.ytReady) {
            try {
              ytState = typeof this.ytPlayer.getPlayerState === 'function' ? this.ytPlayer.getPlayerState() : null;
              ct = typeof this.ytPlayer.getCurrentTime === 'function' ? Number(this.ytPlayer.getCurrentTime()) || 0 : 0;
            } catch (_e) {}
          }

          if (ytState === 1) {
            this.adPlaying = false;
            this.needsTap = false;
            this.state = 'playing';
            this.statusMessage = 'Đang phát từ YouTube';
            this._emit();
            return;
          }

          // Nếu thời gian đang chạy dù playerState là -1 => YouTube đang phát quảng cáo đầu video
          if (ct > 0.05 && Math.abs(ct - this._lastProgressTime) > 0.05) {
            this._lastProgressTime = ct;
            this._lastProgressAt = now;
            if (!this.adPlaying) {
              this.adPlaying = true;
              this.needsTap = false;
              this.statusMessage = 'YouTube đang phát quảng cáo, bấm Hiện khung YouTube nếu muốn bỏ qua.';
              this._emit();
            }
            return;
          }

          // Nếu trình phát đã sẵn sàng nhưng đứng yên ở 0s sau 3.5 giây => trình duyệt đang chặn tự phát
          if (this.ytReady && !this.adPlaying && !this.needsTap && now - this._loadStartAt >= 3500 && ct < 0.05 && (ytState === -1 || ytState === 5 || ytState === 2)) {
            this.needsTap = true;
            this.statusMessage = 'Trình duyệt tạm chặn tự phát, bấm Phát lần nữa hoặc mở khung YouTube.';
            this._emit();
            return;
          }

          // Không có bất kỳ tiến triển nào quá 28 giây
          if (!this.needsTap && !this.adPlaying && now - this._lastProgressAt >= 28000) {
            this._pauseYoutube();
            this.state = 'error';
            this.statusMessage = 'Không kết nối được YouTube (mạng chậm hoặc bị chặn). Hãy bấm Phát để thử lại.';
            this._emit();
          }
        }, 900);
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

      if (track.source === 'builtin' || track.source === 'local') {
        this._pauseYoutube();
        this.adPlaying = false;
        this.needsTap = false;
        this.state = 'loading';
        this.statusMessage = track.source === 'builtin' ? 'Đang mở nhạc có sẵn...' : 'Đang mở file nhạc trong máy...';
        this._emit();

        const rawUrl = track.source === 'builtin' ? track.audioUrl : track.objectUrl;
        const resolvedUrl = new URL(rawUrl, global.location.href).href;
        if (this.localAudio.src !== resolvedUrl) {
          this.localAudio.src = resolvedUrl;
        } else {
          try { this.localAudio.currentTime = 0; } catch (_e) {}
        }
        this.localAudio.volume = this._level();
        try {
          await this.localAudio.play();
        } catch (_err) {
          this.state = 'paused';
          this.statusMessage = 'Bấm Phát để bắt đầu nghe nhạc.';
          this._emit();
        }
        return;
      }

      // YouTube track via IFrame Player API
      this._pauseLocalAudio();
      this.adPlaying = false;
      this.needsTap = false;
      this.lastYtErrorCode = null;
      this._loadStartAt = Date.now();
      this._lastProgressTime = -1;
      this._lastProgressAt = Date.now();
      this.state = 'loading';
      this.statusMessage = 'Đang kết nối trình phát YouTube...';
      this._emit();

      // Gọi ĐỒNG BỘ ngay trong thao tác bấm nếu trình phát đã sẵn sàng (giữ nguyên quyền phát âm thanh trên điện thoại/Chrome mới)
      if (this.ytPlayer && this.ytReady) {
        try {
          const vData = typeof this.ytPlayer.getVideoData === 'function' ? this.ytPlayer.getVideoData() : null;
          const actualVid = vData && vData.video_id ? vData.video_id : this.loadedYtVideoId;
          const sameLoaded = actualVid === track.videoId && this.loadedYtVideoId === track.videoId;
          this.loadedYtVideoId = track.videoId;
          this.ytPlayer.setVolume(this._ytLevel());
          if (sameLoaded && typeof this.ytPlayer.getPlayerState === 'function' && this.ytPlayer.getPlayerState() !== 0) {
            this.ytPlayer.playVideo();
          } else {
            this.ytPlayer.loadVideoById({ videoId: track.videoId, startSeconds: 0 });
          }
          return;
        } catch (_e) {}
      }

      try {
        const player = await this._ensureYtPlayer(track.videoId, true);
        // Verify track wasn't changed while waiting for API init
        if (this.currentTrackId !== track.id) return;
        player.setVolume(this._ytLevel());
        if (this.loadedYtVideoId !== track.videoId) {
          this.loadedYtVideoId = track.videoId;
          player.loadVideoById({ videoId: track.videoId, startSeconds: 0 });
        } else {
          const curState = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;
          if (curState !== 1 && curState !== 3) {
            player.playVideo();
          }
        }
      } catch (err) {
        this.state = 'error';
        this.statusMessage = err && err.message ? err.message : 'Không tải được YouTube.';
        this._notify('Chưa kết nối được YouTube, bạn có thể nghe file MP3 từ máy khi đọc offline.');
        this._emit();
      }
    }

    togglePlayPause() {
      const track = this.getCurrentTrack();
      if (!track) return;

      if (this.state === 'playing' || (this.state === 'loading' && !this.needsTap)) {
        this.pause();
        return;
      }

      if (track.source === 'builtin' || track.source === 'local') {
        const rawUrl = track.source === 'builtin' ? track.audioUrl : track.objectUrl;
        const resolvedUrl = new URL(rawUrl, global.location.href).href;
        if (this.state === 'paused' && this.localAudio.src === resolvedUrl) {
          this.localAudio.volume = this._level();
          this.localAudio.play().catch(() => {});
        } else {
          this.playTrackById(track.id);
        }
        return;
      }

      // YouTube track resume: chỉ tiếp tục nếu đúng videoId đang nằm trong iframe
      if (
        this.ytPlayer &&
        this.ytReady &&
        this.state === 'paused' &&
        this.loadedYtVideoId === track.videoId
      ) {
        try {
          const vData = typeof this.ytPlayer.getVideoData === 'function' ? this.ytPlayer.getVideoData() : null;
          const actualVid = vData && vData.video_id ? vData.video_id : '';
          if (!actualVid || actualVid === track.videoId) {
            this.ytPlayer.setVolume(this._ytLevel());
            this.ytPlayer.playVideo();
            return;
          }
        } catch (_e) {}
      }

      this.consecutiveErrors = 0;
      this.playTrackById(track.id);
    }

    pause() {
      this.adPlaying = false;
      this.needsTap = false;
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
     * Add a custom YouTube track from URL/ID and start playing SYNCHRONOUSLY inside the click handler
     * so mobile/desktop browsers never block autoplay; fetch real title in background afterward.
     */
    async addCustomYoutubeUrl(rawUrl, customTitle) {
      const videoId = parseYoutubeVideoId(rawUrl);
      if (!videoId) {
        return { ok: false, error: 'Đường dẫn này không phải link YouTube hợp lệ (hỗ trợ youtube.com, youtu.be, shorts, music.youtube).' };
      }

      // Check duplicate
      const existing = this.getPlaylist().find(
        (t) => t.source === 'youtube' && t.videoId === videoId
      );
      if (existing) {
        this.playTrackById(existing.id);
        return { ok: true, track: existing, duplicate: true };
      }

      const initialTitle = (customTitle || '').trim() || `Nhạc YouTube (${videoId})`;
      const track = {
        id: `yt-custom-${videoId}`,
        videoId,
        title: initialTitle,
        group: 'custom',
        source: 'youtube',
      };

      this.customYoutubeTracks.push(track);
      this._persistCustomTracks();
      this._emit();
      // Phát ngay lập tức trong cùng thao tác bấm nút Thêm (không chờ fetch tiêu đề trước!)
      this.playTrackById(track.id);

      // Lấy tên bài thật ở nền (YouTube oEmbed -> dự phòng noembed)
      if (!customTitle) {
        this._fetchYoutubeTitle(track).catch(() => {});
      }
      return { ok: true, track };
    }

    async _fetchYoutubeTitle(track) {
      const watchUrl = 'https://www.youtube.com/watch?v=' + track.videoId;
      const endpoints = [
        'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(watchUrl),
        'https://noembed.com/embed?url=' + encodeURIComponent(watchUrl),
      ];
      for (const ep of endpoints) {
        try {
          const resp = await fetch(ep);
          if (!resp.ok) continue;
          const meta = await resp.json();
          if (meta && meta.title && !meta.error && !/^https?:\/\//i.test(meta.title.trim())) {
            if (/^Nhạc YouTube \(/.test(track.title)) {
              track.title = meta.title.trim();
              this._persistCustomTracks();
              this._emit();
            }
            return;
          }
        } catch (_e) {}
      }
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
          adPlaying: this.adPlaying,
          needsTap: this.needsTap,
          lastYtErrorCode: this.lastYtErrorCode,
        });
      }
    }
  }

  BanHoc.MusicPlayer = MusicPlayer;
  BanHoc.parseYoutubeVideoId = parseYoutubeVideoId;
})(window);

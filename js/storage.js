(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});
  const STORAGE_KEY = 'ban_hoc_tuoi_tho_state_v1';

  const HOUSES = ['la', 'ton', 'tuong', 'go'];

  const DEFAULT_STATE = {
    lighting: 'morning', // 'morning' | 'vintage' | 'lamp'
    house: 'la', // 'la' | 'ton' | 'tuong' | 'go' (kiểu nhà của góc học tập)
    weather: {
      province: 'Hà Nội',
      month: new Date().getMonth() + 1,
      override: null,
      soundOn: false,
    },
    volumeScale: 2, // cách hiểu các số âm lượng bên dưới, xem BanHoc.loudness
    audio: {
      flipEnabled: true,
      flipVolume: 0.85,
      ambientEnabled: false,
      ambientScene: 'morning_class', // 'morning_class' | 'summer_noon' | 'night_study'
      ambientVolume: 0.67,
    },
    music: {
      volume: 65,
      repeatMode: 'all', // 'all' | 'one'
      syncWithLighting: false,
      lastTrackId: 'builtin-sang',
      customYoutubeTracks: [],
    },
    books: {
      // bookKey -> { lastPage: number }
    },
  };

  // Tai người nghe to nhỏ theo tỉ lệ, không theo đường thẳng. Thanh kéo ở giữa phải nghe ra khoảng một nửa,
  // nên mức phát ra loa là bình phương của mức trên thanh. v và kết quả đều từ 0 tới 1.
  BanHoc.loudness = (v) => v * v;

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // chỉ nhận giá trị cùng kiểu với mặc định, để dữ liệu lưu bị hỏng không làm sập phần âm thanh
  function sameShape(base, saved) {
    const out = deepClone(base);
    if (saved && typeof saved === 'object') {
      Object.keys(base).forEach((k) => {
        const v = saved[k];
        if (typeof v !== typeof base[k] || v === null || Array.isArray(v) !== Array.isArray(base[k])) return;
        if (typeof v === 'number' && !Number.isFinite(v)) return;
        out[k] = v;
      });
    }
    return out;
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const music = sameShape(DEFAULT_STATE.music, parsed.music);
      music.customYoutubeTracks = music.customYoutubeTracks.filter((t) => t && t.id && t.videoId && t.title);
      const audio = sameShape(DEFAULT_STATE.audio, parsed.audio);
      if (parsed.volumeScale !== 2) {
        // dữ liệu của bản cũ: đổi số trên thanh để tiếng phát ra vẫn to như trước
        const convert = (v) => Math.sqrt(Math.max(0, Math.min(1, v)));
        music.volume = Math.round(convert(music.volume / 100) * 100);
        audio.flipVolume = convert(audio.flipVolume);
        audio.ambientVolume = convert(audio.ambientVolume);
      }
      const cleanBooks = {};
      if (parsed.books && typeof parsed.books === 'object') {
        Object.keys(parsed.books).forEach((k) => {
          const entry = parsed.books[k];
          if (entry && typeof entry.lastPage === 'number' && entry.lastPage >= 0) {
            cleanBooks[k] = { lastPage: Math.floor(entry.lastPage) };
          }
        });
      }
      const weather = sameShape(
        { province: DEFAULT_STATE.weather.province, month: DEFAULT_STATE.weather.month, soundOn: false },
        parsed.weather
      );
      weather.month = Math.max(1, Math.min(12, Math.round(weather.month || DEFAULT_STATE.weather.month)));
      weather.override = parsed.weather && typeof parsed.weather.override === 'string' ? parsed.weather.override : null;
      return {
        lighting: ['morning', 'vintage', 'lamp'].includes(parsed.lighting)
          ? parsed.lighting
          : 'morning',
        house: HOUSES.includes(parsed.house) ? parsed.house : 'la',
        weather,
        audio,
        volumeScale: 2,
        music,
        books: cleanBooks,
      };
    } catch (_err) {
      return deepClone(DEFAULT_STATE);
    }
  }

  let state = loadState();

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Gracefully ignore quota or private-mode errors
    }
  }

  function ensureBookEntry(bookKey) {
    if (!state.books[bookKey]) {
      state.books[bookKey] = { lastPage: 0 };
    }
    const entry = state.books[bookKey];
    if (typeof entry.lastPage !== 'number' || entry.lastPage < 0) entry.lastPage = 0;
    return entry;
  }

  BanHoc.Storage = {
    getLastPage(bookKey) {
      const entry = state.books[bookKey];
      return entry && typeof entry.lastPage === 'number' ? entry.lastPage : 0;
    },

    setLastPage(bookKey, pageIndex) {
      const entry = ensureBookEntry(bookKey);
      entry.lastPage = Math.max(0, Math.floor(pageIndex || 0));
      saveState();
    },

    getLighting() {
      return state.lighting;
    },

    setLighting(mode) {
      if (['morning', 'vintage', 'lamp'].includes(mode)) {
        state.lighting = mode;
        saveState();
      }
    },

    getHouse() {
      return state.house;
    },

    setHouse(house) {
      if (HOUSES.includes(house)) {
        state.house = house;
        saveState();
      }
    },

    getWeather() {
      return { ...DEFAULT_STATE.weather, ...(state.weather || {}) };
    },

    updateWeather(patch) {
      state.weather = { ...this.getWeather(), ...patch };
      saveState();
      return this.getWeather();
    },

    getAudioSettings() {
      return { ...state.audio };
    },

    updateAudioSettings(patch) {
      state.audio = { ...state.audio, ...patch };
      saveState();
      return this.getAudioSettings();
    },

    getMusicSettings() {
      return {
        ...DEFAULT_STATE.music,
        ...(state.music || {}),
        customYoutubeTracks: Array.isArray(state.music && state.music.customYoutubeTracks)
          ? [...state.music.customYoutubeTracks]
          : [],
      };
    },

    updateMusicSettings(patch) {
      state.music = { ...this.getMusicSettings(), ...patch };
      saveState();
      return this.getMusicSettings();
    },
  };
})(window);

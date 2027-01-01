/**
 * Trình đọc, mục lục và bảng âm thanh.
 * Màn góc học tập nằm ở desk.js, gọi sang đây qua BanHoc.App.
 *
 * Trang sách giữ nguyên như file PDF: không phủ ánh sáng, không đổi màu.
 * Lúc đọc chỉ thấy trang sách. Rê chuột thì hiện hai nút lật, đưa chuột lên mép trên
 * (cảm ứng: chạm giữa trang) thì hiện thanh công cụ.
 */
(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});
  const Store = BanHoc.Storage;
  const $ = (q) => document.querySelector(q);
  const $$ = (q) => [...document.querySelectorAll(q)];
  const gsap = global.gsap;
  const calm = !gsap || global.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const Shell = global.BanHocElectron || null;
  const Motion = BanHoc.BookMotion;

  const reader = $('#reader-view');
  const veil = $('#veil');
  const pageInput = $('#page-input');

  let audio = null;
  let music = null;

  let book = null;
  let look = null; // tên, tập, bìa và bốn màu của cuốn đang mở, do desk.js đưa sang
  let flip = null;
  let session = null;
  let sheets = [];
  let page = 0; // chỉ số từ 0. Bìa không đánh số nên chỉ số này trùng với số in trên trang
  let spread = true;
  let pageW = 0;
  let pageH = 0;
  let openId = 0; // tăng mỗi lần mở hoặc gấp sách, để lần tải cũ biết mình đã hết hạn

  const lower = (t) => (t && t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t || '');
  const short = (t) => (t || '').replace(/\s*\(.*\)$/, '');
  const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let toastTimer = 0;
  function toast(text, ms = 3400) {
    const e = $('#toast');
    e.textContent = text;
    e.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => e.classList.remove('show'), ms);
  }

  // ==========================================================================
  // MẶT BÀN PHÍA SAU SÁCH, theo kiểu nhà và buổi đang chọn
  // Chỉ thấy khi mở bìa, hoặc khi màn hình cao hơn trang sách.
  // ==========================================================================

  let seed = 3;
  const rand = (a, b) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);

  function planks(g, y, w, h, base, dark) {
    g.save();
    g.beginPath();
    g.rect(0, y, w, h);
    g.clip();
    g.fillStyle = base;
    g.fillRect(0, y, w, h);
    for (let i = 0; i < h / 2.2; i++) {
      const q = y + rand(0, h), a = rand(1, 9), f = rand(0.5, 1.6), p = rand(0, 6);
      g.strokeStyle = dark;
      g.globalAlpha = rand(0.03, 0.2);
      g.lineWidth = rand(0.6, 2.6);
      g.beginPath();
      for (let u = 0; u <= w + 24; u += 24) g.lineTo(u, q + Math.sin((u / w) * 6.28 * f + p) * a);
      g.stroke();
    }
    g.restore();
  }

  function oilcloth(g, w, h) {
    const s = 74;
    g.fillStyle = '#b8333c';
    g.fillRect(0, 0, w, h);
    for (let a = -1; a < w / s + 1; a++) {
      for (let b = -1; b < h / s + 1; b++) {
        const x = a * s + (b & 1 ? s / 2 : 0), y = b * s + 20;
        const dot = (color, dx, dy, r) => { g.fillStyle = color; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); };
        g.fillStyle = '#2f6b45';
        for (let q = 0; q < 3; q++) {
          const t = q * 2.1 + 0.6;
          g.beginPath();
          g.ellipse(x + Math.cos(t) * 20, y + Math.sin(t) * 20, 9, 4, t, 0, 7);
          g.fill();
        }
        for (let q = 0; q < 5; q++) dot((a + b) & 1 ? '#f3d3c2' : '#eeb3a0', Math.cos(q * 1.257) * 9, Math.sin(q * 1.257) * 9, 7.5);
        dot('#e6bd4b', 0, 0, 4);
      }
    }
  }

  function drawTable() {
    const desk = (BanHoc.Desk && BanHoc.Desk.info && BanHoc.Desk.info()) || {};
    const house = desk.house || Store.getHouse();
    const light = Store.getLighting();
    const w = global.innerWidth, h = global.innerHeight, c = $('#table'), k = Math.min(global.devicePixelRatio || 1, 1.5);
    seed = 3;
    c.width = w * k;
    c.height = h * k;
    const g = c.getContext('2d');
    g.scale(k, k);
    if (house === 'ton') oilcloth(g, w, h);
    else {
      const [base, dark, n] = { la: ['#94673e', '#3f220c', 5], tuong: ['#8c4a2a', '#36150a', 1], go: ['#5b301d', '#200d06', 3] }[house];
      for (let i = 0; i < n; i++) {
        planks(g, (i * h) / n, w, h / n, base, dark);
        if (i) {
          g.fillStyle = '#1d0e05';
          g.fillRect(0, (i * h) / n - 1.5, w, house === 'la' ? 4 : 2);
        }
      }
    }
    // Ánh sáng & sắc độ thời tiết chỉ rơi trên mặt bàn, sách nằm ở lớp trên nên không bị phủ
    g.globalCompositeOperation = 'multiply';
    if (light === 'lamp') {
      const r = g.createRadialGradient(w * 0.62, h * 0.36, 0, w * 0.62, h * 0.36, Math.hypot(w, h) * 0.72);
      [[0, '#fff1cf'], [0.42, '#f5d9a6'], [0.75, '#8b6440'], [1, '#3b2416']].forEach(([at, color]) => r.addColorStop(at, color));
      g.fillStyle = r;
    } else if (desk.windowOpen === false) {
      g.fillStyle = '#cfc3b0';
    } else if (currentWeather && currentWeather.weather && currentWeather.weather.indoorTint) {
      g.fillStyle = currentWeather.weather.indoorTint;
    } else {
      g.fillStyle = light === 'vintage' ? '#fbefd2' : '#f2e8d6';
    }
    g.fillRect(0, 0, w, h);
  }

  // ==========================================================================
  // SÁCH LẬT
  // ==========================================================================

  const visible = (p = page) => (spread && p > 0 ? [p % 2 ? p : p - 1, p % 2 ? p + 1 : p].filter((i) => i < book.pageCount) : [p]);

  function geometry() {
    const w = global.innerWidth, h = global.innerHeight, single = w < h || w < 760;
    return { single, w: single ? w : Math.floor(w / 2), h };
  }

  function unmount() {
    if (flip) {
      try { flip.destroy(); } catch (_e) {}
      flip = null;
    }
    $('#flipbook').textContent = '';
    sheets = [];
  }

  function setSheet(i, url) {
    const s = sheets[i];
    if (!s) return;
    const img = s.querySelector('img');
    if (url) { if (img.src !== url) img.src = url; } else img.removeAttribute('src');
    s.classList.toggle('ready', Boolean(url));
  }

  function mount(at) {
    unmount();
    setZoom(1, 0, 0);
    const g = geometry(), n = book.pageCount, host = document.createElement('div');
    spread = !g.single;
    pageW = g.w;
    pageH = g.h;
    $('#flipbook').append(host);
    sheets = Array.from({ length: n }, (_, i) => {
      const s = document.createElement('div'), hard = i === 0 || i === n - 1, cover = i === 0 || (hard && n % 2 === 0), name = i ? `Trang ${i}` : 'Bìa sách';
      s.className = 'sheet' + (cover ? ' cover' : '');
      s.dataset.density = hard ? 'hard' : 'soft';
      s.innerHTML = `<p><span>Đang mở ${name.toLowerCase()}</span><span class="hut">Mất kết nối, chưa tải được ${name.toLowerCase()}</span><button type="button" class="hut">Thử lại</button></p><img alt="${name}" draggable="false">`;
      return s;
    });
    sheets.forEach((_, i) => {
      const url = session.getCachedUrl(i) || (i === 0 ? look.cover : null);
      if (url) setSheet(i, url);
    });
    flip = new global.St.PageFlip(host, {
      width: pageW, height: pageH, size: 'fixed', usePortrait: g.single, showCover: true, autoSize: true,
      drawShadow: true, maxShadowOpacity: 0.45, flippingTime: calm ? 1 : 680, startPage: at,
      mobileScrollSupport: false, disableFlipByClick: true, showPageCorners: false,
    });
    flip.loadFromHTML(sheets);
    page = flip.getCurrentPageIndex();
    // tiếng giấy phải kêu lúc trang bắt đầu lật, không phải lúc lật xong
    let heard = false;
    const rustle = (from, to) => {
      const ends = [0, n - 1];
      if (ends.includes(from) || ends.includes(to)) audio.playCoverFlip(ends.includes(to));
      else audio.playPageFlip(to >= from ? 1 : -1);
    };
    flip.on('changeState', (e) => {
      if (e.data === 'read') heard = false;
      if (e.data !== 'flipping' || heard) return;
      heard = true;
      const v = visible(), back = flip.getRender().getDirection() === 1;
      rustle(page, aim !== null ? aim : back ? v[0] - 1 : v[v.length - 1] + 1);
    });
    flip.on('flip', (e) => {
      const from = page;
      page = e.data;
      if (!heard) rustle(from, page);
      Store.setLastPage(book.id, page);
      sync();
      session.requestWindow(page, spread, pageW, pageH);
    });
    $('#page-total').textContent = '/ ' + (n - 1);
    sync();
    session.requestWindow(page, spread, pageW, pageH);
  }

  function sync() {
    const v = visible(), last = v[v.length - 1], n = book.pageCount;
    if (document.activeElement !== pageInput) pageInput.value = v.filter(Boolean).join('-') || 'Bìa';
    const m = page && book.toc ? BanHoc.LibraryCatalog.findLessonMetaForPage(book, last) : null;
    $('#reader-week').textContent = m ? `Tuần ${m.week}, ${lower(m.theme)}` : '';
    $('#prev').disabled = page === 0;
    $('#next').disabled = last >= n - 1;
    // bìa trước và bìa sau chỉ có một tờ nên dời vào giữa
    const shift = !spread ? 0 : page === 0 ? -1 : n % 2 === 0 && page >= n - 1 ? 1 : 0;
    $('#book').style.transform = shift ? `translateX(${(shift * pageW) / 2}px)` : '';
  }

  // Với disableFlipByClick, thư viện chỉ cho lật từ góc trang, mà ở chế độ một trang nó tính sai góc trái
  // nên lệnh lật lui bị bỏ qua. Tạm mở khóa trong lúc ra lệnh, rồi khóa lại để bấm giữa trang không bị lật.
  let aim = null; // trang sẽ tới khi nhảy trang, để chọn đúng tiếng lật
  function command(run) {
    const set = flip.getSettings();
    set.disableFlipByClick = false;
    try { run(); } finally { set.disableFlipByClick = true; }
  }

  function turn(d) {
    if (!flip) return;
    Motion.settle();
    resetZoom();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    hideArrows();
    hideBar(true);
    if (calm) d > 0 ? flip.turnToNextPage() : flip.turnToPrevPage();
    else command(() => (d > 0 ? flip.flipNext('bottom') : flip.flipPrev('bottom')));
  }

  function goTo(p) {
    if (!flip) return;
    p = Math.max(0, Math.min(book.pageCount - 1, p));
    resetZoom();
    if (visible().includes(p)) return;
    session.requestWindow(p, spread, pageW, pageH);
    if (calm || flip.getState() !== 'read') flip.turnToPage(p);
    else command(() => { aim = p; flip.flip(p); aim = null; });
  }

  // ==========================================================================
  // MỞ VÀ GẤP SÁCH
  // ==========================================================================

  function showVeil(title, text, pct) {
    veil.hidden = false;
    veil.className = '';
    veil.querySelector('h2').textContent = title;
    veil.querySelector('p').textContent = text;
    if (pct != null) veil.querySelector('.track i').style.width = pct + '%';
  }

  function failText(err) {
    const kind = (err && err.name) || '';
    if (kind === 'MissingPDFException') return `Không tìm thấy file “${book.fileName}”. Xem lại file có còn trong thư mục sách không, rồi thử lại.`;
    if (kind === 'InvalidPDFException') return `File “${book.fileName}” bị hỏng nên không đọc được. Chép lại file khác vào thư mục sách, rồi thử lại.`;
    return 'Không kết nối được với kho sách. Kiểm tra mạng, hoặc tắt app rồi mở lại.';
  }

  // opts.toc: mở luôn mục lục khi sách đã dựng xong. opts.look: tên, bìa và màu của cuốn sách
  async function openBook(next, opts = {}) {
    const id = ++openId;
    Motion.settle();
    const cp = $('#cover .cp'), from = calm || !cp.offsetWidth ? null : cp.getBoundingClientRect();
    // xin toàn màn hình ngay khi còn nằm trong cú bấm, chờ tải xong thì trình duyệt sẽ từ chối
    const full = !Shell && !document.fullscreenElement ? requestFull() : null;
    closePanel(true);
    dropBook();
    book = next;
    if (opts.look) look = opts.look;
    const name = `${look.name}, ${look.vol}`;
    [['--bg', look.bg], ['--ink', look.ink], ['--btn', look.btn], ['--bi', look.btnInk], ['--anh', `url("${new URL(look.cover, location.href)}")`]].forEach(([k, v]) => reader.style.setProperty(k, v));
    veil.querySelector('img').src = look.cover;
    $('#reader-title').innerHTML = `<span>${esc(look.name)}<i>, </i></span><span>${esc(look.vol)}</span>`;
    $('#reader-week').textContent = '';
    $('#btn-toc').hidden = !(book.toc && book.toc.length);
    reader.classList.remove('bay');
    drawTable();
    showVeil('Đang mở sách', name, 8);
    reader.hidden = false;
    if (BanHoc.Desk) BanHoc.Desk.pause();
    $('#library-view').classList.add('hidden');
    // bấm từ trang bìa: chính cuốn sách đó đi theo sang màn chờ, rồi mở ra ở đúng chỗ trang đọc
    if (from) {
      reader.classList.add('bay');
      Motion.lift(look, from, () => veil.querySelector('img').getBoundingClientRect(), Number(gsap.getProperty('#tilt', 'rotationY')) || 0);
    }

    try {
      await BanHoc.PdfManager.loadPdfFromUrl(book, (pct) => { if (id === openId) showVeil('Đang mở sách', name, Math.max(8, pct)); });
    } catch (err) {
      if (id !== openId) return;
      console.warn('Không mở được sách:', book.fileName, err);
      Motion.settle();
      reader.classList.remove('bay');
      showVeil('Không mở được sách', failText(err));
      veil.classList.add('fail');
      $('#retry').onclick = () => openBook(next, opts);
      $('#retry').focus();
      return;
    }
    if (id !== openId) return;
    showVeil('Đang mở sách', name, 100);
    if (full) await Promise.race([full, new Promise((k) => setTimeout(k, 900))]); // cửa sổ xong cỡ rồi mới dựng trang
    if (id !== openId) return;

    let lifted = false;
    const lift = async () => {
      if (id !== openId || lifted) return;
      lifted = true;
      if (Motion.waiting()) {
        const pages = facing();
        const [right, left] = await Promise.all([copy(pages.right), copy(pages.left)]);
        if (id !== openId) return;
        veil.classList.add('mo-ra');
        await new Promise((end) => Motion.open({
          look, right, left, zoom: pages.zoom, to: () => frame(facing()), end,
          onStep: (k) => { veil.style.opacity = k < 0.8 ? 1 : (1 - k) / 0.2; },
        }));
        veil.style.opacity = '';
        veil.classList.remove('mo-ra');
        reader.classList.remove('bay');
        if (id !== openId) return;
        veil.style.transition = 'none';
        veil.classList.add('done');
        veil.offsetWidth;
        veil.style.transition = '';
      } else veil.classList.add('done');
      if (opts.toc) openPanel('toc');
    };
    session = new BanHoc.PdfManager.PdfRenderSession(book, (i, url) => {
      setSheet(i, url);
      if (visible().every((p) => sheets[p] && sheets[p].classList.contains('ready'))) lift();
    }, {
      onNet: (state) => { reader.classList.toggle('mat-mang', state === 'lost'); },
      onBad: (i) => {
        const p = sheets[i] && sheets[i].querySelector('p');
        if (p) p.textContent = `Trang ${i} trong file sách bị hỏng, không hiện được`;
      },
    });
    mount(Math.min(Store.getLastPage(book.id), book.pageCount - 1));
    audio.playCoverFlip(false);
    if (visible().every((p) => sheets[p] && sheets[p].classList.contains('ready'))) lift();
    setTimeout(lift, 2500);
  }

  // hai trang đang mở, để cuốn sách 3D mở ra và gấp lại khớp với trang thật
  function facing() {
    const v = visible(), at = sheets[v[0]];
    if (v[0] === 0) return { zoom: true, main: at, whole: false };
    if (!spread) return { right: at, main: at, whole: false };
    if (v.length < 2) return { zoom: true, main: at, whole: false }; // bìa sau nằm một mình
    return { left: at, right: sheets[v[1]], main: sheets[v[1]], whole: true };
  }

  // khung của trang trên màn hình. Trang nằm một mình thì chỉ lấy phần có hình, bỏ dải trống trên dưới
  function frame({ main, whole }) {
    const r = main.getBoundingClientRect(), img = main.querySelector('img');
    if (whole || !img || !img.naturalWidth) return r;
    const k = Math.min(r.width / img.naturalWidth, r.height / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h };
  }

  // nối lại: bấm nút trên trang, có mạng trở lại, hoặc quay về app sau khi chuyển sang việc khác
  $('#flipbook').addEventListener('click', async (e) => {
    const b = e.target.closest('button.hut');
    if (!b || !session) return;
    b.textContent = 'Đang nối lại';
    await Promise.all([session.retry(true), new Promise((k) => setTimeout(k, 500))]);
    b.textContent = 'Thử lại';
  });
  global.addEventListener('online', () => { if (session) session.retry(true); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && session) session.retry(true); });

  async function copy(sheet) {
    const img = sheet && sheet.querySelector('img[src]');
    if (!img) return null;
    const c = new Image();
    c.src = img.src;
    try { await c.decode(); } catch (_e) {}
    return c;
  }

  function dropBook() {
    reader.classList.remove('mat-mang');
    unmount();
    if (session) session.destroy();
    session = null;
    book = null;
    page = 0;
  }

  function closeBook(home) {
    openId++;
    Motion.settle();
    // gỡ luôn ảnh trang đang mở để gấp sách, khỏi phải tải lại
    let fold = null;
    if (!calm && !home && flip && veil.classList.contains('done')) {
      const f = facing();
      fold = { look, zoom: f.zoom && page === 0, from: frame(f), whole: f.whole };
      const take = (s) => s && s.querySelector('img[src]');
      if (!f.zoom || page) { fold.right = take(f.right || f.main); fold.left = take(f.left); }
    }
    closePanel(true);
    hideArrows();
    hideBar(true);
    if (flip) audio.playCoverFlip(true);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    dropBook();
    reader.classList.remove('bay');
    reader.hidden = true;
    $('#library-view').classList.remove('hidden');
    if (BanHoc.Desk) {
      BanHoc.Desk.resume();
      if (home) BanHoc.Desk.home();
    }
    if (fold && BanHoc.Desk) BanHoc.Desk.fold(fold);
    if (!home) { const m = $('#cgo .m'); if (m) m.focus({ preventScroll: true }); }
  }

  // ==========================================================================
  // THANH CÔNG CỤ VÀ HAI NÚT LẬT: chỉ hiện khi cần
  // ==========================================================================

  let barTimer = 0;
  function hideBar(now) {
    clearTimeout(barTimer);
    const busy = panel || $('#bar').matches(':hover') || $('#bar').querySelector(':focus-visible') || document.activeElement === pageInput;
    if (now === true || !busy) reader.classList.remove('bar-on');
    else barTimer = setTimeout(hideBar, 1200);
  }
  function showBar(ms = 3200) {
    reader.classList.add('bar-on');
    clearTimeout(barTimer);
    barTimer = setTimeout(hideBar, ms);
  }

  let arrowTimer = 0;
  function hideArrows() {
    clearTimeout(arrowTimer);
    reader.classList.remove('arrows-on');
  }

  reader.addEventListener('pointermove', (e) => {
    // bỏ qua chạm, và những lần trình duyệt tự báo di chuyển khi trang dưới con trỏ đổi
    if (e.pointerType !== 'mouse' || (!e.movementX && !e.movementY)) return;
    if (e.clientY <= (global.innerWidth <= 760 ? 100 : 68)) showBar();
    if (e.buttons) return;
    reader.classList.add('arrows-on');
    clearTimeout(arrowTimer);
    arrowTimer = setTimeout(hideArrows, 1800);
  });
  reader.addEventListener('focusin', (e) => {
    if (e.target.closest('#bar') && e.target.matches(':focus-visible')) showBar();
  });

  // ---- phóng to trên cảm ứng: chụm hai ngón, hoặc chạm hai lần. Đang phóng to thì kéo để xem, không lật trang
  const zoom = { k: 1, x: 0, y: 0 };
  const fingers = new Map();
  let pinch = null;
  let lastTap = 0;
  function setZoom(k, x, y, smooth) {
    const w = global.innerWidth, h = global.innerHeight;
    zoom.k = k = Math.max(1, Math.min(4, k));
    zoom.x = Math.min(0, Math.max(w - w * k, x));
    zoom.y = Math.min(0, Math.max(h - h * k, y));
    const s = $('#kinh').style;
    s.transition = smooth && !calm ? 'transform .24s cubic-bezier(.23,1,.32,1)' : 'none';
    s.transform = k > 1 ? `translate(${zoom.x}px,${zoom.y}px) scale(${k})` : '';
    clearTimeout(zoom.t);
    if (k > 1.25) zoom.t = setTimeout(() => { if (session && zoom.k > 1.25) session.magnify(visible()); }, 160);
  }
  const resetZoom = () => { pinch = null; if (zoom.k > 1) setZoom(1, 0, 0, true); };
  // giữ nguyên điểm (px, py) trên màn hình trong lúc đổi cỡ
  const zoomAt = (k, px, py, from = zoom, smooth) => setZoom(k, px - ((px - from.x) / from.k) * k, py - ((py - from.y) / from.k) * k, smooth);
  const spot = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  $('#floor').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !flip) return;
    if (e.isPrimary) fingers.clear();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size === 2) { hideBar(true); pinch = { ...spot(), from: { ...zoom } }; }
  });
  global.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x, dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    if (pinch && fingers.size === 2) {
      const now = spot(), k = Math.max(1, Math.min(4, (pinch.from.k * now.d) / pinch.d));
      setZoom(k, now.x - ((pinch.x - pinch.from.x) / pinch.from.k) * k, now.y - ((pinch.y - pinch.from.y) / pinch.from.k) * k);
    } else if (!pinch && zoom.k > 1) setZoom(zoom.k, zoom.x + dx, zoom.y + dy);
  });
  // pinch chỉ hết khi đã nhấc cả hai ngón, để ngón còn lại không bị hiểu là vuốt lật trang
  const lift = (e) => { fingers.delete(e.pointerId); if (!fingers.size && pinch) { pinch = null; down = null; if (zoom.k < 1.08) resetZoom(); } };

  let down = null;
  // Thư viện lật trang chỉ nhận cú vuốt dưới 0,25 giây, chậm hơn thì trang bật lại. Vì vậy cú vuốt do mình tự xử lý.
  $('#floor').addEventListener('touchstart', (e) => e.stopPropagation(), { capture: true, passive: true });
  $('#floor').addEventListener('pointerdown', (e) => { if (Motion.busy()) return Motion.settle(); down = { x: e.clientX, y: e.clientY, t: Date.now() }; });
  $('#floor').addEventListener('pointerup', (e) => {
    if (pinch) return lift(e);
    lift(e);
    const d = down;
    down = null;
    const dx = d ? e.clientX - d.x : 0, dy = d ? e.clientY - d.y : 0;
    if (zoom.k === 1 && flip && e.pointerType !== 'mouse' && Math.abs(dx) > 36 && Math.abs(dx) > 1.5 * Math.abs(dy)) return turn(dx < 0 ? 1 : -1);
    if (!flip || !d || Math.abs(dx) > 8 || Math.abs(dy) > 8 || Date.now() - d.t > 420 || e.target.closest('button')) return;
    const x = e.clientX / global.innerWidth;
    if (e.pointerType !== 'mouse' && (zoom.k > 1 || (x >= 0.14 && x <= 0.86))) {
      const twice = Date.now() - lastTap < 320;
      lastTap = twice ? 0 : Date.now();
      if (twice) { hideBar(true); return zoom.k > 1 ? resetZoom() : zoomAt(2.2, e.clientX, e.clientY, zoom, true); }
      return reader.classList.contains('bar-on') ? hideBar(true) : showBar();
    }
    if (x < 0.14) turn(-1);
    else if (x > 0.86) turn(1);
    else if (reader.classList.contains('bar-on')) hideBar(true);
    else if (e.pointerType !== 'mouse') showBar();
  });

  $('#floor').addEventListener('pointercancel', (e) => { lift(e); down = null; });

  $('#next').onclick = () => turn(1);
  $('#prev').onclick = () => turn(-1);
  $('#btn-close').onclick = () => closeBook();
  $('#go-home').onclick = () => closeBook(true);

  pageInput.onfocus = () => pageInput.select();
  pageInput.onblur = () => {
    const v = parseInt(pageInput.value, 10);
    if (v >= 0) goTo(v);
    setTimeout(() => { if (book) { sync(); hideBar(); } }, 10);
  };
  pageInput.onkeydown = (e) => {
    if (e.key === 'Enter') pageInput.blur();
    else if (e.key === 'Escape') { pageInput.value = ''; pageInput.blur(); }
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  // ---------- toàn màn hình, cả trên web lẫn app Windows
  let shellFull = false;
  function requestFull(onFail) {
    const r = document.documentElement;
    if (!r.requestFullscreen) return onFail && onFail();
    const p = r.requestFullscreen();
    return p && p.catch ? p.catch(() => onFail && onFail()) : null;
  }
  function syncFull() {
    $('#btn-full').textContent = document.fullscreenElement || shellFull ? 'Thu nhỏ lại' : 'Toàn màn hình';
  }
  function toggleFull() {
    if (Shell) Shell.toggleFullscreen().then((f) => { shellFull = Boolean(f); syncFull(); }).catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else requestFull(() => toast('Trình duyệt này không cho mở toàn màn hình.'));
  }
  $('#btn-full').onclick = toggleFull;
  document.addEventListener('fullscreenchange', syncFull);
  if (Shell) {
    Shell.isFullscreen().then((f) => { shellFull = Boolean(f); syncFull(); }).catch(() => {});
    Shell.onFullscreenChange((f) => { shellFull = Boolean(f); syncFull(); });
  }

  // ==========================================================================
  // HAI NGĂN KÉO: mục lục bên trái, âm thanh bên phải (điện thoại: kéo từ dưới lên)
  // ==========================================================================

  const PANELS = {
    toc: { el: $('#toc-panel'), btn: $('#btn-toc'), side: -100 },
    audio: { el: $('#audio-panel'), btn: $('#btn-audio'), side: 100 },
    weather: { el: $('#weather-panel'), btn: $('#btn-weather'), side: 100 },
  };
  let panel = null;
  let backTo = null;
  const away = (p) => (global.innerWidth <= 760 ? { x: '0%', y: '100%' } : { x: p.side + '%', y: '0%' });

  function openPanel(name) {
    closePanel(true);
    panel = PANELS[name];
    backTo = document.activeElement;
    if (name === 'toc') fillToc();
    else if (name === 'audio') { music.prewarm(); syncMusic(); syncRoom(); }
    else if (name === 'weather') syncWeatherUi();
    panel.el.hidden = $('#shade').hidden = false;
    panel.btn.setAttribute('aria-expanded', 'true');
    if (book) showBar();
    if (!calm) {
      gsap.killTweensOf(panel.el);
      gsap.fromTo(panel.el, away(panel), {
        x: '0%',
        y: '0%',
        duration: 0.32,
        ease: 'power3.out',
        onUpdate: name === 'audio' ? positionYtOverSlot : undefined,
        onComplete: name === 'audio' ? positionYtOverSlot : undefined,
      });
    }
    if (name === 'audio') syncYtFrame();
    if (name === 'toc') { const now = panel.el.querySelector('[aria-current]'); if (now) now.scrollIntoView({ block: 'center' }); }
    panel.el.querySelector('[data-close]').focus({ preventScroll: true });
  }

  function closePanel(now) {
    if (!panel) return;
    const p = panel;
    panel = null;
    $('#shade').hidden = true;
    p.btn.setAttribute('aria-expanded', 'false');
    if (p === PANELS.audio) syncYtFrame();
    const end = () => { p.el.hidden = true; if (gsap) gsap.set(p.el, { clearProps: 'transform' }); };
    if (!calm) gsap.killTweensOf(p.el);
    if (now === true || calm) end();
    else gsap.to(p.el, { ...away(p), duration: 0.2, ease: 'power2.out', onComplete: end });
    if (backTo && backTo.isConnected) backTo.focus({ preventScroll: true });
    if (book) showBar(1600);
  }

  $('#btn-toc').onclick = () => openPanel('toc');
  $('#btn-audio').onclick = () => openPanel('audio');
  if ($('#btn-weather')) $('#btn-weather').onclick = () => openPanel('weather');
  $('#shade').onclick = () => closePanel();
  $$('[data-close]').forEach((b) => { b.onclick = () => closePanel(); });

  function fillToc() {
    const box = $('#toc-list'), at = visible(), upTo = at[at.length - 1] + 1;
    let now = null, theme = '', html = '';
    book.toc.forEach((w) => w.lessons.forEach((l) => { if (page && l.pdfPage <= upTo) now = l; }));
    book.toc.forEach((w) => {
      if (w.theme !== theme) {
        theme = w.theme;
        html += `<h3>${esc(lower(theme))}</h3>`;
      }
      html += `<div class="week"><b>Tuần ${w.week}</b><div>` + w.lessons.map((l) =>
        `<button type="button" data-page="${l.pdfPage - 1}"${l === now ? ' aria-current="true"' : ''}><span>${esc(l.title)}</span><small>${esc(l.type)}</small><em>${l.printedPage}</em></button>`
      ).join('') + '</div></div>';
    });
    box.innerHTML = html;
  }
  $('#toc-list').onclick = (e) => {
    const b = e.target.closest('[data-page]');
    if (!b) return;
    backTo = null;
    closePanel();
    hideBar(true);
    goTo(+b.dataset.page);
  };

  // ==========================================================================
  // ÂM THANH
  // ==========================================================================

  const GROUPS = [['scene', 'Nhạc không lời'], ['nostalgia', 'Nhạc tuổi học trò'], ['custom', 'Bài bạn thêm từ YouTube'], ['local', 'Nhạc trong máy']];
  const ROOMS = [
    ['', 'Tắt'],
    ['weather', 'Theo thời tiết ngoài cửa', 'Tự đổi theo tỉnh, tháng, mái nhà và đóng/mở cửa sổ'],
    ['morning_class', 'Sáng trong lớp', 'Gió qua cửa sổ, tiếng ve xa xa'],
    ['summer_noon', 'Trưa hè ở nhà', 'Tiếng quạt máy quay đều'],
    ['night_study', 'Tối học bài', 'Mưa trên mái tôn, tiếng dế đêm'],
  ];

  // ==========================================================================
  // THỜI TIẾT THỰC TẾ THEO VÙNG KHÍ HẬU & THÁNG Ở VIỆT NAM
  // ==========================================================================

  const WX_ICONS = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/></svg>',
    sun_hot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
    spring: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.2"/><path d="M12 4a2.8 2.8 0 0 1 2.8 2.8c0 1.4-1.4 3-2.8 3s-2.8-1.6-2.8-3A2.8 2.8 0 0 1 12 4ZM12 20a2.8 2.8 0 0 1-2.8-2.8c0-1.4 1.4-3 2.8-3s2.8 1.6 2.8 3A2.8 2.8 0 0 1 12 20ZM4 12a2.8 2.8 0 0 1 2.8-2.8c1.4 0 3 1.4 3 2.8s-1.6 2.8-3 2.8A2.8 2.8 0 0 1 4 12ZM20 12a2.8 2.8 0 0 1-2.8 2.8c-1.4 0-3-1.4-3-2.8s1.6-2.8 3-2.8A2.8 2.8 0 0 1 20 12Z"/></svg>',
    hot_wind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h11a2.5 2.5 0 1 0-2.4-3.2M3 13h15a2.5 2.5 0 1 1-2.4 3.2M3 18h8"/></svg>',
    autumn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 4C11 4 6 9 6 17c8 0 13-5 13-13Z"/><path d="M5 19c2.5-2.5 6-6 10-9"/></svg>',
    fog: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11a4 4 0 0 1 7.6-1.6A3.2 3.2 0 0 1 19 11"/><path d="M3 14.5h18M5 18h14M7.5 21h9"/></svg>',
    cold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5"/></svg>',
    cloud_cold: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 16h11a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8.2 7.8 3.6 3.6 0 0 0 6.5 16Z"/><path d="M5 20h14"/></svg>',
    drizzle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 14h11a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8.2 5.8 3.6 3.6 0 0 0 6.5 14Z"/><path d="M8 17.5v1.5M12 18v1.5M16 17.5v1.5"/></svg>',
    humid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5S6.5 10 6.5 14a5.5 5.5 0 0 0 11 0c0-4-5.5-10.5-5.5-10.5Z"/><path d="M4 20h16"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 13.5h11a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8.2 5.3 3.6 3.6 0 0 0 6.5 13.5Z"/><path d="M8.5 16.5 7 20.5M12.5 16.5 11 20.5M16.5 16.5 15 20.5"/></svg>',
    rain_heavy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13h11.5a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8 4.8 3.6 3.6 0 0 0 6 13Z"/><path d="M7.5 15.8 5.5 21M11.5 15.8 9.5 21M15.5 15.8 13.5 21M19 15.8 17 21"/></svg>',
    storm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13h11.5a3.5 3.5 0 0 0 .5-7A5 5 0 0 0 8 4.8 3.6 3.6 0 0 0 6 13Z"/><path d="m12.8 13-2.5 4.2h2.8l-1.9 4.3"/><path d="M7.5 16 6.2 19.5M17.5 16l-1.3 3.5"/></svg>',
  };

  const HOUSE_ROOFS = { la: 'mái lá dừa', ton: 'mái tôn', tuong: 'mái hiên nhà tường', go: 'mái ngói nhà gỗ' };
  const LIGHT_TO_TIME_APP = { morning: 'sang', vintage: 'trua', lamp: 'toi' };
  const shortProvince = (name) =>
    name === 'TP. Hồ Chí Minh' ? 'TP.HCM' : name === 'Bà Rịa Vũng Tàu' ? 'Vũng Tàu' : name;

  let currentWeather = null;
  let roomCtx = { house: Store.getHouse(), time: LIGHT_TO_TIME_APP[Store.getLighting()] || 'sang', windowOpen: true };

  function wxIcon(id) {
    return WX_ICONS[id] || WX_ICONS.sun;
  }

  function updateWeatherSoundNote() {
    const note = $('#wx-sound-note');
    const chk = $('#wx-sound');
    if (!note || !chk || !audio || !currentWeather) return;
    const on = audio.ambientEnabled && audio.ambientScene === 'weather';
    chk.checked = on;
    const roof = HOUSE_ROOFS[roomCtx.house] || 'mái nhà';
    if (on) {
      note.textContent = `Đang phát tiếng ${currentWeather.weather.short.toLowerCase()} trên ${roof}, cửa sổ ${roomCtx.windowOpen ? 'đang mở' : 'đang đóng nên âm ngoài trời dịu lại'}.`;
    } else {
      note.textContent = `Bật để nghe tiếng mưa, gió, ve sầu hoặc sấm xa khớp với ${roof} và tự đổi khi bạn đóng mở cửa sổ.`;
    }
  }

  function updateHeaderWeather() {
    if (!currentWeather) return;
    const ico = $('#wx-head-ico'), txt = $('#wx-head-txt');
    if (ico) ico.innerHTML = wxIcon(currentWeather.weather.icon);
    if (txt) txt.textContent = `${shortProvince(currentWeather.province)}, T${currentWeather.month}`;
  }

  function syncWeatherUi() {
    if (!currentWeather || !BanHoc.VietnamWeather) return;
    $('#wx-input').value = currentWeather.province;
    $('#wx-err').textContent = '';
    $('#wx-suggest').hidden = true;
    const meta = $('#wx-meta');
    if (meta) meta.innerHTML = `Khu vực: <b>${esc(currentWeather.regionName)}</b>`;
    const typesTitle = $('#wx-types-title');
    if (typesTitle) typesTitle.textContent = `Thời tiết vùng ${currentWeather.regionName}`;

    $('#wx-months').innerHTML = Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      return `<button type="button" role="radio" aria-checked="${m === currentWeather.month}" data-month="${m}">Tháng ${m}</button>`;
    }).join('');

    $('#wx-types').innerHTML = currentWeather.regionWeathers
      .map((w) => {
        const active = w.id === currentWeather.weather.id;
        return `<button type="button" role="radio" data-wtype="${esc(w.id)}" aria-checked="${active}">${esc(w.short)}</button>`;
      })
      .join('');

    updateWeatherSoundNote();
  }

  function applyWeather(patch = {}) {
    if (!BanHoc.VietnamWeather) return;
    const saved = Store.updateWeather(patch);
    currentWeather = BanHoc.VietnamWeather.resolveWeather(saved.province, saved.month, saved.override);
    updateHeaderWeather();
    if (BanHoc.Desk && BanHoc.Desk.setWeather) BanHoc.Desk.setWeather(currentWeather);
    if (audio) {
      audio.setWeatherContext({
        soundKind: currentWeather.weather.soundKind,
        house: roomCtx.house,
        time: roomCtx.time,
        windowOpen: roomCtx.windowOpen,
      });
    }
    if (!reader.hidden) drawTable();
    if (PANELS.weather && !PANELS.weather.el.hidden) syncWeatherUi();
  }

  function renderProvinceSuggest(query) {
    const box = $('#wx-suggest');
    if (!box || !BanHoc.VietnamWeather) return;
    const VW = BanHoc.VietnamWeather;
    const matches = VW.searchProvinces(query, 7);
    if (!matches.length) {
      box.hidden = true;
      box.textContent = '';
      return;
    }
    box.innerHTML = matches
      .map((p) => {
        const reg = VW.CLIMATE_REGIONS[p.region];
        return `<button type="button" role="option" data-sprov="${esc(p.name)}"><span>${esc(p.name)}</span><small>${esc(reg ? reg.name : '')}</small></button>`;
      })
      .join('');
    box.hidden = false;
  }

  function initWeatherUi() {
    if (!BanHoc.VietnamWeather) return;
    const VW = BanHoc.VietnamWeather;
    const saved = Store.getWeather();
    currentWeather = VW.resolveWeather(saved.province, saved.month, saved.override);
    updateHeaderWeather();

    const inp = $('#wx-input');
    const suggest = $('#wx-suggest');
    const err = $('#wx-err');

    const submitProvince = () => {
      const q = inp.value.trim();
      const found = VW.findProvince(q);
      if (!found) {
        err.textContent = 'Chưa tìm thấy tỉnh thành này. Thử nhập Hà Nội, Huế, Đà Lạt, Sài Gòn, Sa Pa...';
        return;
      }
      err.textContent = '';
      suggest.hidden = true;
      applyWeather({ province: found.name, override: null });
    };

    if (inp) {
      inp.onfocus = () => { inp.select(); renderProvinceSuggest(inp.value); };
      inp.oninput = () => { err.textContent = ''; renderProvinceSuggest(inp.value); };
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); submitProvince(); }
        else if (e.key === 'Escape' && !suggest.hidden) { e.preventDefault(); e.stopPropagation(); suggest.hidden = true; }
      };
    }
    if ($('#wx-go')) $('#wx-go').onclick = submitProvince;
    if (suggest) {
      suggest.onclick = (e) => {
        const b = e.target.closest('[data-sprov]');
        if (!b) return;
        suggest.hidden = true;
        err.textContent = '';
        applyWeather({ province: b.dataset.sprov, override: null });
      };
    }
    if ($('#wx-months')) {
      $('#wx-months').onclick = (e) => {
        const b = e.target.closest('[data-month]');
        if (!b) return;
        applyWeather({ month: Number(b.dataset.month), override: null });
      };
    }
    if ($('#wx-types')) {
      $('#wx-types').onclick = (e) => {
        const b = e.target.closest('[data-wtype]');
        if (!b) return;
        const wid = b.dataset.wtype;
        applyWeather({ override: wid === currentWeather.naturalWeatherId ? null : wid });
      };
    }
    if ($('#wx-sound')) {
      $('#wx-sound').onchange = (e) => {
        if (e.target.checked) {
          audio.setWeatherContext({
            soundKind: currentWeather.weather.soundKind,
            house: roomCtx.house,
            time: roomCtx.time,
            windowOpen: roomCtx.windowOpen,
          });
          audio.setAmbientScene('weather');
          audio.setAmbientEnabled(true);
        } else if (audio.ambientScene === 'weather') {
          audio.setAmbientEnabled(false);
        }
        syncRoom();
        updateWeatherSoundNote();
      };
    }
    if ($('#wx-open-audio')) {
      $('#wx-open-audio').onclick = () => openPanel('audio');
    }
  }

  function musicInfo() {
    if (!music) return null;
    const t = music.getCurrentTrack();
    return { state: music.state, title: t ? t.title : '' };
  }

  let ytVisible = false;
  let ytOpenedForAd = false;

  function positionYtOverSlot() {
    const wrap = $('#yt-hidden-wrap');
    const slot = $('#yt-slot');
    const scroller = $('#audio-panel .scroll');
    if (!wrap) return;
    const audioOpen = panel === PANELS.audio && !PANELS.audio.el.hidden;
    const show = ytVisible && audioOpen && slot && !slot.hidden;
    if (!show) {
      wrap.classList.remove('open');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.style.left = '0px';
      wrap.style.top = '0px';
      wrap.style.width = '320px';
      wrap.style.height = '180px';
      wrap.style.clipPath = '';
      return;
    }
    const r = slot.getBoundingClientRect();
    const s = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: global.innerHeight, left: 0, right: global.innerWidth };
    wrap.style.left = r.left + 'px';
    wrap.style.top = r.top + 'px';
    wrap.style.width = Math.max(1, r.width) + 'px';
    wrap.style.height = Math.max(1, r.height) + 'px';
    const ct = Math.max(0, s.top - r.top);
    const cb = Math.max(0, r.bottom - s.bottom);
    const cl = Math.max(0, s.left - r.left);
    const cr = Math.max(0, r.right - s.right);
    wrap.style.clipPath = `inset(${ct}px ${cr}px ${cb}px ${cl}px round 8px)`;
    const clippedOut = ct + cb >= r.height - 2 || cl + cr >= r.width - 2;
    wrap.classList.toggle('open', !clippedOut);
    wrap.setAttribute('aria-hidden', clippedOut ? 'true' : 'false');
  }

  function syncYtFrame() {
    const slot = $('#yt-slot');
    const toggle = $('#yt-toggle');
    const pill = $('#yt-ad-pill');
    const t = music && music.getCurrentTrack();
    const isYt = Boolean(t && t.source === 'youtube');
    const adOrTap = Boolean(isYt && music && (music.adPlaying || music.needsTap));

    // Nếu không phải bài YouTube thì tự ẩn khung video
    if (!isYt && ytVisible) {
      ytVisible = false;
      ytOpenedForAd = false;
    }
    // Nếu người dùng mở khung chỉ để bỏ qua quảng cáo và nhạc thật đã vào phát thì tự ẩn gọn lại
    if (ytVisible && ytOpenedForAd && music && music.state === 'playing' && !music.adPlaying) {
      ytVisible = false;
      ytOpenedForAd = false;
    }

    if (slot) slot.hidden = !(isYt && ytVisible);
    const isCustomYt = Boolean(isYt && t.group === 'custom');
    if (toggle) {
      const showToggle = isYt && (isCustomYt || adOrTap || ytVisible);
      toggle.hidden = !showToggle;
      toggle.classList.toggle('ad', adOrTap && !ytVisible);
      toggle.textContent = ytVisible
        ? 'Ẩn khung YouTube'
        : music && music.adPlaying
        ? 'Hiện khung YouTube để bỏ qua quảng cáo'
        : 'Hiện khung YouTube';
    }
    if (pill) {
      const audioOpen = panel === PANELS.audio;
      const showPill = adOrTap && !audioOpen;
      pill.hidden = !showPill;
      if (showPill) {
        pill.textContent = music.adPlaying
          ? 'Đang có quảng cáo, bấm để mở YouTube'
          : 'Bấm để mở YouTube phát nhạc';
      }
    }
    positionYtOverSlot();
  }

  function setYtVisible(open, forAd = false) {
    ytVisible = Boolean(open);
    ytOpenedForAd = ytVisible ? Boolean(forAd) : false;
    if (ytVisible && music) music.prewarm();
    syncYtFrame();
  }

  function syncMusic() {
    if (BanHoc.Desk) BanHoc.Desk.onMusic(musicInfo());
    syncYtFrame();
    if (PANELS.audio.el.hidden && panel !== PANELS.audio) return;
    const t = music.getCurrentTrack(), s = music.state, on = s === 'playing', isYt = t.source === 'youtube';
    $('#tape').classList.toggle('spin', on);
    $('#track').textContent = short(t.title);
    $('#play').textContent = on ? 'Tạm dừng' : s === 'loading' ? (music.needsTap ? 'Phát' : 'Đang tải') : 'Phát';
    $('#music-note').className = s === 'error' ? 'fail' : '';
    $('#music-note').textContent =
      s === 'error' ? (!isYt ? 'Không mở được file nhạc này.' : (music.statusMessage || 'Không phát được từ YouTube. Kiểm tra mạng hoặc nghe nhạc có sẵn.'))
      : on ? 'Đang phát'
      : s === 'loading' ? (!isYt ? 'Đang mở bản nhạc' : (music.adPlaying || music.needsTap ? music.statusMessage : 'Đang tải nhạc từ YouTube'))
      : s === 'paused' ? 'Đã tạm dừng'
      : isYt ? 'Nhạc trong danh sách cần có mạng' : 'Nhạc trong máy, phát trực tiếp không cần mạng';
    setLevel('music', music.volume);
    $('#repeat').checked = music.repeatMode === 'one';

    const list = $('#track-list'), all = music.getPlaylist(), held = list.contains(document.activeElement) && document.activeElement.dataset.play;
    list.textContent = '';
    GROUPS.forEach(([key, name]) => {
      const tracks = all.filter((x) => x.group === key);
      if (!tracks.length) return;
      const h = document.createElement('p');
      h.textContent = name;
      list.append(h);
      tracks.forEach((x) => {
        const row = document.createElement('div'), b = document.createElement('button');
        b.type = 'button';
        b.textContent = x.title;
        b.dataset.play = x.id;
        if (x.id === t.id) b.setAttribute('aria-current', 'true');
        if (x.videoId && music.failedVideoIds.has(x.videoId)) { const w = document.createElement('small'); w.textContent = 'Lần trước chưa phát được, bấm để thử lại'; b.append(w); }
        row.append(b);
        if (key === 'custom' || key === 'local') {
          const del = document.createElement('button');
          del.type = 'button';
          del.className = 'del';
          del.textContent = 'Xóa';
          del.dataset.del = x.id;
          del.setAttribute('aria-label', 'Xóa ' + x.title);
          row.append(del);
        }
        list.append(row);
      });
    });
    if (held) { const b = [...list.querySelectorAll('[data-play]')].find((x) => x.dataset.play === held); if (b) b.focus({ preventScroll: true }); }
  }

  function setLevel(name, v) {
    const bar = $(`#${name}-volume`);
    bar.value = v;
    bar.nextElementSibling.textContent = Math.round(v) + '%';
  }

  function syncRoom() {
    const now = audio.ambientEnabled ? audio.ambientScene : '';
    $('#room').innerHTML = ROOMS.map(([k, n, d]) => `<button type="button" role="radio" aria-checked="${k === now}" data-room="${k}"><span>${n}${d ? `<small>${d}</small>` : ''}</span></button>`).join('');
    setLevel('room', audio.ambientVolume * 100);
    $('#room-volume').disabled = !now;
    $('#flip-on').checked = audio.flipEnabled;
    setLevel('flip', audio.flipVolume * 100);
    $('#flip-volume').disabled = !audio.flipEnabled;
  }

  function startAudio() {
    audio = new BanHoc.AudioEngine();
    music = new BanHoc.MusicPlayer('yt-hidden-player');
    BanHoc.activeMusicPlayer = music;
    music.onStateChange = syncMusic;
    music.onNotice = (t) => toast(t);

    $('#play').onclick = () => music.togglePlayPause();
    $('#track-prev').onclick = () => music.prevTrack(true);
    $('#track-next').onclick = () => music.nextTrack(true);
    if ($('#yt-toggle')) $('#yt-toggle').onclick = () => setYtVisible(!ytVisible, Boolean(music && music.adPlaying));
    if ($('#yt-ad-pill')) $('#yt-ad-pill').onclick = () => { openPanel('audio'); setYtVisible(true, true); };
    const audioScroll = $('#audio-panel .scroll');
    if (audioScroll) audioScroll.addEventListener('scroll', positionYtOverSlot, { passive: true });
    global.addEventListener('resize', positionYtOverSlot);
    $('#music-volume').oninput = (e) => music.setVolume(Number(e.target.value));
    $('#repeat').onchange = () => music.toggleRepeatMode();
    $('#track-list').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.del) music.removeCustomTrack(b.dataset.del);
      else music.playTrackById(b.dataset.play);
    };
    $('#yt-form').onsubmit = async (e) => {
      e.preventDefault();
      const url = $('#yt-url').value.trim(), note = $('#yt-note');
      note.textContent = url ? '' : 'Bạn chưa dán đường dẫn.';
      if (!url) return;
      const r = await music.addCustomYoutubeUrl(url);
      if (r.ok) {
        $('#yt-url').value = '';
        note.textContent = '';
      } else {
        note.textContent = r.error || 'Đường dẫn này không phải của YouTube.';
      }
    };
    $('#pick-music').onclick = () => $('#music-files').click();
    $('#music-files').onchange = (e) => {
      if (e.target.files.length && !music.addLocalAudioFiles(e.target.files).length) toast('File này không phải nhạc.');
      e.target.value = '';
    };
    $('#room').onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.dataset.room;
      if (k === 'weather' && currentWeather) {
        audio.setWeatherContext({
          soundKind: currentWeather.weather.soundKind,
          house: roomCtx.house,
          time: roomCtx.time,
          windowOpen: roomCtx.windowOpen,
        });
      }
      if (k) audio.setAmbientScene(k);
      audio.setAmbientEnabled(Boolean(k));
      syncRoom();
      updateWeatherSoundNote();
      $(`#room [data-room="${k}"]`).focus({ preventScroll: true });
    };
    $('#room-volume').oninput = (e) => { audio.setAmbientVolume(e.target.value / 100); setLevel('room', e.target.value); };
    $('#flip-volume').oninput = (e) => { audio.setFlipVolume(e.target.value / 100); setLevel('flip', e.target.value); };
    // tiếng lật giấy chỉ kêu lúc lật, nên thả tay ra thì cho nghe thử mức vừa chọn
    $('#flip-volume').onchange = () => audio.playPageFlip(1);
    // iPhone, iPad khóa âm lượng của nhạc: đặt số khác thì nó vẫn trả về 1
    const probe = new Audio();
    probe.volume = 0.5;
    if (probe.volume === 1) { $('#music-volume').disabled = true; $('#ios-note').hidden = false; }
    $('#flip-on').onchange = (e) => {
      audio.setFlipEnabled(e.target.checked);
      if (e.target.checked) audio.playPageFlip(1);
      syncRoom();
    };
  }

  // ==========================================================================
  // BÀN PHÍM VÀ ĐỔI CỠ MÀN HÌNH
  // ==========================================================================

  global.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !panel && !reader.hidden && flip) showBar(); // để phím Tab đi tới được thanh công cụ
    if (e.key === 'Tab' && panel) {
      const f = [...panel.el.querySelectorAll('button,input:not([hidden])')].filter((x) => !x.disabled && x.offsetParent);
      const edge = e.shiftKey ? f[0] : f[f.length - 1];
      if (document.activeElement === edge) {
        e.preventDefault();
        (e.shiftKey ? f[f.length - 1] : f[0]).focus();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.target === pageInput) return;
    const take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') {
      if (panel) { take(); closePanel(); }
      else if (reader.hidden) return;
      else { take(); closeBook(); }
      return;
    }
    if (reader.hidden || panel || !flip || e.target.matches('input')) return;
    Motion.settle();
    const k = e.key.toLowerCase();
    if (k === 'arrowright' || k === 'pagedown') { take(); turn(1); }
    else if (k === 'arrowleft' || k === 'pageup') { take(); turn(-1); }
    else if (k === ' ' && !e.target.closest('button')) { take(); turn(e.shiftKey ? -1 : 1); }
    else if (k === 'm' && book.toc) { take(); openPanel('toc'); }
    else if (k === 'f') { take(); toggleFull(); }
  }, true);

  let resizeTimer = 0;
  global.addEventListener('resize', () => {
    if (reader.hidden) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (reader.hidden || document.activeElement === pageInput) return; // bàn phím điện thoại đang mở
      drawTable();
      const g = geometry();
      if (flip && (g.w !== pageW || g.h !== pageH)) mount(page);
    }, 160);
  });

  // App không nhận file từ ngoài. Chặn để lỡ thả file vào thì trình duyệt không rời khỏi trang.
  ['dragover', 'drop'].forEach((t) => global.addEventListener(t, (e) => e.preventDefault()));

  startAudio();
  initWeatherUi();
  if (audio && currentWeather) {
    audio.setWeatherContext({
      soundKind: currentWeather.weather.soundKind,
      house: roomCtx.house,
      time: roomCtx.time,
      windowOpen: roomCtx.windowOpen,
    });
  }
  syncFull();

  BanHoc.App = {
    openBook,
    musicInfo,
    openAudio: () => openPanel('audio'),
    openWeather: () => openPanel('weather'),
    getWeather: () => currentWeather,
    syncWeatherContext: (patch = {}) => {
      if (patch.house) roomCtx.house = patch.house;
      if (patch.time) roomCtx.time = patch.time;
      if (typeof patch.windowOpen === 'boolean') roomCtx.windowOpen = patch.windowOpen;
      if (audio) {
        audio.setWeatherContext({
          soundKind: currentWeather ? currentWeather.weather.soundKind : 'breeze_birds',
          house: roomCtx.house,
          time: roomCtx.time,
          windowOpen: roomCtx.windowOpen,
        });
      }
      updateWeatherSoundNote();
    },
    triggerThunder: (intensity) => { if (audio) audio.triggerThunder(intensity); },
    isPanelOpen: () => Boolean(panel),
    setLighting: (mode) => {
      Store.setLighting(mode);
      roomCtx.time = LIGHT_TO_TIME_APP[mode] || 'sang';
      if (BanHoc.Desk) BanHoc.Desk.setLighting(mode);
      if (audio) audio.setWeatherContext({ time: roomCtx.time });
      updateWeatherSoundNote();
    },
    info: () => book && { page, spread, pageW, pageH, pages: book.pageCount, state: flip && flip.getState(), ready: sheets.filter((s) => s.classList.contains('ready')).length },
  };
  BanHoc.PdfManager.ensurePdfWorkerReady().catch(() => {});
})(window);

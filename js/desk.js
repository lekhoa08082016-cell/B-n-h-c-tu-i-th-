/**
 * Màn chính: góc học tập và trang bìa.
 * Phần 3D nằm ở desk-scene.js. Máy không chạy được 3D thì dùng kệ sách thường, mọi việc khác giữ nguyên.
 */
const $ = (q) => document.querySelector(q);
const $$ = (q) => [...document.querySelectorAll(q)];
const { Storage, LibraryCatalog } = window.BanHoc;
const gsap = window.gsap;
const Motion = window.BanHoc.BookMotion;
const { calm, REST } = Motion;

// Thứ tự trên kệ, tên tập, rồi màu nền / chữ / nút / chữ trên nút lấy theo bìa từng cuốn
const SHELF = [
  ['tv1-tap1', 'Tập Một', '#fbcf86', '#5e2360', '#5e2360', '#fff'],
  ['tv2-tap1', 'Tập Một', '#fbdc3f', '#7a1442', '#7a1442', '#fff'],
  ['tv2-tap2', 'Tập Hai', '#1f6fb0', '#ffffff', '#ffe04a', '#173a5c'],
  ['tv3-tap1', 'Tập Một', '#b3e19f', '#0f4d33', '#0f4d33', '#fff'],
  ['tv3-tap2', 'Tập Hai', '#fbcda6', '#1f4a33', '#1f4a33', '#fff'],
  ['tv4-tap1', 'Tập Một', '#fbdc62', '#6b1a63', '#6b1a63', '#fff'],
  ['tv4-tap2', 'Tập Hai', '#f798a3', '#5c0f33', '#5c0f33', '#fff'],
  ['tv5-tap1', 'Tập Một', '#7a4f97', '#ffffff', '#ffe84a', '#3d2150'],
  ['tv5-tap2', 'Tập Hai', '#93c7ee', '#123f66', '#123f66', '#fff'],
];
const BOOKS = SHELF.map(([slug, vol, bg, ink, btn, btnInk]) => {
  const book = LibraryCatalog.books.find((b) => b.slug === slug);
  return {
    book, vol, bg, ink, btn, btnInk,
    grade: book.grade,
    pages: book.pageCount,
    cover: book.thumbnailUrl,
    name: `Tiếng Việt ${book.grade}`,
    teacher: slug === 'tv3-tap1',
    hasToc: Array.isArray(book.toc) && book.toc.length > 0,
    tocLabel: book.tocLabel || (Array.isArray(book.toc) && book.toc.length > 0 ? `Mục lục ${book.toc.length} tuần` : ''),
  };
});

const TIME_TO_LIGHT = { sang: 'morning', trua: 'vintage', toi: 'lamp' };
const LIGHT_TO_TIME = { morning: 'sang', vintage: 'trua', lamp: 'toi' };
const App = () => window.BanHoc.App;

const view = $('#library-view');
const cover = $('#cover');
const behind = [$('#desk-head'), $('#stage'), $('#strip')];
let scene = null;
let opened = false;
let cur = 1;

$('#strip').innerHTML = BOOKS.map(
  (b, i) => `<button type="button" data-i="${i}" aria-label="${b.name}, ${b.vol}${b.teacher ? ', sách giáo viên' : ''}"><img src="${b.cover}" alt="">Lớp ${b.grade}<br>${b.vol}</button>`
).join('');

// ---------- kệ sách thường, khi không có 3D
function plainShelf() {
  view.classList.add('plain');
  const mark = (i) => {
    cur = i;
    $$('#strip [data-i]').forEach((e) => e.setAttribute('aria-current', +e.dataset.i === i));
  };
  $('#strip').onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (b) { mark(+b.dataset.i); openCover(); }
  };
  $('#plain-radio').onclick = openAudio;
  mark(cur);
  const el = () => $(`#strip [data-i="${cur}"]`);
  const none = () => {};
  return {
    show: mark, wake: none, setTime: none, setWeather: none, pause: none, resume: none,
    current: () => cur,
    anchor: () => el().querySelector('img').getBoundingClientRect(),
    focus: () => el().focus({ preventScroll: true }),
    setMusic: none,
  };
}

// ---------- trang bìa: nền là chính ảnh bìa để mờ, loang ra phủ màn hình
function fillCover(i) {
  const b = BOOKS[i];
  const page = Storage.getLastPage(b.book.id); // chỉ số từ 0, trùng với số in trên trang vì bìa không đánh số
  const css = { '--bg': b.bg, '--ink': b.ink, '--btn': b.btn, '--bi': b.btnInk, '--anh': `url("${new URL(b.cover, location.href)}")` };
  for (const k in css) cover.style.setProperty(k, css[k]);
  $('#cg').textContent = b.grade;
  $('#cv').innerHTML = `<b>${b.vol}</b>${b.teacher ? 'Sách giáo viên, ' : ''}${b.pages} trang`;
  $('#ci').src = b.cover;
  $('#ci').alt = `Bìa ${b.name}, ${b.vol}`;
  $('#cgo').innerHTML =
    `<button type="button" class="m" data-open>${page > 0 ? 'Đọc tiếp trang ' + page : 'Mở sách'}</button>` +
    (b.hasToc ? `<button type="button" class="s" data-open="toc">${b.tocLabel}</button>` : '');
}

function flight() {
  const a = scene.anchor(), c = cover.getBoundingClientRect(), i = $('#cover .cp').getBoundingClientRect();
  const x = a.left + a.width / 2, y = a.top + a.height / 2;
  return { x: x - c.left, y: y - c.top, dx: x - (i.left + i.width / 2), dy: y - (i.top + i.height / 2), k: a.height / i.height };
}
const circle = (r, f) => ({ clipPath: `circle(${r}px at ${f.x}px ${f.y}px)` });
const setBehind = (off) => behind.forEach((e) => { e.inert = off; });

let warmTimer = 0;
function warmBook(i) {
  clearTimeout(warmTimer);
  const item = BOOKS[i];
  if (!item || !item.book) return;
  warmTimer = setTimeout(() => {
    if (opened && !view.classList.contains('hidden') && window.BanHoc.PdfManager && window.BanHoc.PdfManager.preloadBook) {
      window.BanHoc.PdfManager.preloadBook(item.book);
    }
  }, 220);
}

function openCover() {
  if (opened) return;
  opened = true;
  const idx = scene.current();
  fillCover(idx);
  warmBook(idx);
  cover.hidden = false;
  setBehind(true);
  if (calm) cover.style.clipPath = 'none';
  else {
    gsap.killTweensOf([cover, '#cb', '#tilt', '.cx']);
    gsap.set(['#cb', '.cx'], { clearProps: 'all' });
    const f = flight(), far = Math.hypot(innerWidth, innerHeight);
    gsap.fromTo(cover, circle(0, f), { ...circle(far, f), duration: 0.8, ease: 'power2.inOut', onComplete: () => { cover.style.clipPath = 'none'; } });
    gsap.fromTo('#cb', { x: f.dx, y: f.dy, scale: f.k }, { x: 0, y: 0, scale: 1, duration: 0.8, ease: 'power3.inOut' });
    gsap.fromTo('#tilt', { rotationX: 0, rotationY: 0 }, { rotationY: REST, duration: 0.8, ease: 'power3.inOut' });
    gsap.from('.cx', { opacity: 0, y: 10, duration: 0.35, delay: 0.42, stagger: 0.05, ease: 'power3.out' });
  }
  $('#home').focus({ preventScroll: true });
}

function closeCover() {
  if (!opened) return;
  clearTimeout(warmTimer);
  Motion.settle();
  opened = false;
  setBehind(false);
  const end = () => { cover.hidden = true; scene.focus(); scene.wake(); };
  if (calm) return end();
  const f = flight();
  dropGhost();
  gsap.killTweensOf([cover, '#cb', '#tilt']);
  gsap.to('#tilt', { rotationX: 0, rotationY: 0, duration: 0.5, ease: 'power3.inOut' });
  gsap.to('#cb', { opacity: 1, rotationY: 0, z: 0, x: f.dx, y: f.dy, scale: f.k, duration: 0.55, ease: 'power3.inOut' });
  gsap.fromTo(cover, circle(Math.hypot(innerWidth, innerHeight), f), { ...circle(0, f), duration: 0.6, ease: 'power2.inOut', onComplete: end });
}

function step(d) {
  const n = (scene.current() + d + BOOKS.length) % BOOKS.length;
  Motion.settle();
  dropGhost();
  if (!calm) {
    // cuốn cũ lùi ra một bên, cuốn mới xoay vào từ bên kia
    ghost = $('#cb').cloneNode(true);
    ghost.removeAttribute('id');
    ghost.querySelector('img').removeAttribute('id');
    ghost.classList.add('cu');
    ghost.style.setProperty('--bg', cover.style.getPropertyValue('--bg'));
    $('#tilt').append(ghost);
    gsap.to(ghost, { x: d * -innerWidth * 0.2, z: -420, rotationY: d * 48, opacity: 0, duration: 0.34, ease: 'power2.out', onComplete: dropGhost });
  }
  scene.show(n);
  fillCover(n);
  warmBook(n);
  if (!calm) {
    gsap.killTweensOf('#cb');
    gsap.fromTo('#cb', { x: d * innerWidth * 0.16, y: 0, z: -260, scale: 1, rotationY: d * -58, opacity: 0 }, { x: 0, z: 0, rotationY: 0, duration: 0.5, ease: 'power3.out' });
    gsap.to('#cb', { opacity: 1, duration: 0.16, ease: 'none' });
  }
}

let ghost = null;
function dropGhost() {
  if (!ghost) return;
  gsap.killTweensOf(ghost);
  ghost.remove();
  ghost = null;
}

// gấp sách từ trình đọc: bìa khép lại rồi cuốn sách về đúng chỗ ở trang bìa
function fold(f) {
  gsap.killTweensOf(['#cb', '#tilt', '.cx']);
  gsap.set(['#cb', '.cx'], { clearProps: 'all' });
  gsap.set('#tilt', { rotationX: 0, rotationY: REST });
  $('#cb').style.visibility = 'hidden';
  gsap.from('.cx', { opacity: 0, duration: 0.3, delay: 0.3 });
  const cp = $('#cover .cp');
  Motion.close({ ...f, to: () => cp.getBoundingClientRect(), end: () => { $('#cb').style.visibility = ''; } });
}

// rê chuột quanh trang bìa: sách xoay nhẹ theo, nhìn được bề dày
if (!calm) {
  cover.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || gsap.isTweening('#cb')) return;
    const r = $('#cover .cp').getBoundingClientRect();
    const nx = gsap.utils.clamp(-1, 1, (e.clientX - r.left - r.width / 2) / (innerWidth / 2));
    const ny = gsap.utils.clamp(-1, 1, (e.clientY - r.top - r.height / 2) / (innerHeight / 2));
    gsap.to('#tilt', { rotationY: REST + nx * 7, rotationX: ny * -7, duration: 0.6, ease: 'power2.out', overwrite: true });
  });
}

$('#home').onclick = closeCover;
$('#pv').onclick = () => step(-1);
$('#nx').onclick = () => step(1);
$('#cgo').onclick = (e) => {
  const b = e.target.closest('[data-open]');
  const look = BOOKS[scene.current()];
  if (b) {
    clearTimeout(warmTimer);
    App().openBook(look.book, { toc: b.dataset.open === 'toc', look });
  }
};
addEventListener('keydown', (e) => {
  if (!opened || e.defaultPrevented || view.classList.contains('hidden') || App().isPanelOpen()) return;
  if (e.key === 'Escape') closeCover();
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
});

// ---------- radio: bấm là mở bảng âm thanh, trong đó có đủ nhạc, tiếng phòng và tiếng lật giấy
const openAudio = () => App().openAudio();
function onMusic(m) {
  if (m && scene) scene.setMusic(m.state === 'playing');
}

// ---------- khởi động
const ctx = {
  house: Storage.getHouse(),
  time: LIGHT_TO_TIME[Storage.getLighting()],
  weather: App() && App().getWeather ? App().getWeather() : null,
  start: cur,
  onHouse: (k) => { Storage.setHouse(k); if (App() && App().syncWeatherContext) App().syncWeatherContext({ house: k }); },
  onTime: (k) => { App().setLighting(TIME_TO_LIGHT[k]); if (App() && App().syncWeatherContext) App().syncWeatherContext({ time: k }); },
  onWindow: (open) => { if (App() && App().syncWeatherContext) App().syncWeatherContext({ windowOpen: open }); },
  onThunder: (intensity) => { if (App() && App().triggerThunder) App().triggerThunder(intensity); },
  onRadio: openAudio,
  onUp: openCover,
  // mất hẳn card đồ họa: chuyển sang kệ sách thường để vẫn mở được sách
  onLost: () => { cur = scene.current(); scene.pause(); scene = plainShelf(); },
};

window.BanHoc.Desk = {
  onMusic,
  setLighting: (mode) => { if (scene) scene.setTime(LIGHT_TO_TIME[mode]); },
  setWeather: (wx) => { if (scene && scene.setWeather) scene.setWeather(wx); },
  pause: () => { if (scene) scene.pause(); },
  resume: () => { if (!scene) return; scene.resume(); if (opened) fillCover(scene.current()); },
  home: closeCover,
  fold,
  info: () => scene && scene.info && scene.info(),
};

try {
  // tải ảnh bìa song song với dựng cảnh, có đủ bìa mới hiện góc học tập (mạng quá chậm thì chờ tối đa 6 giây)
  const covers = Promise.all(BOOKS.map((b) => { const im = new Image(); im.src = b.cover; return im.decode().catch(() => {}); }));
  const { createScene } = await import('./desk-scene.js');
  scene = await createScene(BOOKS, ctx, Promise.race([covers, new Promise((k) => setTimeout(k, 6000))]));
} catch (err) {
  console.warn('Không dựng được góc học tập 3D, dùng kệ sách thường:', err);
  scene = plainShelf();
}
if (view.classList.contains('hidden')) scene.pause();
view.classList.add('ready');
// phông của trang bìa và trình đọc: tải sẵn để lúc mở ra chữ không bị đổi kiểu giữa chừng
for (const f of ['600 18px Lexend', '700 60px Lexend', '400 18px Lexend']) document.fonts.load(f, 'Tiếng Việt').catch(() => {});
if (App()) {
  onMusic(App().musicInfo());
  scene.setTime(LIGHT_TO_TIME[Storage.getLighting()]);
  if (App().getWeather && scene.setWeather) scene.setWeather(App().getWeather());
  const inf = scene.info && scene.info();
  if (inf && App().syncWeatherContext) App().syncWeatherContext({ house: inf.house, time: inf.time, windowOpen: inf.windowOpen });
}

/**
 * Cuốn sách 3D lúc mở và gấp: bìa xoay quanh gáy, trang thật nằm sẵn bên dưới.
 * Chỉ chạy trong lúc chuyển màn, xong là gỡ hẳn, nên không có gì phủ lên trang sách khi đọc.
 */
(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});
  const gsap = global.gsap;
  const calm = !gsap || global.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const REST = -16; // góc nghiêng của sách ở trang bìa, đủ để thấy bề dày

  const box = document.createElement('div');
  box.id = 'mo';
  box.hidden = true;
  box.setAttribute('aria-hidden', 'true');
  document.body.append(box);

  let parts = null; // các mảnh của cuốn sách đang bay
  let tween = null;
  let done = null;
  let hold = null; // vị trí đang chờ tải, để đặt lại khi đổi cỡ màn hình

  const mix = (a, b, k) => a + (b - a) * k;
  const layer = (parent, name) => { const e = document.createElement('div'); e.className = name; parent.append(e); return e; };

  function build(look, size) {
    box.textContent = '';
    const book = layer(box, 'sach');
    const under = layer(book, 'mat-sau');
    ['mat-phai', 'mat-duoi'].forEach((n) => layer(book, n));
    const right = layer(book, 'trang phai');
    const shade = layer(book, 'bong');
    const cover = layer(book, 'bia');
    const front = layer(cover, 'truoc');
    const back = layer(cover, 'sau');
    const img = new Image();
    img.src = look.cover;
    front.append(img);
    box.style.setProperty('--bg', look.bg);
    book.style.width = size.width + 'px';
    book.style.height = size.height + 'px';
    parts = { book, under, right, shade, cover, front, back, w: size.width, h: size.height };
    box.hidden = false;
  }

  // đặt sách vào giữa hai khung a và b. Khung được đo lại mỗi nhịp vì cửa sổ có thể đổi cỡ giữa chừng
  function place(a, b, k, turn, open, max = 180, flat = 0) {
    const p = parts, x = mix(a.left, b.left, k), y = mix(a.top, b.top, k), sx = mix(a.width, b.width, k) / p.w, sy = mix(a.height, b.height, k) / p.h;
    p.book.style.transform = `translate(${x}px,${y}px) translate(${(p.w * sx) / 2}px,${(p.h * sy) / 2}px) rotateY(${turn}deg) scale(${sx},${sy}) translate(-50%,-50%)`;
    p.cover.style.transform = `rotateY(${-open}deg)`;
    p.shade.style.opacity = open ? 0.55 * (1 - open / max) : 0;
    p.under.style.opacity = 1 - flat * flat * flat; // bóng đổ mất dần khi sách nằm phẳng thành trang đọc
  }

  function clear() {
    if (tween) tween.kill();
    tween = hold = parts = null;
    box.hidden = true;
    box.textContent = box.style.background = '';
  }

  // bỏ qua phần còn lại và tới luôn trạng thái cuối
  function settle() {
    const end = done;
    done = null;
    clear();
    if (end) end();
  }

  const ease = (name) => gsap.parseEase(name);
  const part = (k, a, b) => Math.max(0, Math.min(1, (k - a) / (b - a)));

  function run(duration, step, end) {
    if (tween) tween.kill();
    done = end;
    const s = { k: 0 };
    step(0);
    tween = gsap.to(s, { k: 1, duration, ease: 'none', onUpdate: () => step(s.k), onComplete: settle });
  }

  /** Nhấc sách khỏi trang bìa, đưa tới chỗ chờ tải. */
  function lift(look, from, to, turn) {
    settle();
    build(look, from);
    const go = ease('power3.out');
    const s = { k: 0 };
    hold = () => { s.k = 1; place(from, to(), 1, REST, 0); };
    hold.now = () => {
      const a = from, b = to(), k = go(s.k);
      return { box: { left: mix(a.left, b.left, k), top: mix(a.top, b.top, k), width: mix(a.width, b.width, k), height: mix(a.height, b.height, k) }, turn: mix(turn, REST, k) };
    };
    place(from, to(), 0, turn, 0);
    tween = gsap.to(s, { k: 1, duration: 0.4, ease: 'none', onUpdate: () => place(from, to(), go(s.k), mix(turn, REST, go(s.k)), 0) });
  }

  // góc lúc mở: hai trang thì bìa nằm hẳn sang trái, một trang thì bìa lật khuất qua mép
  const span = (left) => (left ? 180 : 128);

  function fillPages(right, left, zoom) {
    if (right) parts.right.append(right);
    if (left) parts.back.append(left);
    parts.book.classList.toggle('doi', Boolean(left));
    parts.book.classList.toggle('lien', zoom);
  }

  /** Mở sách ra đúng chỗ trang thật. right, left là ảnh trang; zoom: đang ở bìa nên chỉ phóng to, không lật. */
  function open({ look, to, right, left, zoom, onStep, end }) {
    const { box: from, turn } = hold.now(); // có thể mở ngay khi sách còn đang bay tới chỗ chờ
    const target = to();
    clear();
    build(look, target);
    fillPages(right, left, zoom);
    const move = ease('power3.inOut'), swing = ease('power2.inOut'), max = span(left);
    run(zoom ? 0.6 : 0.95, (k) => {
      const m = move(part(k, 0, 0.92)), o = zoom ? 0 : max * swing(part(k, 0.1, 1));
      place(from, to(), m, turn * (1 - m), o, max, m);
      if (!left && !zoom) parts.cover.style.opacity = 1 - part(k, 0.78, 1);
      if (onStep) onStep(k);
    }, end);
  }

  /** Gấp sách, thu về trang bìa. */
  function close({ look, from, to, right, left, zoom, end }) {
    settle();
    build(look, from);
    fillPages(right, left, zoom);
    const move = ease('power3.inOut'), swing = ease('power2.inOut'), max = span(left);
    run(zoom ? 0.5 : 0.7, (k) => {
      const m = move(part(k, 0.06, 1)), o = zoom ? 0 : max * (1 - swing(part(k, 0, 0.86)));
      place(from, to(), m, REST * m, o, max, 1 - m);
      // một trang thì trên dưới trang là khoảng trắng, cho nó tan dần thay vì đổi màu đột ngột
      if (!left && !zoom) box.style.background = `rgba(255,255,255,${1 - part(k, 0, 0.35)})`;
      if (!left && !zoom) parts.cover.style.opacity = part(k, 0, 0.2);
    }, end);
  }

  BanHoc.BookMotion = {
    calm, REST, settle, lift, open, close,
    waiting: () => Boolean(hold),
    busy: () => Boolean(done),
  };
  global.addEventListener('resize', () => { if (hold) { if (tween) tween.kill(); hold(); } });
})(window);

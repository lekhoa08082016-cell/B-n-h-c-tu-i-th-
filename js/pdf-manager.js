(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  let workerInitPromise = null;

  // Detect WebP encoding support once (smaller in RAM than JPEG)
  let preferredMime = 'image/jpeg';
  try {
    const probe = document.createElement('canvas');
    probe.width = 2;
    probe.height = 2;
    if (probe.toDataURL('image/webp').startsWith('data:image/webp')) {
      preferredMime = 'image/webp';
    }
  } catch (_e) {}

  /**
   * Smart content-aware scanner margin trimmer for interior textbook pages.
   * - Detects real ink/artwork bounds and trims excess blank scanner borders uniformly
   *   so pages fill the screen edge-to-edge on Laptop, Tablet, and Phone with ~30% larger text.
   * - Never crops covers (pageIndex === 0) or full-bleed illustrations; safely clamps max trim
   *   so sparse/half-empty pages keep 100% consistent font scale across the whole book.
   */
  function findPageFrame(canvas, ctx) {
    const whole = { x: 0, y: 0, w: 1, h: 1 };
    const w = canvas.width;
    const h = canvas.height;
    if (w < 100 || h < 140) return whole;

    const data = ctx.getImageData(0, 0, w, h).data;
    const step = w > 360 ? 2 : 1;
    const guardX = Math.max(2, Math.round(w * 0.008));
    const guardY = Math.max(2, Math.round(h * 0.008));

    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    let inkHits = 0;

    for (let y = guardY; y < h - guardY; y += step) {
      const row = y * w;
      for (let x = guardX; x < w - guardX; x += step) {
        const p = (row + x) << 2;
        if (data[p] < 236 || data[p + 1] < 236 || data[p + 2] < 236) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          inkHits += 1;
        }
      }
    }

    // Blank / flyleaf page -> keep intact
    if (inkHits < 20 || maxX <= minX || maxY <= minY) {
      return whole;
    }

    const padX = Math.round(w * 0.022);
    const padY = Math.round(h * 0.018);

    // Clamp max trim per side so every interior page retains uniform typography scale
    // while full-bleed artwork (minX/minY near 0) automatically trims 0px.
    const cropL = Math.max(0, Math.min(Math.round(w * 0.105), minX - padX));
    const cropR = Math.min(w, Math.max(Math.round(w * 0.865), maxX + padX));
    const cropT = Math.max(0, Math.min(Math.round(h * 0.072), minY - padY));
    const cropB = Math.min(h, Math.max(Math.round(h * 0.905), maxY + padY));

    const cropW = cropR - cropL;
    const cropH = cropB - cropT;

    // Only crop if meaningful scanner whitespace (> 4% total area) is removed
    if (cropW >= w * 0.96 && cropH >= h * 0.96) {
      return whole;
    }
    if (cropW < w * 0.55 || cropH < h * 0.55) {
      return whole;
    }

    return { x: cropL / w, y: cropT / h, w: cropW / w, h: cropH / h };
  }

  /**
   * Vẽ một phần trang PDF vừa đúng số điểm ảnh sẽ hiện trên màn hình.
   * Sách là ảnh quét, mà pdf.js mặc định phóng ảnh kiểu lấy điểm gần nhất nên nét chữ chỗ dày chỗ mảnh.
   * Ở đây luôn phóng mượt, và chỉ co giãn đúng một lần để chữ không bị nhòe thêm.
   */
  function drawPage(pdfPage, scale, frame, box) {
    const full = pdfPage.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(full.width * frame.w));
    canvas.height = Math.max(1, Math.round(full.height * frame.h));
    if (box) {
      // trang nằm giữa khung: phần dư hai bên phải chẵn, nếu không cả trang lệch nửa điểm ảnh và chữ lại nhòe
      if ((box[0] - canvas.width) % 2) canvas.width += 1;
      if ((box[1] - canvas.height) % 2) canvas.height += 1;
    }
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    Object.defineProperty(ctx, 'imageSmoothingEnabled', { get: () => true, set() {} });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const viewport = pdfPage.getViewport({
      scale,
      offsetX: -full.width * frame.x,
      offsetY: -full.height * frame.y,
    });
    return { canvas, ctx, task: pdfPage.render({ canvasContext: ctx, viewport }) };
  }

  function ensurePdfWorkerReady() {
    if (workerInitPromise) return workerInitPromise;

    workerInitPromise = new Promise((resolve, reject) => {
      if (!global.pdfjsLib) {
        reject(new Error('Thư viện PDF.js chưa được nạp.'));
        return;
      }

      const isHttp =
        global.location.protocol === 'http:' || global.location.protocol === 'https:';

      if (isHttp) {
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
        resolve();
        return;
      }

      if (global.pdfjsWorker && global.pdfjsWorker.WorkerMessageHandler) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = './vendor/pdf.worker.min.js';
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';
        resolve();
      };
      document.head.appendChild(script);
    });

    return workerInitPromise;
  }

  function canvasToBlobUrl(canvas, quality = 0.94) {
    return new Promise((resolve) => {
      if (typeof canvas.toBlob === 'function') {
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob));
            } else {
              resolve(canvas.toDataURL('image/jpeg', 0.95));
            }
          },
          preferredMime,
          quality
        );
      } else {
        resolve(canvas.toDataURL('image/jpeg', 0.95));
      }
    });
  }

  // Chỉ giữ một cuốn trong bộ nhớ: mỗi file hơn 20 MB, giữ cả chín cuốn thì điện thoại không chịu nổi
  let openTask = null;
  let openBook = null;
  let openPromise = null;
  let progressCb = null;
  let giveUp = null; // bỏ ngay lần mở đang chờ, pdf.js không tự báo khi bị hủy giữa chừng

  function release() {
    if (giveUp) giveUp(Object.assign(new Error('superseded'), { name: 'AbortException' }));
    giveUp = null;
    if (openTask) openTask.destroy().catch(() => {});
    if (openBook) openBook.pdfDoc = null;
    openTask = openBook = openPromise = progressCb = null;
  }

  const STALL_MS = 15000; // chừng này mà không nhận thêm byte nào thì nghi là mất kết nối
  const STUCK_MS = 60000; // máy chủ vẫn trả lời nhưng quá chừng này chưa xong thì cũng mở lại

  // Im lặng có thể do mạng, cũng có thể do máy đang vẽ chậm. Hỏi thử máy chủ rồi mới kết luận
  function watchStall(book, since, onStall) {
    let asking = false;
    const t = setInterval(async () => {
      const quiet = Date.now() - Math.max(since, book.lastBytes || 0);
      if (asking || quiet < STALL_MS) return;
      asking = true;
      const stop = new AbortController();
      const cut = setTimeout(() => stop.abort(), 5000);
      const alive = await fetch(book.pdfUrl, { method: 'HEAD', cache: 'no-store', signal: stop.signal }).then(() => true, () => false);
      clearTimeout(cut);
      asking = false;
      if (alive && quiet < STUCK_MS) return;
      if (Date.now() - Math.max(since, book.lastBytes || 0) >= STALL_MS) onStall();
    }, 1000);
    return () => clearInterval(t);
  }

  /** Mở file PDF theo cơ chế tải từng phần (HTTP 206 Range), không tải cả file 20+ MB ngay từ đầu. */
  async function loadPdfFromUrl(book, onProgress) {
    await ensurePdfWorkerReady();
    if (book.pdfDoc && openBook === book) return book;
    if (openBook === book && openPromise) {
      if (onProgress) progressCb = onProgress;
      return openPromise;
    }
    release();

    const isHttp =
      global.location.protocol === 'http:' || global.location.protocol === 'https:';
    const task = global.pdfjsLib.getDocument({
      url: book.pdfUrl,
      rangeChunkSize: 262144,
      disableAutoFetch: isHttp,
      disableStream: isHttp,
    });
    openTask = task;
    openBook = book;
    progressCb = onProgress || null;
    let opened = false;
    book.lastBytes = Date.now();
    task.onProgress = (prog) => {
      book.lastBytes = Date.now();
      if (!opened && progressCb && prog && prog.total > 0) {
        progressCb(Math.min(99, Math.round((prog.loaded / prog.total) * 100)));
      }
    };

    const run = (async () => {
      let unwatch = null;
      const stalled = new Promise((_ok, fail) => {
        giveUp = fail;
        unwatch = watchStall(book, Date.now(), () => fail(Object.assign(new Error('network stall'), { name: 'StallError' })));
      });
      let doc;
      try {
        doc = await Promise.race([task.promise, stalled]);
      } catch (err) {
        if (openTask === task) release();
        throw err;
      } finally {
        if (unwatch) unwatch();
      }
      if (openTask === task) {
        giveUp = null;
        openPromise = null;
        progressCb = null;
      }
      opened = true;
      if (openTask !== task) throw Object.assign(new Error('superseded'), { name: 'AbortException' });
      book.pdfDoc = doc;
      book.pageCount = doc.numPages;
      return book;
    })();

    openPromise = run;
    return run;
  }

  /** Tải trước chỉ mục (vài trăm KB) khi người dùng đang xem bìa, bấm "Mở sách" là vào đọc ngay. */
  function preloadBook(book) {
    if (!book || !book.pdfUrl) return;
    if (book.pdfDoc && openBook === book) return;
    if (openBook === book && openPromise) return;
    const isHttp =
      global.location.protocol === 'http:' || global.location.protocol === 'https:';
    if (!isHttp) return;
    loadPdfFromUrl(book).catch(() => {});
  }

  const isNetworkError = (err) =>
    /Stall|Missing|UnexpectedResponse|Abort/.test((err && err.name) || '') ||
    /fetch|network|load failed|unexpected server|response|connection|stall|destroyed|transport/i.test(`${(err && err.message) || ''} ${(err && err.details) || ''}`);

  /**
   * Vẽ trang và giữ sẵn các trang quanh chỗ đang đọc: trang đang xem trước, rồi 8 trang sau, 4 trang trước.
   * Trang giữ nguyên như file PDF, không làm nét hay chỉnh màu.
   */
  class PdfRenderSession {
    // onNet('lost' | 'ok'): mất hoặc nối lại được kho sách. onBad(trang): riêng trang đó trong file bị hỏng
    constructor(book, onPageReady, { onNet, onBad } = {}) {
      this.onNet = onNet || (() => {});
      this.onBad = onBad || (() => {});
      this.big = new Set(); // trang đang chờ vẽ cỡ lớn
      this.broken = false;
      this.tries = 0;
      this.retryTimer = 0;
      this.recovering = null;
      this.errors = new Map(); // trang -> số lần lỗi không phải do mạng
      this.book = book;
      this.pdfDoc = book.pdfDoc;
      this.onPageReady = onPageReady; // (pageIndex, blobUrl) => void

      this.maxCachedPages = global.matchMedia('(pointer: coarse)').matches ? 16 : 28;
      this.cache = new Map(); // pageIndex -> { url, size, big }
      this.pendingQueue = [];
      this.activeRender = null; // { pageIndex, task, cancelled }
      this.destroyed = false;
      this.lastCenterPage = 0;
      this.lastIsLandscape = true;
      this.lastTargetW = 600;
      this.lastTargetH = 840;
      this.keepSet = new Set();
      this.frames = new Map(); // trang -> khung giữ lại sau khi bỏ viền trắng
    }

    // cỡ trang trên màn hình tính bằng điểm ảnh thật: đổi cỡ (toàn màn hình, xoay máy) thì phải vẽ lại cho khớp
    _size() {
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      return `${Math.round(this.lastTargetW * dpr)}x${Math.round(this.lastTargetH * dpr)}`;
    }

    getCachedUrl(pageIndex) {
      const entry = this.cache.get(pageIndex);
      return entry ? entry.url : null;
    }

    getStats() {
      return {
        cachedCount: this.cache.size,
        pendingCount: this.pendingQueue.length,
      };
    }

    /**
     * Request prioritized rendering + background pre-rendering:
     * Visible spread FIRST -> +8 upcoming pages -> -4 previous pages.
     */
    requestWindow(currentPageIndex, isLandscape, pageWidth, pageHeight) {
      if (this.destroyed) return;
      this.lastCenterPage = currentPageIndex;
      this.lastIsLandscape = Boolean(isLandscape);
      this.lastTargetW = Math.max(240, Math.round(pageWidth || 540));
      this.lastTargetH = Math.max(320, Math.round(pageHeight || 760));

      const total = this.book.pageCount;
      const isRemote = !/^(localhost|127\.0\.0\.1|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
        global.location.hostname || ''
      );
      const priority = [];
      const addIfValid = (idx) => {
        if (idx >= 0 && idx < total && !priority.includes(idx)) {
          priority.push(idx);
        }
      };

      if (isLandscape) {
        if (currentPageIndex === 0) {
          // Bìa + các trang đầu sẵn sàng cho cú lật đầu tiên (nhẹ hơn trên mạng từ xa để không nghẽn băng thông)
          const coverAhead = isRemote ? 4 : 8;
          for (let i = 0; i <= coverAhead; i++) addIfValid(i);
        } else {
          const leftIdx = currentPageIndex % 2 === 1 ? currentPageIndex : currentPageIndex - 1;
          const rightIdx = leftIdx + 1;
          const ahead = isRemote ? 4 : 8;
          const behind = isRemote ? 2 : 4;
          // 1) Visible spread FIRST
          addIfValid(leftIdx);
          addIfValid(rightIdx);
          // 2) Upcoming spreads pre-rendered silently ahead of flips
          for (let step = 1; step <= ahead; step++) {
            addIfValid(rightIdx + step);
          }
          // 3) Previous spreads ready for instant flip-back
          for (let step = 1; step <= behind; step++) {
            addIfValid(leftIdx - step);
          }
        }
      } else {
        // Portrait single-page mode
        const ahead = isRemote ? 3 : 6;
        const behind = isRemote ? 1 : 3;
        addIfValid(currentPageIndex);
        for (let step = 1; step <= ahead; step++) addIfValid(currentPageIndex + step);
        for (let step = 1; step <= behind; step++) addIfValid(currentPageIndex - step);
      }

      this.keepSet = new Set(priority);
      const size = this._size();
      this.big.clear();

      // Immediately surface already-cached pages
      for (const idx of priority) {
        const cached = this.cache.get(idx);
        if (cached && typeof this.onPageReady === 'function') {
          this.onPageReady(idx, cached.url);
        }
      }

      // Cancel currently running render if it's now outside our window
      if (
        this.activeRender &&
        (!this.keepSet.has(this.activeRender.pageIndex) || this.activeRender.size !== size)
      ) {
        this.activeRender.cancelled = true;
        try {
          if (this.activeRender.task) this.activeRender.task.cancel();
        } catch (_e) {}
      }

      // Queue any page in our priority window not yet rendered
      this.pendingQueue = priority.filter((idx) => {
        const cached = this.cache.get(idx);
        const alreadyFresh = cached && cached.size === size;
        const alreadyRunning =
          this.activeRender &&
          !this.activeRender.cancelled &&
          this.activeRender.pageIndex === idx &&
          this.activeRender.size === size;
        return !alreadyFresh && !alreadyRunning;
      });

      this.pendingQueue = this.pendingQueue.filter((idx) => (this.errors.get(idx) || 0) < 2);
      this._evictFarPages();
      // đang mất kết nối mà người đọc lật tới trang chưa có thì thử nối lại ngay, khỏi chờ tới lượt
      if (this.broken && this.pendingQueue.includes(currentPageIndex)) this.retry();
      this._pumpQueue();
    }

    /** Người đọc đang phóng to: vẽ lại các trang này ở cỡ lớn gấp đôi để chữ không nhòe. */
    magnify(pages) {
      if (this.destroyed) return;
      for (const idx of pages) {
        const had = this.cache.get(idx);
        if (!had || had.big || this.big.has(idx)) continue;
        this.big.add(idx);
        this.pendingQueue.unshift(idx);
      }
      this._pumpQueue();
    }

    // ---- mất kết nối: giữ các trang đã có, mở lại file rồi vẽ tiếp những trang còn thiếu

    _lose() {
      if (this.destroyed) return;
      if (!this.broken) {
        this.broken = true;
        this.tries = 0;
        this.onNet('lost');
      }
      clearTimeout(this.retryTimer);
      this.retryTimer = setTimeout(() => this.retry(), [1000, 2000, 4000, 8000][this.tries] || 15000);
      this.tries += 1;
    }

    /** Nối lại ngay. Đang nối dở thì chờ chung lần đó, trừ khi force: bỏ lần đang treo và nối mới. */
    async retry(force) {
      if (this.destroyed || !this.broken) return true;
      if (this.recovering && !force) return this.recovering;
      if (this.recovering) {
        release();
        await this.recovering;
        if (this.destroyed || !this.broken) return true;
      }
      clearTimeout(this.retryTimer);
      this.recovering = (async () => {
        try {
          // phần đã tải nằm trong tài liệu cũ có thể kẹt vĩnh viễn, nên phải mở tài liệu mới
          if (this.book.pdfDoc === this.pdfDoc) release();
          await loadPdfFromUrl(this.book);
          if (this.destroyed) return false;
          this.pdfDoc = this.book.pdfDoc;
          this.broken = false;
          this.onNet('ok');
          this.requestWindow(this.lastCenterPage, this.lastIsLandscape, this.lastTargetW, this.lastTargetH);
          return true;
        } catch (_err) {
          this._lose();
          return false;
        } finally {
          this.recovering = null;
        }
      })();
      return this.recovering;
    }


    _evictFarPages() {
      if (this.cache.size <= this.maxCachedPages) return;
      const candidates = [];
      for (const idx of this.cache.keys()) {
        if (this.keepSet.has(idx)) continue;
        candidates.push({ idx, dist: Math.abs(idx - this.lastCenterPage) });
      }
      candidates.sort((a, b) => b.dist - a.dist);
      for (const item of candidates) {
        if (this.cache.size <= this.maxCachedPages) break;
        const entry = this.cache.get(item.idx);
        if (entry && entry.url && entry.url.startsWith('blob:')) {
          URL.revokeObjectURL(entry.url);
        }
        this.cache.delete(item.idx);
        if (typeof this.onPageReady === 'function') {
          this.onPageReady(item.idx, null);
        }
      }
    }

    async _pumpQueue() {
      if (this.destroyed || this.broken || this.activeRender || this.pendingQueue.length === 0) return;

      const pageIndex = this.pendingQueue.shift();
      const big = this.big.delete(pageIndex);
      const size = this._size();
      const had = this.cache.get(pageIndex);
      if (had && had.size === size && !big) {
        this._pumpQueue();
        return;
      }

      const renderRecord = { pageIndex, task: null, cancelled: false, size };
      this.activeRender = renderRecord;

      // máy chủ im lặng: pdf.js sẽ chờ mãi, nên tự canh giờ
      const unwatch = watchStall(this.book, Date.now(), () => {
        unwatch();
        if (renderRecord.cancelled) return;
        renderRecord.cancelled = true;
        if (this.activeRender === renderRecord) this.activeRender = null;
        this._lose();
      });

      try {
        const pdfPage = await this.pdfDoc.getPage(pageIndex + 1);
        if (this.destroyed || renderRecord.cancelled) {
          try {
            pdfPage.cleanup();
          } catch (_e) {}
          return;
        }

        const stopped = () => {
          if (!this.destroyed && !renderRecord.cancelled) return false;
          try {
            pdfPage.cleanup();
          } catch (_e) {}
          return true;
        };
        const baseVp = pdfPage.getViewport({ scale: 1 });

        // lần đầu gặp trang thì vẽ thử cỡ nhỏ (280px) để biết viền trắng tới đâu; bìa thì giữ nguyên
        let frame = this.frames.get(pageIndex);
        if (!frame) {
          frame = { x: 0, y: 0, w: 1, h: 1 };
          if (pageIndex > 0) {
            const probe = drawPage(pdfPage, 280 / baseVp.height, frame);
            renderRecord.task = probe.task;
            await probe.task.promise;
            if (stopped()) return;
            frame = findPageFrame(probe.canvas, probe.ctx);
            probe.canvas.width = probe.canvas.height = 1;
          }
          this.frames.set(pageIndex, frame);
        }

        const [targetW, targetH] = size.split('x').map(Number);
        const w = baseVp.width * frame.w;
        const h = baseVp.height * frame.h;
        const maxDim = big ? 3000 : 2600;
        const scale = Math.min(Math.min(targetW / w, targetH / h) * (big ? 2 : 1), maxDim / w, maxDim / h);

        const { canvas, task } = drawPage(pdfPage, scale, frame, big ? null : [targetW, targetH]);
        renderRecord.task = task;
        await task.promise;
        if (stopped()) {
          canvas.width = canvas.height = 1;
          return;
        }

        const blobUrl = await canvasToBlobUrl(canvas, 0.96);
        canvas.width = 1;
        canvas.height = 1;
        try {
          pdfPage.cleanup();
        } catch (_e) {}

        if (this.destroyed || renderRecord.cancelled) {
          if (blobUrl.startsWith('blob:')) URL.revokeObjectURL(blobUrl);
          return;
        }

        const prevEntry = this.cache.get(pageIndex);
        this.cache.set(pageIndex, {
          url: blobUrl,
          size,
          big,
        });

        if (typeof this.onPageReady === 'function') {
          this.onPageReady(pageIndex, blobUrl);
        }

        // Safely revoke previous blob URL only AFTER new image has been handed to DOM
        if (prevEntry && prevEntry.url && prevEntry.url !== blobUrl && prevEntry.url.startsWith('blob:')) {
          setTimeout(() => URL.revokeObjectURL(prevEntry.url), 600);
        }

        this._evictFarPages();
      } catch (err) {
        const isCancel =
          err && (err.name === 'RenderingCancelledException' || /cancel/i.test(err.message || ''));
        if (!isCancel && !this.destroyed) {
          if (renderRecord.cancelled) return;
          if (isNetworkError(err)) this._lose();
          else {
            console.warn('Không vẽ được trang', pageIndex, err);
            const n = (this.errors.get(pageIndex) || 0) + 1;
            this.errors.set(pageIndex, n);
            if (n < 2) this.pendingQueue.push(pageIndex);
            else this.onBad(pageIndex);
          }
        }
      } finally {
        unwatch();
        if (this.activeRender === renderRecord) {
          this.activeRender = null;
        }
        if (!this.destroyed) {
          // Yield briefly between prefetched pages so 3D flip animations stay silky 60fps
          const isVisibleNext = this.pendingQueue.length > 0 && Math.abs(this.pendingQueue[0] - this.lastCenterPage) <= 2;
          setTimeout(() => this._pumpQueue(), isVisibleNext ? 4 : 28);
        }
      }
    }

    destroy() {
      this.destroyed = true;
      clearTimeout(this.retryTimer);
      this.pendingQueue = [];
      if (this.activeRender && this.activeRender.task) {
        this.activeRender.cancelled = true;
        try {
          this.activeRender.task.cancel();
        } catch (_e) {}
      }
      this.activeRender = null;

      for (const entry of this.cache.values()) {
        if (entry && entry.url && entry.url.startsWith('blob:')) {
          URL.revokeObjectURL(entry.url);
        }
      }
      this.cache.clear();
    }
  }

  BanHoc.PdfManager = {
    ensurePdfWorkerReady,
    loadPdfFromUrl,
    preloadBook,
    PdfRenderSession,
  };
})(window);

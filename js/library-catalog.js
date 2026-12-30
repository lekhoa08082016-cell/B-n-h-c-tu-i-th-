(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  // Complete verified Table of Contents (18 Tuần • 8 Chủ điểm) extracted directly from
  // "Tiếng việt 2 tập 1 (bản đẹp).pdf" (offset: pdfPageIndex = printedPage, i.e. 1-based PDF page = printedPage + 1)
  const TV2_TAP1_TOC = [
    {
      week: 1,
      theme: 'EM LÀ HỌC SINH',
      lessons: [
        { type: 'Tập đọc', title: 'Có công mài sắt, có ngày nên kim', printedPage: 4, pdfPage: 5, hasAudioText: true },
        { type: 'Kể chuyện', title: 'Có công mài sắt, có ngày nên kim', printedPage: 5, pdfPage: 6, hasAudioText: true },
        { type: 'Chính tả', title: 'Tập chép: Có công mài sắt, có ngày nên kim', printedPage: 6, pdfPage: 7, hasAudioText: true },
        { type: 'Tập đọc', title: 'Tự thuật (Bùi Thanh Hà)', printedPage: 7, pdfPage: 8, hasAudioText: true },
        { type: 'Tập viết', title: 'Chữ hoa A • Anh em thuận hoà', printedPage: 9, pdfPage: 10, hasAudioText: true },
        { type: 'Tập đọc', title: 'Ngày hôm qua đâu rồi?', printedPage: 10, pdfPage: 11 },
      ],
    },
    {
      week: 2,
      theme: 'EM LÀ HỌC SINH',
      lessons: [
        { type: 'Tập đọc', title: 'Phần thưởng', printedPage: 13, pdfPage: 14, hasAudioText: true },
        { type: 'Kể chuyện', title: 'Phần thưởng (tiếp)', printedPage: 14, pdfPage: 15, hasAudioText: true },
        { type: 'Tập đọc', title: 'Làm việc thật là vui', printedPage: 16, pdfPage: 17 },
        { type: 'Tập đọc', title: 'Mít làm thơ', printedPage: 18, pdfPage: 19 },
      ],
    },
    {
      week: 3,
      theme: 'BẠN BÈ',
      lessons: [
        { type: 'Tập đọc', title: 'Bạn của Nai Nhỏ', printedPage: 22, pdfPage: 23 },
        { type: 'Tập đọc', title: 'Danh sách học sinh tổ 1, lớp 2A', printedPage: 25, pdfPage: 26 },
        { type: 'Tập đọc', title: 'Gọi bạn', printedPage: 28, pdfPage: 29 },
      ],
    },
    {
      week: 4,
      theme: 'BẠN BÈ',
      lessons: [
        { type: 'Tập đọc', title: 'Bím tóc đuôi sam', printedPage: 31, pdfPage: 32 },
        { type: 'Tập đọc', title: 'Trên chiếc bè', printedPage: 34, pdfPage: 35 },
        { type: 'Tập đọc', title: 'Mít làm thơ (Tiếp theo)', printedPage: 36, pdfPage: 37 },
      ],
    },
    {
      week: 5,
      theme: 'TRƯỜNG HỌC',
      lessons: [
        { type: 'Tập đọc', title: 'Chiếc bút mực', printedPage: 40, pdfPage: 41 },
        { type: 'Tập đọc', title: 'Mục lục sách', printedPage: 43, pdfPage: 44 },
        { type: 'Tập đọc', title: 'Cái trống trường em', printedPage: 45, pdfPage: 46 },
      ],
    },
    {
      week: 6,
      theme: 'TRƯỜNG HỌC',
      lessons: [
        { type: 'Tập đọc', title: 'Mẩu giấy vụn', printedPage: 48, pdfPage: 49 },
        { type: 'Tập đọc', title: 'Ngôi trường mới', printedPage: 50, pdfPage: 51 },
        { type: 'Tập đọc', title: 'Mua kính', printedPage: 53, pdfPage: 54 },
      ],
    },
    {
      week: 7,
      theme: 'THẦY CÔ',
      lessons: [
        { type: 'Tập đọc', title: 'Người thầy cũ', printedPage: 56, pdfPage: 57 },
        { type: 'Tập đọc', title: 'Thời khoá biểu', printedPage: 58, pdfPage: 59 },
        { type: 'Tập đọc', title: 'Cô giáo lớp em (Nguyễn Xuân Sanh)', printedPage: 60, pdfPage: 61, hasAudioText: true },
      ],
    },
    {
      week: 8,
      theme: 'THẦY CÔ',
      lessons: [
        { type: 'Tập đọc', title: 'Người mẹ hiền', printedPage: 63, pdfPage: 64 },
        { type: 'Tập đọc', title: 'Bàn tay dịu dàng', printedPage: 66, pdfPage: 67 },
        { type: 'Tập đọc', title: 'Đổi giày', printedPage: 68, pdfPage: 69 },
      ],
    },
    {
      week: 9,
      theme: 'ÔN TẬP GIỮA HỌC KÌ I',
      lessons: [
        { type: 'Ôn tập', title: 'Ôn tập giữa học kì I', printedPage: 70, pdfPage: 71 },
      ],
    },
    {
      week: 10,
      theme: 'ÔNG BÀ',
      lessons: [
        { type: 'Tập đọc', title: 'Sáng kiến của bé Hà', printedPage: 78, pdfPage: 79 },
        { type: 'Tập đọc', title: 'Bưu thiếp', printedPage: 80, pdfPage: 81 },
        { type: 'Tập đọc', title: 'Thương ông', printedPage: 83, pdfPage: 84 },
      ],
    },
    {
      week: 11,
      theme: 'ÔNG BÀ',
      lessons: [
        { type: 'Tập đọc', title: 'Bà cháu', printedPage: 86, pdfPage: 87 },
        { type: 'Tập đọc', title: 'Cây xoài của ông em', printedPage: 89, pdfPage: 90 },
        { type: 'Tập đọc', title: 'Đi chợ', printedPage: 92, pdfPage: 93 },
      ],
    },
    {
      week: 12,
      theme: 'CHA MẸ',
      lessons: [
        { type: 'Tập đọc', title: 'Sự tích cây vú sữa (Theo Ngọc Châu)', printedPage: 96, pdfPage: 97, hasAudioText: true },
        { type: 'Tập đọc', title: 'Điện thoại', printedPage: 98, pdfPage: 99 },
        { type: 'Tập đọc', title: 'Mẹ', printedPage: 101, pdfPage: 102 },
      ],
    },
    {
      week: 13,
      theme: 'CHA MẸ',
      lessons: [
        { type: 'Tập đọc', title: 'Bông hoa Niềm Vui', printedPage: 104, pdfPage: 105 },
        { type: 'Tập đọc', title: 'Quà của bố', printedPage: 106, pdfPage: 107 },
        { type: 'Tập đọc', title: 'Há miệng chờ sung', printedPage: 109, pdfPage: 110 },
      ],
    },
    {
      week: 14,
      theme: 'ANH EM',
      lessons: [
        { type: 'Tập đọc', title: 'Câu chuyện bó đũa', printedPage: 112, pdfPage: 113 },
        { type: 'Tập đọc', title: 'Nhắn tin', printedPage: 115, pdfPage: 116 },
        { type: 'Tập đọc', title: 'Tiếng võng kêu', printedPage: 117, pdfPage: 118 },
      ],
    },
    {
      week: 15,
      theme: 'ANH EM',
      lessons: [
        { type: 'Tập đọc', title: 'Hai anh em', printedPage: 119, pdfPage: 120 },
        { type: 'Tập đọc', title: 'Bé Hoa', printedPage: 121, pdfPage: 122 },
        { type: 'Tập đọc', title: 'Bán chó', printedPage: 124, pdfPage: 125 },
      ],
    },
    {
      week: 16,
      theme: 'BẠN TRONG NHÀ',
      lessons: [
        { type: 'Tập đọc', title: 'Con chó nhà hàng xóm', printedPage: 128, pdfPage: 129 },
        { type: 'Tập đọc', title: 'Thời gian biểu', printedPage: 132, pdfPage: 133 },
        { type: 'Tập đọc', title: 'Đàn gà mới nở', printedPage: 135, pdfPage: 136 },
      ],
    },
    {
      week: 17,
      theme: 'BẠN TRONG NHÀ',
      lessons: [
        { type: 'Tập đọc', title: 'Tìm ngọc', printedPage: 138, pdfPage: 139 },
        { type: 'Tập đọc', title: 'Gà "tỉ tê" với gà', printedPage: 141, pdfPage: 142 },
        { type: 'Tập đọc', title: 'Thêm sừng cho ngựa', printedPage: 144, pdfPage: 145 },
      ],
    },
    {
      week: 18,
      theme: 'ÔN TẬP & MỤC LỤC',
      lessons: [
        { type: 'Ôn tập', title: 'Ôn tập cuối học kì I', printedPage: 147, pdfPage: 148 },
        { type: 'Mục lục', title: 'Mục lục gốc cuối sách', printedPage: 154, pdfPage: 155 },
      ],
    },
  ];

  // All 9 real Vietnamese primary school PDF textbooks located in d:\SGKTV\
  // Palette colors are sampled directly from each book's authentic NXB Giáo Dục cover
  const PROJECT_BOOKS = [
    {
      id: 'sgk::tv2-tap1',
      slug: 'tv2-tap1',
      type: 'catalog-pdf',
      featuredDemo: true,
      grade: 2,
      volume: 'Tập Một',
      title: 'Tiếng Việt 2 – Tập Một',
      badge: 'Nổi bật • Bản đẹp',
      subtitle: '161 trang • 18,4 MB • Mục lục 18 tuần & Lật trang 3D',
      fileName: 'Tiếng việt 2 tập 1 (bản đẹp).pdf',
      pdfUrl: './pdfs/tv2-tap1.pdf',
      thumbnailUrl: './assets/covers/tv2-tap1.jpg',
      pageCount: 161,
      aspectRatio: 0.7727,
      coverAccent: '#f5d53a',
      titleInk: '#9c1c57',
      gradeLabel: 'Lớp 2',
      toc: TV2_TAP1_TOC,
      quickJumps: [
        { label: 'Chủ điểm: Em là học sinh', pdfPage: 4 },
        { label: 'Tuần 1: Có công mài sắt...', pdfPage: 5 },
        { label: 'Tuần 2: Phần thưởng', pdfPage: 14 },
        { label: 'Tuần 7: Cô giáo lớp em', pdfPage: 61 },
        { label: 'Tuần 12: Sự tích cây vú sữa', pdfPage: 97 },
      ],
    },
    {
      id: 'sgk::tv1-tap1',
      slug: 'tv1-tap1',
      type: 'catalog-pdf',
      grade: 1,
      volume: 'Tập Một',
      title: 'Tiếng Việt 1 – Tập Một',
      badge: 'Lớp 1 • Học vần',
      subtitle: '173 trang • 14,6 MB • NXB Giáo Dục',
      fileName: 'Tiếng việt 1 tập 1.pdf',
      pdfUrl: './pdfs/tv1-tap1.pdf',
      thumbnailUrl: './assets/covers/tv1-tap1.jpg',
      pageCount: 173,
      aspectRatio: 0.7727,
      coverAccent: '#f5b665',
      titleInk: '#c41d58',
      gradeLabel: 'Lớp 1',
    },
    {
      id: 'sgk::tv2-tap2',
      slug: 'tv2-tap2',
      type: 'catalog-pdf',
      grade: 2,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 2 – Tập Hai',
      badge: 'Lớp 2 • Bản đẹp',
      subtitle: '153 trang • 19,9 MB • NXB Giáo Dục',
      fileName: 'Tiếng việt 2 tập 2 (bản đẹp).pdf',
      pdfUrl: './pdfs/tv2-tap2.pdf',
      thumbnailUrl: './assets/covers/tv2-tap2.jpg',
      pageCount: 153,
      aspectRatio: 0.7727,
      coverAccent: '#429cd9',
      titleInk: '#1b649c',
      gradeLabel: 'Lớp 2',
    },
    {
      id: 'sgk::tv3-tap1',
      slug: 'tv3-tap1',
      type: 'catalog-pdf',
      grade: 3,
      volume: 'Tập Một (SGV)',
      title: 'Tiếng Việt 3 – Tập Một (SGV)',
      badge: 'Lớp 3 • Sách Giáo Viên',
      subtitle: '157 trang • 19,2 MB • NXB Giáo Dục',
      fileName: 'tieng viet 3 1.pdf',
      pdfUrl: './pdfs/tv3-tap1.pdf',
      thumbnailUrl: './assets/covers/tv3-tap1.jpg',
      pageCount: 157,
      aspectRatio: 0.7727,
      coverAccent: '#97cf8f',
      titleInk: '#187741',
      gradeLabel: 'Lớp 3',
    },
    {
      id: 'sgk::tv3-tap2',
      slug: 'tv3-tap2',
      type: 'catalog-pdf',
      grade: 3,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 3 – Tập Hai',
      badge: 'Lớp 3',
      subtitle: '150 trang • 19,2 MB • NXB Giáo Dục',
      fileName: 'tieng viet 3 2.pdf',
      pdfUrl: './pdfs/tv3-tap2.pdf',
      thumbnailUrl: './assets/covers/tv3-tap2.jpg',
      pageCount: 150,
      aspectRatio: 0.7727,
      coverAccent: '#f4c79e',
      titleInk: '#187741',
      gradeLabel: 'Lớp 3',
    },
    {
      id: 'sgk::tv4-tap1',
      slug: 'tv4-tap1',
      type: 'catalog-pdf',
      grade: 4,
      volume: 'Tập Một',
      title: 'Tiếng Việt 4 – Tập Một',
      badge: 'Lớp 4',
      subtitle: '182 trang • 24,6 MB • NXB Giáo Dục',
      fileName: 'Tieng viet 4 tap  1.pdf',
      pdfUrl: './pdfs/tv4-tap1.pdf',
      thumbnailUrl: './assets/covers/tv4-tap1.jpg',
      pageCount: 182,
      aspectRatio: 0.7727,
      coverAccent: '#f8da68',
      titleInk: '#9f2390',
      gradeLabel: 'Lớp 4',
    },
    {
      id: 'sgk::tv4-tap2',
      slug: 'tv4-tap2',
      type: 'catalog-pdf',
      grade: 4,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 4 – Tập Hai',
      badge: 'Lớp 4',
      subtitle: '174 trang • 23,1 MB • NXB Giáo Dục',
      fileName: 'Tieng viet 4 tap 2.pdf',
      pdfUrl: './pdfs/tv4-tap2.pdf',
      thumbnailUrl: './assets/covers/tv4-tap2.jpg',
      pageCount: 174,
      aspectRatio: 0.7727,
      coverAccent: '#f0989f',
      titleInk: '#b91b69',
      gradeLabel: 'Lớp 4',
    },
    {
      id: 'sgk::tv5-tap1',
      slug: 'tv5-tap1',
      type: 'catalog-pdf',
      grade: 5,
      volume: 'Tập Một',
      title: 'Tiếng Việt 5 – Tập Một',
      badge: 'Lớp 5',
      subtitle: '182 trang • 25,9 MB • NXB Giáo Dục',
      fileName: 'Tieng viet 5 tap 1.pdf',
      pdfUrl: './pdfs/tv5-tap1.pdf',
      thumbnailUrl: './assets/covers/tv5-tap1.jpg',
      pageCount: 182,
      aspectRatio: 0.7727,
      coverAccent: '#b484c4',
      titleInk: '#35549e',
      gradeLabel: 'Lớp 5',
    },
    {
      id: 'sgk::tv5-tap2',
      slug: 'tv5-tap2',
      type: 'catalog-pdf',
      grade: 5,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 5 – Tập Hai',
      badge: 'Lớp 5',
      subtitle: '174 trang • 26,0 MB • NXB Giáo Dục',
      fileName: 'Tieng viet 5 tap  2.pdf',
      pdfUrl: './pdfs/tv5-tap2.pdf',
      thumbnailUrl: './assets/covers/tv5-tap2.jpg',
      pageCount: 174,
      aspectRatio: 0.7727,
      coverAccent: '#8cc2ea',
      titleInk: '#1c6d99',
      gradeLabel: 'Lớp 5',
    },
  ];

  // Lookup current week/theme badge for any 0-based page of a book with TOC
  function findLessonMetaForPage(book, zeroBasedPageIndex) {
    if (!book || !Array.isArray(book.toc)) return null;
    const pdfPage1 = zeroBasedPageIndex + 1;
    let bestWeek = null;
    let bestLesson = null;
    for (const wk of book.toc) {
      for (const ls of wk.lessons) {
        if (ls.pdfPage <= pdfPage1) {
          bestWeek = wk;
          bestLesson = ls;
        }
      }
    }
    if (!bestWeek) return null;
    return {
      week: bestWeek.week,
      theme: bestWeek.theme,
      lessonTitle: bestLesson ? bestLesson.title : '',
      lessonType: bestLesson ? bestLesson.type : '',
    };
  }

  BanHoc.LibraryCatalog = {
    books: PROJECT_BOOKS,
    featuredBook: PROJECT_BOOKS[0],
    findLessonMetaForPage,
  };
})(window);

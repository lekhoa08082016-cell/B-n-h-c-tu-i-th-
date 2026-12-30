(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  // Dựng danh sách mục lục chuẩn từ dữ liệu rút gọn [tuần, chủ điểm, [[phân môn, tên bài, trang in], ...]]
  // Toàn bộ 9 cuốn SGK đều có trang bìa là trang PDF 1 nên pdfPage (đánh số từ 1) = printedPage + 1.
  function buildToc(weeks, offset = 1) {
    return weeks.map(([week, theme, rows]) => ({
      week,
      theme,
      lessons: rows.map(([type, title, printedPage, extra]) => ({
        type,
        title,
        printedPage,
        pdfPage: printedPage + offset,
        ...(extra || null),
      })),
    }));
  }

  // 1. Tiếng Việt 1 – Tập Một (173 trang • 17 tuần • 83 bài học vần, đối chiếu trực tiếp mục lục trang 170–171)
  const TV1_TAP1_TOC = buildToc([
    [1, 'Làm quen & Dấu thanh', [
      ['Giới thiệu', 'Kí hiệu dùng trong sách', 2],
      ['Giới thiệu', 'Bảng chữ cái', 3],
      ['Bài 1', 'e', 4],
      ['Bài 2', 'b', 6],
      ['Bài 3', 'Dấu sắc (be, bé)', 8],
      ['Bài 4', 'Dấu hỏi, dấu nặng (bẻ, bẹ)', 10],
      ['Bài 5', 'Dấu huyền, dấu ngã (bè, bẽ)', 12],
      ['Bài 6', 'be, bè, bé, bẻ, bẽ, bẹ', 14],
    ]],
    [2, 'Học âm • Nhóm 1', [
      ['Bài 7', 'ê, v (bê, ve)', 16],
      ['Bài 8', 'l, h (lê, hè)', 18],
      ['Bài 9', 'o, c (bò, cỏ)', 20],
      ['Bài 10', 'ô, ơ (cô, cờ)', 22],
      ['Bài 11', 'Ôn tập', 24],
    ]],
    [3, 'Học âm • Nhóm 2', [
      ['Bài 12', 'i, a (bi, cá)', 26],
      ['Bài 13', 'n, m (nơ, me)', 28],
      ['Bài 14', 'd, đ (dê, đò)', 30],
      ['Bài 15', 't, th (tổ, thỏ)', 32],
      ['Bài 16', 'Ôn tập', 34],
    ]],
    [4, 'Học âm • Nhóm 3', [
      ['Bài 17', 'u, ư (nụ, thư)', 36],
      ['Bài 18', 'x, ch (xe, chó)', 38],
      ['Bài 19', 's, r (sẻ, rễ)', 40],
      ['Bài 20', 'k, kh (kẻ, khế)', 42],
      ['Bài 21', 'Ôn tập', 44],
    ]],
    [5, 'Học âm ghép', [
      ['Bài 22', 'p - ph, nh (phố, nhà)', 46],
      ['Bài 23', 'g, gh (gà, ghế)', 48],
      ['Bài 24', 'q - qu, gi (quê, già)', 50],
      ['Bài 25', 'ng, ngh (ngừ, nghệ)', 52],
      ['Bài 26', 'y, tr (y, tre)', 54],
      ['Bài 27', 'Ôn tập', 56],
    ]],
    [6, 'Chữ hoa & Vần mở', [
      ['Bài 28', 'Chữ thường - Chữ hoa', 58],
      ['Bài 29', 'ia (tía)', 60],
      ['Bài 30', 'ua, ưa (cua, ngựa)', 62],
      ['Bài 31', 'Ôn tập', 64],
    ]],
    [7, 'Vần kết thúc bằng i, y', [
      ['Bài 32', 'oi, ai (ngói, gái)', 66],
      ['Bài 33', 'ôi, ơi (ổi, bơi)', 68],
      ['Bài 34', 'ui, ưi (núi, gửi)', 70],
      ['Bài 35', 'uôi, ươi (chuối, bưởi)', 72],
      ['Bài 36', 'ay, â - ây (bay, dây)', 74],
      ['Bài 37', 'Ôn tập', 76],
    ]],
    [8, 'Vần kết thúc bằng o, u', [
      ['Bài 38', 'eo, ao (mèo, sao)', 78],
      ['Bài 39', 'au, âu (cau, cầu)', 80],
      ['Bài 40', 'iu, êu (rìu, phễu)', 82],
      ['Bài 41', 'iêu, yêu (diều, yêu)', 84],
      ['Bài 42', 'ưu, ươu (lựu, hươu)', 86],
      ['Bài 43', 'Ôn tập', 88],
    ]],
    [9, 'Vần kết thúc bằng n', [
      ['Bài 44', 'on, an (con, sàn)', 90],
      ['Bài 45', 'ân, ă - ăn (cân, trăn)', 92],
      ['Bài 46', 'ôn, ơn (chồn, sơn)', 94],
      ['Bài 47', 'en, ên (sen, nhện)', 96],
    ]],
    [10, 'Vần kết thúc bằng n', [
      ['Bài 48', 'in, un (pin, giun)', 98],
      ['Bài 49', 'iên, yên (điện, yến)', 100],
      ['Bài 50', 'uôn, ươn (chuồn, vươn)', 102],
      ['Bài 51', 'Ôn tập', 104],
    ]],
    [11, 'Vần kết thúc bằng ng, nh', [
      ['Bài 52', 'ong, ông (võng, sông)', 106],
      ['Bài 53', 'ăng, âng (măng, tầng)', 108],
      ['Bài 54', 'ung, ưng (súng, sừng)', 110],
      ['Bài 55', 'eng, iêng (xẻng, chiêng)', 112],
    ]],
    [12, 'Vần kết thúc bằng ng, nh', [
      ['Bài 56', 'uông, ương (chuông, đường)', 114],
      ['Bài 57', 'ang, anh (bàng, chanh)', 116],
      ['Bài 58', 'inh, ênh (tính, kênh)', 118],
      ['Bài 59', 'Ôn tập', 120],
    ]],
    [13, 'Vần kết thúc bằng m', [
      ['Bài 60', 'om, am (xóm, tràm)', 122],
      ['Bài 61', 'ăm, âm (tằm, nấm)', 124],
      ['Bài 62', 'ôm, ơm (tôm, rơm)', 126],
      ['Bài 63', 'em, êm (tem, đêm)', 128],
    ]],
    [14, 'Vần kết thúc bằng m', [
      ['Bài 64', 'im, um (chim, trùm)', 130],
      ['Bài 65', 'iêm, yêm (xiêm, yếm)', 132],
      ['Bài 66', 'uôm, ươm (buồm, bướm)', 134],
      ['Bài 67', 'Ôn tập', 136],
    ]],
    [15, 'Vần kết thúc bằng t', [
      ['Bài 68', 'ot, at (hót, hát)', 138],
      ['Bài 69', 'ăt, ât (mặt, vật)', 140],
      ['Bài 70', 'ôt, ơt (cột, vợt)', 142],
      ['Bài 71', 'et, êt (tét, dệt)', 144],
    ]],
    [16, 'Vần kết thúc bằng t', [
      ['Bài 72', 'ut, ưt (bút, mứt)', 146],
      ['Bài 73', 'it, iêt (mít, viết)', 148],
      ['Bài 74', 'uôt, ươt (chuột, lướt)', 150],
      ['Bài 75', 'Ôn tập', 152],
    ]],
    [17, 'Vần kết thúc bằng c, ch & Mục lục', [
      ['Bài 76', 'oc, ac (sóc, bác)', 154],
      ['Bài 77', 'ăc, âc (mắc, gấc)', 156],
      ['Bài 78', 'uc, ưc (trục, lực)', 158],
      ['Bài 79', 'ôc, uôc (mộc, đuốc)', 160],
      ['Bài 80', 'iêc, ươc (xiếc, rước)', 162],
      ['Bài 81', 'ach (sách)', 164],
      ['Bài 82', 'ich, êch (lịch, ếch)', 166],
      ['Bài 83', 'Ôn tập', 168],
      ['Mục lục', 'Mục lục gốc cuối sách', 170],
    ]],
  ]);

  // 2. Tiếng Việt 2 – Tập Một (161 trang • 18 tuần • 8 chủ điểm)
  const TV2_TAP1_TOC = buildToc([
    [1, 'Em là học sinh', [
      ['Tập đọc', 'Có công mài sắt, có ngày nên kim', 4, { hasAudioText: true }],
      ['Kể chuyện', 'Có công mài sắt, có ngày nên kim', 5, { hasAudioText: true }],
      ['Chính tả', 'Tập chép: Có công mài sắt, có ngày nên kim', 6, { hasAudioText: true }],
      ['Tập đọc', 'Tự thuật (Bùi Thanh Hà)', 7, { hasAudioText: true }],
      ['Tập viết', 'Chữ hoa A • Anh em thuận hoà', 9, { hasAudioText: true }],
      ['Tập đọc', 'Ngày hôm qua đâu rồi?', 10],
    ]],
    [2, 'Em là học sinh', [
      ['Tập đọc', 'Phần thưởng', 13, { hasAudioText: true }],
      ['Kể chuyện', 'Phần thưởng (tiếp)', 14, { hasAudioText: true }],
      ['Tập đọc', 'Làm việc thật là vui', 16],
      ['Tập đọc', 'Mít làm thơ', 18],
    ]],
    [3, 'Bạn bè', [
      ['Tập đọc', 'Bạn của Nai Nhỏ', 22],
      ['Tập đọc', 'Danh sách học sinh tổ 1, lớp 2A', 25],
      ['Tập đọc', 'Gọi bạn', 28],
    ]],
    [4, 'Bạn bè', [
      ['Tập đọc', 'Bím tóc đuôi sam', 31],
      ['Tập đọc', 'Trên chiếc bè', 34],
      ['Tập đọc', 'Mít làm thơ (Tiếp theo)', 36],
    ]],
    [5, 'Trường học', [
      ['Tập đọc', 'Chiếc bút mực', 40],
      ['Tập đọc', 'Mục lục sách', 43],
      ['Tập đọc', 'Cái trống trường em', 45],
    ]],
    [6, 'Trường học', [
      ['Tập đọc', 'Mẩu giấy vụn', 48],
      ['Tập đọc', 'Ngôi trường mới', 50],
      ['Tập đọc', 'Mua kính', 53],
    ]],
    [7, 'Thầy cô', [
      ['Tập đọc', 'Người thầy cũ', 56],
      ['Tập đọc', 'Thời khoá biểu', 58],
      ['Tập đọc', 'Cô giáo lớp em (Nguyễn Xuân Sanh)', 60, { hasAudioText: true }],
    ]],
    [8, 'Thầy cô', [
      ['Tập đọc', 'Người mẹ hiền', 63],
      ['Tập đọc', 'Bàn tay dịu dàng', 66],
      ['Tập đọc', 'Đổi giày', 68],
    ]],
    [9, 'Ôn tập giữa học kì I', [
      ['Ôn tập', 'Ôn tập giữa học kì I', 70],
    ]],
    [10, 'Ông bà', [
      ['Tập đọc', 'Sáng kiến của bé Hà', 78],
      ['Tập đọc', 'Bưu thiếp', 80],
      ['Tập đọc', 'Thương ông', 83],
    ]],
    [11, 'Ông bà', [
      ['Tập đọc', 'Bà cháu', 86],
      ['Tập đọc', 'Cây xoài của ông em', 89],
      ['Tập đọc', 'Đi chợ', 92],
    ]],
    [12, 'Cha mẹ', [
      ['Tập đọc', 'Sự tích cây vú sữa (Theo Ngọc Châu)', 96, { hasAudioText: true }],
      ['Tập đọc', 'Điện thoại', 98],
      ['Tập đọc', 'Mẹ', 101],
    ]],
    [13, 'Cha mẹ', [
      ['Tập đọc', 'Bông hoa Niềm Vui', 104],
      ['Tập đọc', 'Quà của bố', 106],
      ['Tập đọc', 'Há miệng chờ sung', 109],
    ]],
    [14, 'Anh em', [
      ['Tập đọc', 'Câu chuyện bó đũa', 112],
      ['Tập đọc', 'Nhắn tin', 115],
      ['Tập đọc', 'Tiếng võng kêu', 117],
    ]],
    [15, 'Anh em', [
      ['Tập đọc', 'Hai anh em', 119],
      ['Tập đọc', 'Bé Hoa', 121],
      ['Tập đọc', 'Bán chó', 124],
    ]],
    [16, 'Bạn trong nhà', [
      ['Tập đọc', 'Con chó nhà hàng xóm', 128],
      ['Tập đọc', 'Thời gian biểu', 132],
      ['Tập đọc', 'Đàn gà mới nở', 135],
    ]],
    [17, 'Bạn trong nhà', [
      ['Tập đọc', 'Tìm ngọc', 138],
      ['Tập đọc', 'Gà "tỉ tê" với gà', 141],
      ['Tập đọc', 'Thêm sừng cho ngựa', 144],
    ]],
    [18, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì I', 147],
      ['Mục lục', 'Mục lục gốc cuối sách', 154],
    ]],
  ]);

  // 3. Tiếng Việt 2 – Tập Hai (153 trang • 17 tuần: Tuần 19–35, đối chiếu mục lục trang 146–151)
  const TV2_TAP2_TOC = buildToc([
    [19, 'Bốn mùa', [
      ['Tập đọc', 'Chuyện bốn mùa', 4],
      ['Tập đọc', 'Lá thư nhầm địa chỉ', 7],
      ['Tập đọc', 'Thư Trung thu', 9],
    ]],
    [20, 'Bốn mùa', [
      ['Tập đọc', 'Ông Mạnh thắng Thần Gió', 13],
      ['Tập đọc', 'Mùa xuân đến', 17],
      ['Tập đọc', 'Mùa nước nổi', 19],
    ]],
    [21, 'Chim chóc', [
      ['Tập đọc', 'Chim sơn ca và bông cúc trắng', 23],
      ['Tập đọc', 'Thông báo của thư viện vườn chim', 26],
      ['Tập đọc', 'Vè chim', 28],
    ]],
    [22, 'Chim chóc', [
      ['Tập đọc', 'Một trí khôn hơn trăm trí khôn', 31],
      ['Tập đọc', 'Chim rừng Tây Nguyên', 34],
      ['Tập đọc', 'Cò và Cuốc', 37],
    ]],
    [23, 'Muông thú', [
      ['Tập đọc', 'Bác sĩ Sói', 41],
      ['Tập đọc', 'Nội quy Đảo Khỉ', 43],
      ['Tập đọc', 'Sư Tử xuất quân', 46],
    ]],
    [24, 'Muông thú', [
      ['Tập đọc', 'Quả tim khỉ', 50],
      ['Tập đọc', 'Gấu trắng là chúa tò mò', 53],
      ['Tập đọc', 'Voi nhà', 56],
    ]],
    [25, 'Sông biển', [
      ['Tập đọc', 'Sơn Tinh, Thuỷ Tinh', 60],
      ['Tập đọc', 'Dự báo thời tiết', 63],
      ['Tập đọc', 'Bé nhìn biển', 65],
    ]],
    [26, 'Sông biển', [
      ['Tập đọc', 'Tôm Càng và Cá Con', 68],
      ['Tập đọc', 'Sông Hương', 72],
      ['Tập đọc', 'Cá sấu sợ cá mập', 74],
    ]],
    [27, 'Ôn tập giữa học kì II', [
      ['Ôn tập', 'Ôn tập giữa học kì II', 77],
    ]],
    [28, 'Cây cối', [
      ['Tập đọc', 'Kho báu', 83],
      ['Tập đọc', 'Bạn có biết?', 85],
      ['Tập đọc', 'Cây dừa', 88],
    ]],
    [29, 'Cây cối', [
      ['Tập đọc', 'Những quả đào', 91],
      ['Tập đọc', 'Cây đa quê hương', 93],
      ['Tập đọc', 'Cậu bé và cây si già', 96],
    ]],
    [30, 'Bác Hồ', [
      ['Tập đọc', 'Ai ngoan sẽ được thưởng', 100],
      ['Tập đọc', 'Xem truyền hình', 103],
      ['Tập đọc', 'Cháu nhớ Bác Hồ', 105],
    ]],
    [31, 'Bác Hồ', [
      ['Tập đọc', 'Chiếc rễ đa tròn', 107],
      ['Tập đọc', 'Cây và hoa bên lăng Bác', 111],
      ['Tập đọc', 'Bảo vệ như thế là rất tốt', 113],
    ]],
    [32, 'Nhân dân', [
      ['Tập đọc', 'Chuyện quả bầu', 116],
      ['Tập đọc', 'Quyển sổ liên lạc', 119],
      ['Tập đọc', 'Tiếng chổi tre', 121],
    ]],
    [33, 'Nhân dân', [
      ['Tập đọc', 'Bóp nát quả cam', 124],
      ['Tập đọc', 'Lá cờ', 128],
      ['Tập đọc', 'Lượm', 130],
    ]],
    [34, 'Nhân dân', [
      ['Tập đọc', 'Người làm đồ chơi', 133],
      ['Tập đọc', 'Đàn bê của anh Hồ Giáo', 136],
      ['Tập đọc', 'Cháy nhà hàng xóm', 139],
    ]],
    [35, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì II', 141],
      ['Mục lục', 'Mục lục gốc cuối sách', 146],
    ]],
  ]);

  // 4. Tiếng Việt 3 – Tập Một (157 trang • 18 tuần: Tuần 1–18, đối chiếu mục lục trang 152–156 & trang bài học 127–151)
  const TV3_TAP1_TOC = buildToc([
    [1, 'Măng non', [
      ['Tập đọc', 'Cậu bé thông minh', 4],
      ['Tập đọc', 'Hai bàn tay em', 7],
      ['Tập đọc', 'Đơn xin vào Đội', 9],
    ]],
    [2, 'Măng non', [
      ['Tập đọc', 'Ai có lỗi?', 12],
      ['Tập đọc', 'Khi mẹ vắng nhà', 15],
      ['Tập đọc', 'Cô giáo tí hon', 17],
    ]],
    [3, 'Mái ấm', [
      ['Tập đọc', 'Chiếc áo len', 20],
      ['Tập đọc', 'Quạt cho bà ngủ', 23],
      ['Tập đọc', 'Chú sẻ và bông hoa bằng lăng', 26],
    ]],
    [4, 'Mái ấm', [
      ['Tập đọc', 'Người mẹ', 29],
      ['Tập đọc', 'Mẹ vắng nhà ngày bão', 32],
      ['Tập đọc', 'Ông ngoại', 34],
    ]],
    [5, 'Tới trường', [
      ['Tập đọc', 'Người lính dũng cảm', 38],
      ['Tập đọc', 'Mùa thu của em', 42],
      ['Tập đọc', 'Cuộc họp của chữ viết', 44],
    ]],
    [6, 'Tới trường', [
      ['Tập đọc', 'Bài tập làm văn', 46],
      ['Tập đọc', 'Ngày khai trường', 49],
      ['Tập đọc', 'Nhớ lại buổi đầu đi học', 51],
    ]],
    [7, 'Cộng đồng', [
      ['Tập đọc', 'Trận bóng dưới lòng đường', 54],
      ['Tập đọc', 'Lừa và ngựa', 57],
      ['Tập đọc', 'Bận', 59],
    ]],
    [8, 'Cộng đồng', [
      ['Tập đọc', 'Các em nhỏ và cụ già', 62],
      ['Tập đọc', 'Tiếng ru', 64],
      ['Tập đọc', 'Những chiếc chuông reo', 67],
    ]],
    [9, 'Ôn tập giữa học kì I', [
      ['Ôn tập', 'Ôn tập giữa học kì I', 69],
    ]],
    [10, 'Quê hương', [
      ['Tập đọc', 'Giọng quê hương', 76],
      ['Tập đọc', 'Quê hương', 79],
      ['Tập đọc', 'Thư gửi bà', 81],
    ]],
    [11, 'Quê hương', [
      ['Tập đọc', 'Đất quý, đất yêu', 84],
      ['Tập đọc', 'Vẽ quê hương', 88],
      ['Tập đọc', 'Chõ bánh khúc của dì tôi', 91],
    ]],
    [12, 'Bắc – Trung – Nam', [
      ['Tập đọc', 'Nắng phương Nam', 94],
      ['Tập đọc', 'Cảnh đẹp non sông', 97],
      ['Tập đọc', 'Luôn nghĩ đến miền Nam', 100],
    ]],
    [13, 'Bắc – Trung – Nam', [
      ['Tập đọc', 'Người con của Tây Nguyên', 103],
      ['Tập đọc', 'Vàm Cỏ Đông', 106],
      ['Tập đọc', 'Cửa Tùng', 109],
    ]],
    [14, 'Anh em một nhà', [
      ['Tập đọc', 'Người liên lạc nhỏ', 112],
      ['Tập đọc', 'Nhớ Việt Bắc', 115],
      ['Tập đọc', 'Một trường tiểu học vùng cao', 118],
    ]],
    [15, 'Anh em một nhà', [
      ['Tập đọc', 'Hũ bạc của người cha', 121],
      ['Tập đọc', 'Nhà bố ở', 124],
      ['Tập đọc', 'Nhà rông ở Tây Nguyên', 127],
    ]],
    [16, 'Thành thị và nông thôn', [
      ['Tập đọc', 'Đôi bạn', 130],
      ['Tập đọc', 'Về quê ngoại', 133],
      ['Tập đọc', 'Ba điều ước', 136],
    ]],
    [17, 'Thành thị và nông thôn', [
      ['Tập đọc', 'Mồ Côi xử kiện', 139],
      ['Tập đọc', 'Anh Đom Đóm', 143],
      ['Tập đọc', 'Âm thanh thành phố', 146],
    ]],
    [18, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì I', 148],
      ['Mục lục', 'Mục lục gốc cuối sách', 152],
    ]],
  ]);

  // 5. Tiếng Việt 3 – Tập Hai (150 trang • 17 tuần: Tuần 19–35, đối chiếu mục lục trang 144–149)
  const TV3_TAP2_TOC = buildToc([
    [19, 'Bảo vệ Tổ quốc', [
      ['Tập đọc', 'Hai Bà Trưng', 4],
      ['Tập đọc', 'Bộ đội về làng', 7],
      ['Tập đọc', 'Báo cáo kết quả tháng thi đua "Noi gương chú bộ đội"', 10],
    ]],
    [20, 'Bảo vệ Tổ quốc', [
      ['Tập đọc', 'Ở lại với chiến khu', 13],
      ['Tập đọc', 'Chú ở bên Bác Hồ', 16],
      ['Tập đọc', 'Trên đường mòn Hồ Chí Minh', 18],
    ]],
    [21, 'Sáng tạo', [
      ['Tập đọc', 'Ông tổ nghề thêu', 22],
      ['Tập đọc', 'Bàn tay cô giáo', 25],
      ['Tập đọc', 'Người trí thức yêu nước', 28],
    ]],
    [22, 'Sáng tạo', [
      ['Tập đọc', 'Nhà bác học và bà cụ', 31],
      ['Tập đọc', 'Cái cầu', 34],
      ['Tập đọc', 'Chiếc máy bơm', 36],
    ]],
    [23, 'Nghệ thuật', [
      ['Tập đọc', 'Nhà ảo thuật', 40],
      ['Tập đọc', 'Em vẽ Bác Hồ', 43],
      ['Tập đọc', 'Chương trình xiếc đặc sắc', 46],
    ]],
    [24, 'Nghệ thuật', [
      ['Tập đọc', 'Đối đáp với vua', 49],
      ['Tập đọc', 'Mặt trời mọc ở đằng... tây!', 52],
      ['Tập đọc', 'Tiếng đàn', 54],
    ]],
    [25, 'Lễ hội', [
      ['Tập đọc', 'Hội vật', 58],
      ['Tập đọc', 'Hội đua voi ở Tây Nguyên', 60],
      ['Tập đọc', 'Ngày hội rừng xanh', 62],
    ]],
    [26, 'Lễ hội', [
      ['Tập đọc', 'Sự tích lễ hội Chử Đồng Tử', 65],
      ['Tập đọc', 'Đi hội chùa Hương', 68],
      ['Tập đọc', 'Rước đèn ông sao', 71],
    ]],
    [27, 'Ôn tập giữa học kì II', [
      ['Ôn tập', 'Ôn tập giữa học kì II', 73],
    ]],
    [28, 'Thể thao', [
      ['Tập đọc', 'Cuộc chạy đua trong rừng', 80],
      ['Tập đọc', 'Cùng vui chơi', 83],
      ['Tập đọc', 'Bản tin', 86],
    ]],
    [29, 'Thể thao', [
      ['Tập đọc', 'Buổi học thể dục', 89],
      ['Tập đọc', 'Bé thành phi công', 91],
      ['Tập đọc', 'Lời kêu gọi toàn dân tập thể dục', 94],
    ]],
    [30, 'Ngôi nhà chung', [
      ['Tập đọc', 'Gặp gỡ ở Lúc-xăm-bua', 98],
      ['Tập đọc', 'Một mái nhà chung', 100],
      ['Tập đọc', 'Ngọn lửa Ô-lim-pích', 103],
    ]],
    [31, 'Ngôi nhà chung', [
      ['Tập đọc', 'Bác sĩ Y-éc-xanh', 106],
      ['Tập đọc', 'Bài hát trồng cây', 109],
      ['Tập đọc', 'Con cò', 111],
    ]],
    [32, 'Ngôi nhà chung', [
      ['Tập đọc', 'Người đi săn và con vượn', 113],
      ['Tập đọc', 'Mè hoa lượn sóng', 116],
      ['Tập đọc', 'Cuốn sổ tay', 118],
    ]],
    [33, 'Bầu trời và mặt đất', [
      ['Tập đọc', 'Cóc kiện Trời', 122],
      ['Tập đọc', 'Mặt trời xanh của tôi', 125],
      ['Tập đọc', 'Quà của đồng nội', 127],
    ]],
    [34, 'Bầu trời và mặt đất', [
      ['Tập đọc', 'Sự tích chú Cuội cung trăng', 131],
      ['Tập đọc', 'Mưa', 134],
      ['Tập đọc', 'Trên con tàu vũ trụ', 136],
    ]],
    [35, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì II', 140],
      ['Mục lục', 'Mục lục gốc cuối sách', 144],
    ]],
  ]);

  // 6. Tiếng Việt 4 – Tập Một (182 trang • 18 tuần: Tuần 1–18, đối chiếu mục lục trang 178–181)
  const TV4_TAP1_TOC = buildToc([
    [1, 'Thương người như thể thương thân', [
      ['Tập đọc', 'Dế Mèn bênh vực kẻ yếu', 4],
      ['Kể chuyện', 'Sự tích hồ Ba Bể', 8],
      ['Tập đọc', 'Mẹ ốm', 9],
    ]],
    [2, 'Thương người như thể thương thân', [
      ['Tập đọc', 'Dế Mèn bênh vực kẻ yếu (tiếp theo)', 15],
      ['Tập đọc', 'Truyện cổ nước mình', 19],
    ]],
    [3, 'Thương người như thể thương thân', [
      ['Tập đọc', 'Thư thăm bạn', 25],
      ['Tập đọc', 'Người ăn xin', 30],
    ]],
    [4, 'Măng mọc thẳng', [
      ['Tập đọc', 'Một người chính trực', 36],
      ['Kể chuyện', 'Một nhà thơ chân chính', 40],
      ['Tập đọc', 'Tre Việt Nam', 41],
    ]],
    [5, 'Măng mọc thẳng', [
      ['Tập đọc', 'Những hạt thóc giống', 46],
      ['Tập đọc', 'Gà Trống và Cáo', 50],
    ]],
    [6, 'Măng mọc thẳng', [
      ['Tập đọc', 'Nỗi dằn vặt của An-đrây-ca', 55],
      ['Tập đọc', 'Chị em tôi', 59],
    ]],
    [7, 'Trên đôi cánh ước mơ', [
      ['Tập đọc', 'Trung thu độc lập', 66],
      ['Kể chuyện', 'Lời ước dưới trăng', 69],
      ['Tập đọc', 'Ở Vương quốc Tương Lai', 70],
    ]],
    [8, 'Trên đôi cánh ước mơ', [
      ['Tập đọc', 'Nếu chúng mình có phép lạ', 76],
      ['Tập đọc', 'Đôi giày ba ta màu xanh', 81],
    ]],
    [9, 'Trên đôi cánh ước mơ', [
      ['Tập đọc', 'Thưa chuyện với mẹ', 85],
      ['Tập đọc', 'Điều ước của vua Mi-đát', 90],
    ]],
    [10, 'Ôn tập giữa học kì I', [
      ['Ôn tập', 'Ôn tập giữa học kì I', 96],
    ]],
    [11, 'Có chí thì nên', [
      ['Tập đọc', 'Ông Trạng thả diều', 104],
      ['Kể chuyện', 'Bàn chân kì diệu', 107],
      ['Tập đọc', 'Có chí thì nên', 108],
    ]],
    [12, 'Có chí thì nên', [
      ['Tập đọc', '"Vua tàu thuỷ" Bạch Thái Bưởi', 115],
      ['Tập đọc', 'Vẽ trứng', 120],
    ]],
    [13, 'Có chí thì nên', [
      ['Tập đọc', 'Người tìm đường lên các vì sao', 125],
      ['Tập đọc', 'Văn hay chữ tốt', 129],
    ]],
    [14, 'Tiếng sáo diều', [
      ['Tập đọc', 'Chú Đất Nung', 134],
      ['Kể chuyện', 'Búp bê của ai?', 138],
      ['Tập đọc', 'Chú Đất Nung (tiếp theo)', 138],
    ]],
    [15, 'Tiếng sáo diều', [
      ['Tập đọc', 'Cánh diều tuổi thơ', 146],
      ['Tập đọc', 'Tuổi Ngựa', 149],
    ]],
    [16, 'Tiếng sáo diều', [
      ['Tập đọc', 'Kéo co', 155],
      ['Tập đọc', 'Trong quán ăn "Ba cá bống"', 158],
    ]],
    [17, 'Tiếng sáo diều', [
      ['Tập đọc', 'Rất nhiều mặt trăng', 163],
      ['Kể chuyện', 'Một phát minh nho nhỏ', 167],
      ['Tập đọc', 'Rất nhiều mặt trăng (tiếp theo)', 168],
    ]],
    [18, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì I', 174],
      ['Mục lục', 'Mục lục gốc cuối sách', 178],
    ]],
  ]);

  // 7. Tiếng Việt 4 – Tập Hai (174 trang • 17 tuần: Tuần 19–35, đối chiếu mục lục trang 169–173)
  const TV4_TAP2_TOC = buildToc([
    [19, 'Người ta là hoa đất', [
      ['Tập đọc', 'Bốn anh tài', 4],
      ['Kể chuyện', 'Bác đánh cá và gã hung thần', 8],
      ['Tập đọc', 'Chuyện cổ tích về loài người', 9],
    ]],
    [20, 'Người ta là hoa đất', [
      ['Tập đọc', 'Bốn anh tài (tiếp theo)', 13],
      ['Tập đọc', 'Trống đồng Đông Sơn', 17],
    ]],
    [21, 'Người ta là hoa đất', [
      ['Tập đọc', 'Anh hùng Lao động Trần Đại Nghĩa', 21],
      ['Tập đọc', 'Bè xuôi sông La', 26],
    ]],
    [22, 'Vẻ đẹp muôn màu', [
      ['Tập đọc', 'Sầu riêng', 34],
      ['Kể chuyện', 'Con vịt xấu xí', 37],
      ['Tập đọc', 'Chợ Tết', 38],
    ]],
    [23, 'Vẻ đẹp muôn màu', [
      ['Tập đọc', 'Hoa học trò', 43],
      ['Tập đọc', 'Khúc hát ru những em bé lớn trên lưng mẹ', 48],
    ]],
    [24, 'Vẻ đẹp muôn màu', [
      ['Tập đọc', 'Vẽ về cuộc sống an toàn', 54],
      ['Tập đọc', 'Đoàn thuyền đánh cá', 59],
    ]],
    [25, 'Những người quả cảm', [
      ['Tập đọc', 'Khuất phục tên cướp biển', 66],
      ['Kể chuyện', 'Những chú bé không chết', 70],
      ['Tập đọc', 'Bài thơ về tiểu đội xe không kính', 71],
    ]],
    [26, 'Những người quả cảm', [
      ['Tập đọc', 'Thắng biển', 76],
      ['Tập đọc', 'Ga-vrốt ngoài chiến luỹ', 80],
    ]],
    [27, 'Những người quả cảm', [
      ['Tập đọc', 'Dù sao trái đất vẫn quay!', 85],
      ['Tập đọc', 'Con sẻ', 90],
    ]],
    [28, 'Ôn tập giữa học kì II', [
      ['Ôn tập', 'Ôn tập giữa học kì II', 95],
    ]],
    [29, 'Khám phá thế giới', [
      ['Tập đọc', 'Đường đi Sa Pa', 102],
      ['Kể chuyện', 'Đôi cánh của Ngựa Trắng', 106],
      ['Tập đọc', 'Trăng ơi... từ đâu đến?', 107],
    ]],
    [30, 'Khám phá thế giới', [
      ['Tập đọc', 'Hơn một nghìn ngày vòng quanh trái đất', 114],
      ['Tập đọc', 'Dòng sông mặc áo', 118],
    ]],
    [31, 'Khám phá thế giới', [
      ['Tập đọc', 'Ăng-co Vát', 123],
      ['Tập đọc', 'Con chuồn chuồn nước', 127],
    ]],
    [32, 'Tình yêu cuộc sống', [
      ['Tập đọc', 'Vương quốc vắng nụ cười', 132],
      ['Kể chuyện', 'Khát vọng sống', 136],
      ['Tập đọc', 'Ngắm trăng. Không đề', 137],
    ]],
    [33, 'Tình yêu cuộc sống', [
      ['Tập đọc', 'Vương quốc vắng nụ cười (tiếp theo)', 143],
      ['Tập đọc', 'Con chim chiền chiện', 148],
    ]],
    [34, 'Tình yêu cuộc sống', [
      ['Tập đọc', 'Tiếng cười là liều thuốc bổ', 153],
      ['Tập đọc', 'Ăn "mầm đá"', 157],
    ]],
    [35, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì II', 163],
      ['Mục lục', 'Mục lục gốc cuối sách', 169],
    ]],
  ]);

  // 8. Tiếng Việt 5 – Tập Một (182 trang • 18 tuần: Tuần 1–18, đối chiếu mục lục trang 178–181)
  const TV5_TAP1_TOC = buildToc([
    [1, 'Việt Nam – Tổ quốc em', [
      ['Tập đọc', 'Thư gửi các học sinh', 4],
      ['Kể chuyện', 'Lý Tự Trọng', 9],
      ['Tập đọc', 'Quang cảnh làng mạc ngày mùa', 10],
    ]],
    [2, 'Việt Nam – Tổ quốc em', [
      ['Tập đọc', 'Nghìn năm văn hiến', 15],
      ['Tập đọc', 'Sắc màu em yêu', 19],
    ]],
    [3, 'Việt Nam – Tổ quốc em', [
      ['Tập đọc', 'Lòng dân', 24],
      ['Tập đọc', 'Lòng dân (tiếp theo)', 29],
    ]],
    [4, 'Cánh chim hoà bình', [
      ['Tập đọc', 'Những con sếu bằng giấy', 36],
      ['Kể chuyện', 'Tiếng vĩ cầm ở Mỹ Lai', 40],
      ['Tập đọc', 'Bài ca về trái đất', 41],
    ]],
    [5, 'Cánh chim hoà bình', [
      ['Tập đọc', 'Một chuyên gia máy xúc', 45],
      ['Tập đọc', 'Ê-mi-li, con...', 49],
    ]],
    [6, 'Cánh chim hoà bình', [
      ['Tập đọc', 'Sự sụp đổ của chế độ a-pác-thai', 54],
      ['Tập đọc', 'Tác phẩm của Si-le và tên phát xít', 58],
    ]],
    [7, 'Con người với thiên nhiên', [
      ['Tập đọc', 'Những người bạn tốt', 64],
      ['Kể chuyện', 'Cây cỏ nước Nam', 68],
      ['Tập đọc', 'Tiếng đàn ba-la-lai-ca trên sông Đà', 69],
    ]],
    [8, 'Con người với thiên nhiên', [
      ['Tập đọc', 'Kì diệu rừng xanh', 75],
      ['Tập đọc', 'Trước cổng trời', 80],
    ]],
    [9, 'Con người với thiên nhiên', [
      ['Tập đọc', 'Cái gì quý nhất?', 85],
      ['Tập đọc', 'Đất Cà Mau', 89],
    ]],
    [10, 'Ôn tập giữa học kì I', [
      ['Ôn tập', 'Ôn tập giữa học kì I', 95],
    ]],
    [11, 'Giữ lấy màu xanh', [
      ['Tập đọc', 'Chuyện một khu vườn nhỏ', 102],
      ['Kể chuyện', 'Người đi săn và con nai', 107],
      ['Tập đọc', 'Tiếng vọng', 108],
    ]],
    [12, 'Giữ lấy màu xanh', [
      ['Tập đọc', 'Mùa thảo quả', 113],
      ['Tập đọc', 'Hành trình của bầy ong', 117],
    ]],
    [13, 'Giữ lấy màu xanh', [
      ['Tập đọc', 'Người gác rừng tí hon', 124],
      ['Tập đọc', 'Trồng rừng ngập mặn', 128],
    ]],
    [14, 'Vì hạnh phúc con người', [
      ['Tập đọc', 'Chuỗi ngọc lam', 134],
      ['Kể chuyện', 'Pa-xtơ và em bé', 138],
      ['Tập đọc', 'Hạt gạo làng ta', 139],
    ]],
    [15, 'Vì hạnh phúc con người', [
      ['Tập đọc', 'Buôn Chư Lênh đón cô giáo', 144],
      ['Tập đọc', 'Về ngôi nhà đang xây', 148],
    ]],
    [16, 'Vì hạnh phúc con người', [
      ['Tập đọc', 'Thầy thuốc như mẹ hiền', 153],
      ['Tập đọc', 'Thầy cúng đi bệnh viện', 158],
    ]],
    [17, 'Vì hạnh phúc con người', [
      ['Tập đọc', 'Ngu Công xã Trịnh Tường', 164],
      ['Tập đọc', 'Ca dao về lao động sản xuất', 168],
    ]],
    [18, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì I', 173],
      ['Mục lục', 'Mục lục gốc cuối sách', 178],
    ]],
  ]);

  // 9. Tiếng Việt 5 – Tập Hai (174 trang • 17 tuần: Tuần 19–35, đối chiếu mục lục trang 169–173)
  const TV5_TAP2_TOC = buildToc([
    [19, 'Người công dân', [
      ['Tập đọc', 'Người công dân số Một', 4],
      ['Kể chuyện', 'Chiếc đồng hồ', 9],
      ['Tập đọc', 'Người công dân số Một (tiếp theo)', 10],
    ]],
    [20, 'Người công dân', [
      ['Tập đọc', 'Thái sư Trần Thủ Độ', 15],
      ['Tập đọc', 'Nhà tài trợ đặc biệt của Cách mạng', 20],
    ]],
    [21, 'Người công dân', [
      ['Tập đọc', 'Trí dũng song toàn', 25],
      ['Tập đọc', 'Tiếng rao đêm', 30],
    ]],
    [22, 'Vì cuộc sống thanh bình', [
      ['Tập đọc', 'Lập làng giữ biển', 36],
      ['Kể chuyện', 'Ông Nguyễn Khoa Đăng', 40],
      ['Tập đọc', 'Cao Bằng', 41],
    ]],
    [23, 'Vì cuộc sống thanh bình', [
      ['Tập đọc', 'Phân xử tài tình', 46],
      ['Tập đọc', 'Chú đi tuần', 51],
    ]],
    [24, 'Vì cuộc sống thanh bình', [
      ['Tập đọc', 'Luật tục xưa của người Ê-đê', 56],
      ['Tập đọc', 'Hộp thư mật', 62],
    ]],
    [25, 'Nhớ nguồn', [
      ['Tập đọc', 'Phong cảnh đền Hùng', 68],
      ['Kể chuyện', 'Vì muôn dân', 73],
      ['Tập đọc', 'Cửa sông', 74],
    ]],
    [26, 'Nhớ nguồn', [
      ['Tập đọc', 'Nghĩa thầy trò', 79],
      ['Tập đọc', 'Hội thổi cơm thi ở Đồng Vân', 83],
    ]],
    [27, 'Nhớ nguồn', [
      ['Tập đọc', 'Tranh làng Hồ', 88],
      ['Tập đọc', 'Đất nước', 94],
    ]],
    [28, 'Ôn tập giữa học kì II', [
      ['Ôn tập', 'Ôn tập giữa học kì II', 100],
    ]],
    [29, 'Nam và nữ', [
      ['Tập đọc', 'Một vụ đắm tàu', 108],
      ['Kể chuyện', 'Lớp trưởng lớp tôi', 112],
      ['Tập đọc', 'Con gái', 112],
    ]],
    [30, 'Nam và nữ', [
      ['Tập đọc', 'Thuần phục sư tử', 117],
      ['Tập đọc', 'Tà áo dài Việt Nam', 122],
    ]],
    [31, 'Nam và nữ', [
      ['Tập đọc', 'Công việc đầu tiên', 126],
      ['Tập đọc', 'Bầm ơi', 130],
    ]],
    [32, 'Những chủ nhân tương lai', [
      ['Tập đọc', 'Út Vịnh', 136],
      ['Kể chuyện', 'Nhà vô địch', 139],
      ['Tập đọc', 'Những cánh buồm', 140],
    ]],
    [33, 'Những chủ nhân tương lai', [
      ['Tập đọc', 'Luật Bảo vệ, chăm sóc và giáo dục trẻ em', 145],
      ['Tập đọc', 'Sang năm con lên bảy', 149],
    ]],
    [34, 'Những chủ nhân tương lai', [
      ['Tập đọc', 'Lớp học trên đường', 153],
      ['Tập đọc', 'Nếu trái đất thiếu trẻ con', 157],
    ]],
    [35, 'Ôn tập & Mục lục', [
      ['Ôn tập', 'Ôn tập cuối học kì II', 162],
      ['Mục lục', 'Mục lục gốc cuối sách', 169],
    ]],
  ]);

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
      tocLabel: 'Mục lục 18 tuần',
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
      subtitle: '173 trang • 14,6 MB • Mục lục 83 bài học vần',
      fileName: 'Tiếng việt 1 tập 1.pdf',
      pdfUrl: './pdfs/tv1-tap1.pdf',
      thumbnailUrl: './assets/covers/tv1-tap1.jpg',
      pageCount: 173,
      aspectRatio: 0.7727,
      coverAccent: '#f5b665',
      titleInk: '#c41d58',
      gradeLabel: 'Lớp 1',
      tocLabel: 'Mục lục 83 bài',
      toc: TV1_TAP1_TOC,
    },
    {
      id: 'sgk::tv2-tap2',
      slug: 'tv2-tap2',
      type: 'catalog-pdf',
      grade: 2,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 2 – Tập Hai',
      badge: 'Lớp 2 • Bản đẹp',
      subtitle: '153 trang • 19,9 MB • Mục lục 17 tuần',
      fileName: 'Tiếng việt 2 tập 2 (bản đẹp).pdf',
      pdfUrl: './pdfs/tv2-tap2.pdf',
      thumbnailUrl: './assets/covers/tv2-tap2.jpg',
      pageCount: 153,
      aspectRatio: 0.7727,
      coverAccent: '#429cd9',
      titleInk: '#1b649c',
      gradeLabel: 'Lớp 2',
      tocLabel: 'Mục lục 17 tuần',
      toc: TV2_TAP2_TOC,
    },
    {
      id: 'sgk::tv3-tap1',
      slug: 'tv3-tap1',
      type: 'catalog-pdf',
      grade: 3,
      volume: 'Tập Một (SGV)',
      title: 'Tiếng Việt 3 – Tập Một (SGV)',
      badge: 'Lớp 3 • Sách Giáo Viên',
      subtitle: '157 trang • 19,2 MB • Mục lục 18 tuần',
      fileName: 'tieng viet 3 1.pdf',
      pdfUrl: './pdfs/tv3-tap1.pdf',
      thumbnailUrl: './assets/covers/tv3-tap1.jpg',
      pageCount: 157,
      aspectRatio: 0.7727,
      coverAccent: '#97cf8f',
      titleInk: '#187741',
      gradeLabel: 'Lớp 3',
      tocLabel: 'Mục lục 18 tuần',
      toc: TV3_TAP1_TOC,
    },
    {
      id: 'sgk::tv3-tap2',
      slug: 'tv3-tap2',
      type: 'catalog-pdf',
      grade: 3,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 3 – Tập Hai',
      badge: 'Lớp 3',
      subtitle: '150 trang • 19,2 MB • Mục lục 17 tuần',
      fileName: 'tieng viet 3 2.pdf',
      pdfUrl: './pdfs/tv3-tap2.pdf',
      thumbnailUrl: './assets/covers/tv3-tap2.jpg',
      pageCount: 150,
      aspectRatio: 0.7727,
      coverAccent: '#f4c79e',
      titleInk: '#187741',
      gradeLabel: 'Lớp 3',
      tocLabel: 'Mục lục 17 tuần',
      toc: TV3_TAP2_TOC,
    },
    {
      id: 'sgk::tv4-tap1',
      slug: 'tv4-tap1',
      type: 'catalog-pdf',
      grade: 4,
      volume: 'Tập Một',
      title: 'Tiếng Việt 4 – Tập Một',
      badge: 'Lớp 4',
      subtitle: '182 trang • 24,6 MB • Mục lục 18 tuần',
      fileName: 'Tieng viet 4 tap  1.pdf',
      pdfUrl: './pdfs/tv4-tap1.pdf',
      thumbnailUrl: './assets/covers/tv4-tap1.jpg',
      pageCount: 182,
      aspectRatio: 0.7727,
      coverAccent: '#f8da68',
      titleInk: '#9f2390',
      gradeLabel: 'Lớp 4',
      tocLabel: 'Mục lục 18 tuần',
      toc: TV4_TAP1_TOC,
    },
    {
      id: 'sgk::tv4-tap2',
      slug: 'tv4-tap2',
      type: 'catalog-pdf',
      grade: 4,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 4 – Tập Hai',
      badge: 'Lớp 4',
      subtitle: '174 trang • 23,1 MB • Mục lục 17 tuần',
      fileName: 'Tieng viet 4 tap 2.pdf',
      pdfUrl: './pdfs/tv4-tap2.pdf',
      thumbnailUrl: './assets/covers/tv4-tap2.jpg',
      pageCount: 174,
      aspectRatio: 0.7727,
      coverAccent: '#f0989f',
      titleInk: '#b91b69',
      gradeLabel: 'Lớp 4',
      tocLabel: 'Mục lục 17 tuần',
      toc: TV4_TAP2_TOC,
    },
    {
      id: 'sgk::tv5-tap1',
      slug: 'tv5-tap1',
      type: 'catalog-pdf',
      grade: 5,
      volume: 'Tập Một',
      title: 'Tiếng Việt 5 – Tập Một',
      badge: 'Lớp 5',
      subtitle: '182 trang • 25,9 MB • Mục lục 18 tuần',
      fileName: 'Tieng viet 5 tap 1.pdf',
      pdfUrl: './pdfs/tv5-tap1.pdf',
      thumbnailUrl: './assets/covers/tv5-tap1.jpg',
      pageCount: 182,
      aspectRatio: 0.7727,
      coverAccent: '#b484c4',
      titleInk: '#35549e',
      gradeLabel: 'Lớp 5',
      tocLabel: 'Mục lục 18 tuần',
      toc: TV5_TAP1_TOC,
    },
    {
      id: 'sgk::tv5-tap2',
      slug: 'tv5-tap2',
      type: 'catalog-pdf',
      grade: 5,
      volume: 'Tập Hai',
      title: 'Tiếng Việt 5 – Tập Hai',
      badge: 'Lớp 5',
      subtitle: '174 trang • 26,0 MB • Mục lục 17 tuần',
      fileName: 'Tieng viet 5 tap  2.pdf',
      pdfUrl: './pdfs/tv5-tap2.pdf',
      thumbnailUrl: './assets/covers/tv5-tap2.jpg',
      pageCount: 174,
      aspectRatio: 0.7727,
      coverAccent: '#8cc2ea',
      titleInk: '#1c6d99',
      gradeLabel: 'Lớp 5',
      tocLabel: 'Mục lục 17 tuần',
      toc: TV5_TAP2_TOC,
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

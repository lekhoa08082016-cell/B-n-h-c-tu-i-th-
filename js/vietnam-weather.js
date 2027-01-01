/**
 * Dữ liệu khí hậu thực tế 7 vùng khí hậu Việt Nam (theo phân vùng KTTV Việt Nam)
 * kèm 2 tiểu vùng đặc thù (Đà Lạt/Lâm Đồng ôn đới cao nguyên & Ninh Thuận–Bình Thuận khô hạn).
 * - Hỗ trợ đầy đủ 63 tỉnh thành truyền thống, 34 tỉnh thành sau sáp nhập 2025 và các địa danh quen thuộc
 *   (Sài Gòn, Đà Lạt, Sa Pa, Phú Quốc, Nha Trang, Hội An, Mũi Né, Hạ Long, Vũng Tàu...).
 * - Tra cứu không dấu / viết tắt -> tự phân vùng khí hậu -> liệt kê các kiểu thời tiết đặc trưng của vùng
 *   và trả về đúng thời tiết thực tế ứng với từng tháng (1–12).
 */
(function (global) {
  'use strict';

  const BanHoc = (global.BanHoc = global.BanHoc || {});

  function norm(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 13 kiểu thời tiết thực tế Việt Nam kèm tham số đồ họa 3D (ngoài trời + trong phòng) và âm thanh
  const WEATHER_TYPES = {
    nang_dep: {
      id: 'nang_dep',
      name: 'Nắng trong dịu nhẹ',
      short: 'Nắng đẹp',
      icon: 'sun',
      skyTone: 'clear',
      cloudCover: 0.32,
      cloudDark: 0.0,
      wind: 0.25,
      rain: 0,
      drizzle: 0,
      fog: 0.0,
      leaves: 0,
      petals: 0,
      dust: 0.35,
      storm: false,
      sunMul: 1.05,
      shaft: 0.55,
      indoorTint: '#fff5df',
      soundKind: 'breeze_birds',
      desc: 'Trời xanh trong, mây trắng nhẹ trôi, nắng ấm chan hoà qua khung cửa.',
    },
    xuan_am: {
      id: 'xuan_am',
      name: 'Xuân ấm dịu',
      short: 'Xuân ấm',
      icon: 'spring',
      skyTone: 'spring',
      cloudCover: 0.38,
      cloudDark: 0.04,
      wind: 0.28,
      rain: 0,
      drizzle: 0,
      fog: 0.08,
      leaves: 0,
      petals: 0.75,
      dust: 0.25,
      storm: false,
      sunMul: 0.96,
      shaft: 0.45,
      indoorTint: '#fff4e6',
      soundKind: 'spring_birds',
      desc: 'Tiết xuân ấm áp dịu nhẹ, nắng non trong trẻo và cánh hoa nhỏ bay thoáng ngoài sân.',
    },
    nang_nong: {
      id: 'nang_nong',
      name: 'Nắng ấm hanh khô',
      short: 'Nắng nóng',
      icon: 'sun',
      skyTone: 'warm',
      cloudCover: 0.22,
      cloudDark: 0.0,
      wind: 0.32,
      rain: 0,
      drizzle: 0,
      fog: 0.0,
      leaves: 0,
      petals: 0,
      dust: 0.55,
      storm: false,
      sunMul: 1.15,
      shaft: 0.72,
      indoorTint: '#ffe9bf',
      soundKind: 'summer_cicada',
      desc: 'Nắng rực rỡ, trời cao quang mây, gió khô nhẹ thổi qua tán lá.',
    },
    nang_gat: {
      id: 'nang_gat',
      name: 'Nắng gắt chói chang',
      short: 'Nắng gắt',
      icon: 'sun_hot',
      skyTone: 'hot',
      cloudCover: 0.14,
      cloudDark: 0.0,
      wind: 0.36,
      rain: 0,
      drizzle: 0,
      fog: 0.02,
      leaves: 0,
      petals: 0,
      dust: 0.85,
      storm: false,
      sunMul: 1.28,
      shaft: 0.92,
      indoorTint: '#ffdfa3',
      soundKind: 'hot_cicada',
      desc: 'Nắng hè đổ lửa, tia nắng xiên gắt rọi góc bàn, tiếng ve râm ran ngoài vườn.',
    },
    gio_lao: {
      id: 'gio_lao',
      name: 'Gió Lào khô nóng',
      short: 'Gió Lào',
      icon: 'hot_wind',
      skyTone: 'foehn',
      cloudCover: 0.18,
      cloudDark: 0.08,
      wind: 0.88,
      rain: 0,
      drizzle: 0,
      fog: 0.06,
      leaves: 0.45,
      petals: 0,
      dust: 1.0,
      storm: false,
      sunMul: 1.24,
      shaft: 0.88,
      indoorTint: '#ffd394',
      soundKind: 'hot_wind',
      desc: 'Gió Tây Nam vượt Trường Sơn khô rát, nắng vàng hầm hập cuốn lá khô qua cửa sổ.',
    },
    thu_hanh: {
      id: 'thu_hanh',
      name: 'Thu hanh nắng vàng',
      short: 'Thu hanh',
      icon: 'autumn',
      skyTone: 'autumn',
      cloudCover: 0.34,
      cloudDark: 0.02,
      wind: 0.42,
      rain: 0,
      drizzle: 0,
      fog: 0.04,
      leaves: 0.85,
      petals: 0,
      dust: 0.45,
      storm: false,
      sunMul: 1.0,
      shaft: 0.62,
      indoorTint: '#ffebd0',
      soundKind: 'autumn_breeze',
      desc: 'Trời thu xanh cao, nắng mật ong dịu nhẹ, gió heo may cuốn vài chiếc lá vàng ngoài hiên.',
    },
    suong_mu: {
      id: 'suong_mu',
      name: 'Sương mù se lạnh',
      short: 'Sương mù',
      icon: 'fog',
      skyTone: 'mist',
      cloudCover: 0.68,
      cloudDark: 0.18,
      wind: 0.2,
      rain: 0,
      drizzle: 0,
      fog: 0.88,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.48,
      shaft: 0.14,
      indoorTint: '#dce8f2',
      soundKind: 'mist_morning',
      desc: 'Làn sương trắng mờ lững lờ trôi ngoài khung cửa, không khí trong lành se lạnh.',
    },
    ret_kho: {
      id: 'ret_kho',
      name: 'Rét khô gió bấc',
      short: 'Rét khô',
      icon: 'cold',
      skyTone: 'winter_dry',
      cloudCover: 0.52,
      cloudDark: 0.2,
      wind: 0.56,
      rain: 0,
      drizzle: 0,
      fog: 0.22,
      leaves: 0.28,
      petals: 0,
      dust: 0.12,
      storm: false,
      sunMul: 0.66,
      shaft: 0.22,
      indoorTint: '#d8e4f0',
      soundKind: 'winter_wind',
      desc: 'Gió mùa Đông Bắc khô hanh thổi lùa ngoài hiên, ánh sáng lạnh trong trẻo.',
    },
    ret_dam: {
      id: 'ret_dam',
      name: 'Rét đậm trời âm u',
      short: 'Rét đậm',
      icon: 'cloud_cold',
      skyTone: 'overcast_cold',
      cloudCover: 0.9,
      cloudDark: 0.48,
      wind: 0.64,
      rain: 0,
      drizzle: 0.15,
      fog: 0.42,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.34,
      shaft: 0,
      indoorTint: '#c7d6e6',
      soundKind: 'winter_wind',
      desc: 'Mây xám giăng kín trời, gió bấc thổi rét buốt, bên trong ấm cúng hơn bên ánh đèn.',
    },
    mua_phun: {
      id: 'mua_phun',
      name: 'Mưa phùn lạnh ẩm',
      short: 'Mưa phùn',
      icon: 'drizzle',
      skyTone: 'drizzle',
      cloudCover: 0.88,
      cloudDark: 0.44,
      wind: 0.34,
      rain: 0,
      drizzle: 0.72,
      fog: 0.56,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.36,
      shaft: 0,
      indoorTint: '#cddae6',
      soundKind: 'drizzle',
      desc: 'Mưa phùn bay lất phất trong làn sương mỏng, không khí lạnh ẩm đặc trưng cuối đông đầu xuân.',
    },
    nom_am: {
      id: 'nom_am',
      name: 'Mưa bụi nồm ẩm',
      short: 'Nồm ẩm',
      icon: 'humid',
      skyTone: 'humid',
      cloudCover: 0.92,
      cloudDark: 0.36,
      wind: 0.2,
      rain: 0,
      drizzle: 0.55,
      fog: 0.78,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.38,
      shaft: 0,
      indoorTint: '#d4e0de',
      soundKind: 'drizzle',
      desc: 'Trời mù sương ẩm ướt, mưa bụi li ti và hơi nước đọng nhẹ nơi bậu cửa sổ.',
    },
    mua_rao: {
      id: 'mua_rao',
      name: 'Mưa rào nhiệt đới',
      short: 'Mưa rào',
      icon: 'rain',
      skyTone: 'rain',
      cloudCover: 0.82,
      cloudDark: 0.56,
      wind: 0.48,
      rain: 0.62,
      drizzle: 0.2,
      fog: 0.25,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.36,
      shaft: 0,
      indoorTint: '#c3d2e0',
      soundKind: 'rain_shower',
      desc: 'Cơn mưa rào nặng hạt xiên qua tán cây, tiếng mưa gõ đều nhịp trên mái nhà.',
    },
    mua_dam: {
      id: 'mua_dam',
      name: 'Mưa dầm rả rích',
      short: 'Mưa dầm',
      icon: 'rain_heavy',
      skyTone: 'rain_dark',
      cloudCover: 0.95,
      cloudDark: 0.66,
      wind: 0.4,
      rain: 0.82,
      drizzle: 0.35,
      fog: 0.45,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.28,
      shaft: 0,
      indoorTint: '#b8c8d8',
      soundKind: 'rain_steady',
      desc: 'Mưa trắng trời rả rích kéo dài, màn mưa phủ mờ ngoài hiên, nghe ấm lòng trong góc học tập.',
    },
    mua_lon: {
      id: 'mua_lon',
      name: 'Mưa lớn tầm tã',
      short: 'Mưa lớn',
      icon: 'rain_heavy',
      skyTone: 'rain_dark',
      cloudCover: 0.94,
      cloudDark: 0.7,
      wind: 0.62,
      rain: 0.95,
      drizzle: 0.25,
      fog: 0.38,
      leaves: 0,
      petals: 0,
      dust: 0,
      storm: false,
      sunMul: 0.25,
      shaft: 0,
      indoorTint: '#b0c1d4',
      soundKind: 'rain_heavy',
      desc: 'Mưa xối xả dày hạt, gió quất hàng cây nghiêng ngả, tiếng mưa rào rạt trên mái.',
    },
    mua_bao: {
      id: 'mua_bao',
      name: 'Mưa bão dông chớp',
      short: 'Mưa bão',
      icon: 'storm',
      skyTone: 'storm',
      cloudCover: 1.0,
      cloudDark: 0.86,
      wind: 0.96,
      rain: 1.0,
      drizzle: 0.3,
      fog: 0.48,
      leaves: 0.35,
      petals: 0,
      dust: 0,
      storm: true,
      sunMul: 0.18,
      shaft: 0,
      indoorTint: '#9fb2c9',
      soundKind: 'storm',
      desc: 'Mây đen vần vũ, mưa bão quất xiên cùng chớp sáng ngoài cửa sổ và tiếng sấm rền xa.',
    },
  };

  // 9 tiểu vùng khí hậu chuẩn xác (gắn trong 7 vùng khí hậu chính thức của Việt Nam)
  // Mỗi tháng [weatherId, tempRange, note]
  const CLIMATE_REGIONS = {
    tay_bac: {
      id: 'tay_bac',
      name: 'Tây Bắc Bộ',
      landscape: 'mountain',
      summary: 'Khí hậu núi cao: đông lạnh khô có sương sớm, hè mưa rào lớn tập trung tháng 6–8, thu hanh mát.',
      months: {
        1: ['ret_kho', '10–18°C', 'Đỉnh mùa đông lạnh khô, sáng sớm có sương muối và sương mù núi cao.'],
        2: ['suong_mu', '13–21°C', 'Se lạnh khô hanh, sương mù giăng nhẹ vào sáng sớm, ấm dần cuối tháng.'],
        3: ['xuan_am', '17–26°C', 'Giao mùa ấm áp, nắng xuân dịu nhẹ, mùa hoa ban nở trắng núi rừng.'],
        4: ['nang_nong', '21–31°C', 'Trời ấm nóng rõ rệt, ít mưa, thung lũng bắt đầu có đợt nắng nóng cục bộ.'],
        5: ['mua_rao', '23–32°C', 'Đầu mùa mưa Tây Bắc, sáng nắng oi, chiều tối hay có mưa rào và dông.'],
        6: ['mua_lon', '24–31°C', 'Vào chính vụ mùa mưa, mưa rào dày hạt và kéo dài nhiều ngày.'],
        7: ['mua_lon', '24–30°C', 'Cao điểm mưa hè Tây Bắc, lượng mưa lớn nhất năm, trời mát ẩm.'],
        8: ['mua_bao', '23–30°C', 'Mưa lớn kèm dông chớp vùng núi cao do ảnh hưởng hoàn lưu áp thấp.'],
        9: ['mua_rao', '22–29°C', 'Cuối mùa mưa, mưa giảm dần, Xen kẽ những ngày nắng thu dịu.'],
        10: ['thu_hanh', '18–26°C', 'Trời chuyển khô ráo, nắng vàng dịu, sáng và đêm se lạnh dễ chịu.'],
        11: ['ret_kho', '14–23°C', 'Gió mùa Đông Bắc tràn về, trời hanh khô, lạnh sâu về đêm và sáng.'],
        12: ['ret_kho', '10–19°C', 'Rét khô mùa đông, trời ít mưa, sương lạnh bảng lảng vùng núi.'],
      },
    },
    dong_bac: {
      id: 'dong_bac',
      name: 'Đông Bắc Bộ',
      landscape: 'mountain',
      summary: 'Đón gió mùa Đông Bắc sớm và mạnh nhất: đông rét đậm mưa phùn, xuân nồm ẩm, hè nóng mưa bão, thu hanh vàng.',
      months: {
        1: ['ret_dam', '9–16°C', 'Chính đông rét đậm rét hại, gió mùa Đông Bắc thổi mạnh, trời mây xám.'],
        2: ['mua_phun', '12–18°C', 'Rét ẩm, mưa phùn lất phất và sương mù phủ dày khắp đồi núi.'],
        3: ['nom_am', '16–22°C', 'Giao mùa xuân, trời nồm ẩm kéo dài kèm mưa bụi nhẹ.'],
        4: ['xuan_am', '20–27°C', 'Cuối xuân ấm dần, nắng nhẹ xen những cơn mưa rào đầu mùa.'],
        5: ['nang_gat', '24–34°C', 'Vào hè nắng nóng rõ rệt, trưa oi bức, chiều dễ có dông nhiệt.'],
        6: ['nang_gat', '26–36°C', 'Cao điểm nắng nóng mùa hè, ánh nắng chói chang và ẩm nóng.'],
        7: ['mua_bao', '25–34°C', 'Mùa mưa bão miền Bắc, thường có mưa lớn và dông gió mạnh.'],
        8: ['mua_bao', '25–33°C', 'Đỉnh mùa mưa bão Đông Bắc Bộ, mưa rào dày hạt xen hoàn lưu bão.'],
        9: ['thu_hanh', '22–30°C', 'Sang thu trời quang mây, nắng dịu nhẹ, không khí khô ráo dần.'],
        10: ['thu_hanh', '19–27°C', 'Tiết thu đẹp nhất năm: nắng hanh vàng, gió heo may mát mẻ.'],
        11: ['ret_kho', '15–23°C', 'Gió mùa Đông Bắc tăng cường, trời chuyển rét khô hanh hao.'],
        12: ['ret_dam', '11–18°C', 'Rét đậm mùa đông, gió bấc lạnh buốt tràn về từ phương Bắc.'],
      },
    },
    db_bac_bo: {
      id: 'db_bac_bo',
      name: 'Đồng bằng Bắc Bộ',
      landscape: 'village',
      summary: '4 mùa Xuân – Hạ – Thu – Đông rõ rệt: đông rét mưa phùn, tháng 3 nồm ẩm, hè nắng gắt mưa dông, thu gió heo may.',
      months: {
        1: ['ret_dam', '12–18°C', 'Chính đông lạnh sâu, gió mùa Đông Bắc thổi từng đợt, trời âm u.'],
        2: ['mua_phun', '14–20°C', 'Mưa phùn rả rích và gió xuân lành lạnh, không khí ẩm ướt.'],
        3: ['nom_am', '18–23°C', 'Đỉnh điểm nồm ẩm đồng bằng Bắc Bộ, mưa bụi và sương mù mỏng.'],
        4: ['xuan_am', '22–28°C', 'Cuối xuân trời ấm lên nhanh, nắng nhẹ trong trẻo, rất dễ chịu.'],
        5: ['nang_gat', '25–35°C', 'Đầu hè nắng gắt chói chang, phượng đỏ rực, tiếng ve bắt đầu râm ran.'],
        6: ['nang_gat', '27–37°C', 'Cao điểm nắng nóng mùa hè, trưa nắng đổ lửa, chiều đôi lúc dông nhiệt.'],
        7: ['mua_rao', '26–35°C', 'Nắng nóng xen kẽ những cơn mưa rào dông bất chợt giải nhiệt.'],
        8: ['mua_bao', '26–33°C', 'Tháng mưa ngâu và cao điểm bão miền Bắc, nhiều ngày mưa dông lớn.'],
        9: ['thu_hanh', '24–31°C', 'Đầu thu trời quang đãng, nắng bớt gắt, gió nhẹ thơm mùi cốm mới.'],
        10: ['thu_hanh', '21–28°C', 'Giữa thu nắng hanh vàng, trời xanh ngắt và gió heo may se lạnh.'],
        11: ['ret_kho', '18–24°C', 'Cuối thu chuyển đông, trời hanh khô, gió bấc se lạnh sáng tối.'],
        12: ['ret_dam', '13–20°C', 'Vào đông rét ngọt sang rét đậm, bầu trời mây xám dịu.'],
      },
    },
    bac_trung_bo: {
      id: 'bac_trung_bo',
      name: 'Bắc Trung Bộ',
      landscape: 'coastal',
      summary: 'Chuyển tiếp khắc nghiệt: hè hứng gió Lào khô nóng từ tháng 5 đến tháng 7, mùa mưa bão lệch sang thu đông từ tháng 9 đến tháng 12.',
      months: {
        1: ['mua_phun', '15 đến 21°C', 'Đông lạnh ẩm, trời nhiều mây và hay có mưa phùn nhẹ.'],
        2: ['mua_phun', '16 đến 22°C', 'Trời còn se lạnh, mưa nhỏ rải rác và độ ẩm không khí cao.'],
        3: ['xuan_am', '19 đến 26°C', 'Xuân ấm dần, ít mưa hơn, bầu trời sáng trong dịu mát.'],
        4: ['nang_nong', '23 đến 32°C', 'Chuyển sang mùa khô, nắng ấm tăng mạnh, chớm có đợt gió Tây Nam.'],
        5: ['gio_lao', '26 đến 37°C', 'Gió Lào Tây Nam thổi mạnh, trời nắng nóng và khô rát.'],
        6: ['gio_lao', '28–40°C', 'Cao điểm gió Lào Bắc Trung Bộ, nắng hầm hập và gió nóng cuốn lá.'],
        7: ['gio_lao', '28–39°C', 'Tiếp diễn gió Lào khô nóng gay gắt, trời nắng chói chang suốt ngày.'],
        8: ['nang_gat', '27–36°C', 'Cuối đợt gió Lào, vẫn nắng gắt nhưng bắt đầu có dông chiều tối.'],
        9: ['mua_bao', '25–31°C', 'Mở đầu mùa mưa bão miền Trung, mưa dông diện rộng kèm gió giật.'],
        10: ['mua_bao', '23–28°C', 'Tâm điểm mùa mưa bão Bắc Trung Bộ, bão và mưa lớn liên tiếp.'],
        11: ['mua_dam', '20–25°C', 'Mưa dầm dề kéo dài kết hợp không khí lạnh, đặc trưng mưa xứ Huế.'],
        12: ['mua_dam', '17–22°C', 'Mưa lạnh cuối năm còn rải rác, trời âm u se sắt.'],
      },
    },
    nam_trung_bo: {
      id: 'nam_trung_bo',
      name: 'Duyên hải Nam Trung Bộ',
      landscape: 'coastal',
      summary: 'Mùa khô nắng ấm gió biển kéo dài từ tháng 1 đến tháng 8, mùa mưa bão tập trung ngắn vào thu đông từ tháng 9 đến tháng 12.',
      months: {
        1: ['nang_dep', '21–27°C', 'Đầu mùa khô mát mẻ, nắng dịu nhẹ và gió biển trong lành.'],
        2: ['nang_dep', '22–28°C', 'Trời xanh trong, khô ráo, nắng ấm rất dễ chịu.'],
        3: ['nang_dep', '23–30°C', 'Nắng vàng rực rỡ, trời quang mây, gió biển thổi mát.'],
        4: ['nang_nong', '25–32°C', 'Nắng ấm tăng dần, bầu trời trong vắt và hầu như không mưa.'],
        5: ['nang_gat', '26–35°C', 'Vào cao điểm mùa khô, nắng gắt từ sáng tới chiều.'],
        6: ['nang_gat', '27–36°C', 'Nắng chói chang, chịu nhẹ gió Tây Nam khô ấm.'],
        7: ['nang_gat', '27–36°C', 'Nắng hè rực rỡ, trời xanh ngắt, gió khô thoáng.'],
        8: ['nang_nong', '26–34°C', 'Cuối mùa khô, nắng nhiều và bắt đầu có mây chiều.'],
        9: ['mua_rao', '25–32°C', 'Bắt đầu mùa mưa Nam Trung Bộ, chiều tối có mưa rào rải rác.'],
        10: ['mua_bao', '24–29°C', 'Cao điểm mưa bão miền Trung, mưa lớn kéo dài kèm gió mạnh.'],
        11: ['mua_bao', '23–28°C', 'Lượng mưa lớn nhất năm, thường chịu ảnh hưởng bão và áp thấp nhiệt đới.'],
        12: ['mua_dam', '21–26°C', 'Cuối mùa mưa, mưa rả rích giảm dần, trời mát se gió đông bắc.'],
      },
    },
    cuc_nam_trung_bo: {
      id: 'cuc_nam_trung_bo',
      name: 'Cực Nam Trung Bộ',
      landscape: 'coastal',
      summary: 'Vùng ít mưa và nhiều nắng gió nhất cả nước: mùa khô kéo dài 9 tháng, mưa ngắn chỉ tập trung từ tháng 9 đến tháng 11.',
      months: {
        1: ['nang_dep', '23–29°C', 'Nắng ấm khô ráo, gió biển lồng lộng, thời tiết đẹp nhất năm.'],
        2: ['nang_dep', '24–30°C', 'Trời xanh ngắt hầu như không mưa, nắng dịu gió mát.'],
        3: ['nang_nong', '25–32°C', 'Nắng rực rỡ và khô hanh rõ nét, gió biển thổi mạnh.'],
        4: ['nang_gat', '27–35°C', 'Đỉnh nắng nóng mùa khô, trời ít mây, ánh nắng gay gắt.'],
        5: ['nang_gat', '27–36°C', 'Nắng chói chang và rất khô, bốc hơi mạnh.'],
        6: ['nang_gat', '27–35°C', 'Nắng gắt kèm gió Tây Nam khô, mưa rất hiếm.'],
        7: ['nang_nong', '26–34°C', 'Nắng nhiều gió mạnh, bầu trời quang thoáng suốt ngày.'],
        8: ['nang_nong', '26–34°C', 'Vẫn khô nắng là chính, đôi lúc có cơn mưa rào rất ngắn buổi chiều.'],
        9: ['mua_rao', '25–32°C', 'Đầu mùa mưa ngắn, xuất hiện các cơn mưa rào nhanh tạnh.'],
        10: ['mua_rao', '25–31°C', 'Tháng nhiều mưa nhất năm tại đây, mưa rào xen nắng gián đoạn.'],
        11: ['mua_rao', '24–30°C', 'Cuối mùa mưa ngắn, mưa thưa dần khi gió đông bắc tăng cường.'],
        12: ['nang_dep', '23–29°C', 'Trở lại khô ráo nắng ấm, tối se mát gió biển.'],
      },
    },
    tay_nguyen: {
      id: 'tay_nguyen',
      name: 'Tây Nguyên',
      landscape: 'highland',
      summary: 'Khí hậu cao nguyên ôn hoà 2 mùa tương phản: mùa khô nắng gió từ tháng 11 đến tháng 4, mùa mưa dầm Tây Nam từ tháng 5 đến tháng 10.',
      months: {
        1: ['nang_dep', '17–28°C', 'Mùa khô cao nguyên: sáng se lạnh trời trong, trưa nắng vàng khô ráo.'],
        2: ['nang_dep', '18–30°C', 'Khô hanh, bầu trời cao xanh, nắng rực và gió đại ngàn.'],
        3: ['nang_nong', '20–33°C', 'Cao điểm mùa khô, nắng ấm rực rỡ, mùa hoa cà phê nở trắng đồi.'],
        4: ['nang_gat', '21–34°C', 'Nắng nóng hanh khô nhất năm, cuối tháng chớm dông chuyển mùa.'],
        5: ['mua_rao', '21–31°C', 'Vào mùa mưa Tây Nguyên, sáng nắng ấm, chiều có mưa rào mát dịu.'],
        6: ['mua_lon', '21–29°C', 'Mùa mưa ổn định, mưa rào nặng hạt hầu như mỗi chiều.'],
        7: ['mua_dam', '20–28°C', 'Mưa dầm rả rích do gió mùa Tây Nam, không khí mát ẩm.'],
        8: ['mua_dam', '20–28°C', 'Cao điểm mưa dầm Tây Nguyên, mây thấp và mưa kéo dài nhiều ngày.'],
        9: ['mua_lon', '20–28°C', 'Mưa lớn chiều tối, gió ẩm thổi đều qua triền đồi.'],
        10: ['mua_rao', '19–28°C', 'Cuối mùa mưa, mưa thưa dần và nhiều khoảng nắng ấm trở lại.'],
        11: ['thu_hanh', '18–27°C', 'Đầu mùa khô, nắng vàng hanh mát, mùa hoa dã quỳ nở rực rỡ.'],
        12: ['suong_mu', '16–26°C', 'Sáng sớm se lạnh có sương nhẹ, trưa nắng trong khô ráo.'],
      },
    },
    da_lat: {
      id: 'da_lat',
      name: 'Cao nguyên Đà Lạt, Lâm Đồng',
      landscape: 'highland',
      summary: 'Khí hậu ôn đới cao nguyên mát lạnh quanh năm: sáng sương mù, mùa khô nắng nhẹ từ tháng 11 đến tháng 4, mùa mưa dầm từ tháng 5 đến tháng 10.',
      months: {
        1: ['suong_mu', '12–23°C', 'Sáng sớm sương mù lạnh dịu, trưa nắng nhẹ, mùa mai anh đào nở hồng.'],
        2: ['xuan_am', '13–24°C', 'Tiết xuân cao nguyên đẹp nhất năm: nắng ấm dịu, trời trong xanh.'],
        3: ['nang_dep', '14–25°C', 'Khô ráo, nắng ấm ban ngày, tối se lạnh dễ chịu.'],
        4: ['nang_dep', '15–25°C', 'Giao mùa nắng nhẹ, thỉnh thoảng có mưa rào ngắn buổi chiều.'],
        5: ['mua_rao', '16–24°C', 'Đầu mùa mưa Đà Lạt, sáng nắng trong, chiều hay có mưa rào.'],
        6: ['mua_dam', '16–23°C', 'Mưa dầm rả rích và se lạnh, mây sà thấp xuống đồi thông.'],
        7: ['mua_dam', '15–22°C', 'Chính vụ mùa mưa cao nguyên, chiều tối mưa đều và ẩm lạnh.'],
        8: ['mua_dam', '15–22°C', 'Mưa lớn xen sương mù giăng dày vào sáng sớm và chiều tối.'],
        9: ['mua_lon', '15–22°C', 'Đỉnh điểm mùa mưa Đà Lạt, mưa tầm tã và không khí mát lạnh.'],
        10: ['mua_rao', '15–22°C', 'Mưa bắt đầu giảm cuối tháng, trời se lạnh chớm mùa dã quỳ.'],
        11: ['thu_hanh', '14–22°C', 'Sang mùa khô, nắng vàng hanh mát, sương sớm và hoa dã quỳ nở rộ.'],
        12: ['suong_mu', '12–21°C', 'Mùa đông Đà Lạt lạnh sâu về sáng và tối, sương mù bảng lảng.'],
      },
    },
    nam_bo: {
      id: 'nam_bo',
      name: 'Nam Bộ',
      landscape: 'river',
      summary: 'Khí hậu cận xích đạo nắng ấm quanh năm, 2 mùa rõ rệt: mùa khô nắng rực từ tháng 12 đến tháng 4 và mùa mưa rào chiều từ tháng 5 đến tháng 11.',
      months: {
        1: ['nang_dep', '22–32°C', 'Mùa khô dễ chịu nhất năm: nắng dịu, gió chướng nhẹ, sáng tối mát mẻ.'],
        2: ['nang_dep', '23–33°C', 'Trời xanh trong không mưa, nắng ấm khô ráo khắp miền Nam.'],
        3: ['nang_gat', '25–36°C', 'Nắng nóng gay gắt vào đỉnh mùa khô, ánh nắng chói chang suốt ngày.'],
        4: ['nang_gat', '26–37°C', 'Tháng nóng nhất năm ở Nam Bộ, nắng rực rỡ, cuối tháng chớm mưa chuyển mùa.'],
        5: ['mua_rao', '25–34°C', 'Đầu mùa mưa phương Nam: sáng nắng rực, chiều bất chợt mưa rào mát dịu.'],
        6: ['mua_rao', '25–33°C', 'Gió mùa Tây Nam mang mưa rào nhiệt đới đều đặn vào buổi chiều.'],
        7: ['mua_lon', '25–32°C', 'Mưa rào nặng hạt thường xuất hiện chiều tối, không khí mát mẻ.'],
        8: ['mua_rao', '25–32°C', 'Nắng sáng mưa chiều xen kẽ, mây vần vũ đẹp mắt cuối ngày.'],
        9: ['mua_lon', '24–31°C', 'Cao điểm mùa mưa Nam Bộ và mùa nước nổi miền Tây, mưa lớn dày hạt.'],
        10: ['mua_bao', '24–31°C', 'Đỉnh lượng mưa năm, hay có mưa rào lớn kèm dông chớp buổi chiều.'],
        11: ['mua_rao', '24–31°C', 'Cuối mùa mưa, các cơn mưa thưa dần và gió mát bắt đầu thổi.'],
        12: ['nang_dep', '22–31°C', 'Chuyển sang mùa khô, trời quang nắng dịu, tối se mát rất dễ chịu.'],
      },
    },
  };

  // Danh sách đầy đủ 63 tỉnh thành truyền thống + địa danh nổi tiếng (tự nhận diện cả tên sáp nhập 34 tỉnh 2025)
  const PROVINCES = [
    // Tây Bắc Bộ
    { name: 'Điện Biên', region: 'tay_bac', aliases: ['dien bien phu'] },
    { name: 'Lai Châu', region: 'tay_bac' },
    { name: 'Sơn La', region: 'tay_bac', aliases: ['moc chau'] },
    { name: 'Hòa Bình', region: 'tay_bac', aliases: ['hoa binh', 'mai chau'] },
    { name: 'Lào Cai', region: 'tay_bac', aliases: ['sa pa', 'sapa'] },
    { name: 'Yên Bái', region: 'tay_bac', aliases: ['mu cang chai'] },
    // Đông Bắc Bộ
    { name: 'Hà Giang', region: 'dong_bac', aliases: ['dong van'] },
    { name: 'Cao Bằng', region: 'dong_bac' },
    { name: 'Bắc Kạn', region: 'dong_bac', aliases: ['bac can'] },
    { name: 'Lạng Sơn', region: 'dong_bac', aliases: ['mau son'] },
    { name: 'Tuyên Quang', region: 'dong_bac' },
    { name: 'Thái Nguyên', region: 'dong_bac' },
    { name: 'Phú Thọ', region: 'dong_bac', aliases: ['viet tri'] },
    { name: 'Bắc Giang', region: 'dong_bac' },
    { name: 'Quảng Ninh', region: 'dong_bac', aliases: ['ha long', 'mong cai'] },
    // Đồng bằng Bắc Bộ
    { name: 'Hà Nội', region: 'db_bac_bo', aliases: ['hn', 'thu do', 'hanoi'] },
    { name: 'Hải Phòng', region: 'db_bac_bo', aliases: ['hp', 'cat ba'] },
    { name: 'Bắc Ninh', region: 'db_bac_bo' },
    { name: 'Hải Dương', region: 'db_bac_bo' },
    { name: 'Hưng Yên', region: 'db_bac_bo' },
    { name: 'Thái Bình', region: 'db_bac_bo' },
    { name: 'Nam Định', region: 'db_bac_bo' },
    { name: 'Hà Nam', region: 'db_bac_bo' },
    { name: 'Ninh Bình', region: 'db_bac_bo', aliases: ['trang an'] },
    { name: 'Vĩnh Phúc', region: 'db_bac_bo', aliases: ['tam dao'] },
    // Bắc Trung Bộ
    { name: 'Thanh Hóa', region: 'bac_trung_bo', aliases: ['sam son'] },
    { name: 'Nghệ An', region: 'bac_trung_bo', aliases: ['vinh', 'cua lo'] },
    { name: 'Hà Tĩnh', region: 'bac_trung_bo' },
    { name: 'Quảng Bình', region: 'bac_trung_bo', aliases: ['dong hoi', 'phong nha'] },
    { name: 'Quảng Trị', region: 'bac_trung_bo', aliases: ['dong ha'] },
    { name: 'Huế', region: 'bac_trung_bo', aliases: ['thua thien hue', 'tp hue', 'thanh pho hue'] },
    // Duyên hải Nam Trung Bộ
    { name: 'Đà Nẵng', region: 'nam_trung_bo', aliases: ['dn', 'danang'] },
    { name: 'Quảng Nam', region: 'nam_trung_bo', aliases: ['hoi an', 'tam ky'] },
    { name: 'Quảng Ngãi', region: 'nam_trung_bo', aliases: ['ly son'] },
    { name: 'Bình Định', region: 'nam_trung_bo', aliases: ['quy nhon'] },
    { name: 'Phú Yên', region: 'nam_trung_bo', aliases: ['tuy hoa'] },
    { name: 'Khánh Hòa', region: 'nam_trung_bo', aliases: ['nha trang', 'cam ranh'] },
    // Cực Nam Trung Bộ (tiểu vùng khô hạn)
    { name: 'Ninh Thuận', region: 'cuc_nam_trung_bo', aliases: ['phan rang'] },
    { name: 'Bình Thuận', region: 'cuc_nam_trung_bo', aliases: ['phan thiet', 'mui ne'] },
    // Tây Nguyên
    { name: 'Kon Tum', region: 'tay_nguyen', aliases: ['mang den'] },
    { name: 'Gia Lai', region: 'tay_nguyen', aliases: ['pleiku'] },
    { name: 'Đắk Lắk', region: 'tay_nguyen', aliases: ['dak lak', 'daklak', 'buon ma thuot', 'bmt'] },
    { name: 'Đắk Nông', region: 'tay_nguyen', aliases: ['dak nong', 'gia nghia'] },
    { name: 'Lâm Đồng', region: 'da_lat', aliases: ['da lat', 'dalat', 'bao loc'] },
    // Nam Bộ (Đông Nam Bộ & ĐBSCL)
    { name: 'TP. Hồ Chí Minh', region: 'nam_bo', aliases: ['hcm', 'tphcm', 'tp hcm', 'ho chi minh', 'sai gon', 'saigon', 'sg'] },
    { name: 'Đồng Nai', region: 'nam_bo', aliases: ['bien hoa'] },
    { name: 'Bình Dương', region: 'nam_bo', aliases: ['thu dau mot'] },
    { name: 'Bình Phước', region: 'nam_bo', aliases: ['dong xoai'] },
    { name: 'Tây Ninh', region: 'nam_bo' },
    { name: 'Bà Rịa Vũng Tàu', region: 'nam_bo', aliases: ['vung tau', 'ba ria', 'brvt', 'con dao'] },
    { name: 'Long An', region: 'nam_bo', aliases: ['tan an'] },
    { name: 'Tiền Giang', region: 'nam_bo', aliases: ['my tho'] },
    { name: 'Bến Tre', region: 'nam_bo' },
    { name: 'Vĩnh Long', region: 'nam_bo' },
    { name: 'Trà Vinh', region: 'nam_bo' },
    { name: 'Đồng Tháp', region: 'nam_bo', aliases: ['cao lanh', 'sa dec'] },
    { name: 'An Giang', region: 'nam_bo', aliases: ['long xuyen', 'chau doc'] },
    { name: 'Cần Thơ', region: 'nam_bo', aliases: ['ct', 'cantho'] },
    { name: 'Hậu Giang', region: 'nam_bo', aliases: ['vi thanh'] },
    { name: 'Sóc Trăng', region: 'nam_bo' },
    { name: 'Bạc Liêu', region: 'nam_bo' },
    { name: 'Kiên Giang', region: 'nam_bo', aliases: ['phu quoc', 'rach gia', 'ha tien'] },
    { name: 'Cà Mau', region: 'nam_bo', aliases: ['dat mui'] },
  ].map((p) => ({
    ...p,
    normName: norm(p.name),
    normAll: [norm(p.name), ...(p.aliases || []).map(norm)],
  }));

  const QUICK_PROVINCES = ['Hà Nội', 'Lào Cai', 'Huế', 'Đà Nẵng', 'Lâm Đồng', 'TP. Hồ Chí Minh', 'Cần Thơ'];

  function findProvince(query) {
    const q = norm(query);
    if (!q) return null;
    // 1. Khớp chính xác tên hoặc bí danh
    for (const p of PROVINCES) {
      if (p.normAll.includes(q)) return p;
    }
    // 2. Bỏ tiền tố "tinh", "thanh pho", "tp"
    const stripped = q.replace(/^(tinh|thanh pho|tp)\s+/, '');
    if (stripped && stripped !== q) {
      for (const p of PROVINCES) {
        if (p.normAll.includes(stripped)) return p;
      }
    }
    // 3. Khớp đầu từ
    for (const p of PROVINCES) {
      if (p.normAll.some((a) => a.startsWith(stripped || q))) return p;
    }
    // 4. Khớp chứa trong chuỗi
    for (const p of PROVINCES) {
      if (p.normAll.some((a) => a.includes(stripped || q) || (stripped || q).includes(a))) return p;
    }
    return null;
  }

  function searchProvinces(query, limit = 8) {
    const q = norm(query).replace(/^(tinh|thanh pho|tp)\s+/, '');
    if (!q) {
      return QUICK_PROVINCES.map((n) => findProvince(n)).filter(Boolean);
    }
    const exact = [];
    const prefix = [];
    const partial = [];
    for (const p of PROVINCES) {
      if (p.normAll.some((a) => a === q)) exact.push(p);
      else if (p.normAll.some((a) => a.startsWith(q))) prefix.push(p);
      else if (p.normAll.some((a) => a.includes(q))) partial.push(p);
    }
    return [...exact, ...prefix, ...partial].slice(0, limit);
  }

  function getRegionWeatherTypes(regionId) {
    const reg = CLIMATE_REGIONS[regionId] || CLIMATE_REGIONS.db_bac_bo;
    const seen = new Set();
    const out = [];
    for (let m = 1; m <= 12; m++) {
      const wid = reg.months[m][0];
      if (!seen.has(wid) && WEATHER_TYPES[wid]) {
        seen.add(wid);
        out.push(WEATHER_TYPES[wid]);
      }
    }
    return out;
  }

  /**
   * Trả về trọn bộ thông tin thời tiết thực tế cho (tên tỉnh, tháng 1..12, kiểu thời tiết chọn thử nếu có)
   */
  function resolveWeather(provinceQuery, month = new Date().getMonth() + 1, overrideWeatherId = null) {
    const prov = findProvince(provinceQuery) || findProvince('Hà Nội');
    const reg = CLIMATE_REGIONS[prov.region] || CLIMATE_REGIONS.db_bac_bo;
    const m = Math.max(1, Math.min(12, Math.round(Number(month) || 1)));
    const [naturalId, tempRange, monthNote] = reg.months[m];
    const regionWeathers = getRegionWeatherTypes(reg.id);
    const validOverride =
      overrideWeatherId && WEATHER_TYPES[overrideWeatherId] && regionWeathers.some((w) => w.id === overrideWeatherId)
        ? overrideWeatherId
        : null;
    const activeId = validOverride || naturalId;
    const weather = WEATHER_TYPES[activeId];

    return {
      province: prov.name,
      regionId: reg.id,
      regionName: reg.name,
      regionSummary: reg.summary,
      landscape: reg.landscape,
      month: m,
      tempRange,
      monthNote: validOverride ? weather.desc : monthNote,
      naturalWeatherId: naturalId,
      isOverride: Boolean(validOverride && validOverride !== naturalId),
      regionWeathers,
      weather,
    };
  }

  BanHoc.VietnamWeather = {
    WEATHER_TYPES,
    CLIMATE_REGIONS,
    PROVINCES,
    QUICK_PROVINCES,
    norm,
    findProvince,
    searchProvinces,
    getRegionWeatherTypes,
    resolveWeather,
  };
})(window);

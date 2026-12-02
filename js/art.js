/* EGGILLION — cartoon illustration kit.
 * Every object is a small inline SVG (viewBox 0 0 120 120) in the same style:
 * chunky dark-brown outlines, flat warm fills, one soft highlight. No external images,
 * so nothing can 404. EGG_ART.svg(kind) always returns something (falls back to a crate). */
(function (root) {
  const O = '#30251B';
  const st = `stroke="${O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const P = (d, f) => `<path d="${d}" fill="${f || 'none'}" ${st}/>`;
  const L = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || O}" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const Cc = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${st}/>`;
  const E = (x, y, rx, ry, f, t) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" ${st}${t ? ` transform="${t}"` : ''}/>`;
  const R = (x, y, w, h, rx, f, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${st}${t ? ` transform="${t}"` : ''}/>`;
  const dot = (x, y, r, f, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f || O}"${o ? ` opacity="${o}"` : ''}/>`;
  const shine = (x, y, rx, ry, a) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" opacity=".5" transform="rotate(${a == null ? -35 : a} ${x} ${y})"/>`;
  const T = (x, y, s, txt, f, w) => `<text x="${x}" y="${y}" font-family="Lilita One, Nunito, sans-serif" font-size="${s}" text-anchor="middle" fill="${f || O}"${w ? ` stroke="${O}" stroke-width="${w}" paint-order="stroke"` : ''}>${txt}</text>`;

  const ball = (fill, inner, r) => { r = r || 44; return Cc(60, 60, r, fill) + (inner || '') + shine(60 - r * .4, 60 - r * .45, r * .26, r * .15); };
  const coin = (fill, rim, inner, r) => { r = r || 40; return Cc(60, 60, r, fill) + `<circle cx="60" cy="60" r="${r - 8}" fill="none" stroke="${rim}" stroke-width="3"/>` + (inner || '') + shine(46, 42, 9, 5); };
  const bag = (fill, band, label, sub) => P('M28 26 Q60 16 92 26 L98 104 Q60 112 22 104Z', fill) + L('M30 34 Q60 26 90 34', O, 3) + `<path d="M26 58 Q60 50 94 58 L96 84 Q60 92 24 84Z" fill="${band}" stroke="${O}" stroke-width="3"/>` + T(60, 79, Math.min(17, Math.floor(150 / label.length)), label, '#fff', 3) + (sub ? T(60, 98, 10, sub, O) : '');
  const dumbbell = (lbl, c) => R(14, 34, 22, 52, 6, c) + R(84, 34, 22, 52, 6, c) + R(34, 54, 52, 12, 4, '#9aa3ad') + R(26, 42, 12, 36, 4, c) + R(82, 42, 12, 36, 4, c) + T(60, 50, 13, lbl, O);
  const phone = (w, h, c) => { const x = 60 - w / 2, y = 60 - h / 2; return R(x, y, w, h, 10, c) + `<rect x="${x + 6}" y="${y + 9}" width="${w - 12}" height="${h - 18}" rx="5" fill="#7fd1f5"/>` + `<rect x="${60 - 8}" y="${y + 4}" width="16" height="4" rx="2" fill="${O}"/>` + shine(x + 14, y + 22, 4, 12, 20); };
  const tank = (w, h, label) => { const x = 60 - w / 2; return R(x, 92 - h, w, h, 12, '#9cc9e6') + L(`M${x + 6} ${92 - h * .55} H${x + w - 6}`, '#fff', 3) + `<rect x="${x + 4}" y="${92 - h * .5}" width="${w - 8}" height="${h * .5 - 4}" rx="8" fill="#3f9be0" opacity=".85"/>` + R(x + 8, 92, 8, 14, 2, '#8a6a4a') + R(x + w - 16, 92, 8, 14, 2, '#8a6a4a') + (label ? T(60, 92 - h * .62, 12, label, O) : ''); };

  const A = {
    // ---------- references ----------
    dollarbill: () => R(10, 36, 100, 48, 4, '#cfe8c0') + `<rect x="18" y="43" width="84" height="34" rx="3" fill="none" stroke="#5a8a4a" stroke-width="2.5"/>` + Cc(60, 60, 12, '#e6f3dc') + T(60, 66, 16, '$', '#3f6e33') + T(26, 56, 11, '1', '#3f6e33') + T(94, 74, 11, '1', '#3f6e33'),
    penny: () => coin('#d9844a', '#a95d2b', T(60, 68, 22, '1¢', '#7a3d16')),
    nickel: () => coin('#c9ced3', '#8e969e', T(60, 68, 22, '5¢', '#5a626a')),
    dime: () => coin('#d6dadf', '#8e969e', T(60, 67, 20, '10¢', '#5a626a'), 34),
    quarter: () => coin('#cfd4d9', '#8e969e', T(60, 68, 21, '25¢', '#5a626a'), 42),
    halfdollar: () => coin('#d8dde2', '#8e969e', T(60, 68, 21, '50¢', '#5a626a'), 46),
    dollarcoin: () => coin('#e8c25a', '#b88a1e', T(60, 69, 24, '$1', '#8a6410'), 42),
    goldcoin: () => coin('#ffd447', '#d19a00', P('M60 40 L65 54 L80 54 L68 63 L73 78 L60 69 L47 78 L52 63 L40 54 L55 54Z', '#ffe58a'), 44),
    aa: () => R(26, 48, 66, 26, 6, '#2f2f35') + R(26, 48, 28, 26, 6, '#e3a21a') + R(92, 54, 7, 14, 2, '#c9ced3') + T(72, 66, 11, 'AA', '#fff') + shine(40, 54, 10, 3, 0),
    golfball: () => ball('#fbfbf6', [[46, 52], [60, 46], [74, 52], [52, 64], [68, 64], [60, 78], [44, 74], [76, 74], [60, 60]].map(p => dot(p[0], p[1], 2.6, '#cfcfc5')).join(''), 36),
    butterstick: () => P('M14 58 L44 40 L106 56 L76 76Z', '#fff3a8') + P('M14 58 L14 72 L76 90 L76 76Z', '#ffe680') + P('M76 76 L106 56 L106 70 L76 90Z', '#f5d65a') + L('M30 63 L90 78', '#d9b93a', 2),
    baseball: () => ball('#fbfaf3', L('M33 30 Q52 60 33 90', '#d33', 3) + L('M87 30 Q68 60 87 90', '#d33', 3) + [36, 46, 56, 66, 76, 86].map(y => L(`M${40 + (y > 60 ? -(y - 60) * .25 : (60 - y) * -.25) } ${y} l7 -3`, '#d33', 2)).join('')),
    butterbox: () => P('M16 46 L48 30 L104 46 L72 62Z', '#ffe680') + P('M16 46 L16 84 L72 100 L72 62Z', '#fff7d6') + P('M72 62 L104 46 L104 84 L72 100Z', '#f2e2a8') + T(44, 84, 11, 'BUTTER', '#3a6fb0') + T(44, 95, 8, '1 LB', O),
    sugarbag: () => bag('#fbf7ee', '#3f8fd8', 'SUGAR', '2 LB'),
    flourbag: () => bag('#fbf7ee', '#d8553f', 'FLOUR', '5 LB'),
    jug: () => P('M38 30 L62 30 L66 40 L88 46 Q96 50 96 60 L96 100 Q96 106 90 106 L36 106 Q30 106 30 100 L30 46 Q30 38 38 36Z', '#d9f0fb') + R(42, 18, 18, 12, 3, '#3f8fd8') + `<path d="M34 64 L92 64 L92 100 Q92 102 90 102 L36 102 Q34 102 34 100Z" fill="#7cc4ef" opacity=".7"/>` + P('M72 46 Q86 46 86 60', 'none') + shine(42, 56, 4, 12, 0),
    dumbbell10: () => dumbbell('10 LB', '#4a4f58'),
    dumbbell20: () => dumbbell('20 LB', '#3d434c'),
    kettlebell: () => P('M40 44 Q40 18 60 18 Q80 18 80 44', 'none') + `<path d="M40 44 Q40 18 60 18 Q80 18 80 44" fill="none" stroke="#3d434c" stroke-width="9" stroke-linecap="round"/>` + P('M40 44 Q40 18 60 18 Q80 18 80 44', 'none') + Cc(60, 72, 34, '#3d434c') + R(42, 98, 36, 8, 3, '#2a2e34') + T(60, 78, 16, '35', '#ffd85a') + shine(46, 58, 8, 5),
    dogfood: () => bag('#e8a33d', '#7a4a1e', 'DOG FOOD', '50 LB') + P('M50 36 q10 -10 20 0 q-10 8 -20 0Z', '#fff'),
    cement: () => P('M16 34 L104 34 L108 98 L12 98Z', '#c8c2b4') + L('M16 34 L20 42 L100 42 L104 34', O, 3) + R(30, 52, 60, 30, 4, '#f0ece2') + T(60, 66, 12, 'CEMENT', O) + T(60, 78, 10, '94 LB', O),
    drum: () => R(30, 22, 60, 84, 8, '#2f7fd0') + L('M30 46 H90 M30 82 H90', '#1d5a99', 4) + E(60, 22, 30, 6, '#3f93e6') + dot(72, 22, 3, O) + shine(40, 60, 4, 14, 0),
    tank: () => tank(80, 62),
    bigtank: () => R(18, 30, 84, 62, 30, '#d7e3ea') + `<rect x="24" y="58" width="72" height="30" rx="14" fill="#5bb0ea" opacity=".8"/>` + R(26, 92, 10, 14, 2, '#8a6a4a') + R(84, 92, 10, 14, 2, '#8a6a4a') + T(60, 54, 12, '1,000 GAL', O) + R(54, 24, 12, 8, 2, '#9aa3ad'),
    cube: () => P('M22 44 L60 26 L98 44 L60 62Z', '#bfe6fb') + P('M22 44 L22 88 L60 106 L60 62Z', '#58b4ec') + P('M60 62 L98 44 L98 88 L60 106Z', '#3e98d4') + L('M30 58 q6 -4 12 0 q6 4 12 0', '#fff', 2.5) + T(80, 82, 13, '1 m³', '#fff', 2),
    watertruck: () => R(10, 40, 70, 40, 18, '#cfd8de') + R(80, 50, 30, 30, 6, '#e8553f') + `<rect x="86" y="55" width="16" height="12" rx="3" fill="#bfe6fb"/>` + Cc(28, 86, 11, '#3a3a40') + Cc(64, 86, 11, '#3a3a40') + Cc(96, 86, 11, '#3a3a40') + T(45, 66, 13, 'WATER', '#2f7fd0'),
    semi: () => R(6, 34, 76, 46, 4, '#f3f0e6') + R(82, 44, 30, 36, 6, '#e8553f') + `<rect x="88" y="50" width="16" height="12" rx="3" fill="#bfe6fb"/>` + [20, 36, 72, 96].map(x => Cc(x, 86, 9, '#3a3a40')).join('') + L('M14 46 H74', '#d9d3c4', 3) + T(44, 66, 12, '80,000 LB', '#e8553f'),
    watertower: () => P('M34 20 Q60 8 86 20 L90 56 Q60 66 30 56Z', '#9fc7e4') + L('M34 30 Q60 22 86 30', '#fff', 3) + L('M40 60 L32 112 M80 60 L88 112 M52 62 L50 112 M68 62 L70 112 M36 84 L84 84', '#8a6a4a', 4) + T(60, 46, 12, 'WATER', '#2f6fa0'),

    // ---------- sports ----------
    bowling: () => ball('#3c4f7a', dot(70, 44, 6, '#1c2538') + dot(84, 54, 6, '#1c2538') + dot(72, 62, 6, '#1c2538') + `<path d="M30 76 q16 10 34 6" fill="none" stroke="#5f77a8" stroke-width="5" stroke-linecap="round" opacity=".7"/>`),
    shotput: () => ball('#7d838c', `<circle cx="72" cy="74" r="18" fill="#6a7079" opacity=".6"/>`),
    discus: () => E(60, 64, 48, 20, '#8a5a2b') + E(60, 60, 48, 20, '#c98a4a') + E(60, 60, 18, 8, '#c9ced3') + shine(40, 54, 10, 3, 0),
    javelin: () => L('M14 104 L106 16', O, 9) + L('M14 104 L106 16', '#e8e2d2', 5) + P('M98 18 L110 10 L104 24Z', '#9aa3ad') + L('M48 72 L60 60', '#3a6fb0', 10) + L('M48 72 L60 60', O, 1) ,
    basketball: () => ball('#ee8a32', L('M60 16 V104 M16 60 H104', O, 3) + L('M30 26 Q48 60 30 94 M90 26 Q72 60 90 94', O, 3)),
    football: () => E(60, 60, 50, 30, '#9a5a2c', 'rotate(-30 60 60)') + L('M38 70 Q60 56 82 50', '#fff', 3) + [0, 1, 2, 3, 4].map(i => L(`M${50 + i * 6} ${66 - i * 3} l-3 -8`, '#fff', 3)).join('') + L('M26 68 l8 -10 M86 52 l8 -10', '#fff', 3) + shine(48, 44, 10, 4),
    soccer: () => ball('#fbfbf6', P('M60 46 L73 55 L68 70 L52 70 L47 55Z', '#2b2b2b') + L('M60 46 L60 18 M73 55 L98 46 M68 70 L84 92 M52 70 L36 92 M47 55 L22 46', O, 3) + `<path d="M50 18 L60 16 L70 18 L68 22 L52 22Z" fill="#2b2b2b"/><path d="M98 42 L104 56 L98 50Z" fill="#2b2b2b"/>`),
    tennis: () => ball('#cfe23d', L('M26 34 Q54 60 26 88', '#fff', 5) + L('M94 34 Q66 60 94 88', '#fff', 5), 40),
    pingpong: () => ball('#ff9b3d', T(60, 66, 12, '★★★', '#fff3e0'), 30) + `<ellipse cx="60" cy="104" rx="26" ry="4" fill="${O}" opacity=".15"/>`,
    puck: () => E(60, 72, 44, 16, '#1d1d22') + `<rect x="16" y="54" width="88" height="18" fill="#1d1d22"/>` + L('M16 54 V72 M104 54 V72', O, 4) + E(60, 54, 44, 16, '#2c2c33') + L('M40 52 l40 4', '#555', 2),
    volleyball: () => ball('#fbfbf6', L('M60 16 Q48 52 82 92 M24 40 Q60 48 96 34 M30 86 Q56 64 60 16', O, 3) + `<path d="M24 40 Q60 48 96 34 Q90 24 82 20 Q60 30 34 28Z" fill="#ffd447" opacity=".7"/><path d="M30 86 Q56 64 60 16 Q46 18 36 26 Q40 60 22 74Z" fill="#3f8fd8" opacity=".6"/>`),
    curling: () => E(60, 84, 46, 14, '#6c727a') + `<rect x="14" y="62" width="92" height="22" fill="#6c727a"/>` + L('M14 62 V84 M106 62 V84', O, 4) + E(60, 62, 46, 14, '#9aa1a9') + R(44, 40, 14, 20, 4, '#e8553f') + P('M50 42 Q50 30 66 30 L90 30', 'none') + `<path d="M50 42 Q50 30 66 30 L90 30" fill="none" stroke="#e8553f" stroke-width="8" stroke-linecap="round"/>` + L('M50 42 Q50 30 66 30 L90 30', O, 1.5),
    barbell: () => L('M6 60 H114', '#9aa3ad', 7) + L('M6 60 H114', O, 1.5) + R(14, 44, 10, 32, 3, '#c9ced3') + R(96, 44, 10, 32, 3, '#c9ced3') + L('M40 56 V64 M80 56 V64', O, 2) + `<path d="M44 58 h32" stroke="#7d838c" stroke-width="2" stroke-dasharray="2 2"/>`,
    bowlingpin: () => P('M60 10 Q72 10 72 26 Q72 36 66 44 Q86 64 82 92 Q80 108 60 110 Q40 108 38 92 Q34 64 54 44 Q48 36 48 26 Q48 10 60 10Z', '#fbfbf6') + `<path d="M52 34 h16 M50 40 h20" stroke="#d33" stroke-width="4"/>` + shine(52, 70, 5, 14, 10),
    shuttlecock: () => P('M30 22 L90 22 L72 76 L48 76Z', '#fbfbf6') + L('M40 22 L52 76 M60 22 V76 M80 22 L68 76 M36 40 H84', '#cfcfc5', 2) + P('M48 76 L72 76 Q76 104 60 104 Q44 104 48 76Z', '#e8c27a') + L('M48 82 H72', '#d33', 4),
    frisbee: () => E(60, 66, 50, 22, '#3f8fd8') + E(60, 60, 50, 22, '#5aa8ee') + E(60, 60, 30, 12, 'none') + shine(38, 52, 12, 3, -8),
    cricket: () => ball('#b3262e', L('M24 46 Q60 66 96 46', '#f3e1c0', 3) + L('M24 52 Q60 72 96 52', '#f3e1c0', 2), 40),
    softball: () => ball('#e8f25a', L('M33 30 Q52 60 33 90', '#d33', 3) + L('M87 30 Q68 60 87 90', '#d33', 3)),
    lacrosse: () => L('M26 108 L62 54', '#c9ced3', 7) + L('M26 108 L62 54', O, 1.5) + P('M56 54 Q46 20 74 12 Q102 10 98 42 Q92 60 66 60Z', 'none') + L('M62 50 L88 20 M70 54 L96 30 M60 38 L94 44', '#bba', 1.8) + Cc(78, 80, 16, '#fbfbf6') + shine(72, 74, 4, 2),

    // ---------- famous objects ----------
    stanleycup: () => P('M34 16 L86 16 Q84 38 60 40 Q36 38 34 16Z', '#dfe5ea') + R(52, 40, 16, 8, 2, '#c9d1d8') + P('M46 48 L74 48 L78 62 L42 62Z', '#d6dde3') + P('M40 62 L80 62 L84 78 L36 78Z', '#cdd5dc') + P('M32 78 L88 78 L92 108 L28 108Z', '#c4ccd4') + L('M34 88 H86 M33 98 H87', '#9aa5af', 2) + shine(46, 24, 8, 3, 0),
    lombardi: () => E(60, 30, 18, 26, '#dfe5ea', 'rotate(30 60 30)') + L('M52 22 l14 10', '#9aa5af', 2) + P('M54 52 L66 52 L72 92 L48 92Z', '#d6dde3') + R(40, 92, 40, 16, 3, '#cdd5dc') + shine(52, 22, 4, 8, 30),
    oscar: () => P('M60 12 Q68 12 68 20 Q68 26 64 28 L70 34 L68 72 L64 86 L56 86 L52 72 L50 34 L56 28 Q52 26 52 20 Q52 12 60 12Z', '#f2c230') + L('M54 40 L66 40 M60 40 V80', '#c99a12', 2) + R(44, 86, 32, 8, 3, '#f2c230') + R(38, 94, 44, 16, 3, '#2b2b2b') + shine(56, 22, 2, 5, 0),
    worldcup: () => P('M44 108 L76 108 L72 92 L48 92Z', '#2e9b5a') + P('M48 92 Q36 70 44 52 Q50 40 46 30 Q58 40 60 30 Q62 40 74 30 Q70 40 76 52 Q84 70 72 92Z', '#f2c230') + Cc(60, 24, 16, '#ffd447') + L('M46 22 Q60 30 74 22 M52 12 Q60 24 52 38', '#c99a12', 2) + L('M50 62 Q60 50 70 62 M52 78 Q60 68 68 78', '#c99a12', 2),
    medal: () => P('M42 10 L56 52 L64 52 L78 10Z', '#3f6fd0') + L('M50 10 L60 44 L70 10', '#fff', 3) + Cc(60, 76, 32, '#f2c230') + P('M60 58 L76 67 L76 85 L60 94 L44 85 L44 67Z', '#8a8f96') + Cc(60, 76, 5, '#c9ced3') + shine(46, 62, 6, 3),
    libertybell: () => R(56, 6, 8, 12, 2, '#6a4a2a') + P('M36 28 Q36 16 60 16 Q84 16 84 28 L88 70 Q90 86 104 92 L16 92 Q30 86 32 70Z', '#b8834a') + R(14, 90, 92, 10, 4, '#a87038') + L('M64 92 L60 76 L66 64 L60 52', O, 3) + L('M38 40 H82', '#8a5a2b', 2) + shine(46, 36, 4, 12, 10) + Cc(60, 104, 6, '#6a4a2a'),
    diamond: () => P('M30 44 L44 26 L76 26 L90 44 L60 100Z', '#6fb6ff') + L('M30 44 H90 M44 26 L52 44 L60 26 L68 44 L76 26 M52 44 L60 100 L68 44', '#3f7fd0', 2.5) + shine(48, 34, 5, 2, 0) + `<path d="M96 22 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#fff"/>`,
    pumpkin: () => E(60, 70, 52, 38, '#f08a24') + E(40, 70, 20, 36, '#f59a3a') + E(80, 70, 20, 36, '#f59a3a') + E(60, 70, 16, 38, '#ffab4a') + P('M56 34 Q54 20 62 14 L68 18 Q62 24 64 34Z', '#6aa33a') + L('M64 16 q14 -6 18 6', '#6aa33a', 3),

    // ---------- money ----------
    goldbar: () => P('M14 84 L30 50 L90 50 L106 84Z', '#e0a82a') + P('M30 50 L38 36 L82 36 L90 50Z', '#ffd447') + L('M38 36 L30 50 M82 36 L90 50', O, 3) + T(60, 76, 13, '999.9', '#8a6410') + shine(48, 42, 10, 3, 0),
    cash: () => [0, 1, 2, 3].map(i => R(14 + i * 3, 70 - i * 14, 84, 26, 3, '#cfe8c0') + `<rect x="${44 + i * 3}" y="${73 - i * 14}" width="24" height="20" fill="#f5e6b8" stroke="${O}" stroke-width="2"/>` + T(30 + i * 3, 87 - i * 14, 13, '$100', '#3f6e33')).join(''),

    // ---------- food ----------
    eggcarton: () => [0, 1, 2, 3, 4, 5].map(i => E(20 + i * 16, 52, 8, 11, '#fff3dc')).join('') + P('M8 58 L112 58 L106 92 L14 92Z', '#d8c8a8') + [0, 1, 2, 3, 4].map(i => L(`M${28 + i * 16} 62 V88`, '#b8a888', 2)).join(''),
    jumboegg: () => P('M60 12 C84 12 96 50 96 72 C96 96 80 108 60 108 C40 108 24 96 24 72 C24 50 36 12 60 12Z', '#fff3dc') + dot(74, 46, 3, '#d9c7a0') + dot(48, 80, 2.5, '#d9c7a0') + dot(70, 88, 2, '#d9c7a0') + shine(44, 40, 6, 14, 20),
    flourcup: () => P('M24 40 L96 40 L88 102 Q86 108 80 108 L40 108 Q34 108 32 102Z', '#c9e6f5') + P('M24 40 Q32 22 50 28 Q60 16 72 26 Q90 22 96 40Z', '#fffdf6') + P('M96 52 Q112 54 110 70 Q108 84 92 82', 'none') + L('M38 60 H50 M36 76 H48 M34 92 H46', '#3f8fd8', 2.5),
    chocbar: () => R(10, 36, 100, 48, 6, '#5a3016') + `<rect x="14" y="44" width="92" height="32" rx="3" fill="#7a4524"/>` + [0, 1, 2, 3, 4, 5].map(i => `<rect x="${17 + i * 15}" y="47" width="12" height="11" rx="2" fill="#8a5530" stroke="#4a2410" stroke-width="1.5"/><rect x="${17 + i * 15}" y="61" width="12" height="11" rx="2" fill="#8a5530" stroke="#4a2410" stroke-width="1.5"/>`).join(''),
    snickers: () => R(8, 40, 104, 40, 10, '#6a3a1a') + `<path d="M8 46 Q60 38 112 46" fill="none" stroke="#a86a3a" stroke-width="3"/>` + [24, 44, 64, 84, 100].map(x => `<ellipse cx="${x}" cy="56" rx="5" ry="3" fill="#c9965a" opacity=".8"/>`).join('') + L('M20 70 q10 -4 20 0 q10 4 20 0 q10 -4 20 0 q10 4 20 0', '#4a2410', 2),
    oreo: () => E(60, 74, 44, 14, '#2a2420') + `<rect x="16" y="62" width="88" height="10" fill="#f6f1e8"/>` + L('M16 62 V72 M104 62 V72', O, 4) + E(60, 58, 44, 14, '#2a2420') + Cc(60, 58, 8, 'none') + [36, 84, 60].map(x => dot(x, 56, 2.2, '#4a403a')).join(''),
    spam: () => P('M18 48 L102 48 L102 92 Q102 98 96 98 L24 98 Q18 98 18 92Z', '#2f5aa8') + E(60, 48, 42, 10, '#c9ced3') + `<rect x="26" y="62" width="68" height="24" rx="4" fill="#f2c230" stroke="${O}" stroke-width="2.5"/>` + `<rect x="34" y="68" width="52" height="12" rx="3" fill="#e88a8a" stroke="${O}" stroke-width="2"/>`,

    // ---------- animals ----------
    goldenretriever: () => P('M30 104 Q24 70 40 54 L44 40 Q34 34 34 22 Q36 12 50 12 Q64 12 70 22 Q76 32 70 42 L74 56 Q92 70 86 104Z', '#e5a64a') + P('M36 20 Q22 24 26 46 Q34 44 40 34Z', '#c98a32') + P('M66 20 Q80 24 76 46 Q68 44 64 34Z', '#c98a32') + dot(46, 26, 3) + dot(58, 26, 3) + E(52, 36, 6, 4, O) + L('M52 40 Q52 46 46 46 M52 40 Q52 46 58 46', O, 2) + P('M94 96 Q110 84 104 66', 'none') + L('M44 104 V92 M74 104 V92', O, 3),
    chihuahua: () => P('M38 106 Q34 82 44 70 Q30 62 32 46 Q34 34 50 32 L40 10 L58 28 Q62 26 66 28 L84 10 L74 32 Q90 34 90 48 Q90 62 76 70 Q86 82 82 106Z', '#e8c08a') + P('M44 14 L52 28 L46 30Z', '#f5a0a0') + P('M80 14 L72 28 L78 30Z', '#f5a0a0') + Cc(52, 48, 6, '#2b2116') + Cc(72, 48, 6, '#2b2116') + dot(54, 46, 2, '#fff') + dot(74, 46, 2, '#fff') + E(62, 60, 4, 3, O) + L('M48 106 V94 M72 106 V94', O, 3),
    pandacub: () => E(62, 74, 36, 24, '#fbf7f2') + Cc(34, 60, 18, '#fbf7f2') + Cc(24, 46, 6, '#2b2b2b') + Cc(44, 44, 6, '#2b2b2b') + E(28, 60, 6, 4, '#2b2b2b', 'rotate(-20 28 60)') + E(41, 60, 6, 4, '#2b2b2b', 'rotate(20 41 60)') + L('M26 60 q2 -2 4 0 M39 60 q2 -2 4 0', '#fff', 1.5) + dot(34, 68, 2.5) + E(44, 92, 9, 6, '#2b2b2b') + E(82, 94, 9, 6, '#2b2b2b') + P('M60 56 Q76 50 92 58', 'none') + `<path d="M60 52 Q76 46 94 56 Q90 64 60 62Z" fill="#2b2b2b"/>` + `<text x="92" y="36" font-family="Lilita One,sans-serif" font-size="14" fill="${O}">z</text><text x="102" y="24" font-family="Lilita One,sans-serif" font-size="10" fill="${O}">z</text>`,
    whaleheart: () => P('M60 104 Q22 80 18 54 Q16 32 36 28 Q52 26 60 42 Q68 26 84 28 Q104 32 102 54 Q98 80 60 104Z', '#d6455a') + P('M46 30 L44 10 L56 10 L56 34', '#c2364b') + P('M64 34 L66 8 L80 12 L74 30', '#3f6fd0') + L('M40 60 Q52 70 48 86 M74 50 Q70 66 82 74', '#a82a3e', 3) + shine(36, 44, 8, 4),

    // ---------- tech ----------
    phone: () => phone(46, 88, '#2f3138'),
    phonebig: () => phone(54, 98, '#6b6a66'),
    earbud: () => E(56, 44, 20, 18, '#fbfbf6') + E(44, 42, 7, 8, '#cfd4d9') + P('M64 56 L74 98 Q76 104 70 106 Q64 106 62 100 L54 60Z', '#fbfbf6') + dot(70, 100, 3, '#9aa3ad') + shine(58, 36, 6, 3),
    laptop: () => R(22, 20, 76, 54, 6, '#c9ced3') + `<rect x="28" y="26" width="64" height="42" rx="3" fill="#7fd1f5"/>` + P('M8 80 L22 74 L98 74 L112 80 L112 86 Q112 90 106 90 L14 90 Q8 90 8 86Z', '#d6dadf') + L('M50 82 H70', '#9aa3ad', 3),
    switch: () => R(14, 38, 20, 48, 10, '#e8463f') + R(86, 38, 20, 48, 10, '#2fb5e8') + R(32, 38, 56, 48, 3, '#2a2a2e') + `<rect x="36" y="42" width="48" height="40" rx="2" fill="#7fd1f5"/>` + dot(24, 52, 4, O) + dot(96, 70, 4, O) + dot(24, 72, 2.5, O) + dot(96, 50, 2.5, O),
    xbox: () => R(34, 14, 52, 96, 6, '#2a2c30') + E(60, 14, 26, 0.1, 'none') + Cc(60, 22, 14, '#1d1f22') + `<circle cx="60" cy="22" r="9" fill="#5fd068" opacity=".55"/>` + dot(42, 100, 2.5, '#5fd068') + L('M40 40 V100', '#3a3d42', 2),
    tablet: () => R(26, 14, 68, 92, 10, '#c9ced3') + `<rect x="32" y="20" width="56" height="80" rx="4" fill="#7fd1f5"/>` + dot(60, 17, 1.5, O) + shine(42, 34, 4, 12, 20),
    vr: () => R(16, 42, 88, 40, 16, '#f3f3f0') + `<rect x="24" y="50" width="72" height="24" rx="10" fill="#2a2a2e"/>` + dot(44, 62, 5, '#5a5a62') + dot(76, 62, 5, '#5a5a62') + L('M16 58 Q6 60 8 74 M104 58 Q114 60 112 74', '#9aa3ad', 6) + L('M30 42 Q60 22 90 42', '#9aa3ad', 6),
    airtag: () => Cc(60, 60, 36, '#fbfbf6') + `<circle cx="60" cy="60" r="22" fill="#e6e8ea"/>` + P('M60 50 q8 -10 14 -2', 'none') + shine(44, 42, 8, 4),
    pencil: () => L('M18 102 L98 22', O, 12) + L('M18 102 L98 22', '#fbfbf6', 8) + P('M98 22 L108 12 L102 26Z', '#9aa3ad') + L('M30 90 L38 82', '#cfd4d9', 6),
    ps5: () => P('M40 10 Q54 8 56 20 L58 108 L34 108 Q28 70 40 10Z', '#fbfbf6') + R(56, 20, 10, 88, 3, '#2a2a2e') + P('M80 10 Q66 8 64 20 L62 108 L86 108 Q92 70 80 10Z', '#fbfbf6'),

    // ---------- household ----------
    ream: () => P('M12 50 L60 34 L108 50 L60 66Z', '#fdfcf8') + P('M12 50 L12 78 L60 94 L60 66Z', '#4a8fd8') + P('M60 66 L108 50 L108 78 L60 94Z', '#3a7ac0') + `<path d="M22 64 L52 74" stroke="#fff" stroke-width="3"/>` + T(36, 86, 8, '500 SHEETS', '#fff'),
    sheet: () => P('M30 10 L80 10 L94 24 L94 110 L30 110Z', '#fdfcf8') + P('M80 10 L80 24 L94 24', '#e6e2d6') + L('M40 40 H84 M40 52 H84 M40 64 H76 M40 76 H84 M40 88 H66', '#cfd8e0', 3),
    envelope: () => R(12, 30, 96, 62, 5, '#fdfaf0') + L('M14 34 L60 66 L106 34', O, 3) + R(84, 38, 16, 18, 2, '#e8553f') + `<path d="M88 42 h8 v10 h-8z" fill="#fff" opacity=".6"/>`,
    suitcase: () => R(22, 34, 76, 70, 10, '#3f8fd8') + P('M46 34 L46 20 Q46 14 52 14 L68 14 Q74 14 74 20 L74 34', 'none') + L('M42 46 V92 M78 46 V92', '#2a6aa8', 4) + Cc(36, 106, 5, O) + Cc(84, 106, 5, O) + R(52, 60, 16, 10, 2, '#f2c230'),
    parcel: () => P('M14 42 L60 24 L106 42 L60 60Z', '#e6c58a') + P('M14 42 L14 92 L60 110 L60 60Z', '#d9b070') + P('M60 60 L106 42 L106 92 L60 110Z', '#c99d5a') + L('M37 33 L83 51 L83 66', '#a87a3a', 5) + `<rect x="22" y="66" width="28" height="16" fill="#fff" transform="skewY(20) translate(0 -14)" stroke="${O}" stroke-width="2"/>`,

    // ---------- vehicles, space, nature ----------
    f1: () => P('M8 74 L20 60 L52 58 L62 46 L74 46 L80 58 L104 62 L112 74Z', '#e03a3a') + R(98, 52, 14, 8, 2, '#2a2a2e') + R(4, 56, 14, 8, 2, '#2a2a2e') + Cc(26, 78, 13, '#2a2a2e') + Cc(92, 78, 13, '#2a2a2e') + dot(26, 78, 4, '#9aa3ad') + dot(92, 78, 4, '#9aa3ad') + Cc(66, 50, 6, '#f2c230') + L('M30 66 H90', '#fff', 3),
    monstertruck: () => P('M24 52 L36 32 L78 32 L90 52 L104 54 L104 66 L16 66 L16 54Z', '#3fb35a') + `<path d="M40 36 L74 36 L82 50 L34 50Z" fill="#bfe6fb"/>` + R(30, 64, 60, 8, 2, '#7d838c') + Cc(30, 88, 22, '#2a2a2e') + Cc(90, 88, 22, '#2a2a2e') + Cc(30, 88, 8, '#9aa3ad') + Cc(90, 88, 8, '#9aa3ad') + L('M40 44 l8 -6 M60 44 l8 -6', '#f2c230', 3),
    rover: () => R(26, 46, 68, 22, 4, '#f3f0e6') + L('M72 46 V24 M72 24 h16', O, 4) + R(84, 16, 18, 12, 3, '#c9ced3') + L('M30 68 L22 82 M60 68 V82 M90 68 L98 82 M22 82 H98', O, 4) + Cc(22, 90, 9, '#7d838c') + Cc(60, 90, 9, '#7d838c') + Cc(98, 90, 9, '#7d838c') + R(32, 38, 28, 8, 2, '#3f6fd0') + `<path d="M0 102 Q60 94 120 102 V120 H0Z" fill="#d9774a" opacity=".6"/>`,
    jumbojet: () => P('M8 62 Q8 52 22 52 L96 52 Q114 54 114 60 Q114 66 96 68 L22 68 Q8 68 8 62Z', '#f3f3f0') + P('M22 52 Q24 40 40 40 L56 52Z', '#f3f3f0') + P('M50 66 L76 98 L88 98 L72 66Z', '#cfd4d9') + P('M52 54 L78 26 L88 26 L72 54Z', '#cfd4d9') + P('M96 52 L108 32 L114 32 L110 56Z', '#3f6fd0') + [30, 40, 50, 60, 70, 80].map(x => dot(x, 59, 2.2, '#3f8fd8')).join('') + E(68, 88, 7, 4, '#9aa3ad'),
    iss: () => R(48, 52, 24, 16, 3, '#e6e8ea') + L('M10 60 H110', '#9aa3ad', 5) + [12, 32, 76, 96].map(x => `<rect x="${x}" y="22" width="14" height="30" rx="1" fill="#3f6fd0" stroke="${O}" stroke-width="3"/><rect x="${x}" y="68" width="14" height="30" rx="1" fill="#3f6fd0" stroke="${O}" stroke-width="3"/>`).join('') + L('M19 52 V68 M39 52 V68 M83 52 V68 M103 52 V68', O, 3) + Cc(60, 60, 5, '#f2c230'),
    hailstone: () => P('M58 16 Q76 12 88 26 Q104 30 102 50 Q110 66 98 80 Q96 100 74 102 Q60 112 44 102 Q22 102 20 82 Q8 66 18 50 Q16 28 36 24 Q46 12 58 16Z', '#e3f3fb') + `<path d="M40 40 Q60 30 80 44 Q86 62 72 78 Q50 84 38 66 Q32 52 40 40Z" fill="#c4e4f5"/>` + shine(40, 36, 10, 5),
    wienermobile: () => P('M10 66 Q10 44 32 44 L88 44 Q110 44 110 66 Q110 82 88 82 L32 82 Q10 82 10 66Z', '#e9a24c') + P('M18 62 Q18 34 60 34 Q102 34 102 62 Q102 72 92 72 L28 72 Q18 72 18 62Z', '#c9452e') + `<path d="M26 54 Q44 46 60 54 Q76 62 94 54" fill="none" stroke="#f2c230" stroke-width="4" stroke-linecap="round"/>` + R(40, 40, 22, 10, 4, '#7fd1f5') + Cc(32, 88, 9, '#3b3b3b') + Cc(88, 88, 9, '#3b3b3b') + dot(32, 88, 3, '#c9ced3') + dot(88, 88, 3, '#c9ced3') + shine(44, 40, 12, 4, -8),
    zamboni: () => R(14, 38, 72, 46, 8, '#e9eef2') + P('M86 50 L104 50 Q110 50 110 58 L110 84 L86 84Z', '#3f6fd0') + R(22, 26, 30, 14, 4, '#e9eef2') + L('M26 26 V18 H48 V26', O, 3) + R(90, 56, 14, 12, 3, '#7fd1f5') + L('M24 62 H76', '#3f6fd0', 5) + Cc(30, 90, 10, '#3b3b3b') + Cc(78, 90, 10, '#3b3b3b') + `<path d="M4 102 H116" stroke="#bfe6f7" stroke-width="6" stroke-linecap="round"/>` + shine(30, 46, 10, 4, -10),
    crunchwrap: () => P('M60 16 L98 38 L98 82 L60 104 L22 82 L22 38Z', '#e8c98a') + L('M60 16 L60 60 M98 38 L60 60 M98 82 L60 60 M60 104 L60 60 M22 82 L60 60 M22 38 L60 60', '#c79a4e', 3) + `<path d="M34 50 L50 44 M70 44 L86 50 M86 72 L70 78 M50 78 L34 72" stroke="#b5722e" stroke-width="3" stroke-linecap="round"/>` + shine(40, 34, 12, 5, -30),
    twinkie: () => P('M16 70 Q16 44 40 44 H80 Q104 44 104 70 Q104 88 80 88 H40 Q16 88 16 70Z', '#f2c14e') + L('M34 58 Q44 52 54 58 M54 58 Q64 52 74 58 M74 58 Q84 52 92 58', '#fff8e6', 4) + dot(38, 72, 2.5, '#c98d2a') + dot(60, 76, 2.5, '#c98d2a') + dot(82, 72, 2.5, '#c98d2a') + shine(36, 52, 10, 4, -10),
    peep: () => P('M30 96 Q22 66 40 50 Q38 26 60 24 Q80 26 78 46 L94 50 L80 58 Q96 74 90 96Z', '#ffe14d') + dot(66, 40, 4) + P('M78 46 L94 50 L80 56Z', '#3b2a1a') + L('M44 74 Q56 66 66 76', '#e8c22e', 3) + shine(48, 36, 8, 4),
    heisman: () => R(30, 88, 60, 18, 4, '#5a3d2b') + P('M46 88 L50 70 L40 54 Q38 44 48 40 L62 44 L70 30 Q74 24 80 28 L92 36 L88 42 L76 38 L70 52 L74 66 L84 88Z', '#b8863b') + Cc(66, 22, 8, '#b8863b') + E(42, 48, 9, 6, '#a5772f') + shine(56, 54, 4, 10, 20),
    peloton: () => P('M34 98 H96', '#000') + L('M40 98 L56 58 L84 58 L80 98', O, 5) + Cc(76, 82, 14, '#3a3a3a') + R(44, 50, 22, 8, 4, '#2b2b2b') + L('M84 58 L90 30', O, 5) + R(80, 14, 30, 20, 3, '#1f2a36') + `<rect x="84" y="18" width="22" height="12" rx="2" fill="#7fd1f5"/>` + L('M86 36 H100', O, 5),
    moonbuggy: () => R(22, 56, 76, 16, 4, '#c9ced3') + Cc(32, 80, 13, '#6b6b6b') + Cc(88, 80, 13, '#6b6b6b') + Cc(32, 80, 5, '#c9ced3') + Cc(88, 80, 5, '#c9ced3') + R(40, 42, 14, 14, 3, '#e8e2d0') + R(60, 42, 14, 14, 3, '#e8e2d0') + L('M82 56 V28', O, 3) + P('M70 28 Q82 14 94 28Z', '#e6e8ea') + L('M10 98 Q60 90 110 98', '#a8a8a8', 4),
    hubble: () => R(36, 40, 50, 30, 10, '#d6dadf', 'rotate(-20 60 60)') + R(80, 26, 18, 28, 4, '#e8c56a', 'rotate(-20 60 60)') + R(8, 50, 30, 14, 2, '#3f6fb3', 'rotate(-20 60 60)') + R(84, 66, 30, 14, 2, '#3f6fb3', 'rotate(-20 60 60)') + E(38, 70, 8, 12, '#2b2b2b', 'rotate(-20 38 70)') + shine(56, 46, 10, 4, -20),
    donut: () => Cc(60, 62, 44, '#d9a45a') + P('M20 56 Q24 22 60 20 Q96 22 100 56 Q96 76 84 70 Q74 84 60 76 Q46 86 36 72 Q22 78 20 56Z', '#f6e7c8') + Cc(60, 60, 13, '#9ed8f5') + shine(40, 36, 12, 5),
    emmy: () => R(38, 92, 44, 14, 4, '#3b3b3b') + P('M48 92 L52 64 Q60 58 68 64 L72 92Z', '#f2c230') + P('M58 64 Q40 52 26 22 Q46 30 58 50Z', '#f2c230') + P('M62 64 Q80 52 94 22 Q74 30 62 50Z', '#f2c230') + Cc(60, 54, 6, '#f2c230') + L('M60 48 V24', O, 4) + `<ellipse cx="60" cy="22" rx="12" ry="5" fill="none" stroke="${O}" stroke-width="3"/><ellipse cx="60" cy="22" rx="12" ry="5" fill="none" stroke="${O}" stroke-width="3" transform="rotate(60 60 22)"/><ellipse cx="60" cy="22" rx="12" ry="5" fill="none" stroke="${O}" stroke-width="3" transform="rotate(-60 60 22)"/>` + shine(50, 74, 3, 8, 10),
    lego: () => R(14, 50, 92, 46, 6, '#e23b2e') + [26, 48, 70, 92].map(x => R(x - 8, 36, 16, 16, 4, '#e23b2e') + `<ellipse cx="${x}" cy="38" rx="6" ry="2" fill="#fff" opacity=".35"/>`).join('') + L('M18 92 H102', '#a8261c', 3) + shine(26, 62, 10, 4, -10),
    crate: () => R(20, 24, 80, 80, 6, '#d9a45a') + L('M20 44 H100 M20 84 H100 M26 30 L94 98', '#a8722e', 4) + T(60, 72, 30, '?', '#fff', 4),
  };

  function svg(kind, cls) {
    const f = A[kind] || A.crate;
    return `<svg viewBox="0 0 120 120" class="${cls || 'art'}" aria-hidden="true" focusable="false">${f()}</svg>`;
  }
  const api = { svg, kinds: Object.keys(A), has: k => !!A[k] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EGG_ART = api;
})(typeof window !== 'undefined' ? window : globalThis);

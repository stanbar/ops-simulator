// Original pixel portraits, painted on a 32-unit grid.
const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const ink = '#101529',
  white = '#f4f4fd';
const palettes = [
  ['#ffbd83', '#cf7258', '#342239', '#804250', '#e87146'],
  ['#f5af83', '#bc6362', '#532f72', '#cb5cb9', '#ff9edd'],
  ['#b86845', '#71353b', '#17162d', '#383049', '#675066'],
  ['#cc815e', '#87434b', '#152c49', '#285690', '#46b6d2'],
  ['#f9b779', '#cd7356', '#843640', '#e5652a', '#ffb43e'],
  ['#f4af8b', '#c36f64', '#403665', '#9695bb', '#e1e9ff'],
  ['#f1a173', '#ae5a44', '#522938', '#9b4e35', '#c57c3c'],
  ['#9b533f', '#5b3040', '#241c39', '#552b4b', '#86456a'],
  ['#ffd0a1', '#d5806c', '#1c193b', '#3a3272', '#7772cd'],
];
export const suits = ['#50e5d3', '#bc9dff', '#ffbf57'];
export function portrait(id) {
  const [skin, shade, dark, hair, glint] = palettes[id];
  const suit = suits[Math.floor(id / 3)];
  const box = rect;
  let s = path('M1 32v-4h3v-2h6v-2h2v-3H9v-3H7V8h2V5h14v3h2v10h-2v3h-3v3h2v2h6v2h3v4', ink);
  s += path('M2 32v-3h3v-2h6v-2h10v2h6v2h3v3', '#384572');
  s += path('M3 32v-3h3v-2h5v-2h2v3H9v2H6v2M29 32v-3h-3v-2h-5v-2h-2v3h4v2h3v2', suit);
  s += path('M11 25h10v4h-2v3h-6v-3h-2', ink) + box(13, 20, 6, 7, shade) + box(14, 26, 4, 2, skin);
  if ([1, 3, 7, 8].includes(id)) s += path('M5 26V9h2V5h18v3h2v12h2v6h-6v-2H8v2', dark);
  s +=
    box(8, 10, 16, 10, shade) +
    box(11, 10, 11, 13, shade) +
    box(13, 22, 6, 2, shade) +
    box(6, 14, 20, 4, shade);
  s += path('M9 10h14v9h-2v2h-2v1h-6v-1h-2v-2H9', skin);
  s +=
    box(10, 12, 5, 1, dark) + box(18, 12, 4, 1, dark) + box(11, 14, 3, 3, white) + box(18, 14, 3, 3, white);
  s += box(12, 14, 2, 3, ink) + box(19, 14, 2, 3, ink) + box(16, 16, 1, 2, shade) + box(14, 19, 5, 1, shade);
  if (id % 3 === 1) s += box(18, 18, 1, 1, shade) + box(10, 17, 2, 1, shade);
  if (id === 0 || id === 4) {
    s += path('M6 14V8h-2V5h4V2h5v2h4V1h4v2h4v4h2v3h-3v5h-2v-5h-4V8h-2v2h-4v1H9v4', dark);
    s +=
      path('M6 6h4V4h3v1h5V3h3v2h3v3h-6V7h-5v2H8V8H6', hair) +
      box(11, 5, 4, 1, glint) +
      box(19, 4, 2, 2, glint);
  } else if (id === 1) {
    s += box(3, 3, 7, 7, dark) + box(4, 3, 5, 5, hair) + box(5, 3, 3, 2, glint);
    s += path('M6 19V8h2V5h3V3h10v2h3v3h2v12h-2v-8h-3V9h-2V7h-2v2h-3v2h-4v2H8v6', hair);
    s += box(10, 6, 7, 2, glint) + box(21, 8, 2, 2, glint) + box(7, 18, 2, 3, suit);
  } else if (id === 2 || id === 7) {
    for (const [x, y] of [
      [5, 7],
      [7, 4],
      [12, 3],
      [16, 2],
      [20, 5],
      [22, 8],
      ...(id === 7
        ? [
            [4, 2],
            [21, 2],
            [3, 12],
            [23, 14],
          ]
        : []),
    ]) {
      s += box(x, y, 6, 5, dark) + box(x + 1, y, 4, 2, hair);
    }
    if (id === 2) s += path('M10 19h2v2h8v-2h2v3h-2v2h-8v-2h-2', dark) + box(14, 21, 4, 1, shade);
    else s += box(7, 10, 18, 2, suit) + box(7, 19, 2, 2, '#ffd342') + box(23, 19, 2, 2, '#ffd342');
  } else if (id === 3) {
    s += path('M5 24V9h2V6h2V4h4V2h8v2h3v3h2v6h-3v-2h-3v-1h-4V8h-2v3h-3v3H9v7H8v3', hair);
    s += path('M7 16V9h2V7h2V6h5v1h-4v2h-2v3H8v4', glint) + box(23, 18, 1, 4, suit);
  } else if (id === 5) {
    s += path('M6 14V7h2V4h5V2h10v2h4v4h-3v5h-2V9h-4v2h-4V9h-2v3H9v2', hair);
    s += path('M8 8V6h3V4h7V3h5v2h-4v2h-5v1', glint) + box(22, 5, 3, 2, glint);
  } else if (id === 6) {
    s +=
      box(7, 6, 18, 5, dark) +
      box(8, 4, 16, 4, hair) +
      box(9, 3, 14, 3, glint) +
      box(6, 8, 20, 3, suit) +
      box(6, 10, 20, 1, hair);
    s += path('M9 17h2v2h2v-1h6v1h2v-2h2v5h-2v2h-3v1h-5v-1h-2v-2H9', dark) + box(14, 20, 5, 1, skin);
  } else {
    s += path('M5 21V8h3V5h3V3h11v2h3v3h2v14h-3v-9h-2v-2h-5V8h-1v3h-6v2H8v8', hair);
    s += box(10, 6, 11, 1, glint) + box(7, 10, 3, 1, suit) + box(7, 12, 3, 1, suit);
  }
  if (id === 4 || id === 8) s += path('M8 13h16v3h-1v2h-6v-4h-2v4H9v-2H8zM10 14v3h4v-3zM18 14v3h4v-3z', ink);
  if ([0, 2, 5].includes(id))
    s +=
      box(5, 12, 3, 7, ink) +
      box(5, 13, 2, 4, suit) +
      box(6, 18, 1, 3, ink) +
      box(6, 20, 7, 1, ink) +
      box(11, 19, 2, 2, ink);
  return `<svg aria-hidden="true" viewBox="0 0 32 32" shape-rendering="crispEdges">${s}</svg>`;
}

// Pixel scenery for the seven fixtures. No downloaded sprites or fonts.
export function panorama(week) {
  const palette = [
    ['#29387e', '#f98586'],
    ['#48177a', '#ff5992'],
    ['#203760', '#528cae'],
    ['#435aa7', '#ffb697'],
    ['#1b2b66', '#e44648'],
    ['#184976', '#ffbd6d'],
    ['#21166c', '#8e6aca'],
  ][week];
  let seed = week + 7;
  const rand = (n) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed / 2147483647) * n);
  };
  let s =
    '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="' +
    palette[0] +
    '"/><stop offset="1" stop-color="' +
    palette[1] +
    '"/></linearGradient></defs>' +
    rect(0, 0, 320, 74, 'url(#sky)');
  for (let i = 0; i < 60; i++) s += rect(rand(320), rand(35), 1, 1, '#ffffff8c');
  s += path(
    'M226 13h4v-3h5V8h10v2h5v3h3v5h2v10h-2v5h-3v3h-5v2h-10v-2h-5v-3h-4v-5h-2V18h2',
    week === 6 ? '#dcceff' : '#ffe6a1',
  );
  for (let i = 0; i < 10; i++) s += rect(140 + rand(170), rand(40), rand(28) + 5, 1, '#ffffff3b');
  for (const [color, y] of [
    ['#393265', 64],
    ['#191e43', 70],
  ]) {
    for (let x = 45; x < 320; ) {
      const w = rand(16) + 5,
        h = rand(25) + 6;
      s += rect(x, y - h, w, h, color);
      if (rand(2)) s += rect(x + 2, y - h - 5, 1, 5, color);
      for (let j = 2; j < w - 1; j += 4)
        for (let k = 3; k < h; k += 5)
          if (rand(4) === 1) s += rect(x + j, y - h + k, 2, 2, rand(2) ? '#ffc084' : '#7386ce');
      x += w + 1;
    }
  }
  s += rect(0, 63, 320, 20, '#141830');
  if (week === 0) {
    s += rect(0, 60, 320, 20, '#24346b');
    for (let j = 0; j < 68; j++)
      s += rect(165 + rand(155), 60 + rand(17), 3 + rand(15), 1, rand(3) ? '#4865a4' : '#ea818e');
    s +=
      path('M194 55h95l-7 10h-77z', '#0b1730') +
      rect(200, 58, 84, 2, '#f75151') +
      rect(207, 45, 68, 10, '#c7cdef') +
      rect(212, 39, 42, 6, '#838ba9') +
      rect(262, 36, 9, 10, '#e64257') +
      rect(262, 36, 9, 3, ink) +
      rect(221, 28, 2, 11, ink) +
      rect(218, 31, 8, 1, ink) +
      rect(222, 28, 7, 3, '#ff7460');
    for (let i = 0; i < 11; i++)
      s += rect(211 + i * 6, 47, 4, 4, ink) + rect(211 + i * 6, 48, 3, 2, '#ffb970');
    s += rect(214, 40, 38, 3, '#243961') + rect(214, 40, 9, 2, '#9bdefb');
    s += path('M290 63V30h-20v-3h24v-5h4v5h20v3h-20v33z', ink) + rect(274, 29, 1, 6, ink);
  }
  if (week === 1) {
    for (let i = 0; i < 3; i++) s += path('M' + (213 + i * 31) + ' 61l-30 -57h20l12 57', '#ff9dcb55');
    s +=
      path('M232 66l13 -54 14 54h-4l-10 -40 -9 40', '#0e1936') +
      rect(244, 5, 2, 30, ink) +
      rect(243, 6, 4, 3, '#ff5577');
    for (let i = 0; i < 3; i++)
      s += `<circle cx="245" cy="8" r="${6 + i * 5}" fill="none" stroke="#ffb5ce" stroke-dasharray="11 16" />`;
    for (let i = 0; i < 36; i++) s += rect(150 + i * 5, 70 - rand(13), 3, 18, '#d960bc');
  }
  if (week === 2) {
    s += rect(120, 25, 200, 50, '#070d24ad');
    for (const x of [180, 251, 307])
      s += `<path d="M${x - 10} 70l10 -56 10 56m-19 -5l15 -17 -11 -12 7 -10m-15 0h26m-29 10h32m-35 12h38" stroke-width="2" stroke="#0a1126" fill="none"/>`;
    s += '<path d="M140 28q40 15 56 8t71 0t55 0M140 13q40 15 56 12t71 0t55 0" fill="none" stroke="#111a33"/>';
  }
  if (week === 3) {
    s +=
      path('M90 69l110 -52 20 15 43 -28 60 59v18H90', '#364078') +
      path('M166 34l34 -17 20 15 43 -28 32 32 -21 -13 -3 5 -11 -10 -10 14 -3 -5 -21 16 -28 -19', '#ffd6bb') +
      path('M144 76l80 -38 36 22 63 -25v45H144', '#161d3c');
    s += path('M231 67l13 -18 13 18', '#eb6b32') + path('M237 67l7 -13 7 13', '#ffca5b');
  }
  if (week === 4) {
    s += rect(138, 48, 182, 21, '#293157') + rect(138, 61, 182, 2, white);
    for (let i = 0; i < 18; i++) s += rect(148 + 10 * i, 46, 6, 4, '#ff453d');
    s +=
      path('M197 52h15l14 -9h23l11 9h18l7 8h-88', '#ff6834') +
      rect(220, 48, 28, 4, ink) +
      rect(224, 45, 21, 3, ink) +
      rect(196, 47, 15, 3, ink) +
      rect(199, 47, 2, 9, ink);
    for (const x of [212, 265]) s += rect(x, 55, 10, 10, ink) + rect(x + 3, 58, 4, 4, white);
  }
  if (week === 5) {
    for (let i = 0; i < 20; i++) {
      const x = 150 + rand(165),
        y = 36 + rand(19);
      s +=
        rect(x, y, 3, 28, ink) + rect(x - 6, y - 4, 15, 15, '#225564') + rect(x - 4, y - 8, 11, 8, '#458870');
    }
    s +=
      path('M218 44l24 -14 24 14', '#f28e5a') +
      rect(218, 44, 48, 4, '#ffe68a') +
      rect(220, 48, 3, 14, white) +
      rect(261, 48, 3, 14, white) +
      rect(215, 60, 54, 4, '#ba6e60');
  }
  if (week === 6) {
    s += '<circle cx="240" cy="63" r="37" fill="#6d6aa8"/><circle cx="247" cy="63" r="32" fill="#33315e"/>';
    s +=
      rect(194, 57, 92, 16, ink) +
      rect(196, 58, 88, 2, '#d3a9ff') +
      path('M225 44l36 -28 4 5 -36 28', '#aebded');
    for (let i = 0; i < 11; i++) s += rect(205 + i * 7, 63, 4, 6, '#e1acfb');
  }
  return (
    '<svg aria-hidden="true" viewBox="0 0 320 76" preserveAspectRatio="xMaxYMid slice" shape-rendering="crispEdges">' +
    s +
    '</svg>'
  );
}

export const trophy = `<svg class="trophy" aria-hidden="true" viewBox="0 0 42 40" shape-rendering="crispEdges">
 <path fill="#f3a332" d="M5 6h32v10h-3v3h-5v-3h4V9H9v7h4v3H8v-3H5z"/>
 <path fill="#e58b22" d="M10 4h22v13h-2v4h-3v2h-4v7h5v2H14v-2h5v-7h-4v-2h-3v-4h-2z"/>
 <path fill="#ffce39" d="M10 5h19v12h-2v3h-3v2h-4v8h-1v-8h-4v-3h-3v-3h-2z"/>
 <path fill="#fff595" d="M9 3h24v3H9zm4 5h2v8h-2zm1 22h13v2H14z"/>
 <path fill="#ae531a" d="M17 11h3V8h2v3h3v2h-2v4h-2v-2h-1v2h-2v-4h-1z"/>
 <path fill="#1b2342" d="M12 32h18v4h2v2H10v-2h2z"/>
 <path fill="#ffdd62" d="M17 33h8v3h-8z"/>
 <path fill="#fffed5" d="M1 22h2v-2h1v2h2v1H4v2H3v-2H1zM36 3h2V1h1v2h2v1h-2v2h-1V4h-2zM31 26h3v-3h2v3h3v2h-3v3h-2v-3h-3z"/>
</svg>`;

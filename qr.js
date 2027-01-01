/* ══════════════════════════════════════════════
   STAR Stock — 경량 QR 코드 인코더 (로컬 전용 · 외부 CDN 없음)
   QR Code Model 2 · Byte 모드 · 오류정정 레벨 M · 버전 1~10
   전역: window.StarQR.encode(text) → { version, size, mask, modules }
   ══════════════════════════════════════════════ */
(function (global) {
  'use strict';

  /* ── GF(256) · Reed-Solomon ── */
  var EXP = new Uint8Array(512);
  var LOG = new Uint8Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gmul(a, b) { return (a && b) ? EXP[LOG[a] + LOG[b]] : 0; }

  function rsGeneratorPoly(n) {
    var poly = [1];
    for (var i = 0; i < n; i++) {
      var next = new Array(poly.length + 1);
      for (var k = 0; k < next.length; k++) next[k] = 0;
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= gmul(poly[j], EXP[i]);
        next[j + 1] ^= poly[j];
      }
      poly = next;
    }
    return poly.reverse();
  }

  function rsEncode(data, ecLen) {
    var gen = rsGeneratorPoly(ecLen);
    var res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (var i = 0; i < data.length; i++) {
      var factor = res[i];
      if (factor) {
        for (var j = 0; j < gen.length; j++) res[i + j] ^= gmul(gen[j], factor);
      }
    }
    var out = new Uint8Array(ecLen);
    for (var k = 0; k < ecLen; k++) out[k] = res[data.length + k];
    return out;
  }

  /* ── 버전 테이블 (오류정정 레벨 M 전용: 버전 1~10) ──
     ec: 블록당 EC 코드워드 수 · blocks: [블록 수, 블록당 데이터 코드워드] */
  var VERSIONS = {
    1: { ec: 10, blocks: [[1, 16]] },
    2: { ec: 16, blocks: [[1, 28]] },
    3: { ec: 26, blocks: [[1, 44]] },
    4: { ec: 18, blocks: [[2, 32]] },
    5: { ec: 24, blocks: [[2, 43]] },
    6: { ec: 16, blocks: [[4, 27]] },
    7: { ec: 18, blocks: [[4, 31]] },
    8: { ec: 22, blocks: [[2, 38], [2, 39]] },
    9: { ec: 22, blocks: [[3, 36], [2, 37]] },
    10: { ec: 26, blocks: [[4, 43], [1, 44]] }
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };
  var VERSION_INFO = { 7: 0x07C94, 8: 0x085BC, 9: 0x09A99, 10: 0x0A4D3 };

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F)); }
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
        out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
      } else { out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)); }
    }
    return out;
  }

  function dataCodewords(version) {
    var cfg = VERSIONS[version], n = 0;
    for (var i = 0; i < cfg.blocks.length; i++) n += cfg.blocks[i][0] * cfg.blocks[i][1];
    return n;
  }

  function chooseVersion(byteLen) {
    for (var v = 1; v <= 10; v++) {
      var headerBits = 4 + (v < 10 ? 8 : 16);
      if (headerBits + byteLen * 8 <= dataCodewords(v) * 8) return v;
    }
    return -1;
  }

  function maskBit(m, r, c) {
    switch (m) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
    return false;
  }

  function formatBits(ecBits, mask) {
    var data = (ecBits << 3) | mask;
    var d = data << 10;
    for (var i = 14; i >= 10; i--) if ((d >>> i) & 1) d ^= 0x537 << (i - 10);
    return ((data << 10) | d) ^ 0x5412;
  }

  function buildMatrix(version, finalBytes, mask) {
    var size = version * 4 + 17;
    var mods = [];
    for (var i = 0; i < size; i++) {
      var rowArr = new Array(size);
      for (var j = 0; j < size; j++) rowArr[j] = null;
      mods.push(rowArr);
    }

    function placeFinder(r0, c0) {
      for (var r = -1; r <= 7; r++) {
        for (var c = -1; c <= 7; c++) {
          var rr = r0 + r, cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          mods[rr][cc] = (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
            (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
            (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        }
      }
    }
    placeFinder(0, 0); placeFinder(0, size - 7); placeFinder(size - 7, 0);

    var pos = ALIGN[version];
    for (var a = 0; a < pos.length; a++) {
      for (var b = 0; b < pos.length; b++) {
        var cr = pos[a], cc0 = pos[b];
        if (mods[cr][cc0] !== null) continue;
        for (var dr = -2; dr <= 2; dr++) {
          for (var dc = -2; dc <= 2; dc++) {
            mods[cr + dr][cc0 + dc] = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          }
        }
      }
    }

    for (var t = 8; t < size - 8; t++) {
      if (mods[6][t] === null) mods[6][t] = (t % 2 === 0);
      if (mods[t][6] === null) mods[t][6] = (t % 2 === 0);
    }

    // 형식 정보 (EC 레벨 M = 00)
    var fbits = formatBits(0, mask);
    for (var fi = 0; fi < 15; fi++) {
      var fdark = ((fbits >> fi) & 1) === 1;
      if (fi < 6) mods[fi][8] = fdark;
      else if (fi < 8) mods[fi + 1][8] = fdark;
      else mods[size - 15 + fi][8] = fdark;
      if (fi < 8) mods[8][size - fi - 1] = fdark;
      else if (fi < 9) mods[8][15 - fi] = fdark;
      else mods[8][15 - fi - 1] = fdark;
    }
    mods[size - 8][8] = true; // 고정 흑색 모듈

    // 버전 정보 (버전 7 이상)
    if (version >= 7) {
      var vbits = VERSION_INFO[version];
      for (var vi = 0; vi < 18; vi++) {
        var vdark = ((vbits >> vi) & 1) === 1;
        mods[Math.floor(vi / 3)][vi % 3 + size - 11] = vdark;
        mods[vi % 3 + size - 11][Math.floor(vi / 3)] = vdark;
      }
    }

    // 데이터 모듈 배치 (지그재그)
    var inc = -1, row = size - 1, bitIndex = 7, byteIndex = 0;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (;;) {
        for (var k = 0; k < 2; k++) {
          var cc2 = col - k;
          if (mods[row][cc2] === null) {
            var darkBit = false;
            if (byteIndex < finalBytes.length) darkBit = ((finalBytes[byteIndex] >>> bitIndex) & 1) === 1;
            if (maskBit(mask, row, cc2)) darkBit = !darkBit;
            mods[row][cc2] = darkBit;
            bitIndex--;
            if (bitIndex === -1) { byteIndex++; bitIndex = 7; }
          }
        }
        row += inc;
        if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
      }
    }

    var out = [];
    for (var r2 = 0; r2 < size; r2++) {
      var o = new Uint8Array(size);
      for (var c2 = 0; c2 < size; c2++) o[c2] = mods[r2][c2] ? 1 : 0;
      out.push(o);
    }
    return out;
  }

  /* ── 마스크 페널티 (표준 4규칙) ── */
  function penalty(mods) {
    var n = mods.length, score = 0, r, c;
    // 규칙 1: 같은 색 5개 이상 연속
    for (var pass = 0; pass < 2; pass++) {
      for (r = 0; r < n; r++) {
        var run = 1;
        for (c = 1; c < n; c++) {
          var cur = pass === 0 ? mods[r][c] : mods[c][r];
          var prev = pass === 0 ? mods[r][c - 1] : mods[c - 1][r];
          if (cur === prev) run++;
          else {
            if (run >= 5) score += 3 + (run - 5);
            run = 1;
          }
        }
        if (run >= 5) score += 3 + (run - 5);
      }
    }
    // 규칙 2: 2x2 같은 색 블록
    for (r = 0; r < n - 1; r++) {
      for (c = 0; c < n - 1; c++) {
        var v = mods[r][c];
        if (v === mods[r][c + 1] && v === mods[r + 1][c] && v === mods[r + 1][c + 1]) score += 3;
      }
    }
    // 규칙 3: 파인더 유사 패턴
    var p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    var p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    function lineScore(get) {
      var s = 0;
      for (var i = 0; i <= n - 11; i++) {
        var m1 = true, m2 = true;
        for (var j = 0; j < 11; j++) {
          var bit = get(i + j);
          if (bit !== p1[j]) m1 = false;
          if (bit !== p2[j]) m2 = false;
        }
        if (m1) s += 40;
        if (m2) s += 40;
      }
      return s;
    }
    for (r = 0; r < n; r++) {
      var rowRef = mods[r];
      score += lineScore(function (k) { return rowRef[k]; });
      score += lineScore((function (col) { return function (k) { return mods[k][col]; }; })(r));
    }
    // 규칙 4: 어두운 모듈 비율
    var dark = 0;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) dark += mods[r][c];
    var pct = dark * 100 / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encode(text, forceMask) {
    var bytes = utf8Bytes(String(text == null ? '' : text));
    var version = chooseVersion(bytes.length);
    if (version < 0) return null;
    var cfg = VERSIONS[version];
    var totalData = dataCodewords(version);

    // 비트 스트림: 모드(0100) + 문자 수 + 데이터
    var bits = [];
    function putBits(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    putBits(4, 4);
    putBits(bytes.length, version < 10 ? 8 : 16);
    for (var i = 0; i < bytes.length; i++) putBits(bytes[i], 8);
    var capBits = totalData * 8;
    for (var t = 0; t < 4 && bits.length < capBits; t++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var dataBytes = [];
    for (var bi = 0; bi < bits.length; bi += 8) {
      var val = 0;
      for (var bj = 0; bj < 8; bj++) val = (val << 1) | bits[bi + bj];
      dataBytes.push(val);
    }
    var pads = [0xEC, 0x11], pi = 0;
    while (dataBytes.length < totalData) { dataBytes.push(pads[pi]); pi ^= 1; }

    // 블록 분할 + RS 오류정정 + 인터리브
    var blockList = [], offset = 0;
    for (var g = 0; g < cfg.blocks.length; g++) {
      var count = cfg.blocks[g][0], len = cfg.blocks[g][1];
      for (var k = 0; k < count; k++) {
        var d = dataBytes.slice(offset, offset + len);
        offset += len;
        blockList.push({ data: d, ec: rsEncode(d, cfg.ec) });
      }
    }
    var maxData = 0;
    for (var m1 = 0; m1 < blockList.length; m1++) if (blockList[m1].data.length > maxData) maxData = blockList[m1].data.length;
    var finalBytes = [];
    for (var di = 0; di < maxData; di++) {
      for (var b1 = 0; b1 < blockList.length; b1++) if (di < blockList[b1].data.length) finalBytes.push(blockList[b1].data[di]);
    }
    for (var ei = 0; ei < cfg.ec; ei++) {
      for (var b2 = 0; b2 < blockList.length; b2++) finalBytes.push(blockList[b2].ec[ei]);
    }

    // 최적 마스크 선택
    var best = null, bestScore = Infinity, bestMask = 0;
    if (typeof forceMask === 'number' && forceMask >= 0 && forceMask < 8) {
      best = buildMatrix(version, finalBytes, forceMask);
      bestMask = forceMask;
    } else {
      for (var mask = 0; mask < 8; mask++) {
        var mods = buildMatrix(version, finalBytes, mask);
        var sc = penalty(mods);
        if (sc < bestScore) { bestScore = sc; best = mods; bestMask = mask; }
      }
    }
    return { version: version, size: version * 4 + 17, mask: bestMask, ec: 'M', modules: best };
  }

  /* 캔버스에 QR 그리기: (x,y)는 흰 박스의 좌상단, boxSize는 흰 박스 한 변 */
  function draw(ctx, text, x, y, boxSize) {
    var qr = encode(text);
    if (!qr) return null;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(x, y, boxSize, boxSize);
    var pad = Math.max(8, Math.round(boxSize * 0.1));
    var mp = Math.max(1, Math.floor((boxSize - pad * 2) / qr.size));
    var total = mp * qr.size;
    var ox = x + Math.floor((boxSize - total) / 2);
    var oy = y + Math.floor((boxSize - total) / 2);
    ctx.fillStyle = '#0B0E14';
    for (var r = 0; r < qr.size; r++) {
      var row = qr.modules[r];
      for (var c = 0; c < qr.size; c++) {
        if (row[c]) ctx.fillRect(ox + c * mp, oy + r * mp, mp, mp);
      }
    }
    ctx.restore();
    return qr;
  }

  global.StarQR = { encode: encode, draw: draw };
})(window);

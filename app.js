/* ══════════════════════════════════════════════
   STAR Stock — v1
   실제 금융상품·주식 아님 · 현금 환전 불가 · 무료 가상 응원 포인트 게임
   초기 프로필 16명은 모두 가상의 인물입니다. 실존 인물과 무관합니다.
   ══════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ─────────── 상수 ─────────── */
  var STORAGE_KEY = 'starStock.v1';
  var INITIAL_CASH = 100000;
  var NEW_LISTING_PRICE = 10000;
  var TICK_MS = 4500;
  var D1_LEN = 48, W1_LEN = 84, M1_LEN = 60;

  var SEED_PEOPLE = [
    { name: '한도윤', category: '가수', price: 52300, bio: '감성 발라드 한 곡으로 밤하늘을 채우는 가상 보컬', daysAgo: 96 },
    { name: '서하린', category: '배우', price: 38700, bio: '장르를 가리지 않는 섬세한 연기를 보여주는 가상 배우', daysAgo: 74 },
    { name: '강태오', category: '유튜버', price: 27400, bio: '웃음과 리뷰를 한 번에 담아내는 가상 크리에이터', daysAgo: 120 },
    { name: '민서아', category: '인플루언서', price: 19800, bio: '데일리 스타일을 나누는 가상 패션 아이콘', daysAgo: 58 },
    { name: '윤시우', category: '크리에이터', price: 14200, bio: '직접 만든 자작곡을 올리는 가상 싱어송라이터', daysAgo: 41 },
    { name: '박채원', category: '배우', price: 11500, bio: '눈빛만으로 대사를 전하는 가상 신예 배우', daysAgo: 33 },
    { name: '이준혁', category: '스트리머', price: 9800, bio: '새벽까지 게임을 함께하는 가상 스트리머', daysAgo: 88 },
    { name: '정유나', category: '가수', price: 8600, bio: '청량한 음색의 가상 아이돌 보컬', daysAgo: 66 },
    { name: '최지훈', category: '댄서', price: 7400, bio: '무대를 채우는 가상 안무가', daysAgo: 52 },
    { name: '김나은', category: '유튜버', price: 6300, bio: '요리와 수다를 함께 담는 가상 브이로거', daysAgo: 47 },
    { name: '조현우', category: '예능인', price: 5200, bio: '한 마디로 웃음을 만드는 가상 예능 크리에이터', daysAgo: 29 },
    { name: '신지아', category: '인플루언서', price: 4600, bio: '여행지를 소개하는 가상 트래블러', daysAgo: 22 },
    { name: '오세린', category: '크리에이터', price: 3900, bio: '손그림 일상을 그리는 가상 일러스트레이터', hoursAgo: 4, isNew: true },
    { name: '임재하', category: '가수', price: 3200, bio: '거친 음색으로 무대를 울리는 가상 락 보컬', hoursAgo: 10, isNew: true },
    { name: '홍시연', category: '일상', price: 2700, bio: '평범한 하루를 예쁘게 기록하는 가상 브이로거', hoursAgo: 19, isNew: true },
    { name: '배도현', category: '인플루언서', price: 2100, bio: '운동 루틴을 공유하는 가상 피트니스 크리에이터', daysAgo: 38 }
  ];

  var TAB_TITLES = { all: '전체 랭킹', rising: '급상승', portfolio: '내 포트폴리오', 'new': '신규 상장' };

  /* ─────────── 런타임 상태 ─────────── */
  var state = null;
  var detail = null;          // { id, period, side, qty }
  var chartGeom = null;
  var tickTimer = null;
  var toastTimer = null;
  var lastUpdate = Date.now();
  var confirmCb = null;
  var reportTargetId = null;
  var modalStack = [];
  var lastFocus = null;
  var activeTab = 'all';
  var searchQuery = '';
  var tickerSig = '';
  var el = {};

  /* ─────────── 유틸 ─────────── */
  function $(id) { return document.getElementById(id); }

  function hashStr(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function fmtP(n) { return fmt(n) + ' P'; }
  function fmtPct(v) {
    if (!isFinite(v) || Math.abs(v) < 0.005) return '0.00%';
    return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
  }
  function clsOf(v) { return v > 0.004 ? 'up' : v < -0.004 ? 'down' : 'flat'; }
  function arrowOf(cls) { return cls === 'up' ? '▲' : cls === 'down' ? '▼' : '–'; }
  function fmtDate(t) {
    var d = new Date(t);
    var p = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate());
  }
  function timeStr(t) {
    try {
      return new Date(t).toLocaleTimeString('ko-KR', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (e) { return '--:--:--'; }
  }
  function topPct(rank) {
    var v = rank / 100000; // rank / 10,000,000 * 100
    return v.toFixed(5).replace(/0+$/, '').replace(/\.$/, '');
  }
  function firstChar(name) {
    var a = Array.from(String(name).trim());
    return (a[0] || '?').toUpperCase();
  }
  function avatarStyle(name) {
    var h = hashStr(name) % 360;
    return 'background:linear-gradient(135deg,hsl(' + h + ' 62% 46%),hsl(' + ((h + 34) % 360) + ' 60% 33%))';
  }

  /* ─────────── 시세 데이터 생성 ─────────── */
  function genSeries(endPrice, n, trend, vol, rnd) {
    var arr = new Array(n);
    arr[n - 1] = endPrice;
    var p = endPrice;
    for (var i = n - 2; i >= 0; i--) {
      var step = (rnd() - 0.5) * vol + trend / (n - 1);
      p = p / (1 + step);
      arr[i] = Math.max(100, Math.round(p));
    }
    return arr;
  }

  function buildSeedStock(p, idx, now) {
    var rnd = mulberry32(hashStr('star-stock-seed:' + p.name + ':' + idx));
    var price = p.price;
    var dayTrend = -0.055 + rnd() * 0.15;   // −5.5% ~ +9.5%
    var wTrend = -0.14 + rnd() * 0.38;
    var mTrend = -0.28 + rnd() * 0.75;
    var d1 = genSeries(price, D1_LEN, dayTrend, 0.014, rnd);
    var w1 = genSeries(price, W1_LEN, wTrend, 0.009, rnd);
    var m1 = genSeries(price, M1_LEN, mTrend, 0.015, rnd);
    var listedAt = p.hoursAgo != null ? now - p.hoursAgo * 3600 * 1000 : now - p.daysAgo * 86400 * 1000;
    return {
      id: 's' + String(idx + 1).padStart(2, '0'),
      name: p.name, category: p.category, bio: p.bio,
      price: price, prevClose: d1[0],
      hist: { d1: d1, w1: w1, m1: m1 },
      listedAt: listedAt, isNew: !!p.isNew, user: false, updatedAt: now
    };
  }

  function createInitialState() {
    var now = Date.now();
    var stocks = SEED_PEOPLE.map(function (p, i) { return buildSeedStock(p, i, now); });
    return {
      v: 1, cash: INITIAL_CASH, holdings: {}, stocks: stocks,
      trades: [], reports: [], settings: { live: true }
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.stocks) || !data.stocks.length) return createInitialState();
      if (typeof data.cash !== 'number' || !isFinite(data.cash)) data.cash = INITIAL_CASH;
      data.holdings = data.holdings || {};
      data.trades = Array.isArray(data.trades) ? data.trades : [];
      data.reports = Array.isArray(data.reports) ? data.reports : [];
      data.settings = data.settings || { live: true };
      if (typeof data.settings.live !== 'boolean') data.settings.live = true;
      for (var i = 0; i < data.stocks.length; i++) {
        var s = data.stocks[i];
        if (!s.hist || !Array.isArray(s.hist.d1) || s.hist.d1.length < 2) return createInitialState();
        if (!Array.isArray(s.hist.w1) || s.hist.w1.length < 2) s.hist.w1 = s.hist.d1.slice();
        if (!Array.isArray(s.hist.m1) || s.hist.m1.length < 2) s.hist.m1 = s.hist.d1.slice();
        if (typeof s.prevClose !== 'number' || !s.prevClose) s.prevClose = s.hist.d1[0];
        if (typeof s.listedAt !== 'number') s.listedAt = Date.now();
      }
      return data;
    } catch (e) { return createInitialState(); }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode 등 */ }
  }

  /* ─────────── 계산 ─────────── */
  function findStock(id) {
    for (var i = 0; i < state.stocks.length; i++) if (state.stocks[i].id === id) return state.stocks[i];
    return null;
  }
  function changePct(s) { return s.prevClose > 0 ? ((s.price - s.prevClose) / s.prevClose) * 100 : 0; }
  function getRanks() {
    var sorted = state.stocks.slice().sort(function (a, b) {
      if (b.price !== a.price) return b.price - a.price;
      return a.id < b.id ? -1 : 1;
    });
    var m = new Map();
    sorted.forEach(function (s, i) { m.set(s.id, i + 1); });
    return m;
  }
  function portfolioStats() {
    var stockVal = 0, cost = 0;
    Object.keys(state.holdings).forEach(function (id) {
      var h = state.holdings[id]; if (!h || !(h.qty > 0)) return;
      var s = findStock(id); if (!s) return;
      stockVal += h.qty * s.price;
      cost += h.qty * h.avg;
    });
    var total = state.cash + stockVal;
    return {
      cash: state.cash, stockVal: stockVal, cost: cost, total: total,
      pl: total - INITIAL_CASH, ret: (total - INITIAL_CASH) / INITIAL_CASH * 100
    };
  }

  /* ─────────── 토스트 ─────────── */
  function showToast(msg, kind) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.className = 'toast show' + (kind ? ' ' + kind : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.classList.remove('show'); }, 2500);
  }

  /* ─────────── 모달 관리 ─────────── */
  function openModal(id) {
    var m = $(id);
    if (!m || !m.hidden) return;
    lastFocus = document.activeElement;
    m.hidden = false;
    requestAnimationFrame(function () { m.classList.add('open'); });
    modalStack = modalStack.filter(function (x) { return x !== id; });
    modalStack.push(id);
    document.body.classList.add('modal-open');
    var sheet = m.querySelector('.sheet');
    if (sheet) setTimeout(function () { try { sheet.focus({ preventScroll: true }); } catch (e) { } }, 40);
  }

  function closeModal(id) {
    var m = $(id);
    if (!m || m.hidden) return;
    m.classList.remove('open');
    modalStack = modalStack.filter(function (x) { return x !== id; });
    setTimeout(function () { if (!m.classList.contains('open')) m.hidden = true; }, 250);
    if (!modalStack.length) document.body.classList.remove('modal-open');
    if (id === 'detailModal') { detail = null; chartGeom = null; }
    if (id === 'confirmModal') confirmCb = null;
    if (id === 'reportModal') reportTargetId = null;
    if (lastFocus && document.contains(lastFocus)) {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { }
    }
    lastFocus = null;
  }

  function closeAllModals() {
    var open = Array.prototype.slice.call(document.querySelectorAll('.modal:not([hidden])'));
    open.forEach(function (m) { closeModal(m.id); });
    modalStack = [];
    document.body.classList.remove('modal-open');
  }

  function askConfirm(o) {
    el.confirmTitle.textContent = o.title;
    el.confirmDesc.textContent = o.desc || '';
    el.confirmOk.textContent = o.okText || '확인';
    el.confirmOk.className = 'btn ' + (o.danger ? 'btn-danger' : 'btn-gold');
    confirmCb = o.onOk || null;
    openModal('confirmModal');
  }

  /* ─────────── 헤더 / 지갑 ─────────── */
  function renderHeader() {
    var st = portfolioStats();
    var cls = clsOf(st.ret);
    el.totalAssets.textContent = fmt(st.total);
    el.cashVal.textContent = fmt(st.cash);
    el.returnBadge.className = 'ret-badge ' + cls;
    el.returnBadge.textContent = (cls === 'flat' ? '' : arrowOf(cls) + ' ') + fmtPct(st.ret);
  }

  /* ─────────── 실시간 티커 ─────────── */
  function renderTicker() {
    var sig = state.stocks.map(function (s) { return s.id; }).join(',');
    if (sig !== tickerSig) {
      tickerSig = sig;
      var items = ['<span class="tick-item idx" data-id="__IDX__"><span class="tick-name">STAR 지수</span><span class="tick-price">–</span><span class="tick-chg flat">–</span></span>'];
      state.stocks.forEach(function (s) {
        items.push('<span class="tick-item" data-id="' + s.id + '"><span class="tick-name">' + esc(s.name) + '</span><span class="tick-price">–</span><span class="tick-chg flat">–</span></span>');
      });
      var group = '<div class="ticker-group">' + items.join('') + '</div>';
      el.tickerTrack.innerHTML = group + group;
    }
    updateTickerValues();
  }

  function updateTickerValues() {
    var stocks = state.stocks;
    var sum = 0, upN = 0, downN = 0;
    stocks.forEach(function (s) {
      sum += s.price / s.prevClose;
      var c = changePct(s);
      if (c > 0.004) upN++; else if (c < -0.004) downN++;
    });
    var ratio = stocks.length ? sum / stocks.length : 1;
    var idxVal = 1000 * ratio;
    var idxChg = (ratio - 1) * 100;
    var idxTxt = idxVal.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    var nodes = el.tickerTrack.querySelectorAll('.tick-item');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i], id = node.dataset.id;
      var priceTxt, chg;
      if (id === '__IDX__') { priceTxt = idxTxt; chg = idxChg; }
      else {
        var s = findStock(id); if (!s) continue;
        priceTxt = fmt(s.price); chg = changePct(s);
      }
      var pEl = node.querySelector('.tick-price'), cEl = node.querySelector('.tick-chg');
      if (pEl) pEl.textContent = priceTxt;
      if (cEl) {
        var c = clsOf(chg);
        cEl.textContent = (c === 'up' ? '▲' : c === 'down' ? '▼' : '–') + ' ' + Math.abs(chg).toFixed(2) + '%';
        cEl.className = 'tick-chg ' + c;
      }
    }
    el.marketBreadth.innerHTML = '<span class="up">상승 ' + upN + '</span> · <span class="down">하락 ' + downN + '</span>';
  }

  /* ─────────── 종목 리스트 ─────────── */
  function sparkSvg(s) {
    var arr = s.hist.d1;
    var n = arr.length;
    if (n < 2) return '';
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < n; i++) { if (arr[i] < min) min = arr[i]; if (arr[i] > max) max = arr[i]; }
    var W = 56, H = 24, pad = 3;
    var pts = [];
    for (var k = 0; k < n; k++) {
      var x = 1 + (k / (n - 1)) * 54;
      var y = (max === min) ? 12 : (H - pad - ((arr[k] - min) / (max - min)) * (H - pad * 2));
      pts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    var line = pts.join(' ');
    return '<polygon points="1,24 ' + line + ' 55,24" fill="currentColor" opacity=".1"/>' +
      '<polyline points="' + line + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
  }

  function rowHtml(s, rank) {
    var chg = changePct(s), cls = clsOf(chg);
    var hold = state.holdings[s.id];
    var badges = '';
    if (s.user) badges += '<span class="badge badge-mine">내 등록</span>';
    else if (s.isNew) badges += '<span class="badge badge-new">NEW</span>';
    var sub;
    if (activeTab === 'portfolio' && hold && hold.qty > 0) {
      var val = hold.qty * s.price, cost = hold.qty * hold.avg, pl = val - cost, pp = cost > 0 ? (pl / cost) * 100 : 0;
      sub = '평단 ' + fmt(hold.avg) + ' P <span class="sep">·</span> <span class="' + clsOf(pl) + '">' + fmtPct(pp) + '</span>';
    } else if (hold && hold.qty > 0) {
      sub = '보유 ' + fmt(hold.qty) + '주 <span class="sep">·</span> 상위 ' + topPct(rank) + '%';
    } else {
      sub = '1,000만 명 중 상위 ' + topPct(rank) + '%';
    }
    return '<li class="row" data-id="' + s.id + '" tabindex="0" role="button" aria-label="' + esc(s.name) + ' ' + esc(s.category) + ', ' + fmt(s.price) + ' 포인트, ' + fmtPct(chg) + ' 상세 보기">' +
      '<span class="rank' + (rank <= 3 ? ' top rank-' + rank : '') + '">' + rank + '</span>' +
      '<span class="avatar" style="' + avatarStyle(s.name) + '" aria-hidden="true">' + esc(firstChar(s.name)) + '</span>' +
      '<div class="row-main">' +
        '<div class="row-name"><span class="name">' + esc(s.name) + '</span><span class="tag">' + esc(s.category) + '</span>' + badges + '</div>' +
        '<div class="row-sub">' + sub + '</div>' +
      '</div>' +
      '<svg class="spark ' + cls + '" viewBox="0 0 56 24" preserveAspectRatio="none" aria-hidden="true">' + sparkSvg(s) + '</svg>' +
      '<div class="row-price"><div class="price">' + fmt(s.price) + '<i>P</i></div><div class="chg ' + cls + '">' + arrowOf(cls) + ' ' + fmtPct(chg) + '</div></div>' +
    '</li>';
  }

  function renderPortfolioSummary() {
    if (activeTab !== 'portfolio') { el.portfolioSummary.hidden = true; return; }
    var st = portfolioStats();
    var cls = clsOf(st.pl);
    el.portfolioSummary.hidden = false;
    el.portfolioSummary.innerHTML =
      '<div class="ps-grid">' +
        '<div class="ps-cell"><span>총 평가자산</span><b>' + fmt(st.total) + ' P</b><small class="' + clsOf(st.ret) + '">' + arrowOf(clsOf(st.ret)) + ' ' + fmtPct(st.ret) + '</small></div>' +
        '<div class="ps-cell"><span>주식 평가액</span><b>' + fmt(st.stockVal) + ' P</b><small>투입 원금 ' + fmt(st.cost) + ' P</small></div>' +
        '<div class="ps-cell"><span>평가손익</span><b class="' + cls + '">' + (st.pl > 0 ? '+' : '') + fmt(st.pl) + ' P</b><small>현금 ' + fmt(st.cash) + ' P</small></div>' +
      '</div>';
  }

  function renderList() {
    renderPortfolioSummary();
    var ranks = getRanks();
    var q = searchQuery.trim().toLowerCase();
    var list;
    if (activeTab === 'rising') {
      list = state.stocks.filter(function (s) { return changePct(s) > 0.004; })
        .sort(function (a, b) { return changePct(b) - changePct(a); });
    } else if (activeTab === 'portfolio') {
      list = state.stocks.filter(function (s) { return state.holdings[s.id] && state.holdings[s.id].qty > 0; })
        .sort(function (a, b) {
          return (state.holdings[b.id].qty * b.price) - (state.holdings[a.id].qty * a.price);
        });
    } else if (activeTab === 'new') {
      list = state.stocks.filter(function (s) { return s.isNew || s.user; })
        .sort(function (a, b) { return b.listedAt - a.listedAt; });
    } else {
      list = state.stocks.slice().sort(function (a, b) {
        if (b.price !== a.price) return b.price - a.price;
        return a.id < b.id ? -1 : 1;
      });
    }
    if (q) {
      list = list.filter(function (s) {
        return (s.name + ' ' + s.category + ' ' + (s.bio || '')).toLowerCase().indexOf(q) !== -1;
      });
    }

    el.listTitle.textContent = TAB_TITLES[activeTab] || '전체 랭킹';
    el.listMeta.textContent = q
      ? '‘' + (searchQuery.trim().length > 12 ? searchQuery.trim().slice(0, 12) + '…' : searchQuery.trim()) + '’ 결과 ' + list.length + '개'
      : list.length + '개 · 갱신 ' + timeStr(lastUpdate);

    if (list.length) {
      el.emptyState.hidden = true;
      el.stockList.hidden = false;
      el.stockList.innerHTML = list.map(function (s) { return rowHtml(s, ranks.get(s.id)); }).join('');
      return;
    }

    // 빈 상태
    el.stockList.innerHTML = '';
    el.stockList.hidden = true;
    el.emptyState.hidden = false;
    if (q) {
      el.emptyState.innerHTML = '<span class="e-icon">🔍</span><b>검색 결과가 없어요</b><span>다른 이름이나 분야로 검색해 보세요.</span>' +
        '<button class="btn btn-ghost" type="button" data-action="clear-search">검색어 지우기</button>';
    } else if (activeTab === 'portfolio') {
      el.emptyState.innerHTML = '<span class="e-icon">📈</span><b>아직 보유한 종목이 없어요</b><span>마음에 드는 스타를 찾아 첫 응원을 시작해 보세요.<br>100,000 P가 지갑에 준비되어 있어요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="goto" data-tab="all">전체 랭킹 보기</button>';
    } else if (activeTab === 'new') {
      el.emptyState.innerHTML = '<span class="e-icon">✨</span><b>아직 신규 상장이 없어요</b><span>내 프로필을 직접 상장해서 첫 번째 신규 종목이 되어 보세요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="ipo">나도 상장하기</button>';
    } else if (activeTab === 'rising') {
      el.emptyState.innerHTML = '<span class="e-icon">🌙</span><b>지금은 상승 중인 종목이 없어요</b><span>잠시 후 다시 확인해 보거나 전체 랭킹을 둘러보세요.</span>' +
        '<button class="btn btn-ghost" type="button" data-action="goto" data-tab="all">전체 랭킹 보기</button>';
    } else {
      el.emptyState.innerHTML = '<span class="e-icon">⭐</span><b>등록된 종목이 없어요</b><span>첫 번째 종목을 상장해 보세요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="ipo">나도 상장하기</button>';
    }
  }

  /* ─────────── 종목 상세 ─────────── */
  function openDetail(id) {
    var s = findStock(id);
    if (!s) return;
    detail = { id: id, period: 'd1', side: 'buy', qty: 1 };
    fillDetailStatic(s);
    updateDetailLive();
    openModal('detailModal');
  }

  function fillDetailStatic(s) {
    var rank = getRanks().get(s.id) || 0;
    el.dAvatar.textContent = firstChar(s.name);
    el.dAvatar.setAttribute('style', avatarStyle(s.name));
    el.dName.textContent = s.name;
    el.dCat.textContent = s.category;
    el.dBio.textContent = s.bio || '한줄 소개가 아직 없어요.';
    var chips = s.user
      ? '<span class="chip chip-mine">내가 등록</span>'
      : '<span class="chip chip-v">가상 인물</span>';
    if (s.isNew) chips += '<span class="chip chip-new">신규 상장</span>';
    var listed = (s.isNew && Date.now() - s.listedAt < 86400 * 1000) ? '오늘 상장' : fmtDate(s.listedAt) + ' 상장';
    chips += '<span class="chip chip-date">' + listed + '</span>';
    el.dMeta.innerHTML = chips + '<span class="d-meta-txt">전체 ' + rank + '위 · 1,000만 명 중 상위 ' + topPct(rank) + '%</span>';
    el.btnDelist.hidden = !s.user;
    el.btnShare.textContent = s.user ? '내 종목 링크 복사' : '링크 공유';
    el.qtyInput.value = '1';
    el.periodTabs.querySelectorAll('.ptab').forEach(function (b) {
      var on = b.dataset.period === detail.period;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    el.sideTabs.querySelectorAll('.side-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.side === detail.side);
    });
    hideChartTip();
    var sc = document.querySelector('.detail-scroll');
    if (sc) sc.scrollTop = 0;
  }

  function updateDetailLive() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) { closeModal('detailModal'); return; }
    var chg = changePct(s), cls = clsOf(chg);
    el.dPrice.innerHTML = fmt(s.price) + '<i>P</i>';
    el.dChg.className = 'd-chg ' + cls;
    el.dChg.textContent = '전일 대비 ' + arrowOf(cls) + ' ' + fmt(Math.abs(s.price - s.prevClose)) + ' P (' + fmtPct(chg) + ')';
    var h = state.holdings[s.id];
    if (h && h.qty > 0) {
      var val = h.qty * s.price, cost = h.qty * h.avg, pl = val - cost, pp = cost > 0 ? (pl / cost) * 100 : 0;
      el.dHold.innerHTML = '보유 <b>' + fmt(h.qty) + '주</b> · 평가 <b>' + fmt(val) + ' P</b><br>평단 ' + fmt(h.avg) + ' P · <span class="' + clsOf(pl) + '">' + (pl >= 0 ? '+' : '') + fmt(pl) + ' P (' + fmtPct(pp) + ')</span>';
    } else {
      el.dHold.innerHTML = '보유 <b>0주</b><br>아직 응원하지 않은 종목';
    }
    drawChart(s);
    updateTradeUI(s);
  }

  function drawChart(s) {
    if (!detail) return;
    var period = detail.period;
    var arr = s.hist[period];
    var W = 340, H = 160, pT = 14, pB = 14;
    var min = Infinity, max = -Infinity, i;
    for (i = 0; i < arr.length; i++) { if (arr[i] < min) min = arr[i]; if (arr[i] > max) max = arr[i]; }
    if (max - min < Math.max(2, max * 0.004)) {
      var pp = Math.max(2, max * 0.012); min -= pp; max += pp;
    } else {
      var pad = (max - min) * 0.09; min -= pad; max += pad;
    }
    var X = function (k) { return arr.length > 1 ? (k / (arr.length - 1)) * W : 0; };
    var Y = function (v) { return pT + (1 - (v - min) / (max - min)) * (H - pT - pB); };

    var d = 'M' + X(0).toFixed(1) + ' ' + Y(arr[0]).toFixed(1);
    for (i = 1; i < arr.length; i++) d += ' L' + X(i).toFixed(1) + ' ' + Y(arr[i]).toFixed(1);
    var area = d + ' L' + W + ' ' + H + ' L0 ' + H + ' Z';

    var first = arr[0], last = arr[arr.length - 1];
    var dir = last > first ? 'up' : last < first ? 'down' : 'flat';
    var color = dir === 'up' ? '#F04452' : dir === 'down' ? '#3182F6' : '#7E899C';

    var extra = '';
    if (period === 'd1' && s.prevClose) {
      var yb = Y(s.prevClose);
      if (yb > pT - 2 && yb < H - pB + 2) {
        extra += '<line x1="0" x2="' + W + '" y1="' + yb.toFixed(1) + '" y2="' + yb.toFixed(1) + '" stroke="#94A0B6" stroke-opacity=".55" stroke-width="1" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>';
      }
    }
    var lastX = X(arr.length - 1), lastY = Y(last);
    el.dChart.style.color = color;
    el.dChart.innerHTML =
      '<defs><linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="' + color + '" stop-opacity=".36"/>' +
        '<stop offset="1" stop-color="' + color + '" stop-opacity="0"/>' +
      '</linearGradient></defs>' +
      extra +
      '<path d="' + area + '" fill="url(#chartFill)"/>' +
      '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + lastX.toFixed(1) + '" cy="' + lastY.toFixed(1) + '" r="3" fill="' + color + '" stroke="#0E1320" stroke-width="2" vector-effect="non-scaling-stroke"/>';

    chartGeom = { arr: arr, min: min, max: max, W: W, H: H, pT: pT, pB: pB, color: color, period: period };

    el.axL.textContent = period === 'd1' ? '24시간 전' : period === 'w1' ? '7일 전' : '30일 전';
    el.axM.textContent = period === 'd1' ? '12시간 전' : period === 'w1' ? '3일 전' : '15일 전';
    el.axR.textContent = '지금';
    hideChartTip();
  }

  function timeLabel(i, n, period) {
    var back = n - 1 - i;
    if (back === 0) return '지금';
    if (period === 'd1') {
      var hrs = back * (24 / (n - 1));
      return hrs < 1 ? Math.max(1, Math.round(hrs * 60)) + '분 전' : Math.round(hrs) + '시간 전';
    }
    if (period === 'w1') {
      var days = back * (7 / (n - 1));
      return days < 1 ? '오늘' : Math.round(days) + '일 전';
    }
    var d = back * (30 / (n - 1));
    return d < 1 ? '오늘' : Math.round(d) + '일 전';
  }

  function showChartPoint(clientX) {
    if (!chartGeom || !detail) return;
    var rect = el.chartStage.getBoundingClientRect();
    if (!rect.width) return;
    var g = chartGeom, arr = g.arr, n = arr.length;
    var fx = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    var i = Math.min(n - 1, Math.max(0, Math.round(fx * (n - 1))));
    var xPct = (i / (n - 1)) * 100;
    var yPct = (g.pT + (1 - (arr[i] - g.min) / (g.max - g.min)) * (g.H - g.pT - g.pB)) / g.H * 100;
    el.chartCross.style.left = xPct + '%';
    el.chartCross.style.opacity = '1';
    el.chartDot.style.left = xPct + '%';
    el.chartDot.style.top = yPct + '%';
    el.chartDot.style.background = g.color;
    el.chartDot.style.opacity = '1';
    el.chartTip.innerHTML = '<b>' + fmt(arr[i]) + ' P</b><span>' + timeLabel(i, n, g.period) + '</span>';
    el.chartTip.style.left = Math.min(85, Math.max(15, xPct)) + '%';
    el.chartTip.style.opacity = '1';
  }

  function hideChartTip() {
    if (el.chartCross) el.chartCross.style.opacity = '0';
    if (el.chartDot) el.chartDot.style.opacity = '0';
    if (el.chartTip) el.chartTip.style.opacity = '0';
  }

  /* ─────────── 거래 ─────────── */
  function updateTradeUI(s) {
    if (!detail) return;
    var side = detail.side, qty = detail.qty, amount = s.price * qty;
    el.sideTabs.querySelectorAll('.side-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.side === side);
    });
    var h = state.holdings[s.id];
    var held = h ? h.qty : 0;
    var msg = '';
    if (side === 'buy') {
      var newAvg = (held > 0 && h) ? (h.avg * held + amount) / (held + qty) : s.price;
      el.estAmountLabel.textContent = '주문 금액';
      el.estAmountVal.textContent = fmtP(amount);
      el.estAvailLabel.textContent = '보유 현금';
      el.estAvailVal.textContent = fmtP(state.cash);
      el.estAfterLabel.textContent = '체결 후 보유';
      el.estAfterVal.textContent = qty > 0 ? fmt(held + qty) + '주 · 평단 ' + fmt(newAvg) + ' P' : fmt(held) + '주';
      if (qty < 1) msg = '수량을 1주 이상 입력해 주세요.';
      else if (amount > state.cash) {
        var maxBuy = Math.floor(state.cash / s.price);
        msg = maxBuy >= 1
          ? '현금이 부족해요. 최대 ' + fmt(maxBuy) + '주까지 응원할 수 있어요.'
          : '현금이 부족해요. 이 종목은 1주에 ' + fmtP(s.price) + '예요.';
      }
      el.tradeBtn.className = 'btn trade-btn buy';
      el.tradeBtn.textContent = qty > 0 ? '응원 매수 · ' + fmtP(amount) : '응원 매수';
      var rate = Math.min(0.035, 0.0015 * qty);
      el.impactText.textContent = qty > 0 ? '체결 시 이 종목 시세가 약 +' + (rate * 100).toFixed(2) + '% 움직여요.' : '';
    } else {
      el.estAmountLabel.textContent = '회수 금액';
      el.estAmountVal.textContent = fmtP(amount);
      el.estAvailLabel.textContent = '보유 수량';
      el.estAvailVal.textContent = fmt(held) + '주';
      el.estAfterLabel.textContent = '체결 후 보유';
      el.estAfterVal.textContent = fmt(Math.max(0, held - qty)) + '주';
      if (held < 1) msg = '보유 중인 주식이 없어 회수할 수 없어요.';
      else if (qty < 1) msg = '수량을 1주 이상 입력해 주세요.';
      else if (qty > held) msg = '보유 수량이 부족해요. 최대 ' + fmt(held) + '주까지 회수할 수 있어요.';
      el.tradeBtn.className = 'btn trade-btn sell';
      el.tradeBtn.textContent = qty > 0 ? '회수하기 · ' + fmtP(amount) : '회수하기';
      var rate2 = Math.min(0.03, 0.0012 * qty);
      el.impactText.textContent = qty > 0 ? '체결 시 이 종목 시세가 약 −' + (rate2 * 100).toFixed(2) + '% 움직여요.' : '';
    }
    el.tradeMsg.textContent = msg;
    el.tradeBtn.disabled = !!msg;
  }

  function setQty(q) {
    if (!detail) return;
    q = Math.max(0, Math.min(99999, Math.floor(Number(q) || 0)));
    detail.qty = q;
    el.qtyInput.value = String(q);
    var s = findStock(detail.id);
    if (s) updateTradeUI(s);
  }

  function setStockPrice(s, price) {
    s.price = Math.max(100, Math.round(price));
    s.hist.d1.push(s.price);
    while (s.hist.d1.length > D1_LEN) s.hist.d1.shift();
    s.hist.w1[s.hist.w1.length - 1] = s.price;
    s.hist.m1[s.hist.m1.length - 1] = s.price;
    s.updatedAt = Date.now();
  }

  function applyImpact(s, dir, qty) {
    var rate = dir > 0 ? Math.min(0.035, 0.0015 * qty) : Math.min(0.03, 0.0012 * qty);
    var np = Math.round(s.price * (1 + dir * rate));
    if (np === s.price) np = s.price + (dir > 0 ? 1 : -1);
    setStockPrice(s, np);
  }

  function pushTrade(side, s, qty, fill, amount) {
    state.trades.push({ t: Date.now(), side: side, id: s.id, name: s.name, qty: qty, price: fill, amount: amount });
    if (state.trades.length > 200) state.trades = state.trades.slice(-200);
  }

  function executeTrade() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) return;
    var side = detail.side, qty = Math.floor(detail.qty);
    if (!(qty >= 1)) return;
    var fill = s.price, amount = fill * qty;
    if (side === 'buy') {
      if (amount > state.cash) { updateTradeUI(s); return; }
      state.cash -= amount;
      var h = state.holdings[s.id] || { qty: 0, avg: 0 };
      h.avg = (h.avg * h.qty + amount) / (h.qty + qty);
      h.qty += qty;
      state.holdings[s.id] = h;
      applyImpact(s, 1, qty);
      pushTrade('buy', s, qty, fill, amount);
      showToast('응원 매수 체결 · ' + s.name + ' ' + fmt(qty) + '주 · ' + fmtP(amount));
    } else {
      var hh = state.holdings[s.id];
      if (!hh || hh.qty < qty) { updateTradeUI(s); return; }
      state.cash += amount;
      hh.qty -= qty;
      if (hh.qty <= 0) delete state.holdings[s.id];
      applyImpact(s, -1, qty);
      pushTrade('sell', s, qty, fill, amount);
      showToast('회수 체결 · ' + s.name + ' ' + fmt(qty) + '주 · ' + fmtP(amount));
    }
    detail.qty = 1;
    el.qtyInput.value = '1';
    lastUpdate = Date.now();
    saveState();
    renderAll();
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { } }
  }

  /* ─────────── 공유 / 신고 / 상장폐지 ─────────── */
  function shareUrlFor(s) {
    return location.href.split('#')[0].split('?')[0] + '?s=' + encodeURIComponent(s.id);
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    return new Promise(function (resolve) {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, function () { resolve(legacyCopy(text)); });
      } else resolve(legacyCopy(text));
    });
  }
  function shareStock() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) return;
    var url = shareUrlFor(s);
    if (!s.user && navigator.share) {
      navigator.share({
        title: s.name + ' · STAR Stock',
        text: s.name + ' — 응원 지수 ' + fmt(s.price) + ' P | STAR Stock 가상 응원 거래소',
        url: url
      }).then(function () { }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        copyText(url).then(function (ok) {
          showToast(ok ? '프로필 링크를 복사했어요' : '링크를 복사하지 못했어요', ok ? '' : 'warn');
        });
      });
      return;
    }
    copyText(url).then(function (ok) {
      showToast(ok ? (s.user ? '내 종목 링크를 복사했어요' : '프로필 링크를 복사했어요') : '링크를 복사하지 못했어요', ok ? '' : 'warn');
    });
  }

  function openReport() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) return;
    reportTargetId = s.id;
    el.reportName.textContent = s.name;
    el.reportDetail.value = '';
    el.reportError.hidden = true;
    el.reportReasons.querySelectorAll('input[name="reportReason"]').forEach(function (r) { r.checked = false; });
    openModal('reportModal');
  }
  function submitReport() {
    var sel = el.reportReasons.querySelector('input[name="reportReason"]:checked');
    if (!sel) {
      el.reportError.textContent = '신고 사유를 하나 선택해 주세요.';
      el.reportError.hidden = false;
      return;
    }
    var s = reportTargetId ? findStock(reportTargetId) : null;
    state.reports.push({
      at: Date.now(), id: reportTargetId, name: s ? s.name : '',
      reason: sel.value, detail: el.reportDetail.value.trim()
    });
    if (state.reports.length > 200) state.reports = state.reports.slice(-200);
    saveState();
    closeModal('reportModal');
    showToast('신고가 접수되었어요. 검토 후 조치됩니다.');
  }

  function askDelist() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s || !s.user) return;
    var h = state.holdings[s.id];
    var held = h ? h.qty : 0;
    askConfirm({
      title: '‘' + s.name + '’ 상장폐지(삭제)',
      desc: '프로필이 랭킹에서 즉시 삭제되고 복구할 수 없어요.' +
        (held > 0 ? ' 보유 중인 ' + fmt(held) + '주는 현재가 ' + fmtP(s.price) + '로 회수되어 현금 ' + fmtP(held * s.price) + '이 지갑으로 돌아갑니다.' : ''),
      okText: '상장폐지',
      danger: true,
      onOk: function () { delistStock(s.id); }
    });
  }
  function delistStock(id) {
    var idx = -1;
    for (var i = 0; i < state.stocks.length; i++) if (state.stocks[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var s = state.stocks[idx];
    var h = state.holdings[id];
    if (h && h.qty > 0) { state.cash += h.qty * s.price; delete state.holdings[id]; }
    state.stocks.splice(idx, 1);
    lastUpdate = Date.now();
    saveState();
    closeModal('detailModal');
    renderAll();
    showToast(s.name + ' 상장폐지 완료');
  }

  /* ─────────── 나도 상장하기 ─────────── */
  function openIpo() {
    el.ipoName.value = '';
    el.ipoBio.value = '';
    el.ipoConsent.checked = false;
    el.ipoCat.selectedIndex = 0;
    el.ipoNameCount.textContent = '0';
    el.ipoBioCount.textContent = '0';
    el.ipoError.hidden = true;
    openModal('ipoModal');
  }
  function submitIpo() {
    var name = el.ipoName.value.trim().replace(/\s+/g, ' ');
    var category = el.ipoCat.value;
    var bio = el.ipoBio.value.trim().replace(/\s+/g, ' ');
    function err(m, focusEl) {
      el.ipoError.textContent = m;
      el.ipoError.hidden = false;
      if (focusEl) { try { focusEl.focus(); } catch (e) { } }
    }
    if (name.length < 2) { err('활동명을 2자 이상 입력해 주세요.', el.ipoName); return; }
    if (!/^[가-힣a-zA-Z0-9 ._·-]+$/.test(name)) { err('활동명에는 한글·영문·숫자·공백만 사용할 수 있어요.', el.ipoName); return; }
    function norm(x) { return x.replace(/\s+/g, '').toLowerCase(); }
    var dup = state.stocks.some(function (s) { return norm(s.name) === norm(name); });
    if (dup) { err('같은 이름의 종목이 이미 있어요. 다른 활동명으로 등록해 주세요.', el.ipoName); return; }
    if (!el.ipoConsent.checked) { err('본인 직접 등록 동의에 체크해 주세요.'); return; }

    var now = Date.now();
    var id = 'u' + now.toString(36) + Math.random().toString(36).slice(2, 5);
    var rnd = mulberry32(hashStr(id + name));
    var price = NEW_LISTING_PRICE;
    var d1 = genSeries(price, D1_LEN, 0.004, 0.0035, rnd);
    var w1 = genSeries(price, W1_LEN, 0.008, 0.003, rnd);
    var m1 = genSeries(price, M1_LEN, 0.015, 0.004, rnd);
    var s = {
      id: id, name: name, category: category, bio: bio || '한줄 소개 준비 중',
      price: price, prevClose: d1[0], hist: { d1: d1, w1: w1, m1: m1 },
      listedAt: now, isNew: true, user: true, updatedAt: now
    };
    state.stocks.push(s);
    lastUpdate = now;
    saveState();
    closeModal('ipoModal');
    renderAll();
    showToast(name + ' 상장 완료! 공모가 10,000 P');
    setTimeout(function () { openDetail(id); }, 280);
  }

  /* ─────────── 초기화 ─────────── */
  function askReset() {
    askConfirm({
      title: '데모 초기화',
      desc: '모든 거래 내역·보유 종목·직접 등록한 프로필·신고 기록이 삭제되고, 100,000 P의 초기 상태로 돌아갑니다.',
      okText: '초기화',
      danger: true,
      onOk: resetAll
    });
  }
  function resetAll() {
    state = createInitialState();
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { }
    saveState();
    tickerSig = '';
    lastUpdate = Date.now();
    closeAllModals();
    renderAll();
    updateLiveUI();
    startTicker();
    showToast('초기화되었습니다. 100,000 P로 새로 시작해요');
  }

  /* ─────────── 실시간 시세 루프 ─────────── */
  function startTicker() {
    stopTicker();
    if (!state.settings.live) return;
    tickTimer = setInterval(doTick, TICK_MS);
  }
  function stopTicker() {
    if (tickTimer) { clearInterval(tickTimer); tickTimer = null; }
  }
  function updateLiveUI() {
    var live = !!state.settings.live;
    el.tickerCard.classList.toggle('paused', !live);
    el.liveText.textContent = live ? '실시간 시세' : '시세 일시정지';
    el.btnPause.textContent = live ? '일시정지' : '재생';
    el.btnPause.setAttribute('aria-pressed', String(!live));
  }
  function toggleLive() {
    state.settings.live = !state.settings.live;
    saveState();
    updateLiveUI();
    if (state.settings.live) startTicker(); else stopTicker();
    showToast(state.settings.live ? '실시간 시세를 다시 켰어요' : '실시간 시세를 일시정지했어요');
  }
  function doTick() {
    if (!state.settings.live) return;
    if (document.hidden) return;
    var pool = state.stocks.slice();
    if (!pool.length) return;
    var count = Math.random() < 0.35 ? 2 : 1;
    var picked = [];
    for (var k = 0; k < count && pool.length; k++) {
      var idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    picked.forEach(function (s) {
      var r = Math.random() - 0.5;
      var delta = r * 0.016;           // ±0.8%
      if (Math.random() < 0.14) delta *= 2.1;   // 가끔 큰 틱
      var np = Math.round(s.price * (1 + delta));
      if (np === s.price) np = s.price + (delta >= 0 ? 1 : -1);
      setStockPrice(s, Math.max(100, np));
    });
    lastUpdate = Date.now();
    saveState();
    renderHeader();
    renderTicker();
    renderList();
    if (detail) updateDetailLive();
  }

  /* ─────────── 전체 렌더 ─────────── */
  function renderAll() {
    renderHeader();
    renderTicker();
    renderList();
    if (detail) updateDetailLive();
  }

  /* ─────────── 이벤트 바인딩 ─────────── */
  function cacheEls() {
    el.totalAssets = $('totalAssets');
    el.returnBadge = $('returnBadge');
    el.cashVal = $('cashVal');
    el.btnNotice = $('btnNotice');
    el.btnNotice2 = $('btnNotice2');
    el.btnIpo = $('btnIpo');
    el.btnReset = $('btnReset');
    el.tickerCard = $('tickerCard');
    el.tickerTrack = $('tickerTrack');
    el.liveText = $('liveText');
    el.marketBreadth = $('marketBreadth');
    el.btnPause = $('btnPause');
    el.searchInput = $('searchInput');
    el.searchClear = $('searchClear');
    el.tabs = $('tabs');
    el.portfolioSummary = $('portfolioSummary');
    el.listTitle = $('listTitle');
    el.listMeta = $('listMeta');
    el.stockList = $('stockList');
    el.emptyState = $('emptyState');
    el.toast = $('toast');

    el.dAvatar = $('dAvatar'); el.dName = $('dName'); el.dCat = $('dCat'); el.dBio = $('dBio'); el.dMeta = $('dMeta');
    el.dPrice = $('dPrice'); el.dChg = $('dChg'); el.dHold = $('dHold');
    el.periodTabs = $('periodTabs'); el.chartStage = $('chartStage'); el.dChart = $('dChart');
    el.chartCross = $('chartCross'); el.chartDot = $('chartDot'); el.chartTip = $('chartTip');
    el.axL = $('axL'); el.axM = $('axM'); el.axR = $('axR');
    el.sideTabs = $('sideTabs'); el.qtyInput = $('qtyInput'); el.quickBtns = $('quickBtns');
    el.estAmountLabel = $('estAmountLabel'); el.estAmountVal = $('estAmountVal');
    el.estAvailLabel = $('estAvailLabel'); el.estAvailVal = $('estAvailVal');
    el.estAfterLabel = $('estAfterLabel'); el.estAfterVal = $('estAfterVal');
    el.impactText = $('impactText'); el.tradeMsg = $('tradeMsg'); el.tradeBtn = $('tradeBtn');
    el.btnShare = $('btnShare'); el.btnReport = $('btnReport'); el.btnDelist = $('btnDelist');

    el.ipoName = $('ipoName'); el.ipoNameCount = $('ipoNameCount'); el.ipoCat = $('ipoCat');
    el.ipoBio = $('ipoBio'); el.ipoBioCount = $('ipoBioCount'); el.ipoConsent = $('ipoConsent');
    el.ipoError = $('ipoError'); el.ipoSubmit = $('ipoSubmit');

    el.reportName = $('reportName'); el.reportReasons = $('reportReasons');
    el.reportDetail = $('reportDetail'); el.reportError = $('reportError'); el.reportSubmit = $('reportSubmit');

    el.confirmTitle = $('confirmTitle'); el.confirmDesc = $('confirmDesc');
    el.confirmOk = $('confirmOk'); el.confirmCancel = $('confirmCancel');
  }

  function bindEvents() {
    // 헤더 / 푸터
    el.btnNotice.addEventListener('click', function () { openModal('noticeModal'); });
    el.btnNotice2.addEventListener('click', function () { openModal('noticeModal'); });
    el.btnIpo.addEventListener('click', openIpo);
    el.btnReset.addEventListener('click', askReset);
    el.btnPause.addEventListener('click', toggleLive);

    // 공통: data-close / Esc
    document.addEventListener('click', function (e) {
      var c = e.target.closest('[data-close]');
      if (c) {
        var m = c.closest('.modal');
        if (m) closeModal(m.id);
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modalStack.length) {
        closeModal(modalStack[modalStack.length - 1]);
      }
    });

    // 탭
    el.tabs.addEventListener('click', function (e) {
      var b = e.target.closest('.tab');
      if (!b) return;
      activeTab = b.dataset.tab;
      Array.prototype.forEach.call(el.tabs.querySelectorAll('.tab'), function (t) {
        var on = t === b;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      renderList();
    });

    // 검색
    el.searchInput.addEventListener('input', function () {
      searchQuery = el.searchInput.value;
      el.searchClear.hidden = !searchQuery;
      renderList();
    });
    el.searchClear.addEventListener('click', function () {
      el.searchInput.value = '';
      searchQuery = '';
      el.searchClear.hidden = true;
      renderList();
      try { el.searchInput.focus(); } catch (e) { }
    });

    // 리스트 / 티커 → 상세
    el.stockList.addEventListener('click', function (e) {
      var row = e.target.closest('.row');
      if (row) openDetail(row.dataset.id);
    });
    el.stockList.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        var row = e.target.closest('.row');
        if (row) { e.preventDefault(); openDetail(row.dataset.id); }
      }
    });
    el.tickerTrack.addEventListener('click', function (e) {
      var it = e.target.closest('.tick-item');
      if (it && it.dataset.id !== '__IDX__') openDetail(it.dataset.id);
    });

    // 빈 상태 버튼
    el.emptyState.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.dataset.action;
      if (a === 'clear-search') {
        el.searchInput.value = ''; searchQuery = ''; el.searchClear.hidden = true; renderList();
      } else if (a === 'ipo') {
        openIpo();
      } else if (a === 'goto') {
        var tb = el.tabs.querySelector('.tab[data-tab="' + b.dataset.tab + '"]');
        if (tb) tb.click();
      }
    });

    // 상세: 기간 탭
    el.periodTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.ptab');
      if (!b || !detail) return;
      detail.period = b.dataset.period;
      Array.prototype.forEach.call(el.periodTabs.querySelectorAll('.ptab'), function (t) {
        var on = t === b;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      var s = findStock(detail.id); if (s) drawChart(s);
    });

    // 상세: 매수/매도 탭
    el.sideTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.side-tab');
      if (!b || !detail) return;
      detail.side = b.dataset.side;
      detail.qty = 1;
      el.qtyInput.value = '1';
      var s = findStock(detail.id); if (s) updateTradeUI(s);
    });

    // 상세: 수량 입력 / 스텝퍼 / 퀵 버튼
    el.qtyInput.addEventListener('input', function () {
      if (!detail) return;
      var digits = el.qtyInput.value.replace(/[^0-9]/g, '').slice(0, 5);
      if (el.qtyInput.value !== digits) el.qtyInput.value = digits;
      detail.qty = digits === '' ? 0 : parseInt(digits, 10);
      var s = findStock(detail.id); if (s) updateTradeUI(s);
    });
    el.qtyInput.addEventListener('blur', function () {
      if (!detail) return;
      if (el.qtyInput.value === '') { el.qtyInput.value = '0'; }
    });
    el.qtyInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); try { el.qtyInput.blur(); } catch (er) { } }
    });
    document.querySelectorAll('.qty-stepper [data-step]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!detail) return;
        setQty(detail.qty + Number(b.dataset.step));
      });
    });
    el.quickBtns.addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]');
      if (!b || !detail) return;
      var s = findStock(detail.id); if (!s) return;
      var q = b.dataset.q;
      if (q === 'max') {
        if (detail.side === 'buy') setQty(Math.min(9999, Math.floor(state.cash / s.price)));
        else { var h = state.holdings[s.id]; setQty(h ? h.qty : 0); }
      } else {
        setQty(detail.qty + Number(q));
      }
    });

    el.tradeBtn.addEventListener('click', executeTrade);
    el.btnShare.addEventListener('click', shareStock);
    el.btnReport.addEventListener('click', openReport);
    el.btnDelist.addEventListener('click', askDelist);

    // 차트 인터랙션
    el.chartStage.addEventListener('pointerdown', function (e) { showChartPoint(e.clientX); });
    el.chartStage.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0 || e.pointerType === 'touch') showChartPoint(e.clientX); });
    el.chartStage.addEventListener('pointerleave', hideChartTip);
    el.chartStage.addEventListener('pointercancel', hideChartTip);

    // IPO 폼
    el.ipoName.addEventListener('input', function () { el.ipoNameCount.textContent = String(el.ipoName.value.length); if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoBio.addEventListener('input', function () { el.ipoBioCount.textContent = String(el.ipoBio.value.length); if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoConsent.addEventListener('change', function () { if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoCat.addEventListener('change', function () { if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoSubmit.addEventListener('click', submitIpo);
    el.ipoName.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { el.ipoCat.focus(); } catch (er) { } } });

    // 신고
    el.reportSubmit.addEventListener('click', submitReport);

    // 확인 대화상자
    el.confirmOk.addEventListener('click', function () {
      var cb = confirmCb;
      confirmCb = null;
      closeModal('confirmModal');
      if (cb) setTimeout(cb, 0);
    });
    el.confirmCancel.addEventListener('click', function () {
      confirmCb = null;
      closeModal('confirmModal');
    });
  }

  /* ─────────── 딥링크 ─────────── */
  function handleDeepLink() {
    var sid = null;
    try { sid = new URLSearchParams(location.search).get('s'); } catch (e) { }
    if (sid && findStock(sid)) {
      setTimeout(function () { openDetail(sid); }, 150);
    }
  }

  /* ─────────── 시작 ─────────── */
  function init() {
    state = loadState();
    cacheEls();
    bindEvents();
    lastUpdate = Date.now();
    renderAll();
    updateLiveUI();
    startTicker();
    handleDeepLink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

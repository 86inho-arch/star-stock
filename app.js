/* ══════════════════════════════════════════════
   STAR Stock — v2.5
   실제 금융상품·주식 아님 · 현금 환전 불가 · 무료 가상 응원 포인트 게임
   초기 프로필 16명은 모두 가상의 인물입니다. 실존 인물과 무관합니다.
   v2: 포인트 상점(프레임·뱃지·부스트) · 실명/활동명 등록·마스킹 · 상장 카드 PNG
   v2.5: 상장 카드 QR · 일일 출석/미션 보상 · 공정 거래 장치(자기 종목 10주 상한 · 3초 쿨다운) · 광고 슬롯 · 응원 선물 안내
   ══════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ─────────── 상수 ─────────── */
  var STORAGE_KEY = 'starStock.v2';
  var LEGACY_KEY = 'starStock.v1';
  var SITE_BASE = 'https://86inho-arch.github.io/star-stock/';
  var INITIAL_CASH = 100000;
  var NEW_LISTING_PRICE = 10000;
  var TICK_MS = 4500;
  var D1_LEN = 48, W1_LEN = 84, M1_LEN = 60;
  var BOOST_MS = 24 * 3600 * 1000;
  var ATTEND_REWARD = 3000;
  var TRADE_COOLDOWN_MS = 3000;
  var OWN_STOCK_BUY_CAP = 10;
  var MISSIONS = [
    { id: 'firstBuy', title: '오늘 첫 응원 매수', desc: '오늘 처음으로 종목을 응원 매수하면 완료', reward: 1000 },
    { id: 'cardShare', title: '상장 카드 공유', desc: '종목 상장 카드를 공유하면 완료', reward: 1500 },
    { id: 'view3', title: '관심 종목 3개 확인', desc: '서로 다른 종목의 상세를 3개 이상 확인하면 완료', reward: 500 }
  ];

  /* 16명 전원 가상 인물 — 실존 인물과 겹치지 않는 창작 이름 (v2 전면 교체) */
  var SEED_PEOPLE = [
    { name: '한도율', category: '가수', price: 52300, bio: '감성 발라드 한 곡으로 밤하늘을 채우는 가상 보컬', daysAgo: 96 },
    { name: '서하빈', category: '배우', price: 38700, bio: '장르를 가리지 않는 섬세한 연기를 보여주는 가상 배우', daysAgo: 74 },
    { name: '백시언', category: '유튜버', price: 27400, bio: '웃음과 리뷰를 한 번에 담아내는 가상 크리에이터', daysAgo: 120 },
    { name: '연서하', category: '인플루언서', price: 19800, bio: '데일리 스타일을 나누는 가상 패션 아이콘', daysAgo: 58 },
    { name: '윤가온', category: '크리에이터', price: 14200, bio: '직접 만든 자작곡을 올리는 가상 싱어송라이터', daysAgo: 41 },
    { name: '차도겸', category: '배우', price: 11500, bio: '눈빛만으로 대사를 전하는 가상 신예 배우', daysAgo: 33 },
    { name: '설라임', category: '스트리머', price: 9800, bio: '새벽까지 게임을 함께하는 가상 스트리머', daysAgo: 88 },
    { name: '구태린', category: '가수', price: 8600, bio: '청량한 음색의 가상 아이돌 보컬', daysAgo: 66 },
    { name: '노지안', category: '댄서', price: 7400, bio: '무대를 채우는 가상 안무가', daysAgo: 52 },
    { name: '유하랑', category: '유튜버', price: 6300, bio: '요리와 수다를 함께 담는 가상 브이로거', daysAgo: 47 },
    { name: '임단우', category: '예능인', price: 5200, bio: '한 마디로 웃음을 만드는 가상 예능 크리에이터', daysAgo: 29 },
    { name: '표서율', category: '인플루언서', price: 4600, bio: '여행지를 소개하는 가상 트래블러', daysAgo: 22 },
    { name: '황시온', category: '크리에이터', price: 3900, bio: '손그림 일상을 그리는 가상 일러스트레이터', hoursAgo: 4, isNew: true },
    { name: '진하엘', category: '가수', price: 3200, bio: '거친 음색으로 무대를 울리는 가상 락 보컬', hoursAgo: 10, isNew: true },
    { name: '반유담', category: '일상', price: 2700, bio: '평범한 하루를 예쁘게 기록하는 가상 브이로거', hoursAgo: 19, isNew: true },
    { name: '강루아', category: '인플루언서', price: 2100, bio: '운동 루틴을 공유하는 가상 피트니스 크리에이터', daysAgo: 38 }
  ];

  /* v1 시드 이름 → v2 이름 (마이그레이션용) */
  var OLD_SEED_NAMES = ['한도윤', '서하린', '강태오', '민서아', '윤시우', '박채원', '이준혁', '정유나', '최지훈', '김나은', '조현우', '신지아', '오세린', '임재하', '홍시연', '배도현'];

  var SHOP_ITEMS = [
    { id: 'frame_gold', type: 'frame', key: 'gold', name: '골드 림 프레임', price: 15000, desc: '아바타 테두리에 골드 림이 반짝여요.' },
    { id: 'frame_emerald', type: 'frame', key: 'emerald', name: '에메랄드 글로우', price: 25000, desc: '에메랄드빛 글로우가 감도는 프레임.' },
    { id: 'frame_diamond', type: 'frame', key: 'diamond', name: '다이아몬드 홀로', price: 50000, desc: '홀로그램 프리즘처럼 빛나는 프레임.' },
    { id: 'badge_founder', type: 'badge', key: 'founder', name: '창립 멤버', price: 5000, desc: '초기 창립 멤버 전용 뱃지.' },
    { id: 'badge_cheerking', type: 'badge', key: 'cheerking', name: '응원왕', price: 12000, desc: '가장 뜨겁게 응원하는 팬의 뱃지.' },
    { id: 'badge_starmaker', type: 'badge', key: 'starmaker', name: '스타 메이커', price: 30000, desc: '스타를 발굴한 메이커의 뱃지.' },
    { id: 'boost_top', type: 'boost', key: 'boost', name: '상단 부스트 티켓', price: 20000, desc: '내 등록 종목을 24시간 랭킹 상단 추천 배너에 노출하고 부스트 뱃지를 표시해요. (시세 조작 아님)' }
  ];
  var ITEM_MAP = {};
  SHOP_ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; });

  var TAB_TITLES = { all: '전체 랭킹', rising: '급상승', portfolio: '내 포트폴리오', 'new': '신규 상장', shop: '포인트 상점' };

  /* ─────────── 런타임 상태 ─────────── */
  var state = null;
  var detail = null;          // { id, period, side, qty }
  var chartGeom = null;
  var tickTimer = null;
  var clockTimer = null;
  var toastTimer = null;
  var lastUpdate = Date.now();
  var confirmCb = null;
  var reportTargetId = null;
  var editId = null;
  var modalStack = [];
  var lastFocus = null;
  var activeTab = 'all';
  var searchQuery = '';
  var tickerSig = '';
  var el = {};
  var cardDataUrl = '';
  var cardBlob = null;
  var logoPromise = null;
  var logoImg = null;
  var cooldownTimer = null;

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
  function hueOf(name) { return hashStr(name) % 360; }
  function avatarStyle(name) {
    var h = hueOf(name);
    return 'background:linear-gradient(135deg,hsl(' + h + ' 62% 46%),hsl(' + ((h + 34) % 360) + ' 60% 33%))';
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtRemain(ms) {
    if (!(ms > 0)) ms = 0;
    var s = Math.floor(ms / 1000);
    return pad2(Math.floor(s / 3600)) + ':' + pad2(Math.floor((s % 3600) / 60)) + ':' + pad2(s % 60);
  }

  /* ─────────── 실명 / 활동명 ─────────── */
  function maskRealName(name) {
    var a = Array.from(String(name || '').trim());
    if (!a.length) return '';
    if (a.length === 1) return a[0];
    if (a.length === 2) return a[0] + '*';
    var out = a[0];
    for (var i = 1; i < a.length - 1; i++) out += '*';
    out += a[a.length - 1];
    return out;
  }
  function composeDisplayName(realName, alias, maskReal) {
    if (!realName) return alias || '';
    return (maskReal ? maskRealName(realName) : realName) + ' (' + (alias || '') + ')';
  }
  function displayName(s) {
    if (!s) return '';
    return composeDisplayName(s.realName, s.alias || s.name, s.maskReal);
  }

  /* ─────────── 일일 출석 · 미션 상태 ─────────── */
  function todayKey(ts) {
    var d = new Date(ts == null ? Date.now() : ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function defaultDaily() {
    return {
      attendDate: '', streak: 0, attendTotal: 0,
      missions: { date: todayKey(), firstBuy: false, cardShare: false, viewed: [], paid: {} }
    };
  }
  function normalizeDaily(d) {
    if (!d || typeof d !== 'object') d = {};
    if (typeof d.attendDate !== 'string') d.attendDate = '';
    if (typeof d.streak !== 'number' || !isFinite(d.streak) || d.streak < 0) d.streak = 0;
    if (typeof d.attendTotal !== 'number' || !isFinite(d.attendTotal) || d.attendTotal < 0) d.attendTotal = 0;
    var today = todayKey();
    var m = d.missions;
    if (!m || typeof m !== 'object' || m.date !== today) {
      m = { date: today, firstBuy: false, cardShare: false, viewed: [], paid: {} };
    } else {
      if (typeof m.firstBuy !== 'boolean') m.firstBuy = false;
      if (typeof m.cardShare !== 'boolean') m.cardShare = false;
      if (!Array.isArray(m.viewed)) m.viewed = [];
      if (!m.paid || typeof m.paid !== 'object') m.paid = {};
    }
    d.missions = m;
    return d;
  }
  function getDaily() {
    state.daily = normalizeDaily(state.daily);
    return state.daily;
  }
  function missionState(m, id) {
    if (id === 'firstBuy') return { done: !!m.firstBuy, progress: m.firstBuy ? 1 : 0, goal: 1 };
    if (id === 'cardShare') return { done: !!m.cardShare, progress: m.cardShare ? 1 : 0, goal: 1 };
    if (id === 'view3') return { done: m.viewed.length >= 3, progress: Math.min(3, m.viewed.length), goal: 3 };
    return { done: false, progress: 0, goal: 1 };
  }
  function unclaimedReady(m) {
    var n = 0;
    for (var i = 0; i < MISSIONS.length; i++) {
      var ms = missionState(m, MISSIONS[i].id);
      if (ms.done && !m.paid[MISSIONS[i].id]) n++;
    }
    return n;
  }
  function attendedToday() {
    return getDaily().attendDate === todayKey();
  }
  function checkAttendance() {
    var d = getDaily();
    var today = todayKey();
    if (d.attendDate === today) { showToast('오늘 출석은 이미 완료했어요 · 내일 또 만나요', 'warn'); return; }
    var y = new Date(); y.setDate(y.getDate() - 1);
    if (d.attendDate === todayKey(y.getTime())) d.streak = Math.min(365, d.streak + 1);
    else d.streak = 1;
    d.attendDate = today;
    d.attendTotal += 1;
    state.cash += ATTEND_REWARD;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    renderDaily();
    showToast('출석 체크 완료! +' + fmt(ATTEND_REWARD) + ' P · 연속 ' + d.streak + '일차');
  }
  function markMission(id) {
    var d = getDaily();
    if (id === 'firstBuy') { if (d.missions.firstBuy) return false; d.missions.firstBuy = true; }
    else if (id === 'cardShare') { if (d.missions.cardShare) return false; d.missions.cardShare = true; }
    else return false;
    saveState();
    renderDaily();
    return true;
  }
  function recordView(id) {
    var d = getDaily();
    if (d.missions.viewed.indexOf(id) !== -1) return;
    d.missions.viewed.push(id);
    if (d.missions.viewed.length > 30) d.missions.viewed = d.missions.viewed.slice(-30);
    var reached = d.missions.viewed.length === 3;
    saveState();
    renderDaily();
    if (reached) showToast('일일 미션 달성 · 관심 종목 3개 확인 (+' + fmt(500) + ' P 받기)');
  }
  function claimMission(id) {
    var mi = null;
    for (var i = 0; i < MISSIONS.length; i++) if (MISSIONS[i].id === id) mi = MISSIONS[i];
    if (!mi) return;
    var d = getDaily();
    if (d.missions.paid[id]) { showToast('이미 오늘 보상을 받았어요', 'warn'); return; }
    var st = missionState(d.missions, id);
    if (!st.done) { showToast('아직 미션을 완료하지 않았어요', 'warn'); return; }
    d.missions.paid[id] = true;
    state.cash += mi.reward;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    renderDaily();
    showToast('미션 보상 +' + fmt(mi.reward) + ' P 지급 완료 · ' + mi.title);
  }

  function renderDaily() {
    if (!el.btnAttend) return;
    var d = getDaily();
    var attended = d.attendDate === todayKey();
    var m = d.missions;
    el.btnAttend.classList.toggle('done', attended);
    el.dbIco.textContent = attended ? '✓' : '+';
    el.dbAttendTitle.textContent = attended ? '오늘 출석 완료' : '출석 체크';
    el.dbAttendSub.textContent = (attended ? '' : '+3,000 P · ') + '연속 ' + d.streak + '일차';
    var doneCount = 0;
    for (var i = 0; i < MISSIONS.length; i++) if (missionState(m, MISSIONS[i].id).done) doneCount++;
    var ready = unclaimedReady(m);
    el.dbMissionSub.textContent = ready > 0
      ? ('받을 보상 ' + ready + '개')
      : (doneCount + ' / ' + MISSIONS.length + ' 완료');
    el.btnMissions.classList.toggle('ready', ready > 0);
    if (el.dailyModal && !el.dailyModal.hidden) renderDailyModal(d);
  }

  function renderDailyModal(d) {
    d = d || getDaily();
    var attended = d.attendDate === todayKey();
    var dayNo = d.streak > 0 ? ((d.streak - 1) % 7) + 1 : 0;
    el.dailyStreakTxt.textContent = d.streak > 0
      ? ('연속 ' + d.streak + '일차' + (d.streak > 7 ? ' · 7일 사이클' : ''))
      : '아직 출석 전';
    var html = '';
    for (var i = 1; i <= 7; i++) {
      var on = dayNo > 0 && i <= dayNo;
      html += '<li class="' + (on ? 'on' : '') + (on && i === dayNo ? ' today' : '') + '" aria-label="' + i + '일차' + (on ? ' 출석 완료' : '') + '"><b>' + (on ? '✓' : i) + '</b><span>' + i + '일차</span></li>';
    }
    el.streakTrack.innerHTML = html;
    el.dailyAttendBtn.disabled = attended;
    el.dailyAttendBtn.textContent = attended ? '오늘 출석 완료' : '출석 체크 +3,000 P';
    el.dailyAttendNote.textContent = attended
      ? ('오늘 +3,000 P 지급 완료 · 내일 다시 출석할 수 있어요 (연속 ' + d.streak + '일)')
      : '하루 1회 +3,000 P · 내일도 이어서 출석하면 연속 일수가 올라가요';
    var mh = '';
    for (var k = 0; k < MISSIONS.length; k++) {
      var mi = MISSIONS[k], st = missionState(d.missions, mi.id), paid = !!d.missions.paid[mi.id];
      var pct = Math.round(st.progress / st.goal * 100);
      var btn;
      if (paid) btn = '<button class="mi-btn done" type="button" disabled>수령 완료</button>';
      else if (st.done) btn = '<button class="mi-btn get" type="button" data-mission="' + mi.id + '">+' + fmt(mi.reward) + ' P 받기</button>';
      else btn = '<button class="mi-btn wait" type="button" disabled>' + fmt(st.progress) + ' / ' + fmt(st.goal) + '</button>';
      mh += '<article class="mission-item' + (st.done ? ' done' : '') + (paid ? ' claimed' : '') + '" data-mission-item="' + mi.id + '">' +
        '<span class="mi-check" aria-hidden="true">' + (st.done ? '✓' : '') + '</span>' +
        '<div class="mi-body"><div class="mi-title">' + esc(mi.title) + '</div><div class="mi-desc">' + esc(mi.desc) + '</div>' +
          '<div class="mi-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + st.goal + '" aria-valuenow="' + st.progress + '"><i style="width:' + pct + '%"></i></div>' +
        '</div>' +
        '<div class="mi-reward"><span>+' + fmt(mi.reward) + ' P</span>' + btn + '</div>' +
      '</article>';
    }
    el.missionList.innerHTML = mh;
  }

  function openDailyModal() {
    renderDailyModal();
    openModal('dailyModal');
  }

  /* ─────────── 상점 상태 ─────────── */
  function getShop() {
    if (!state.shop || typeof state.shop !== 'object') state.shop = {};
    var sh = state.shop;
    if (!sh.owned || typeof sh.owned !== 'object') sh.owned = {};
    if (typeof sh.frame !== 'string') sh.frame = null;
    if (typeof sh.badge !== 'string') sh.badge = null;
    if (typeof sh.boostUntil !== 'number' || !isFinite(sh.boostUntil)) sh.boostUntil = 0;
    if (typeof sh.spent !== 'number' || !isFinite(sh.spent)) sh.spent = 0;
    return sh;
  }
  function boostActive() { return getShop().boostUntil > Date.now(); }
  function getUserStock() {
    for (var i = 0; i < state.stocks.length; i++) if (state.stocks[i].user) return state.stocks[i];
    return null;
  }
  function equippedFrame(s) {
    if (!s || !s.user) return null;
    var sh = getShop();
    var it = sh.frame ? ITEM_MAP[sh.frame] : null;
    return it && it.type === 'frame' ? it : null;
  }
  function equippedBadge(s) {
    if (!s || !s.user) return null;
    var sh = getShop();
    var it = sh.badge ? ITEM_MAP[sh.badge] : null;
    return it && it.type === 'badge' ? it : null;
  }
  function itemState(it) {
    var sh = getShop();
    if (it.type === 'boost') {
      var active = sh.boostUntil > Date.now();
      return { active: active, owned: active };
    }
    return { active: sh[it.type] === it.id, owned: !!sh.owned[it.id] };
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

  function defaultShop() {
    return { owned: {}, frame: null, badge: null, boostUntil: 0, spent: 0 };
  }

  function createInitialState() {
    var now = Date.now();
    var stocks = SEED_PEOPLE.map(function (p, i) { return buildSeedStock(p, i, now); });
    return {
      v: 2.5, cash: INITIAL_CASH, holdings: {}, stocks: stocks,
      trades: [], reports: [], settings: { live: true }, shop: defaultShop(),
      daily: defaultDaily(), cooldowns: {}
    };
  }

  /* ─────────── v1 → v2 마이그레이션 ─────────── */
  function upgradeStockShape(s, fromV1) {
    if (!s || typeof s !== 'object') return;
    if (s.user) {
      if (typeof s.alias !== 'string' || !s.alias) s.alias = s.name || '내 프로필';
      if (typeof s.realName !== 'string') s.realName = '';
      if (typeof s.maskReal !== 'boolean') s.maskReal = false;
      s.name = displayName(s);
    } else if (fromV1) {
      // v1 시드 종목: id(s01~s16) 또는 옛 이름으로 찾아 v2 가상 인물 이름으로 교체
      var idx = -1;
      var m = /^s(\d{2})$/.exec(String(s.id || ''));
      if (m) {
        var n = parseInt(m[1], 10) - 1;
        if (n >= 0 && n < SEED_PEOPLE.length) idx = n;
      }
      if (idx < 0) idx = OLD_SEED_NAMES.indexOf(s.name);
      if (idx < 0) idx = OLD_SEED_NAMES.indexOf(s.name);
      if (idx >= 0 && idx < SEED_PEOPLE.length) s.name = SEED_PEOPLE[idx].name;
      else if (OLD_SEED_NAMES.indexOf(s.name) !== -1) {
        // 알 수 없는 v1 시드 이름은 일반 창작 이름으로 대체
        s.name = SEED_PEOPLE[hashStr(s.name + s.id) % SEED_PEOPLE.length].name;
      }
    }
  }

  function normalizeState(data, fromV1) {
    if (!data || !Array.isArray(data.stocks) || !data.stocks.length) return null;
    if (typeof data.cash !== 'number' || !isFinite(data.cash)) data.cash = INITIAL_CASH;
    data.holdings = data.holdings || {};
    data.trades = Array.isArray(data.trades) ? data.trades : [];
    data.reports = Array.isArray(data.reports) ? data.reports : [];
    data.settings = data.settings || { live: true };
    if (typeof data.settings.live !== 'boolean') data.settings.live = true;
    for (var i = 0; i < data.stocks.length; i++) {
      var s = data.stocks[i];
      if (!s || !s.hist || !Array.isArray(s.hist.d1) || s.hist.d1.length < 2) return null;
      if (!Array.isArray(s.hist.w1) || s.hist.w1.length < 2) s.hist.w1 = s.hist.d1.slice();
      if (!Array.isArray(s.hist.m1) || s.hist.m1.length < 2) s.hist.m1 = s.hist.d1.slice();
      if (typeof s.prevClose !== 'number' || !s.prevClose) s.prevClose = s.hist.d1[0];
      if (typeof s.listedAt !== 'number') s.listedAt = Date.now();
      upgradeStockShape(s, fromV1);
    }
    if (!data.shop || typeof data.shop !== 'object') data.shop = defaultShop();
    if (!data.shop.owned || typeof data.shop.owned !== 'object') data.shop.owned = {};
    if (typeof data.shop.frame !== 'string') data.shop.frame = null;
    if (typeof data.shop.badge !== 'string') data.shop.badge = null;
    if (typeof data.shop.boostUntil !== 'number' || !isFinite(data.shop.boostUntil)) data.shop.boostUntil = 0;
    if (typeof data.shop.spent !== 'number' || !isFinite(data.shop.spent)) data.shop.spent = 0;
    // 유효하지 않은 장착 아이템 정리
    if (data.shop.frame && (!ITEM_MAP[data.shop.frame] || ITEM_MAP[data.shop.frame].type !== 'frame' || !data.shop.owned[data.shop.frame])) data.shop.frame = null;
    if (data.shop.badge && (!ITEM_MAP[data.shop.badge] || ITEM_MAP[data.shop.badge].type !== 'badge' || !data.shop.owned[data.shop.badge])) data.shop.badge = null;
    // v2.5: 출석/미션 상태 · 거래 쿨다운
    data.daily = normalizeDaily(data.daily);
    if (!data.cooldowns || typeof data.cooldowns !== 'object') data.cooldowns = {};
    var nowTs = Date.now();
    Object.keys(data.cooldowns).forEach(function (k) {
      var v = Number(data.cooldowns[k]);
      if (!isFinite(v) || v <= nowTs) delete data.cooldowns[k];
      else data.cooldowns[k] = v;
    });
    data.v = 2.5;
    return data;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var d2 = normalizeState(JSON.parse(raw), false);
        if (d2) return d2;
      }
    } catch (e) { /* fall through */ }
    try {
      var legacy = localStorage.getItem(LEGACY_KEY);
      if (legacy) {
        var d1 = normalizeState(JSON.parse(legacy), true);
        if (d1) {
          state = d1;
          saveState();
          return d1;
        }
      }
    } catch (e2) { /* ignore */ }
    return createInitialState();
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
    var items = getShop().spent || 0;
    var total = state.cash + stockVal + items;
    return {
      cash: state.cash, stockVal: stockVal, cost: cost, items: items, total: total,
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
    if (id === 'detailModal') { detail = null; chartGeom = null; stopCooldownTimer(); }
    if (id === 'confirmModal') confirmCb = null;
    if (id === 'reportModal') reportTargetId = null;
    if (id === 'editModal') editId = null;
    if (id === 'cardModal') { cardDataUrl = ''; cardBlob = null; }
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
        items.push('<span class="tick-item" data-id="' + s.id + '"><span class="tick-name">' + esc(displayName(s)) + '</span><span class="tick-price">–</span><span class="tick-chg flat">–</span></span>');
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

  /* ─────────── 아바타 / 장착 표시 헬퍼 ─────────── */
  function avatarHtml(s, size) {
    var f = equippedFrame(s);
    var nm = displayName(s);
    return '<span class="avatar' + (size ? ' ' + size : '') + (f ? ' frame-' + f.key : '') + '" style="' + avatarStyle(nm) + '" aria-hidden="true">' + esc(firstChar(nm)) + '</span>';
  }
  function equipChipsHtml(s) {
    if (!s || !s.user) return '';
    var out = '';
    var b = equippedBadge(s);
    if (b) out += '<span class="chip-eq badge-eq b-' + b.key + '">' + esc(b.name) + '</span>';
    if (boostActive()) out += '<span class="chip-eq badge-boost">부스트</span>';
    return out;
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
    var nm = displayName(s);
    var boosted = !!(s.user && boostActive());
    var badges = '';
    if (s.user) {
      badges += '<span class="badge badge-mine">내 등록</span>';
      var eb = equippedBadge(s);
      if (eb) badges += '<span class="badge badge-eq b-' + eb.key + '">' + esc(eb.name) + '</span>';
      if (boosted) badges += '<span class="badge badge-boost">부스트</span>';
    } else if (s.isNew) badges += '<span class="badge badge-new">NEW</span>';
    var sub;
    if (activeTab === 'portfolio' && hold && hold.qty > 0) {
      var val = hold.qty * s.price, cost = hold.qty * hold.avg, pl = val - cost, pp = cost > 0 ? (pl / cost) * 100 : 0;
      sub = '평단 ' + fmt(hold.avg) + ' P <span class="sep">·</span> <span class="' + clsOf(pl) + '">' + fmtPct(pp) + '</span>';
    } else if (hold && hold.qty > 0) {
      sub = '보유 ' + fmt(hold.qty) + '주 <span class="sep">·</span> 상위 ' + topPct(rank) + '%';
    } else {
      sub = '1,000만 명 중 상위 ' + topPct(rank) + '%';
    }
    return '<li class="row' + (boosted ? ' boosted' : '') + '" data-id="' + s.id + '" tabindex="0" role="button" aria-label="' + esc(nm) + ' ' + esc(s.category) + ', ' + fmt(s.price) + ' 포인트, ' + fmtPct(chg) + ' 상세 보기">' +
      '<span class="rank' + (rank <= 3 ? ' top rank-' + rank : '') + '">' + rank + '</span>' +
      avatarHtml(s) +
      '<div class="row-main">' +
        '<div class="row-name"><span class="name">' + esc(nm) + '</span><span class="tag">' + esc(s.category) + '</span>' + badges + '</div>' +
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
        '<div class="ps-cell"><span>평가손익</span><b class="' + cls + '">' + (st.pl > 0 ? '+' : '') + fmt(st.pl) + ' P</b><small>현금 ' + fmt(st.cash) + ' P' + (st.items > 0 ? ' · 아이템 ' + fmt(st.items) + ' P' : '') + '</small></div>' +
      '</div>';
  }

  function renderBoostBanner() {
    var b = el.boostBanner;
    if (!b) return;
    var sh = getShop();
    var mine = getUserStock();
    if (!(sh.boostUntil > Date.now()) || !mine) {
      b.hidden = true; b.innerHTML = ''; return;
    }
    var chg = changePct(mine), cls = clsOf(chg);
    var rank = getRanks().get(mine.id) || 0;
    b.hidden = false;
    b.innerHTML = '<button class="bb-inner" type="button" data-boost-id="' + esc(mine.id) + '" aria-label="부스트 추천 종목 ' + esc(displayName(mine)) + ' 상세 보기">' +
      '<span class="bb-tag">부스트</span>' +
      '<span class="bb-main">' +
        '<span class="bb-name">' + esc(displayName(mine)) + '</span>' +
        '<span class="bb-sub">랭킹 상단 추천 · 전체 ' + rank + '위 · 남은 <span class="boost-clock" data-until="' + sh.boostUntil + '">' + fmtRemain(sh.boostUntil - Date.now()) + '</span></span>' +
      '</span>' +
      '<span class="bb-price"><b>' + fmt(mine.price) + '<i>P</i></b><span class="' + cls + '">' + arrowOf(cls) + ' ' + fmtPct(chg) + '</span></span>' +
    '</button>';
  }

  function renderList() {
    var isShop = activeTab === 'shop';
    el.searchBox.hidden = isShop;
    el.listHead.hidden = isShop;
    if (isShop) {
      el.portfolioSummary.hidden = true;
      el.boostBanner.hidden = true;
      el.stockList.hidden = true;
      el.emptyState.hidden = true;
      el.adSlot.hidden = true;
      el.shopPanel.hidden = false;
      return;
    }
    el.shopPanel.hidden = true;
    el.adSlot.hidden = false;
    renderBoostBanner();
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
        return (displayName(s) + ' ' + (s.alias || '') + ' ' + (s.realName || '') + ' ' + s.category + ' ' + (s.bio || '')).toLowerCase().indexOf(q) !== -1;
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

  /* ─────────── 포인트 상점 ─────────── */
  function itemPreviewHtml(it) {
    if (it.type === 'frame') {
      return '<span class="avatar xl frame-' + it.key + '" style="background:linear-gradient(135deg,#3B5BDB,#1E2B57)" aria-hidden="true">나</span>';
    }
    if (it.type === 'badge') {
      return '<span class="pv-badge b-' + it.key + '">' + esc(it.name) + '</span>';
    }
    return '<span class="boost-icon" aria-hidden="true">24H</span>';
  }

  function shopItemHtml(it) {
    var st = itemState(it);
    var sh = getShop();
    var priceHtml = '', btn = '';
    if (it.type === 'boost') {
      var active = st.active;
      if (active) {
        priceHtml = '<span class="si-status">사용 중 · 남은 <span class="boost-clock" data-until="' + sh.boostUntil + '">' + fmtRemain(sh.boostUntil - Date.now()) + '</span></span>';
        btn = '<button class="si-btn unequip" type="button" data-shop-action="boost-stop" data-id="' + it.id + '">부스트 해제</button>';
      } else if (!getUserStock()) {
        priceHtml = '<span class="si-price">' + fmt(it.price) + ' P</span>';
        btn = '<button class="si-btn buy" type="button" data-shop-action="buy" data-id="' + it.id + '">내 종목 등록 후 구매</button>';
      } else if (state.cash < it.price) {
        priceHtml = '<span class="si-price">' + fmt(it.price) + ' P</span>';
        btn = '<button class="si-btn buy" type="button" disabled>포인트 부족</button>';
      } else {
        priceHtml = '<span class="si-price">' + fmt(it.price) + ' P</span>';
        btn = '<button class="si-btn buy" type="button" data-shop-action="buy" data-id="' + it.id + '">' + fmt(it.price) + ' P 구매</button>';
      }
    } else {
      var owned = !!sh.owned[it.id];
      var on = sh[it.type] === it.id;
      if (!owned) {
        priceHtml = '<span class="si-price">' + fmt(it.price) + ' P</span>';
        btn = state.cash >= it.price
          ? '<button class="si-btn buy" type="button" data-shop-action="buy" data-id="' + it.id + '">구매</button>'
          : '<button class="si-btn buy" type="button" disabled>포인트 부족</button>';
      } else if (on) {
        priceHtml = '<span class="si-price owned-tag">보유 중</span>';
        btn = '<button class="si-btn unequip" type="button" data-shop-action="unequip" data-id="' + it.id + '">해제</button>';
      } else {
        priceHtml = '<span class="si-price owned-tag">보유 중</span>';
        btn = '<button class="si-btn equip" type="button" data-shop-action="equip" data-id="' + it.id + '">장착</button>';
      }
    }
    var tag = '';
    if (st.active) tag = '<span class="si-tag on">' + (it.type === 'boost' ? '사용 중' : '장착 중') + '</span>';
    else if (st.owned) tag = '<span class="si-tag">보유</span>';
    return '<article class="shop-item' + (st.owned ? ' owned' : '') + (st.active ? ' equipped' : '') + '" data-item="' + it.id + '">' +
      '<div class="si-visual">' + itemPreviewHtml(it) + '</div>' +
      '<div class="si-body">' +
        '<div class="si-top"><span class="si-name">' + esc(it.name) + '</span>' + tag + '</div>' +
        '<div class="si-desc">' + esc(it.desc) + '</div>' +
        '<div class="si-foot">' + priceHtml + btn + '</div>' +
      '</div>' +
    '</article>';
  }

  function renderShopPreview() {
    var sh = getShop();
    var mine = getUserStock();
    var frame = sh.frame && ITEM_MAP[sh.frame] && ITEM_MAP[sh.frame].type === 'frame' ? ITEM_MAP[sh.frame] : null;
    var badge = sh.badge && ITEM_MAP[sh.badge] && ITEM_MAP[sh.badge].type === 'badge' ? ITEM_MAP[sh.badge] : null;
    var nm = mine ? displayName(mine) : '';
    var bg = mine ? avatarStyle(nm) : 'background:linear-gradient(135deg,#3B5BDB,#1E2B57)';
    var chips = '';
    if (frame) chips += '<span class="chip-eq badge-eq f-' + frame.key + '">프레임 · ' + esc(frame.name) + '</span>';
    if (badge) chips += '<span class="chip-eq badge-eq b-' + badge.key + '">' + esc(badge.name) + '</span>';
    if (boostActive()) chips += '<span class="chip-eq badge-boost">부스트 24H</span>';
    if (!chips) chips = '<span class="sp-chips-empty">장착한 아이템이 없어요</span>';
    el.shopPreview.innerHTML =
      '<span class="avatar xl' + (frame ? ' frame-' + frame.key : '') + '" style="' + bg + '" aria-hidden="true">' + esc(mine ? firstChar(nm) : '나') + '</span>' +
      '<div class="sp-info">' +
        '<div class="sp-label">내 프로필 미리보기</div>' +
        '<div class="sp-name">' + esc(mine ? nm : '아직 상장 전') + '</div>' +
        '<div class="sp-chips">' + chips + '</div>' +
        '<div class="sp-note">' + (mine ? '내 등록 종목(목록 아바타 · 상세 시트 · 상장 카드)에 바로 반영돼요.' : '‘나도 상장하기’로 상장하면 프레임·뱃지가 내 종목에 바로 반영돼요.') + '</div>' +
      '</div>';
  }

  function renderShop() {
    if (!el.shopPanel) return;
    el.shopBalance.textContent = fmtP(state.cash);
    renderShopPreview();
    var frames = [], badges = [], boosts = [];
    SHOP_ITEMS.forEach(function (it) {
      if (it.type === 'frame') frames.push(shopItemHtml(it));
      else if (it.type === 'badge') badges.push(shopItemHtml(it));
      else boosts.push(shopItemHtml(it));
    });
    el.shopFrames.innerHTML = frames.join('');
    el.shopBadges.innerHTML = badges.join('');
    el.shopBoosts.innerHTML = boosts.join('');
  }

  function buyItem(id) {
    var it = ITEM_MAP[id];
    if (!it) return;
    var sh = getShop();
    if (it.type === 'boost') {
      if (!getUserStock()) { showToast('먼저 ‘나도 상장하기’로 내 종목을 등록해 주세요', 'warn'); return; }
      if (state.cash < it.price) { showToast('포인트가 부족해요 · ' + fmtP(it.price - state.cash) + ' 더 필요해요', 'warn'); return; }
      state.cash -= it.price;
      sh.spent += it.price;
      sh.boostUntil = Date.now() + BOOST_MS;
      lastUpdate = Date.now();
      saveState();
      renderAll();
      showToast('상단 부스트 시작! 24시간 동안 랭킹 상단에 노출돼요');
      return;
    }
    if (sh.owned[id]) { equipItem(id); return; }
    if (state.cash < it.price) { showToast('포인트가 부족해요 · ' + fmtP(it.price - state.cash) + ' 더 필요해요', 'warn'); return; }
    state.cash -= it.price;
    sh.spent += it.price;
    sh.owned[id] = true;
    sh[it.type] = id;   // 구매 즉시 장착
    lastUpdate = Date.now();
    saveState();
    renderAll();
    showToast(it.name + ' 구매 완료 · 내 프로필에 장착했어요');
  }
  function equipItem(id) {
    var it = ITEM_MAP[id];
    if (!it || it.type === 'boost') return;
    var sh = getShop();
    if (!sh.owned[id]) return;
    sh[it.type] = id;
    saveState();
    renderAll();
    showToast(it.name + ' 장착 완료');
  }
  function unequipItem(id) {
    var it = ITEM_MAP[id];
    if (!it || it.type === 'boost') return;
    var sh = getShop();
    if (sh[it.type] !== id) return;
    sh[it.type] = null;
    saveState();
    renderAll();
    showToast(it.name + ' 장착을 해제했어요');
  }
  function stopBoost() {
    var sh = getShop();
    if (!(sh.boostUntil > Date.now())) return;
    sh.boostUntil = 0;
    saveState();
    renderAll();
    showToast('상단 부스트를 해제했어요', 'warn');
  }

  /* ─────────── 종목 상세 ─────────── */
  function openDetail(id) {
    var s = findStock(id);
    if (!s) return;
    detail = { id: id, period: 'd1', side: 'buy', qty: 1 };
    fillDetailStatic(s);
    updateDetailLive();
    openModal('detailModal');
    recordView(id);
    if (cooldownRemain(id) > 0) ensureCooldownTimer();
  }

  function fillDetailStatic(s) {
    var rank = getRanks().get(s.id) || 0;
    var nm = displayName(s);
    el.dAvatar.textContent = firstChar(nm);
    el.dAvatar.setAttribute('style', avatarStyle(nm));
    el.dName.textContent = nm;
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
    el.btnEditProfile.hidden = !s.user;
    el.btnCheerGift.hidden = !!s.user;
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
    var f = equippedFrame(s);
    el.dAvatar.className = 'avatar lg' + (f ? ' frame-' + f.key : '');
    el.dBadges.innerHTML = equipChipsHtml(s);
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
  function cooldownRemain(id) {
    if (!state.cooldowns || typeof state.cooldowns !== 'object') state.cooldowns = {};
    var until = Number(state.cooldowns[id]) || 0;
    return Math.max(0, until - Date.now());
  }
  function stopCooldownTimer() {
    if (cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null; }
  }
  function ensureCooldownTimer() {
    if (cooldownTimer) return;
    cooldownTimer = setInterval(function () {
      if (!detail) { stopCooldownTimer(); return; }
      var s = findStock(detail.id);
      if (!s) { stopCooldownTimer(); return; }
      var cd = cooldownRemain(s.id);
      updateTradeUI(s);
      if (cd <= 0) stopCooldownTimer();
    }, 100);
  }

  function updateTradeUI(s) {
    if (!detail) return;
    var side = detail.side, qty = detail.qty, amount = s.price * qty;
    el.sideTabs.querySelectorAll('.side-tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.side === side);
    });
    var h = state.holdings[s.id];
    var held = h ? h.qty : 0;
    var cd = cooldownRemain(s.id);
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
      else if (s.user && held >= OWN_STOCK_BUY_CAP) msg = '내 등록 종목은 공정한 랭킹을 위해 총 ' + OWN_STOCK_BUY_CAP + '주까지만 응원 매수할 수 있어요.';
      else if (s.user && held + qty > OWN_STOCK_BUY_CAP) msg = '자기 종목 매수 상한(총 ' + OWN_STOCK_BUY_CAP + '주) · 지금은 최대 ' + fmt(OWN_STOCK_BUY_CAP - held) + '주까지 응원할 수 있어요.';
      else if (amount > state.cash) {
        var maxBuy = Math.floor(state.cash / s.price);
        msg = maxBuy >= 1
          ? '현금이 부족해요. 최대 ' + fmt(maxBuy) + '주까지 응원할 수 있어요.'
          : '현금이 부족해요. 이 종목은 1주에 ' + fmtP(s.price) + '예요.';
      }
      el.tradeBtn.className = 'btn trade-btn buy';
      el.tradeBtn.textContent = qty > 0 ? '응원 매수 · ' + fmtP(amount) : '응원 매수';
      var rate = Math.min(0.035, 0.0015 * qty);
      el.impactText.textContent = qty > 0 ? '체결 시 이 종목 시세가 약 +' + (rate * 100).toFixed(2) + '% 움직여요.' + (s.user ? ' · 내 종목 매수 ' + fmt(held) + '/' + OWN_STOCK_BUY_CAP + '주' : '') : '';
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
    if (cd > 0) {
      var secTxt = (cd / 1000).toFixed(1);
      el.tradeBtn.textContent = '거래 쿨다운 · ' + secTxt + '초';
      el.tradeMsg.textContent = '동일 종목 연속 거래 방지 쿨다운 · ' + secTxt + '초 후 다시 거래할 수 있어요.';
      el.tradeMsg.classList.add('cool');
      el.tradeBtn.disabled = true;
      return;
    }
    el.tradeMsg.classList.remove('cool');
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
    if (cooldownRemain(s.id) > 0) { updateTradeUI(s); return; }
    var fill = s.price, amount = fill * qty;
    var missionHit = false;
    if (side === 'buy') {
      if (s.user) {
        var ownedQty = state.holdings[s.id] ? state.holdings[s.id].qty : 0;
        if (ownedQty >= OWN_STOCK_BUY_CAP || ownedQty + qty > OWN_STOCK_BUY_CAP) { updateTradeUI(s); return; }
      }
      if (amount > state.cash) { updateTradeUI(s); return; }
      state.cash -= amount;
      var h = state.holdings[s.id] || { qty: 0, avg: 0 };
      h.avg = (h.avg * h.qty + amount) / (h.qty + qty);
      h.qty += qty;
      state.holdings[s.id] = h;
      applyImpact(s, 1, qty);
      pushTrade('buy', s, qty, fill, amount);
      missionHit = markMission('firstBuy');
      showToast('응원 매수 체결 · ' + displayName(s) + ' ' + fmt(qty) + '주 · ' + fmtP(amount) + (missionHit ? ' · 일일 미션 달성!' : ''));
    } else {
      var hh = state.holdings[s.id];
      if (!hh || hh.qty < qty) { updateTradeUI(s); return; }
      state.cash += amount;
      hh.qty -= qty;
      if (hh.qty <= 0) delete state.holdings[s.id];
      applyImpact(s, -1, qty);
      pushTrade('sell', s, qty, fill, amount);
      showToast('회수 체결 · ' + displayName(s) + ' ' + fmt(qty) + '주 · ' + fmtP(amount));
    }
    if (!state.cooldowns || typeof state.cooldowns !== 'object') state.cooldowns = {};
    state.cooldowns[s.id] = Date.now() + TRADE_COOLDOWN_MS;
    detail.qty = 1;
    el.qtyInput.value = '1';
    lastUpdate = Date.now();
    saveState();
    renderAll();
    ensureCooldownTimer();
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { } }
  }

  /* ─────────── 공유 / 신고 / 상장폐지 ─────────── */
  function shareUrlFor(s) {
    return location.href.split('#')[0].split('?')[0] + '?s=' + encodeURIComponent(s.id);
  }
  function qrUrlFor(s) {
    return SITE_BASE + '?s=' + encodeURIComponent(s.id);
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
    var nm = displayName(s);
    var url = shareUrlFor(s);
    if (!s.user && navigator.share) {
      navigator.share({
        title: nm + ' · STAR Stock',
        text: nm + ' — 응원 지수 ' + fmt(s.price) + ' P | STAR Stock 가상 응원 거래소',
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
    el.reportName.textContent = displayName(s);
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
      at: Date.now(), id: reportTargetId, name: s ? displayName(s) : '',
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
      title: '‘' + displayName(s) + '’ 상장폐지(삭제)',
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
  function updateIpoPreview() {
    if (!el.ipoPreview) return;
    var real = el.ipoRealName.value.trim();
    var alias = el.ipoAlias.value.trim();
    var mask = !!el.ipoMask.checked;
    var shown = real ? (mask ? maskRealName(real) : real) : (mask ? '홍*동' : '홍길동');
    el.ipoPreview.innerHTML = '표시 예시 <b>' + esc(shown + ' (' + (alias || '활동명') + ')') + '</b>';
  }

  function openIpo() {
    el.ipoRealName.value = '';
    el.ipoAlias.value = '';
    el.ipoBio.value = '';
    el.ipoConsent.checked = false;
    el.ipoMask.checked = true;
    el.ipoCat.selectedIndex = 0;
    el.ipoAliasCount.textContent = '0';
    el.ipoBioCount.textContent = '0';
    el.ipoError.hidden = true;
    updateIpoPreview();
    openModal('ipoModal');
  }
  function submitIpo() {
    var realName = el.ipoRealName.value.trim();
    var alias = el.ipoAlias.value.trim().replace(/\s+/g, ' ');
    var category = el.ipoCat.value;
    var bio = el.ipoBio.value.trim().replace(/\s+/g, ' ');
    var maskReal = !!el.ipoMask.checked;
    function err(m, focusEl) {
      el.ipoError.textContent = m;
      el.ipoError.hidden = false;
      if (focusEl) { try { focusEl.focus(); } catch (e) { } }
    }
    if (realName.length < 2) { err('실명을 2자 이상 입력해 주세요.', el.ipoRealName); return; }
    if (!/^[가-힣a-zA-Z]{2,6}$/.test(realName)) { err('실명은 한글 또는 영문 2~6자로 입력해 주세요. (공백·숫자 불가)', el.ipoRealName); return; }
    if (alias.length < 2) { err('활동명을 2자 이상 입력해 주세요.', el.ipoAlias); return; }
    if (alias.length > 12) { err('활동명은 12자 이하로 입력해 주세요.', el.ipoAlias); return; }
    if (!/^[가-힣a-zA-Z0-9 ._·-]+$/.test(alias)) { err('활동명에는 한글·영문·숫자·공백만 사용할 수 있어요.', el.ipoAlias); return; }
    function norm(x) { return String(x).replace(/\s+/g, '').toLowerCase(); }
    var dup = state.stocks.some(function (s) { return norm(s.alias || s.name) === norm(alias); });
    if (dup) { err('같은 활동명의 종목이 이미 있어요. 다른 활동명으로 등록해 주세요.', el.ipoAlias); return; }
    if (!el.ipoConsent.checked) { err('본인 직접 등록 동의에 체크해 주세요.'); return; }

    var now = Date.now();
    var id = 'u' + now.toString(36) + Math.random().toString(36).slice(2, 5);
    var rnd = mulberry32(hashStr(id + alias));
    var price = NEW_LISTING_PRICE;
    var d1 = genSeries(price, D1_LEN, 0.004, 0.0035, rnd);
    var w1 = genSeries(price, W1_LEN, 0.008, 0.003, rnd);
    var m1 = genSeries(price, M1_LEN, 0.015, 0.004, rnd);
    var s = {
      id: id, realName: realName, alias: alias, maskReal: maskReal,
      name: '', category: category, bio: bio || '한줄 소개 준비 중',
      price: price, prevClose: d1[0], hist: { d1: d1, w1: w1, m1: m1 },
      listedAt: now, isNew: true, user: true, updatedAt: now
    };
    s.name = displayName(s);
    state.stocks.push(s);
    lastUpdate = now;
    tickerSig = '';
    saveState();
    closeModal('ipoModal');
    renderAll();
    showToast(alias + ' 상장 완료! 공모가 10,000 P');
    setTimeout(function () { openDetail(id); }, 280);
  }

  /* ─────────── 활동명·한줄소개 수정 ─────────── */
  function updateEditPreview() {
    if (!el.editPreview) return;
    var s = editId ? findStock(editId) : null;
    var real = s && s.realName ? s.realName : '';
    var alias = el.editAlias.value.trim();
    var mask = el.editMask.disabled ? false : !!el.editMask.checked;
    var shown = real ? (mask ? maskRealName(real) : real) : (mask ? '홍*동' : '홍길동');
    el.editPreview.innerHTML = '표시 예시 <b>' + esc(shown + ' (' + (alias || '활동명') + ')') + '</b>';
  }
  function openEdit() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s || !s.user) return;
    editId = s.id;
    el.editRealName.textContent = s.realName || '—';
    el.editAlias.value = s.alias || s.name;
    el.editBio.value = (s.bio && s.bio !== '한줄 소개 준비 중') ? s.bio : '';
    el.editMask.checked = !!s.maskReal;
    el.editMask.disabled = !s.realName;
    el.editAliasCount.textContent = String(el.editAlias.value.length);
    el.editBioCount.textContent = String(el.editBio.value.length);
    el.editError.hidden = true;
    updateEditPreview();
    openModal('editModal');
  }
  function submitEdit() {
    var s = editId ? findStock(editId) : null;
    if (!s) return;
    var alias = el.editAlias.value.trim().replace(/\s+/g, ' ');
    var bio = el.editBio.value.trim().replace(/\s+/g, ' ');
    var maskReal = el.editMask.disabled ? !!s.maskReal : !!el.editMask.checked;
    function err(m, focusEl) {
      el.editError.textContent = m;
      el.editError.hidden = false;
      if (focusEl) { try { focusEl.focus(); } catch (e) { } }
    }
    if (alias.length < 2) { err('활동명을 2자 이상 입력해 주세요.', el.editAlias); return; }
    if (alias.length > 12) { err('활동명은 12자 이하로 입력해 주세요.', el.editAlias); return; }
    if (!/^[가-힣a-zA-Z0-9 ._·-]+$/.test(alias)) { err('활동명에는 한글·영문·숫자·공백만 사용할 수 있어요.', el.editAlias); return; }
    function norm(x) { return String(x).replace(/\s+/g, '').toLowerCase(); }
    var dup = state.stocks.some(function (o) { return o.id !== s.id && norm(o.alias || o.name) === norm(alias); });
    if (dup) { err('같은 활동명의 종목이 이미 있어요. 다른 활동명으로 바꿔 주세요.', el.editAlias); return; }

    s.alias = alias;
    s.bio = bio || '한줄 소개 준비 중';
    s.maskReal = maskReal;
    s.name = displayName(s);
    s.updatedAt = Date.now();
    lastUpdate = Date.now();
    tickerSig = '';
    saveState();
    closeModal('editModal');
    if (detail) {
      el.dName.textContent = s.name;
      el.dBio.textContent = s.bio;
    }
    renderAll();
    showToast('활동명·한줄소개를 수정했어요');
  }

  /* ─────────── 상장 카드 (Canvas 1080×1350 PNG) ─────────── */
  var CARD_FONT = '"Noto Sans CJK KR","Noto Sans KR","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Segoe UI",sans-serif';

  function loadLogo() {
    if (logoPromise) return logoPromise;
    logoPromise = new Promise(function (resolve) {
      try {
        var img = new Image();
        img.onload = function () { logoImg = img; resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = 'icon.svg';
      } catch (e) { resolve(null); }
    });
    return logoPromise;
  }

  function cvRR(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function cvFitPx(ctx, text, maxW, weight, startPx, minPx) {
    var px = startPx;
    while (px > minPx) {
      ctx.font = weight + ' ' + px + 'px ' + CARD_FONT;
      if (ctx.measureText(text).width <= maxW) break;
      px -= 2;
    }
    return px;
  }
  function cvPill(ctx, text, x, y, o) {
    ctx.font = o.font;
    var tw = ctx.measureText(text).width;
    var w = tw + o.padX * 2, h = o.h;
    cvRR(ctx, x, y, w, h, o.r != null ? o.r : h / 2);
    ctx.fillStyle = o.bg; ctx.fill();
    if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 2; ctx.stroke(); }
    ctx.fillStyle = o.color;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + o.padX, y + h / 2 + (o.dy || 0));
    ctx.textBaseline = 'alphabetic';
    return w;
  }

  function drawShareCard(cv, s, logo) {
    var W = 1080, H = 1350;
    var ctx = cv.getContext('2d');
    var chg = changePct(s), cls = clsOf(chg);
    var upC = '#F04452', downC = '#3182F6', flatC = '#7E899C';
    var col = cls === 'up' ? upC : cls === 'down' ? downC : flatC;
    var rank = getRanks().get(s.id) || 0;
    var nm = displayName(s);
    var hue = hueOf(nm);

    // 배경
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#111A2E'); bg.addColorStop(0.5, '#0B0E14'); bg.addColorStop(1, '#070A12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(930, 40, 0, 930, 40, 640);
    g1.addColorStop(0, 'rgba(127,168,255,0.24)'); g1.addColorStop(1, 'rgba(127,168,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(120, 1340, 0, 120, 1340, 640);
    g2.addColorStop(0, 'rgba(249,195,78,0.18)'); g2.addColorStop(1, 'rgba(249,195,78,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    // 그리드
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    for (var gx = 60; gx < W; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (var gy = 60; gy < H; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    // 테두리
    cvRR(ctx, 22, 22, W - 44, H - 44, 48);
    ctx.strokeStyle = 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2; ctx.stroke();

    // 헤더 로고
    if (logo) {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 8;
      cvRR(ctx, 68, 60, 96, 96, 26); ctx.clip();
      ctx.drawImage(logo, 68, 60, 96, 96);
      ctx.restore();
    } else {
      var lg = ctx.createLinearGradient(68, 60, 164, 156);
      lg.addColorStop(0, '#22304F'); lg.addColorStop(1, '#070A12');
      cvRR(ctx, 68, 60, 96, 96, 26); ctx.fillStyle = lg; ctx.fill();
      ctx.fillStyle = '#F9C34E'; ctx.font = '800 50px ' + CARD_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SS', 116, 110);
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 46px ' + CARD_FONT;
    ctx.fillStyle = '#EDF1F8'; ctx.fillText('STAR ', 184, 108);
    var wStar = ctx.measureText('STAR ').width;
    ctx.fillStyle = '#F9C34E'; ctx.fillText('Stock', 184 + wStar, 108);
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 22px ' + CARD_FONT;
    ctx.fillText('가상 스타 응원 거래소 · 내 네임밸류 모의 상장 게임', 184, 146);
    cvPill(ctx, '가상 게임', W - 68 - 132, 82, { font: '700 22px ' + CARD_FONT, padX: 16, h: 46, bg: 'rgba(249,195,78,0.14)', stroke: 'rgba(249,195,78,0.4)', color: '#FFD873' });

    // 구분선
    ctx.beginPath(); ctx.moveTo(68, 188); ctx.lineTo(W - 68, 188);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 2; ctx.stroke();

    // 아바타
    var ax = 68, ay = 232, as = 208;
    var ag = ctx.createLinearGradient(ax, ay, ax + as, ay + as);
    ag.addColorStop(0, 'hsl(' + hue + ' 62% 48%)'); ag.addColorStop(1, 'hsl(' + ((hue + 34) % 360) + ' 60% 33%)');
    cvRR(ctx, ax, ay, as, as, 56); ctx.fillStyle = ag; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; ctx.font = '800 96px ' + CARD_FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(firstChar(nm), ax + as / 2, ay + as / 2 - 4);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';

    // 장착 프레임 링
    var frame = equippedFrame(s);
    if (frame) {
      cvRR(ctx, ax - 10, ay - 10, as + 20, as + 20, 64);
      ctx.lineWidth = 12;
      if (frame.key === 'gold') {
        ctx.save(); ctx.shadowColor = 'rgba(249,195,78,0.65)'; ctx.shadowBlur = 28; ctx.strokeStyle = '#F9C34E'; ctx.stroke(); ctx.restore();
      } else if (frame.key === 'emerald') {
        ctx.save(); ctx.shadowColor = 'rgba(46,230,168,0.7)'; ctx.shadowBlur = 30; ctx.strokeStyle = '#2EE6A8'; ctx.stroke(); ctx.restore();
      } else {
        var dgr = ctx.createLinearGradient(ax, ay, ax + as, ay + as);
        dgr.addColorStop(0, '#FFFFFF'); dgr.addColorStop(0.35, '#9FD8FF'); dgr.addColorStop(0.7, '#E4B8FF'); dgr.addColorStop(1, '#FFFFFF');
        ctx.save(); ctx.shadowColor = 'rgba(159,216,255,0.65)'; ctx.shadowBlur = 30; ctx.strokeStyle = dgr; ctx.stroke(); ctx.restore();
      }
    }

    // 순위
    var rx = ax + as + 44;
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('전체 랭킹', rx, ay + 42);
    var rankTxt = '#' + rank;
    ctx.fillStyle = '#FFD873'; ctx.font = '800 104px ' + CARD_FONT;
    ctx.fillText(rankTxt, rx, ay + 150);
    var rankW = ctx.measureText(rankTxt).width;
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 40px ' + CARD_FONT;
    ctx.fillText('위', rx + rankW + 10, ay + 144);
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 24px ' + CARD_FONT;
    ctx.fillText('1,000만 명 중 상위 ' + topPct(rank) + '%', rx, ay + 194);

    // 이름
    var namePx = cvFitPx(ctx, nm, W - 136, '800', 76, 40);
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 ' + namePx + 'px ' + CARD_FONT;
    ctx.textAlign = 'left';
    ctx.fillText(nm, 68, 560);

    // 칩 (분야 · 내 등록/가상 인물 · 장착 뱃지 · 부스트 · 신규)
    var cx = 68, cy = 586;
    var chipFont = '700 24px ' + CARD_FONT;
    cx += cvPill(ctx, s.category, cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(127,168,255,0.14)', stroke: 'rgba(127,168,255,0.3)', color: '#A6BBDF' }) + 10;
    if (s.user) {
      cx += cvPill(ctx, '내 등록', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(25,195,125,0.14)', stroke: 'rgba(25,195,125,0.34)', color: '#5FE0AC' }) + 10;
      var eb = equippedBadge(s);
      if (eb) {
        var bcol = eb.key === 'founder' ? '#FFD873' : eb.key === 'cheerking' ? '#FF8B95' : '#C9B2FF';
        var bbg = eb.key === 'founder' ? 'rgba(249,195,78,0.16)' : eb.key === 'cheerking' ? 'rgba(240,68,82,0.16)' : 'rgba(168,130,255,0.18)';
        cx += cvPill(ctx, eb.name, cx, cy, { font: chipFont, padX: 18, h: 46, bg: bbg, stroke: bcol, color: bcol }) + 10;
      }
      if (boostActive()) {
        cx += cvPill(ctx, '부스트 24H', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(249,195,78,0.9)', color: '#241500' }) + 10;
      }
    } else {
      cx += cvPill(ctx, '가상 인물', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(127,168,255,0.12)', stroke: 'rgba(127,168,255,0.24)', color: '#A6BBDF' }) + 10;
      if (s.isNew) cx += cvPill(ctx, '신규 상장', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(249,195,78,0.14)', stroke: 'rgba(249,195,78,0.3)', color: '#FFD873' }) + 10;
    }

    // 응원 지수
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('현재 응원 지수', 68, 712);
    var priceTxt = fmt(s.price);
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 116px ' + CARD_FONT;
    ctx.fillText(priceTxt, 68, 822);
    var pw = ctx.measureText(priceTxt).width;
    ctx.fillStyle = '#7E899C'; ctx.font = '800 44px ' + CARD_FONT;
    ctx.fillText('P', 68 + pw + 14, 820);
    ctx.fillStyle = col; ctx.font = '800 44px ' + CARD_FONT;
    ctx.fillText((cls === 'up' ? '▲ ' : cls === 'down' ? '▼ ' : '– ') + fmtPct(chg), 68, 886);
    var cw = ctx.measureText((cls === 'up' ? '▲ ' : cls === 'down' ? '▼ ' : '– ') + fmtPct(chg)).width;
    ctx.fillStyle = '#7E899C'; ctx.font = '600 26px ' + CARD_FONT;
    ctx.fillText('전일 대비', 68 + cw + 16, 886);

    // 1일 스파크라인
    var arr = s.hist.d1, n = arr.length;
    var sx = 68, sy = 944, sw = W - 136, sh = 168;
    var min = Infinity, max = -Infinity, i;
    for (i = 0; i < n; i++) { if (arr[i] < min) min = arr[i]; if (arr[i] > max) max = arr[i]; }
    if (max === min) { max += 1; min -= 1; }
    var pad = (max - min) * 0.12; min -= pad; max += pad;
    var px0 = function (k) { return sx + (n > 1 ? k / (n - 1) : 0) * sw; };
    var py0 = function (v) { return sy + sh - ((v - min) / (max - min)) * sh; };
    // area
    ctx.beginPath();
    ctx.moveTo(px0(0), py0(arr[0]));
    for (i = 1; i < n; i++) ctx.lineTo(px0(i), py0(arr[i]));
    ctx.lineTo(sx + sw, sy + sh); ctx.lineTo(sx, sy + sh); ctx.closePath();
    var fg = ctx.createLinearGradient(0, sy, 0, sy + sh);
    fg.addColorStop(0, cls === 'up' ? 'rgba(240,68,82,0.36)' : cls === 'down' ? 'rgba(49,130,246,0.36)' : 'rgba(126,137,156,0.28)');
    fg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = fg; ctx.fill();
    // line
    ctx.beginPath();
    ctx.moveTo(px0(0), py0(arr[0]));
    for (i = 1; i < n; i++) ctx.lineTo(px0(i), py0(arr[i]));
    ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    // last dot
    ctx.beginPath(); ctx.arc(px0(n - 1), py0(arr[n - 1]), 9, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = '#0B0E14'; ctx.lineWidth = 4; ctx.stroke();

    // 링크 필 (좌측)
    var linkW = 718;
    cvRR(ctx, 68, 1136, linkW, 66, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B8C1D1';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var linkTxt = '86inho-arch.github.io/star-stock/?s=' + s.id;
    var linkPx = cvFitPx(ctx, linkTxt, linkW - 44, '600', 27, 15);
    ctx.font = '600 ' + linkPx + 'px ' + CARD_FONT;
    ctx.fillText(linkTxt, 68 + linkW / 2, 1136 + 34);

    // QR 코드 (우측 하단 · 실제 스캔 가능 · 외부 CDN 없음)
    var qrBox = 210, qrX = W - 68 - qrBox, qrY = 1116;
    if (window.StarQR) {
      window.StarQR.draw(ctx, qrUrlFor(s), qrX, qrY, qrBox);
    }
    cvRR(ctx, qrX + 1, qrY + 1, qrBox - 2, qrBox - 2, 14);
    ctx.strokeStyle = 'rgba(11,14,20,0.14)'; ctx.lineWidth = 2; ctx.stroke();

    // QR 안내 캡션 (좌측)
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 20px ' + CARD_FONT;
    ctx.fillText('QR 스캔으로 바로 열기', 70, 1234);

    // 푸터 고지 (좌측 영역)
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    var cx2 = 68 + linkW / 2;
    var ftTxt = 'STAR Stock · 내 네임밸류 모의 상장 게임';
    var ftPx = cvFitPx(ctx, ftTxt, linkW, '700', 26, 18);
    ctx.fillStyle = '#FFD873'; ctx.font = '700 ' + ftPx + 'px ' + CARD_FONT;
    ctx.fillText(ftTxt, cx2, 1272);
    var flTxt = '실제 금융상품·주식 아님 · 현금 환전 불가 · 무료 가상 응원 포인트';
    var flPx = cvFitPx(ctx, flTxt, linkW, '600', 20, 13);
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 ' + flPx + 'px ' + CARD_FONT;
    ctx.fillText(flTxt, cx2, 1304);
  }

  function buildShareCard(s, noLogo) {
    return (noLogo ? Promise.resolve(null) : loadLogo()).then(function (logo) {
      var cv = document.createElement('canvas');
      cv.width = 1080; cv.height = 1350;
      drawShareCard(cv, s, logo);
      var dataUrl;
      try {
        dataUrl = cv.toDataURL('image/png');
      } catch (e) {
        if (!noLogo) return buildShareCard(s, true);
        throw e;
      }
      return new Promise(function (resolve) {
        cv.toBlob(function (blob) {
          resolve({ canvas: cv, dataUrl: dataUrl, blob: blob });
        }, 'image/png');
      });
    });
  }

  function openShareCard() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) return;
    buildShareCard(s, false).then(function (res) {
      cardDataUrl = res.dataUrl;
      cardBlob = res.blob;
      el.cardPreviewImg.src = cardDataUrl;
      openModal('cardModal');
    }).catch(function () {
      showToast('상장 카드를 만들지 못했어요', 'warn');
    });
  }

  function downloadCard() {
    if (!cardDataUrl) return;
    var id = detail ? detail.id : 'star';
    var a = document.createElement('a');
    a.href = cardDataUrl;
    a.download = 'star-stock-card-' + id + '.png';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('상장 카드 PNG를 저장했어요');
  }

  function fallbackCardShare(s) {
    copyText(displayName(s) + ' — 응원 지수 ' + fmt(s.price) + ' P | STAR Stock 가상 응원 거래소\n' + shareUrlFor(s)).then(function (ok) {
      if (ok) {
        var newly = markMission('cardShare');
        showToast(newly ? '상장 카드 공유 완료! 일일 미션 달성 · +1,500 P 받기' : '이 브라우저는 파일 공유 미지원 · 링크를 복사했어요');
      } else {
        showToast('공유하지 못했어요 · PNG 저장을 이용해 주세요', 'warn');
      }
    });
  }
  function shareCard() {
    if (!detail) return;
    var s = findStock(detail.id);
    if (!s) return;
    var blob = cardBlob;
    try {
      if (blob && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], 'star-stock-card.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({
            files: [file],
            title: displayName(s) + ' · STAR Stock',
            text: displayName(s) + ' — 응원 지수 ' + fmt(s.price) + ' P | STAR Stock 가상 응원 거래소'
          }).then(function () {
            var newly = markMission('cardShare');
            showToast(newly ? '상장 카드를 공유했어요 · 일일 미션 달성 (+1,500 P 받기)' : '상장 카드를 공유했어요');
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallbackCardShare(s);
          });
          return;
        }
      }
    } catch (e) { /* fall through */ }
    fallbackCardShare(s);
  }

  /* ─────────── 초기화 ─────────── */
  function askReset() {
    askConfirm({
      title: '데모 초기화',
      desc: '모든 거래 내역·보유 종목·직접 등록한 프로필·상점 구매/장착 기록·신고 기록이 삭제되고, 100,000 P의 초기 상태로 돌아갑니다.',
      okText: '초기화',
      danger: true,
      onOk: resetAll
    });
  }
  function resetAll() {
    state = createInitialState();
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LEGACY_KEY); } catch (e) { }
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

  /* ─────────── 부스트 카운트다운 ─────────── */
  function refreshBoostClocks() {
    var sh = getShop();
    var now = Date.now();
    if (sh.boostUntil > 0 && sh.boostUntil <= now) {
      sh.boostUntil = 0;
      saveState();
      renderAll();
      showToast('상단 부스트 24시간이 종료되었어요', 'warn');
      return;
    }
    var nodes = document.querySelectorAll('.boost-clock');
    for (var i = 0; i < nodes.length; i++) {
      var until = Number(nodes[i].dataset.until) || 0;
      nodes[i].textContent = fmtRemain(until - now);
    }
  }
  function startClock() {
    if (clockTimer) clearInterval(clockTimer);
    clockTimer = setInterval(refreshBoostClocks, 1000);
  }

  /* ─────────── 전체 렌더 ─────────── */
  function renderAll() {
    renderHeader();
    renderTicker();
    renderList();
    renderDaily();
    if (activeTab === 'shop') renderShop();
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
    el.searchBox = $('searchBox');
    el.tabs = $('tabs');
    el.portfolioSummary = $('portfolioSummary');
    el.boostBanner = $('boostBanner');
    el.listHead = $('listHead');
    el.listTitle = $('listTitle');
    el.listMeta = $('listMeta');
    el.stockList = $('stockList');
    el.emptyState = $('emptyState');
    el.adSlot = $('adSlot');
    el.toast = $('toast');

    el.dailyBar = $('dailyBar'); el.btnAttend = $('btnAttend'); el.dbIco = $('dbIco');
    el.dbAttendTitle = $('dbAttendTitle'); el.dbAttendSub = $('dbAttendSub');
    el.btnMissions = $('btnMissions'); el.dbMissionSub = $('dbMissionSub');
    el.dailyModal = $('dailyModal'); el.dailyStreakTxt = $('dailyStreakTxt');
    el.streakTrack = $('streakTrack'); el.dailyAttendBtn = $('dailyAttendBtn');
    el.dailyAttendNote = $('dailyAttendNote'); el.missionList = $('missionList');

    el.shopPanel = $('shopPanel');
    el.shopBalance = $('shopBalance');
    el.shopPreview = $('shopPreview');
    el.shopFrames = $('shopFrames');
    el.shopBadges = $('shopBadges');
    el.shopBoosts = $('shopBoosts');

    el.dAvatar = $('dAvatar'); el.dName = $('dName'); el.dCat = $('dCat'); el.dBadges = $('dBadges');
    el.dBio = $('dBio'); el.dMeta = $('dMeta');
    el.dPrice = $('dPrice'); el.dChg = $('dChg'); el.dHold = $('dHold');
    el.periodTabs = $('periodTabs'); el.chartStage = $('chartStage'); el.dChart = $('dChart');
    el.chartCross = $('chartCross'); el.chartDot = $('chartDot'); el.chartTip = $('chartTip');
    el.axL = $('axL'); el.axM = $('axM'); el.axR = $('axR');
    el.sideTabs = $('sideTabs'); el.qtyInput = $('qtyInput'); el.quickBtns = $('quickBtns');
    el.estAmountLabel = $('estAmountLabel'); el.estAmountVal = $('estAmountVal');
    el.estAvailLabel = $('estAvailLabel'); el.estAvailVal = $('estAvailVal');
    el.estAfterLabel = $('estAfterLabel'); el.estAfterVal = $('estAfterVal');
    el.impactText = $('impactText'); el.tradeMsg = $('tradeMsg'); el.tradeBtn = $('tradeBtn');
    el.btnCard = $('btnCard'); el.btnShare = $('btnShare'); el.btnReport = $('btnReport'); el.btnDelist = $('btnDelist');
    el.btnEditProfile = $('btnEditProfile');
    el.btnCheerGift = $('btnCheerGift');

    el.ipoRealName = $('ipoRealName'); el.ipoAlias = $('ipoAlias'); el.ipoAliasCount = $('ipoAliasCount');
    el.ipoMask = $('ipoMask'); el.ipoPreview = $('ipoPreview');
    el.ipoCat = $('ipoCat');
    el.ipoBio = $('ipoBio'); el.ipoBioCount = $('ipoBioCount'); el.ipoConsent = $('ipoConsent');
    el.ipoError = $('ipoError'); el.ipoSubmit = $('ipoSubmit');

    el.editRealName = $('editRealName'); el.editAlias = $('editAlias'); el.editAliasCount = $('editAliasCount');
    el.editBio = $('editBio'); el.editBioCount = $('editBioCount'); el.editMask = $('editMask');
    el.editPreview = $('editPreview'); el.editError = $('editError'); el.editSubmit = $('editSubmit');

    el.cardPreviewImg = $('cardPreviewImg'); el.cardDownloadBtn = $('cardDownloadBtn'); el.cardShareBtn = $('cardShareBtn');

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

    // 출석 체크 · 오늘의 미션
    el.btnAttend.addEventListener('click', function () {
      if (attendedToday()) openDailyModal();
      else checkAttendance();
    });
    el.btnMissions.addEventListener('click', openDailyModal);
    el.dailyAttendBtn.addEventListener('click', checkAttendance);
    el.missionList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-mission]');
      if (b) claimMission(b.dataset.mission);
    });

    // 응원 선물 (프로토타입 안내)
    el.btnCheerGift.addEventListener('click', function () {
      showToast('응원 선물은 정식 서버 연동 시 1일 한도 내 단방향 선물로 오픈 예정이에요 · 재전송·현금화 불가', 'warn');
    });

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
      if (activeTab === 'shop') renderShop();
    });

    // 상점
    el.shopPanel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-shop-action]');
      if (!b) return;
      var id = b.dataset.id, act = b.dataset.shopAction;
      if (act === 'buy') buyItem(id);
      else if (act === 'equip') equipItem(id);
      else if (act === 'unequip') unequipItem(id);
      else if (act === 'boost-stop') stopBoost();
    });

    // 부스트 배너
    el.boostBanner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-boost-id]');
      if (b) openDetail(b.dataset.boostId);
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
        if (detail.side === 'buy') {
          var maxBuyQ = Math.floor(state.cash / s.price);
          if (s.user) {
            var ownedQ = state.holdings[s.id] ? state.holdings[s.id].qty : 0;
            maxBuyQ = Math.min(maxBuyQ, Math.max(0, OWN_STOCK_BUY_CAP - ownedQ));
          }
          setQty(Math.min(9999, maxBuyQ));
        } else { var h = state.holdings[s.id]; setQty(h ? h.qty : 0); }
      } else {
        setQty(detail.qty + Number(q));
      }
    });

    el.tradeBtn.addEventListener('click', executeTrade);
    el.btnCard.addEventListener('click', openShareCard);
    el.btnShare.addEventListener('click', shareStock);
    el.btnReport.addEventListener('click', openReport);
    el.btnDelist.addEventListener('click', askDelist);
    el.btnEditProfile.addEventListener('click', openEdit);

    // 상장 카드 모달
    el.cardDownloadBtn.addEventListener('click', downloadCard);
    el.cardShareBtn.addEventListener('click', shareCard);

    // 차트 인터랙션
    el.chartStage.addEventListener('pointerdown', function (e) { showChartPoint(e.clientX); });
    el.chartStage.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0 || e.pointerType === 'touch') showChartPoint(e.clientX); });
    el.chartStage.addEventListener('pointerleave', hideChartTip);
    el.chartStage.addEventListener('pointercancel', hideChartTip);

    // IPO 폼
    el.ipoRealName.addEventListener('input', function () { if (!el.ipoError.hidden) el.ipoError.hidden = true; updateIpoPreview(); });
    el.ipoAlias.addEventListener('input', function () { el.ipoAliasCount.textContent = String(el.ipoAlias.value.length); if (!el.ipoError.hidden) el.ipoError.hidden = true; updateIpoPreview(); });
    el.ipoMask.addEventListener('change', updateIpoPreview);
    el.ipoBio.addEventListener('input', function () { el.ipoBioCount.textContent = String(el.ipoBio.value.length); if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoConsent.addEventListener('change', function () { if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoCat.addEventListener('change', function () { if (!el.ipoError.hidden) el.ipoError.hidden = true; });
    el.ipoSubmit.addEventListener('click', submitIpo);
    el.ipoAlias.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); try { el.ipoCat.focus(); } catch (er) { } } });

    // 수정 폼
    el.editAlias.addEventListener('input', function () { el.editAliasCount.textContent = String(el.editAlias.value.length); if (!el.editError.hidden) el.editError.hidden = true; updateEditPreview(); });
    el.editBio.addEventListener('input', function () { el.editBioCount.textContent = String(el.editBio.value.length); if (!el.editError.hidden) el.editError.hidden = true; });
    el.editMask.addEventListener('change', updateEditPreview);
    el.editSubmit.addEventListener('click', submitEdit);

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
    startClock();
    handleDeepLink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

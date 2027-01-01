/* ══════════════════════════════════════════════
   STAR Stock — v4 (동창회 랭킹 전용 에디션 · 토스 × 피클 라이트/다크)
   무료 동창회 응원 게임 · 현금 환전 불가 · 본인 직접 등록
   초기 프로필 16명은 모두 가상의 인물입니다. 실존 인물과 무관합니다.

   v4 구성
   · 첫 화면 '동창회' — 모임 선택 · 주간 MVP · 추억 타이틀 4종 1위 · 모임 랭킹
   · '전체 랭킹' — 전국 모임 통합 인기 친구 순위 · 검색 · 필터(전체/신규 합류/내 프로필)
   · '내 응원' — 내가 응원한 친구 · 내가 남긴 타이틀 투표 내역
   · '상점' — 프로필 프레임 · 뱃지 · 24h 상단 노출 티켓
   · 추억 타이틀 4종 투표(😂 웃음왕 · 🤝 의리왕 · 🍜 매점 죽돌이 · 🚀 반전 근황)
   · 응원 스티커(10P/100P) · 응원 취소 · 셀프 응원 10회 상한 · 3초 쿨다운
   · 친구 한마디(일촌평) · 단톡방/프로필 공유 카드 PNG(1080×1350) + QR
   · 출석 체크 + 오늘의 미션 3종 · AD 스폰서 슬롯
   · starStock.v2(v3) 데이터 자동 마이그레이션
   ══════════════════════════════════════════════ */
(function () {
  'use strict';

  /* ─────────── 상수 ─────────── */
  var STORAGE_KEY = 'starStock.v2';      // v3 → v4 자동 마이그레이션을 위해 저장 키 유지
  var LEGACY_KEY = 'starStock.v1';
  var THEME_KEY = 'starStock.theme';
  var SITE_BASE = 'https://86inho-arch.github.io/star-stock/';
  var INITIAL_POINTS = 100000;
  var NEW_PROFILE_SCORE = 1000;
  var ATTEND_REWARD = 3000;
  var CHEER_COOLDOWN_MS = 3000;
  var OWN_CHEER_CAP = 10;                // 내 프로필 셀프 응원 스티커 최대 10회
  var BOOST_MS = 24 * 3600 * 1000;
  var CHEER_STICKERS = [10, 100];

  var MISSIONS = [
    { id: 'firstCheer', title: '오늘 첫 응원', desc: '오늘 처음으로 친구에게 응원 스티커를 보내면 완료', reward: 1000 },
    { id: 'titleVote', title: '추억 타이틀 투표', desc: '오늘 추억 타이틀 4종 중 하나에 1표 주면 완료', reward: 500 },
    { id: 'cardShare', title: '단톡방 카드 공유', desc: '모임 또는 프로필 공유 카드를 공유하면 완료', reward: 1500 }
  ];

  /* 추억 타이틀 4종 */
  var TITLES = [
    { key: 'funny', emoji: '😂', name: '웃음왕', desc: '제일 웃겼던 애' },
    { key: 'loyal', emoji: '🤝', name: '의리왕', desc: '부르면 바로 오던 애' },
    { key: 'snack', emoji: '🍜', name: '매점 죽돌이', desc: '매점 단골' },
    { key: 'glow', emoji: '🚀', name: '반전 근황', desc: '지금 제일 잘나갈 것 같은 애' }
  ];
  var TITLE_MAP = {};
  TITLES.forEach(function (t) { TITLE_MAP[t.key] = t; });
  /* 초기 타이틀 1위 시드 (가상 인물) — 모임 3곳에 고루 퍼지도록 배치 */
  var TITLE_SEED_LEADER = { funny: 's03', loyal: 's02', snack: 's09', glow: 's13' };

  /* 16명 전원 가상 인물 — 실존 인물과 겹치지 않는 창작 이름 */
  var SEED_PEOPLE = [
    { name: '한도율', category: '가수', score: 52300, bio: '감성 발라드 한 곡으로 밤하늘을 채우는 가상 보컬', daysAgo: 96 },
    { name: '서하빈', category: '배우', score: 38700, bio: '장르를 가리지 않는 섬세한 연기를 보여주는 가상 배우', daysAgo: 74 },
    { name: '백시언', category: '유튜버', score: 27400, bio: '웃음과 리뷰를 한 번에 담아내는 가상 크리에이터', daysAgo: 120 },
    { name: '연서하', category: '인플루언서', score: 19800, bio: '데일리 스타일을 나누는 가상 패션 아이콘', daysAgo: 58 },
    { name: '윤가온', category: '크리에이터', score: 14200, bio: '직접 만든 자작곡을 올리는 가상 싱어송라이터', daysAgo: 41 },
    { name: '차도겸', category: '배우', score: 11500, bio: '눈빛만으로 대사를 전하는 가상 신예 배우', daysAgo: 33 },
    { name: '설라임', category: '스트리머', score: 9800, bio: '새벽까지 게임을 함께하는 가상 스트리머', daysAgo: 88 },
    { name: '구태린', category: '가수', score: 8600, bio: '청량한 음색의 가상 아이돌 보컬', daysAgo: 66 },
    { name: '노지안', category: '댄서', score: 7400, bio: '무대를 채우는 가상 안무가', daysAgo: 52 },
    { name: '유하랑', category: '유튜버', score: 6300, bio: '요리와 수다를 함께 담는 가상 브이로거', daysAgo: 47 },
    { name: '임단우', category: '예능인', score: 5200, bio: '한 마디로 웃음을 만드는 가상 예능 크리에이터', daysAgo: 29 },
    { name: '표서율', category: '인플루언서', score: 4600, bio: '여행지를 소개하는 가상 트래블러', daysAgo: 22 },
    { name: '황시온', category: '크리에이터', score: 3900, bio: '손그림 일상을 그리는 가상 일러스트레이터', hoursAgo: 4, isNew: true },
    { name: '진하엘', category: '가수', score: 3200, bio: '거친 음색으로 무대를 울리는 가상 락 보컬', hoursAgo: 10, isNew: true },
    { name: '반유담', category: '일상', score: 2700, bio: '평범한 하루를 예쁘게 기록하는 가상 브이로거', hoursAgo: 19, isNew: true },
    { name: '강루아', category: '인플루언서', score: 2100, bio: '운동 루틴을 공유하는 가상 피트니스 크리에이터', daysAgo: 38 }
  ];

  /* v1 시드 이름 → v2 이름 (마이그레이션용) */
  var OLD_SEED_NAMES = ['한도윤', '서하린', '강태오', '민서아', '윤시우', '박채원', '이준혁', '정유나', '최지훈', '김나은', '조현우', '신지아', '오세린', '임재하', '홍시연', '배도현'];

  var SHOP_ITEMS = [
    { id: 'frame_gold', type: 'frame', key: 'gold', name: '골드 림 프레임', price: 15000, desc: '아바타 테두리에 골드 림이 반짝여요.' },
    { id: 'frame_emerald', type: 'frame', key: 'emerald', name: '에메랄드 글로우', price: 25000, desc: '에메랄드빛 글로우가 감도는 프레임.' },
    { id: 'frame_diamond', type: 'frame', key: 'diamond', name: '다이아몬드 홀로', price: 50000, desc: '홀로그램 프리즘처럼 빛나는 프레임.' },
    { id: 'badge_founder', type: 'badge', key: 'founder', name: '창립 멤버', price: 5000, desc: '초기 창립 멤버 전용 뱃지.' },
    { id: 'badge_cheerking', type: 'badge', key: 'cheerking', name: '응원왕', price: 12000, desc: '가장 뜨겁게 응원하는 팬의 뱃지.' },
    { id: 'badge_starmaker', type: 'badge', key: 'starmaker', name: '동창회 스타', price: 30000, desc: '동창회를 빛낸 스타의 뱃지.' },
    { id: 'boost_top', type: 'boost', key: 'boost', name: '24h 상단 노출 티켓', price: 20000, desc: '내 프로필을 24시간 랭킹 상단 추천 배너에 노출하고 노출 뱃지를 표시해요. (응원 점수 조작 아님)' }
  ];
  var ITEM_MAP = {};
  SHOP_ITEMS.forEach(function (it) { ITEM_MAP[it.id] = it; });

  var TAB_TITLES = { group: '동창회', all: '전체 랭킹', mycheers: '내 응원', shop: '포인트 상점' };

  /* ─────────── 동창회 · 학교 종류 · 출생연도 자동 계산 ───────────
     한국 학제 기준: 고등학교 졸업연도 − 19 = 출생연도 (예: 2005년 졸업 → 86년생 · 빠른 87년생)
     중학교 − 16, 초등학교 − 13, 대학교(4년제) − 24, 기타 − 19 */
  var SCHOOL_TYPES = [
    { key: '초', label: '초등학교', exampleSchool: '한빛초', exampleYear: 2011, offset: 13, hint: '초등학교: 졸업연도 − 13 = 출생연도 (예: 2011년 졸업 → 98년생)' },
    { key: '중', label: '중학교', exampleSchool: '한빛중', exampleYear: 2008, offset: 16, hint: '중학교: 졸업연도 − 16 = 출생연도 (예: 2008년 졸업 → 92년생)' },
    { key: '고', label: '고등학교', exampleSchool: '한빛고', exampleYear: 2005, offset: 19, hint: '고등학교: 졸업연도 − 19 = 출생연도 (예: 2005년 졸업 → 86년생)' },
    { key: '대학', label: '대학교', exampleSchool: '한빛대', exampleYear: 2018, offset: 24, hint: '대학교(4년제): 졸업연도 − 24 = 출생연도 (예: 2018년 졸업 → 94년생)' },
    { key: '기타', label: '기타', exampleSchool: '한빛학교', exampleYear: 2005, offset: 19, hint: '기타: 졸업연도 − 19 = 출생연도 (예: 2005년 졸업 → 86년생)' }
  ];
  var SCHOOL_MAP = {};
  SCHOOL_TYPES.forEach(function (t) { SCHOOL_MAP[t.key] = t; });

  /* 초기 가상 샘플 동창회 3개 (모두 가상 학교명 · 가상 인물만 배정) */
  var SEED_GROUPS = [
    { id: 'g_hanbit05', code: 'HB2005', schoolType: '고', school: '한빛고', gradYear: 2005 },
    { id: 'g_saesol12', code: 'SS2012', schoolType: '고', school: '새솔고', gradYear: 2012 },
    { id: 'g_pureun18', code: 'PD2018', schoolType: '대학', school: '푸른대', gradYear: 2018 }
  ];
  /* 16명 가상 인물 → 샘플 모임 배정 (6 / 5 / 5) */
  var SEED_GROUP_OF = {
    s01: 'g_hanbit05', s03: 'g_hanbit05', s06: 'g_hanbit05', s09: 'g_hanbit05', s12: 'g_hanbit05', s15: 'g_hanbit05',
    s02: 'g_saesol12', s05: 'g_saesol12', s08: 'g_saesol12', s11: 'g_saesol12', s14: 'g_saesol12',
    s04: 'g_pureun18', s07: 'g_pureun18', s10: 'g_pureun18', s13: 'g_pureun18', s16: 'g_pureun18'
  };
  var GROUP_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  /* ─────────── v4.2 졸업앨범 — 초대코드 모임 전용 · 기본 블러(모자이크) 합성 저장 · 외부 CDN 0% ─────────── */
  var ALBUM_MAX_DIM = 960;          // 업로드 이미지 최대 변 길이(px) — localStorage 용량 보호
  var ALBUM_JPEG_Q = 0.72;          // 합성 JPEG 품질
  var ALBUM_MAX_PER_GROUP = 24;     // 모임당 최대 사진 수
  var ALBUM_TITLE_MAX = 24;
  var ALBUM_SAFE_CHIPS = ['초대코드 모임 전용', '기본 블러 보호', '외부 유포 금지'];
  /* 초기 샘플 모임에 미리 넣는 가상 데모 졸업앨범 (실존 인물 사진 절대 금지 · Canvas 일러스트) */
  var ALBUM_DEMOS = [
    { id: 'adm_hanbit05_1', groupId: 'g_hanbit05', variant: 1, title: '가을 운동회 단체사진', year: '2005', daysAgo: 3, likeBase: 9 },
    { id: 'adm_hanbit05_2', groupId: 'g_hanbit05', variant: 2, title: '마지막 수업 교실', year: '2005', daysAgo: 2, likeBase: 6 },
    { id: 'adm_saesol12_1', groupId: 'g_saesol12', variant: 3, title: '수학여행 바닷가', year: '2012', daysAgo: 4, likeBase: 7 },
    { id: 'adm_pureun18_1', groupId: 'g_pureun18', variant: 4, title: '새내기 환영회 밤', year: '2018', daysAgo: 5, likeBase: 5 }
  ];
  /* 가상 샘플 동창 프로필의 졸업사진(그때) 시드 — 실존 인물 사진 금지, Canvas 일러스트만 */
  var GRAD_DEMO_TITLES = ['졸업식 날 교문 앞', '졸업사진관에서 한 컷', '마지막 등굣길', '졸업 앨범 속 그 날'];
  var GRAD_DEMO_EXTRA = { s01: 3, s02: 7 };   // 일부 프로필은 졸업사진 2장 시드
  /* 프로필 사진(지금 근황) — 320×320 정사각형 JPEG로 축소 저장 */
  var PROF_PHOTO_SIZE = 320;
  var PROF_PHOTO_Q = 0.78;
  var PROF_PHOTO_MAX_LEN = 320000;   // data URL 길이 상한(용량 보호)

  /* 친구 한마디(일촌평) 금칙어 — 간단 욕설/비방 필터 */
  var BAD_WORDS = ['시발', '씨발', '시팔', '씨팔', '개새끼', '새끼', '병신', '지랄', '닥쳐', '꺼져', '죽어', '미친놈', '미친년', '바보', '멍청', '등신', '한심', '엿먹', '패드립', '니엄마', '니애미', '좆', '씹', '창녀', '걸레', 'fuck', 'shit', 'bitch'];
  var CMT_MAX = 60;
  var CMT_AUTHOR_MAX = 10;

  /* ─────────── 런타임 상태 ─────────── */
  var state = null;
  var detail = null;          // { id }
  var cooldownTimer = null;
  var clockTimer = null;
  var toastTimer = null;
  var lastUpdate = Date.now();
  var confirmCb = null;
  var reportTargetId = null;
  var editId = null;
  var modalStack = [];
  var lastFocus = null;
  var activeTab = 'group';
  var rankFilter = 'all';     // 전체 랭킹 필터 칩: all | new | mine
  var searchQuery = '';
  var activeGroupId = null;
  var el = {};
  var cardDataUrl = '';
  var cardBlob = null;
  var groupCardDataUrl = '';
  var groupCardBlob = null;
  var groupCardId = null;
  var groupMode = 'create';
  var newGroupType = '고';
  var logoPromise = null;
  var albumTarget = null;       // 업로드 대상: { type:'album', groupId } | { type:'grad', profileId }
  var albSrc = null;            // 리사이즈된 원본 작업 캔버스 (메모리 전용 · 저장 안 함)
  var albBoxes = [];            // 모자이크 박스 [{ x, y, w, h, on }] — 0~1 정규화 좌표
  var albDrag = null;           // 빈 곳 드래그로 새 박스 생성 중 상태
  var demoAlbumCache = {};      // variant → 데모 일러스트 data URL
  var photoPhotoId = null;      // 사진 상세 모달에서 보고 있는 사진 id
  var ipoPhotoData = '';        // 내 프로필 등록 모달의 임시 프로필 사진 data URL
  var profPhotoTarget = null;   // 프로필 사진 선택 대상: { mode:'detail'|'ipo' }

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
  function displayName(p) {
    if (!p) return '';
    if (p.realName) return composeDisplayName(p.realName, p.alias || '', p.maskReal);
    return p.alias || p.name || '';
  }
  /* 이름만 짧게 (그룹 타이틀 등 좁은 자리용) */
  function displayShort(p) {
    if (!p) return '';
    if (p.realName) return p.maskReal ? maskRealName(p.realName) : p.realName;
    return p.alias || p.name || '';
  }

  /* ─────────── 테마 (라이트 기본 + 다크 토글) ─────────── */
  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function applyTheme(th, persist) {
    th = th === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', th);
    if (el.themeIco) el.themeIco.textContent = th === 'dark' ? '🌙' : '☀️';
    if (el.btnTheme) {
      el.btnTheme.setAttribute('aria-pressed', String(th === 'dark'));
      el.btnTheme.setAttribute('aria-label', th === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
      el.btnTheme.setAttribute('title', th === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환');
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', th === 'dark' ? '#0B0E14' : '#F2F4F6');
    if (persist) { try { localStorage.setItem(THEME_KEY, th); } catch (e) { } }
  }
  function toggleTheme() {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    showToast(next === 'dark' ? '다크 모드로 전환했어요' : '라이트 모드로 전환했어요');
  }

  /* ─────────── 졸업 연도 → 출생연도 · 빠른년생 자동 계산 ─────────── */
  function schoolMeta(type) { return SCHOOL_MAP[type] || SCHOOL_MAP['기타']; }
  function yyOf(year) { return pad2(((Number(year) % 100) + 100) % 100); }
  function birthOf(g) { return Number(g.gradYear) - schoolMeta(g.schoolType).offset; }
  function birthLabel(g) { var b = birthOf(g); return yyOf(b) + '년생 · 빠른 ' + yyOf(b + 1) + '년생'; }
  function groupName(g) { return g.school + ' ' + g.gradYear + '년 졸업'; }
  function groupTitle(g) { return groupName(g) + ' (' + birthLabel(g) + ')'; }
  function groupShort(g) { return g.school + ' ' + yyOf(g.gradYear); }

  /* ─────────── 동창회 모임 상태 · 계산 ─────────── */
  function defaultGroups() {
    var now = Date.now();
    return SEED_GROUPS.map(function (g, i) {
      return { id: g.id, code: g.code, schoolType: g.schoolType, school: g.school, gradYear: g.gradYear, createdAt: now - (3 - i) * 1000 };
    });
  }
  function normalizeGroups(list) {
    var out = [];
    if (Array.isArray(list)) {
      list.forEach(function (x) {
        if (!x || typeof x !== 'object' || typeof x.id !== 'string' || typeof x.school !== 'string') return;
        var st = (typeof x.schoolType === 'string' && SCHOOL_MAP[x.schoolType]) ? x.schoolType : '고';
        var yr = Number(x.gradYear); if (!isFinite(yr)) yr = 2005;
        var code = (typeof x.code === 'string' && /^[A-Z0-9]{4,8}$/.test(x.code.toUpperCase())) ? x.code.toUpperCase() : ('G' + String(hashStr(x.id) % 100000).padStart(5, '0'));
        out.push({ id: x.id, code: code, schoolType: st, school: String(x.school).slice(0, 12), gradYear: Math.round(yr), createdAt: typeof x.createdAt === 'number' ? x.createdAt : Date.now() });
      });
    }
    if (!out.length) return defaultGroups();
    SEED_GROUPS.forEach(function (sg) {
      var has = out.some(function (o) { return o.id === sg.id; });
      if (!has) out.push({ id: sg.id, code: sg.code, schoolType: sg.schoolType, school: sg.school, gradYear: sg.gradYear, createdAt: 0 });
    });
    return out;
  }
  function findGroupById(id) {
    if (!state || !Array.isArray(state.groups)) return null;
    for (var i = 0; i < state.groups.length; i++) if (state.groups[i].id === id) return state.groups[i];
    return null;
  }
  function findGroupByCode(code) {
    if (!state || !Array.isArray(state.groups) || !code) return null;
    var c = String(code).trim().toUpperCase();
    for (var i = 0; i < state.groups.length; i++) {
      if (state.groups[i].code === c || state.groups[i].id.toUpperCase() === c) return state.groups[i];
    }
    return null;
  }
  function groupMembers(gid) {
    return state.profiles.filter(function (p) { return p.groupId === gid; });
  }
  function genGroupCode() {
    for (var t = 0; t < 50; t++) {
      var c = '';
      for (var i = 0; i < 6; i++) c += GROUP_CODE_CHARS[Math.floor(Math.random() * GROUP_CODE_CHARS.length)];
      var dup = state.groups.some(function (g) { return g.code === c; });
      if (!dup) return c;
    }
    return 'G' + String(Date.now() % 100000).padStart(5, '0');
  }

  /* ─────────── 주간 응원 막대 (최근 7일 · 마지막 칸 = 오늘) ─────────── */
  function todayKey(ts) {
    var d = new Date(ts == null ? Date.now() : ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function seedWeekBars(id) {
    var rnd = mulberry32(hashStr('star-week-bars:' + id));
    var arr = [];
    for (var i = 0; i < 6; i++) arr.push(1 + Math.floor(rnd() * 11));
    arr.push(2 + Math.floor(rnd() * 8));
    return arr;
  }
  function ensureWeekBars(p) {
    var today = todayKey();
    if (!Array.isArray(p.weekBars) || p.weekBars.length !== 7) {
      p.weekBars = p.user ? [0, 0, 0, 0, 0, 0, 0] : seedWeekBars(p.id);
      p.barsDate = today;
    }
    if (!p.barsDate) p.barsDate = today;
    if (p.barsDate !== today) {
      var d1 = new Date(p.barsDate + 'T00:00:00'), d2 = new Date(today + 'T00:00:00');
      var diff = Math.round((d2 - d1) / 86400000);
      if (isFinite(diff) && diff > 0) {
        if (diff >= 7) p.weekBars = [0, 0, 0, 0, 0, 0, 0];
        else {
          p.weekBars = p.weekBars.slice(diff);
          while (p.weekBars.length < 7) p.weekBars.push(0);
        }
        p.barsDate = today;
      }
    }
    for (var i = 0; i < 7; i++) {
      var n = Number(p.weekBars[i]);
      p.weekBars[i] = isFinite(n) && n > 0 ? Math.round(n) : 0;
    }
  }
  function weekCountOf(p) {
    if (!p) return 0;
    ensureWeekBars(p);
    var s = 0;
    for (var i = 0; i < 7; i++) s += p.weekBars[i];
    return s;
  }

  /* ─────────── 추억 타이틀 4종 ─────────── */
  function zeroTitleRow() {
    var o = {};
    TITLES.forEach(function (t) { o[t.key] = 0; });
    return o;
  }
  function ensureTitleData() {
    if (!state.titleVotes || typeof state.titleVotes !== 'object') state.titleVotes = {};
    TITLES.forEach(function (t) { if (typeof state.titleVotes[t.key] !== 'string') state.titleVotes[t.key] = null; });
    if (!state.titleCounts || typeof state.titleCounts !== 'object') state.titleCounts = {};
    state.profiles.forEach(function (p) {
      if (!state.titleCounts[p.id] || typeof state.titleCounts[p.id] !== 'object') {
        if (p.user) { state.titleCounts[p.id] = zeroTitleRow(); return; }
        var rnd = mulberry32(hashStr('star-title-count:' + p.id));
        var row = {};
        TITLES.forEach(function (t) {
          var n = Math.floor(rnd() * 4);                 // 0 ~ 3
          if (TITLE_SEED_LEADER[t.key] === p.id) n += 9 + Math.floor(rnd() * 5); // 9 ~ 13
          row[t.key] = n;
        });
        state.titleCounts[p.id] = row;
      } else {
        TITLES.forEach(function (t) {
          var n = Number(state.titleCounts[p.id][t.key]);
          state.titleCounts[p.id][t.key] = isFinite(n) && n > 0 ? Math.round(n) : 0;
        });
      }
    });
    // 사라진 프로필의 득표수 정리
    Object.keys(state.titleCounts).forEach(function (pid) {
      if (!findProfile(pid)) delete state.titleCounts[pid];
    });
    TITLES.forEach(function (t) {
      if (state.titleVotes[t.key] && !findProfile(state.titleVotes[t.key])) state.titleVotes[t.key] = null;
    });
  }
  function titleCountOf(pid, key) {
    var row = state.titleCounts && state.titleCounts[pid];
    return row && row[key] ? row[key] : 0;
  }
  /* 타이틀 1위 — memberIds 를 주면 그 모임 안에서만 계산 */
  function titleLeader(key, memberIds) {
    var best = null, bestN = -1;
    for (var i = 0; i < state.profiles.length; i++) {
      var p = state.profiles[i];
      if (memberIds && memberIds.indexOf(p.id) === -1) continue;
      var n = titleCountOf(p.id, key);
      if (n > bestN || (n === bestN && best && p.score > best.score)) { bestN = n; best = p; }
    }
    if (!best) return null;
    return { id: best.id, count: Math.max(0, bestN) };
  }
  function voteTitle(key, pid) {
    var p = findProfile(pid);
    var t = TITLE_MAP[key];
    if (!p || !t) return;
    ensureTitleData();
    var cur = state.titleVotes[key] || null;
    if (cur === pid) {
      state.titleVotes[key] = null;
      state.titleCounts[pid][key] = Math.max(0, titleCountOf(pid, key) - 1);
      saveState();
      renderAll();
      showToast(t.emoji + ' ' + t.name + ' 투표를 취소했어요');
      return;
    }
    if (cur && state.titleCounts[cur]) state.titleCounts[cur][key] = Math.max(0, titleCountOf(cur, key) - 1);
    state.titleVotes[key] = pid;
    state.titleCounts[pid][key] = titleCountOf(pid, key) + 1;
    var first = markMission('titleVote');
    saveState();
    renderAll();
    showToast(t.emoji + ' ' + t.name + ' → ' + displayShort(p) + ' 에게 1표!' + (first ? ' · 오늘 미션 달성 (+500 P 받기)' : ''));
  }

  /* ─────────── 일일 출석 · 미션 상태 ─────────── */
  function defaultDaily() {
    return {
      attendDate: '', streak: 0, attendTotal: 0,
      missions: { date: todayKey(), firstCheer: false, titleVote: false, cardShare: false, paid: {} }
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
      m = { date: today, firstCheer: false, titleVote: false, cardShare: false, paid: {} };
    } else {
      if (typeof m.firstCheer !== 'boolean') m.firstCheer = false;
      if (typeof m.titleVote !== 'boolean') m.titleVote = false;
      if (typeof m.cardShare !== 'boolean') m.cardShare = false;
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
    if (id === 'firstCheer') return { done: !!m.firstCheer, progress: m.firstCheer ? 1 : 0, goal: 1 };
    if (id === 'titleVote') return { done: !!m.titleVote, progress: m.titleVote ? 1 : 0, goal: 1 };
    if (id === 'cardShare') return { done: !!m.cardShare, progress: m.cardShare ? 1 : 0, goal: 1 };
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
    state.points += ATTEND_REWARD;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    renderDailyModal(d);
    showToast('출석 체크 완료! +' + fmt(ATTEND_REWARD) + ' P · 연속 ' + d.streak + '일차');
  }
  function markMission(id) {
    var d = getDaily();
    if (id === 'firstCheer') { if (d.missions.firstCheer) return false; d.missions.firstCheer = true; }
    else if (id === 'titleVote') { if (d.missions.titleVote) return false; d.missions.titleVote = true; }
    else if (id === 'cardShare') { if (d.missions.cardShare) return false; d.missions.cardShare = true; }
    else return false;
    saveState();
    renderDaily();
    if (el.dailyModal && !el.dailyModal.hidden) renderDailyModal(d);
    return true;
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
    state.points += mi.reward;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    renderDailyModal(d);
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
  function getUserProfile() {
    for (var i = 0; i < state.profiles.length; i++) if (state.profiles[i].user) return state.profiles[i];
    return null;
  }
  function equippedFrame(p) {
    if (!p || !p.user) return null;
    var sh = getShop();
    var it = sh.frame ? ITEM_MAP[sh.frame] : null;
    return it && it.type === 'frame' ? it : null;
  }
  function equippedBadge(p) {
    if (!p || !p.user) return null;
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

  /* ─────────── 상태 생성 · 마이그레이션 ─────────── */
  function buildSeedProfile(seed, idx, now) {
    var sid = 's' + String(idx + 1).padStart(2, '0');
    var joinedAt = seed.hoursAgo != null ? now - seed.hoursAgo * 3600 * 1000 : now - seed.daysAgo * 86400 * 1000;
    return {
      id: sid, name: seed.name, alias: '', realName: '', maskReal: false,
      category: seed.category, bio: seed.bio, user: false,
      score: seed.score, weekBars: null, barsDate: todayKey(),
      joinedAt: joinedAt, isNew: !!seed.isNew, groupId: SEED_GROUP_OF[sid] || null, prevRank: null, updatedAt: now
    };
  }
  function defaultShop() {
    return { owned: {}, frame: null, badge: null, boostUntil: 0, spent: 0 };
  }
  function createInitialState() {
    var now = Date.now();
    var profiles = SEED_PEOPLE.map(function (p, i) { return buildSeedProfile(p, i, now); });
    var st = {
      v: 4, points: INITIAL_POINTS, profiles: profiles, myCheers: {}, cheerLog: [],
      reports: [], shop: defaultShop(), daily: defaultDaily(), cooldowns: {},
      groups: defaultGroups(), comments: seedComments(), seedComments: true,
      titleVotes: { funny: null, loyal: null, snack: null, glow: null },
      titleCounts: {}, pendingGroupId: null, cmtAuthorName: '', activeGroupId: null,
      photos: {}, photoComments: {}, photoSeed: false, photoCmtSeeded: false, albumReports: []
    };
    state = st;
    ensureTitleData();
    assignPrevRanks();
    st.profiles.forEach(ensureWeekBars);
    ensurePhotos();
    return st;
  }
  function assignPrevRanks() {
    var sorted = state.profiles.slice().sort(byScore);
    sorted.forEach(function (p, i) {
      if (p.prevRank != null) return;
      if (p.user) { p.prevRank = null; return; }
      var rnd = mulberry32(hashStr('star-prev-rank:' + p.id));
      var delta = Math.round((rnd() - 0.5) * 6);      // −3 ~ +3
      p.prevRank = Math.max(1, Math.min(state.profiles.length, (i + 1) - delta));
    });
  }
  function normalizeProfile(p, now) {
    if (!p || typeof p !== 'object' || typeof p.id !== 'string') return null;
    var out = {
      id: p.id,
      name: typeof p.name === 'string' ? p.name : '',
      alias: typeof p.alias === 'string' ? p.alias : '',
      realName: typeof p.realName === 'string' ? p.realName : '',
      maskReal: !!p.maskReal,
      category: typeof p.category === 'string' && p.category ? p.category : '동창',
      bio: typeof p.bio === 'string' ? p.bio : '',
      photo: (typeof p.photo === 'string' && p.photo.indexOf('data:image/') === 0 && p.photo.length < 600000) ? p.photo : '',
      user: !!p.user,
      score: Math.max(0, Math.round(Number(p.score) || 0)),
      weekBars: Array.isArray(p.weekBars) && p.weekBars.length === 7 ? p.weekBars.slice() : null,
      barsDate: typeof p.barsDate === 'string' ? p.barsDate : '',
      joinedAt: typeof p.joinedAt === 'number' && isFinite(p.joinedAt) ? p.joinedAt : now,
      isNew: !!p.isNew,
      groupId: typeof p.groupId === 'string' ? p.groupId : null,
      prevRank: typeof p.prevRank === 'number' && isFinite(p.prevRank) ? p.prevRank : null,
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : now
    };
    if (!out.name && out.realName) out.name = composeDisplayName(out.realName, out.alias, out.maskReal);
    if (out.user && out.score < NEW_PROFILE_SCORE) out.score = NEW_PROFILE_SCORE;
    return out;
  }

  /* v3(starStock.v2) → v4 마이그레이션: 응원 포인트·프로필·모임·댓글·상점·출석 보존, 타이틀 자동 시드 */
  function migrateFromV3(data, fromV1) {
    var now = Date.now();
    var holdings = data.holdings && typeof data.holdings === 'object' ? data.holdings : {};
    var points = typeof data.cash === 'number' && isFinite(data.cash) ? data.cash : INITIAL_POINTS;
    var profiles = [];
    (Array.isArray(data.stocks) ? data.stocks : []).forEach(function (s) {
      if (!s || typeof s !== 'object' || typeof s.id !== 'string') return;
      var h = holdings[s.id];
      if (h && h.qty > 0 && s.price > 0) points += Math.round(h.qty * s.price);   // 응원 중이던 금액은 포인트로 돌려받음
      var name = s.name || '';
      if (!s.user && fromV1) {
        var idx = -1;
        var m = /^s(\d{2})$/.exec(String(s.id));
        if (m) {
          var n = parseInt(m[1], 10) - 1;
          if (n >= 0 && n < SEED_PEOPLE.length) idx = n;
        }
        if (idx < 0) idx = OLD_SEED_NAMES.indexOf(name);
        if (idx >= 0) name = SEED_PEOPLE[idx].name;
        else if (OLD_SEED_NAMES.indexOf(name) !== -1) name = SEED_PEOPLE[hashStr(name + s.id) % SEED_PEOPLE.length].name;
      }
      var p = normalizeProfile({
        id: s.id, name: name, alias: s.alias || '', realName: s.realName || '', maskReal: !!s.maskReal,
        category: s.category, bio: s.bio, user: !!s.user,
        score: s.price, weekBars: null, barsDate: todayKey(),
        joinedAt: typeof s.listedAt === 'number' ? s.listedAt : now, isNew: !!s.isNew,
        groupId: typeof s.groupId === 'string' ? s.groupId : null, prevRank: null, updatedAt: now
      }, now);
      if (p) profiles.push(p);
    });
    if (!profiles.length) return null;

    // 출석·미션 (firstBuy → firstCheer 로 이름만 바꿔 보존)
    var daily = normalizeDaily(data.daily);
    if (data.daily && data.daily.missions && data.daily.missions.date === todayKey()) {
      var om = data.daily.missions;
      if (typeof om.firstBuy === 'boolean') daily.missions.firstCheer = daily.missions.firstCheer || om.firstBuy;
      if (typeof om.cardShare === 'boolean') daily.missions.cardShare = daily.missions.cardShare || om.cardShare;
      if (om.paid && typeof om.paid === 'object') {
        if (om.paid.firstBuy) daily.missions.paid.firstCheer = true;
        if (om.paid.cardShare) daily.missions.paid.cardShare = true;
      }
    }
    var comments = data.comments && typeof data.comments === 'object' && !Array.isArray(data.comments) ? data.comments : {};

    return {
      v: 4, points: Math.max(0, Math.round(points)), profiles: profiles,
      myCheers: {}, cheerLog: [],
      reports: Array.isArray(data.reports) ? data.reports : [],
      shop: data.shop && typeof data.shop === 'object' ? data.shop : defaultShop(),
      daily: daily,
      cooldowns: data.cooldowns && typeof data.cooldowns === 'object' ? data.cooldowns : {},
      groups: data.groups,
      comments: comments, seedComments: !!data.seedComments,
      cmtAuthorName: typeof data.cmtAuthorName === 'string' ? data.cmtAuthorName : '',
      pendingGroupId: typeof data.pendingGroupId === 'string' ? data.pendingGroupId : null,
      activeGroupId: null
    };
  }

  function normalizeState(data, fromV1) {
    if (!data || typeof data !== 'object') return null;
    var now = Date.now();
    var st;
    if (Array.isArray(data.profiles)) {
      var list = [];
      data.profiles.forEach(function (x) { var p = normalizeProfile(x, now); if (p) list.push(p); });
      if (!list.length) return null;
      st = {
        v: 4,
        points: typeof data.points === 'number' && isFinite(data.points) ? data.points : INITIAL_POINTS,
        profiles: list,
        myCheers: data.myCheers && typeof data.myCheers === 'object' ? data.myCheers : {},
        cheerLog: Array.isArray(data.cheerLog) ? data.cheerLog : [],
        reports: Array.isArray(data.reports) ? data.reports : [],
        shop: data.shop, daily: data.daily, cooldowns: data.cooldowns,
        groups: data.groups, comments: data.comments, seedComments: true,
        titleVotes: data.titleVotes, titleCounts: data.titleCounts,
        pendingGroupId: typeof data.pendingGroupId === 'string' ? data.pendingGroupId : null,
        cmtAuthorName: typeof data.cmtAuthorName === 'string' ? data.cmtAuthorName : '',
        activeGroupId: typeof data.activeGroupId === 'string' ? data.activeGroupId : null,
        photos: data.photos, photoComments: data.photoComments, photoSeed: !!data.photoSeed,
        photoCmtSeeded: !!data.photoCmtSeeded, albumReports: data.albumReports
      };
    } else if (Array.isArray(data.stocks)) {
      st = migrateFromV3(data, fromV1);
      if (!st) return null;
    } else return null;

    state = st;
    if (typeof state.points !== 'number' || !isFinite(state.points) || state.points < 0) state.points = INITIAL_POINTS;
    state.points = Math.round(state.points);

    // 내 응원 정리
    var cleanCheers = {};
    Object.keys(state.myCheers).forEach(function (pid) {
      var c = state.myCheers[pid];
      if (!findProfile(pid) || !c || typeof c !== 'object') return;
      var pts = Number(c.pts), n = Number(c.n);
      if (!isFinite(pts) || pts <= 0) return;
      cleanCheers[pid] = { pts: Math.round(pts), n: isFinite(n) && n > 0 ? Math.round(n) : 1, at: typeof c.at === 'number' ? c.at : now };
    });
    state.myCheers = cleanCheers;

    // 상점 정규화
    if (!state.shop || typeof state.shop !== 'object') state.shop = defaultShop();
    var sh = state.shop;
    if (!sh.owned || typeof sh.owned !== 'object') sh.owned = {};
    if (typeof sh.frame !== 'string') sh.frame = null;
    if (typeof sh.badge !== 'string') sh.badge = null;
    if (typeof sh.boostUntil !== 'number' || !isFinite(sh.boostUntil)) sh.boostUntil = 0;
    if (typeof sh.spent !== 'number' || !isFinite(sh.spent)) sh.spent = 0;
    if (sh.frame && (!ITEM_MAP[sh.frame] || ITEM_MAP[sh.frame].type !== 'frame' || !sh.owned[sh.frame])) sh.frame = null;
    if (sh.badge && (!ITEM_MAP[sh.badge] || ITEM_MAP[sh.badge].type !== 'badge' || !sh.owned[sh.badge])) sh.badge = null;

    state.daily = normalizeDaily(state.daily);
    if (!state.cooldowns || typeof state.cooldowns !== 'object') state.cooldowns = {};
    var nowTs = Date.now();
    Object.keys(state.cooldowns).forEach(function (k) {
      var v = Number(state.cooldowns[k]);
      if (!isFinite(v) || v <= nowTs) delete state.cooldowns[k];
      else state.cooldowns[k] = v;
    });

    // 모임 · 댓글
    state.groups = normalizeGroups(state.groups);
    if (!state.comments || typeof state.comments !== 'object' || Array.isArray(state.comments)) { state.comments = {}; state.seedComments = false; }
    if (!state.seedComments) {
      var seeds = seedComments();
      Object.keys(seeds).forEach(function (k) { if (!Array.isArray(state.comments[k])) state.comments[k] = seeds[k]; });
      state.seedComments = true;
    }
    Object.keys(state.comments).forEach(function (k) {
      if (!Array.isArray(state.comments[k])) { delete state.comments[k]; return; }
      if (!findProfile(k)) { delete state.comments[k]; return; }
      var arr = [];
      state.comments[k].forEach(function (c) { var nc = normalizeComment(c); if (nc) arr.push(nc); });
      if (arr.length) state.comments[k] = arr; else delete state.comments[k];
    });
    if (typeof state.cmtAuthorName !== 'string') state.cmtAuthorName = '';

    // 모임 배정 정리
    var gids = {};
    state.groups.forEach(function (g) { gids[g.id] = true; });
    state.profiles.forEach(function (p) {
      if (p.user) {
        if (typeof p.groupId !== 'string' || !gids[p.groupId]) p.groupId = null;
      } else if (typeof p.groupId !== 'string' || !gids[p.groupId]) {
        p.groupId = SEED_GROUP_OF[p.id] && gids[SEED_GROUP_OF[p.id]] ? SEED_GROUP_OF[p.id] : null;
      }
    });
    if (state.pendingGroupId && !gids[state.pendingGroupId]) state.pendingGroupId = null;
    if (state.activeGroupId && !gids[state.activeGroupId]) state.activeGroupId = null;

    state.titleVotes = state.titleVotes && typeof state.titleVotes === 'object' ? state.titleVotes : {};
    state.titleCounts = state.titleCounts && typeof state.titleCounts === 'object' ? state.titleCounts : {};
    ensureTitleData();
    ensurePhotos();
    assignPrevRanks();
    state.profiles.forEach(ensureWeekBars);

    state.v = 4;
    return state;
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
        if (d1) { saveState(); return d1; }
      }
    } catch (e2) { /* ignore */ }
    return createInitialState();
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* private mode 등 */ }
  }

  /* ─────────── 계산 ─────────── */
  function byScore(a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.id < b.id ? -1 : 1;
  }
  function findProfile(id) {
    for (var i = 0; i < state.profiles.length; i++) if (state.profiles[i].id === id) return state.profiles[i];
    return null;
  }
  function getRanks() {
    var sorted = state.profiles.slice().sort(byScore);
    var m = new Map();
    sorted.forEach(function (p, i) { m.set(p.id, i + 1); });
    return m;
  }
  function rankTrend(p, rank) {
    if (p.prevRank == null) return { dir: 'new', txt: '신규' };
    var d = p.prevRank - rank;
    if (d > 0) return { dir: 'up', txt: '▲' + d };
    if (d < 0) return { dir: 'down', txt: '▼' + (-d) };
    return { dir: 'flat', txt: '–' };
  }
  function myCheer(pid) {
    if (!state.myCheers || typeof state.myCheers !== 'object') state.myCheers = {};
    var c = state.myCheers[pid];
    return (c && c.pts > 0) ? c : null;
  }
  function myCheerTotal() {
    var t = 0;
    Object.keys(state.myCheers || {}).forEach(function (pid) { var c = state.myCheers[pid]; if (c && c.pts > 0) t += c.pts; });
    return t;
  }
  function myCheerCount() {
    var n = 0;
    Object.keys(state.myCheers || {}).forEach(function (pid) { var c = state.myCheers[pid]; if (c && c.pts > 0) n += (c.n || 0); });
    return n;
  }
  function groupBoard(g) {
    var mem = groupMembers(g.id).slice().sort(byScore);
    var mvpId = null, best = -1;
    mem.forEach(function (p) {
      var w = weekCountOf(p);
      if (mvpId === null || w > best) { best = w; mvpId = p.id; }
    });
    return { members: mem, mvpId: mvpId, mvpCount: mvpId ? best : 0 };
  }

  /* ══════════════════════════════════════════════
     v4.2 졸업앨범 · 졸업사진 코너 · 좋아요 · 사진 댓글 · 프로필 사진(지금 근황)
     초상권 안전: 원본 미저장 · 모자이크 합성 JPEG만 저장 · 외부 CDN 0%
     ══════════════════════════════════════════════ */
  function persistState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
    catch (e) {
      showToast('저장 공간이 부족해요. 기존 사진을 삭제해 주세요.', 'warn');
      return false;
    }
  }

  /* ── 사진 상태 (모임 앨범 kind:'album' · 프로필 졸업사진 kind:'grad') ── */
  function normalizePhoto(x) {
    if (!x || typeof x !== 'object' || typeof x.id !== 'string') return null;
    var demo = !!x.demo;
    var kind = x.kind === 'grad' ? 'grad' : 'album';
    var dataUrl = typeof x.dataUrl === 'string' ? x.dataUrl : '';
    if (!demo && dataUrl.indexOf('data:image/') !== 0) return null;   // 합성 저장본 이미지만 허용(원본 미보관)
    var likeBase = Number(x.likeBase);
    return {
      id: x.id, kind: kind,
      groupId: typeof x.groupId === 'string' ? x.groupId : null,
      profileId: typeof x.profileId === 'string' ? x.profileId : null,
      demo: demo, variant: Number(x.variant) || 0, dataUrl: demo ? '' : dataUrl,
      title: typeof x.title === 'string' ? x.title.slice(0, ALBUM_TITLE_MAX) : '',
      year: typeof x.year === 'string' ? x.year.slice(0, 4) : '',
      by: demo ? 'demo' : 'user',
      createdAt: typeof x.createdAt === 'number' && isFinite(x.createdAt) ? x.createdAt : Date.now(),
      likeBase: isFinite(likeBase) && likeBase > 0 ? Math.round(likeBase) : 0,
      liked: !!x.liked
    };
  }
  function normalizePhotoComment(c) {
    if (!c || typeof c !== 'object') return null;
    var text = String(c.text == null ? '' : c.text).replace(/\s+/g, ' ').trim();
    if (!text) return null;
    if (Array.from(text).length > CMT_MAX) text = Array.from(text).slice(0, CMT_MAX).join('');
    var author = String(c.author == null ? '' : c.author).replace(/\s+/g, ' ').trim() || '동창회';
    if (Array.from(author).length > CMT_AUTHOR_MAX) author = Array.from(author).slice(0, CMT_AUTHOR_MAX).join('');
    return {
      id: typeof c.id === 'string' && c.id ? c.id : 'pc' + hashStr(text + author + (c.at || '')).toString(36),
      author: author, text: text,
      at: typeof c.at === 'number' && isFinite(c.at) ? c.at : Date.now(),
      mine: !!c.mine, reported: !!c.reported
    };
  }
  function seedPhotoCommentsIfNeeded() {
    if (state.photoCmtSeeded) return;
    var now = Date.now(), H = 3600 * 1000;
    var A = ['박지훈', '김서연', '이준', '최유리', '정민아', '한예린', '강현우', '윤소라', '전지호', '오동민', '신하은'];
    var albumRaw = {
      adm_hanbit05_1: [
        { a: '박지훈', t: '와 이날 진짜 더웠는데 ㅋㅋ 다들 표정이 아직도 생생하다', h: 26 },
        { a: '김서연', t: '운동회 계주 뛰던 거 생각난다 · 소중한 사진 고마워!', h: 5 }
      ],
      adm_hanbit05_2: [
        { a: '이준', t: '마지막 수업 끝나고 다 같이 사진 찍자고 했던 거 기억나 ㅎㅎ', h: 30 }
      ],
      adm_saesol12_1: [
        { a: '최유리', t: '수학여행 바다 진짜 예뻤는데 또 가고 싶다', h: 44 }
      ],
      adm_pureun18_1: [
        { a: '정민아', t: '새내기 때가 제일 신났었지 ㅋㅋ 다들 잘 지내?', h: 22 }
      ]
    };
    var gradTexts = ['졸업식 날 울던 거 생각난다 ㅎㅎ', '교복 입고 찍은 사진 너무 반가워!', '그때 그대로구나 · 우리 모임 자랑거리', '앨범에 있던 그 사진이다! 오랜만에 보니 좋네'];
    Object.keys(state.photos || {}).forEach(function (pid) {
      var ph = state.photos[pid];
      if (!ph.demo) return;
      if (Array.isArray(state.photoComments[pid]) && state.photoComments[pid].length) return;
      var list = [];
      if (ph.kind === 'album' && albumRaw[pid]) {
        list = albumRaw[pid].map(function (c, i) {
          return { id: 'pcs_' + pid + '_' + i, author: c.a, text: c.t, at: now - c.h * H, mine: false, reported: false };
        });
      } else if (ph.kind === 'grad') {
        var h = hashStr(pid);
        list = [{ id: 'pcs_' + pid + '_0', author: A[h % A.length], text: gradTexts[h % gradTexts.length], at: now - (6 + (h % 40)) * H, mine: false, reported: false }];
      }
      if (list.length) state.photoComments[pid] = list;
    });
    state.photoCmtSeeded = true;
  }
  function ensurePhotos() {
    if (!state.photos || typeof state.photos !== 'object' || Array.isArray(state.photos)) state.photos = {};
    if (!state.photoComments || typeof state.photoComments !== 'object' || Array.isArray(state.photoComments)) state.photoComments = {};
    if (!Array.isArray(state.albumReports)) state.albumReports = [];
    var now = Date.now();
    if (!state.photoSeed) {
      ALBUM_DEMOS.forEach(function (d) {
        if (!findGroupById(d.groupId)) return;
        if (state.photos[d.id]) return;
        state.photos[d.id] = {
          id: d.id, kind: 'album', groupId: d.groupId, profileId: null, demo: true, variant: d.variant,
          dataUrl: '', title: d.title, year: d.year, by: 'demo',
          createdAt: now - d.daysAgo * 86400000, likeBase: d.likeBase || 0, liked: false
        };
      });
      (state.profiles || []).forEach(function (p, i) {
        if (p.user) return;
        var g = p.groupId ? findGroupById(p.groupId) : null;
        var yr = g ? String(g.gradYear) : '';
        var n = GRAD_DEMO_EXTRA[p.id] ? 2 : 1;
        for (var k = 0; k < n; k++) {
          var id = 'pg_' + p.id + '_' + (k + 1);
          if (state.photos[id]) continue;
          state.photos[id] = {
            id: id, kind: 'grad', groupId: p.groupId || null, profileId: p.id, demo: true,
            variant: 5 + ((i + k) % 4), dataUrl: '',
            title: k === 0 ? GRAD_DEMO_TITLES[i % GRAD_DEMO_TITLES.length] : '졸업식 단체사진 속 한 컷',
            year: yr, by: 'demo', createdAt: now - (4 + i) * 86400000 - k * 3600000,
            likeBase: 2 + ((i * 3 + k * 2) % 7), liked: false
          };
        }
      });
      state.photoSeed = true;
    }
    seedPhotoCommentsIfNeeded();
    var clean = {};
    Object.keys(state.photos).forEach(function (id) {
      var ph = normalizePhoto(state.photos[id]);
      if (!ph) return;
      if (ph.kind === 'album' && !findGroupById(ph.groupId)) return;
      if (ph.kind === 'grad' && !findProfile(ph.profileId)) return;
      clean[id] = ph;
    });
    state.photos = clean;
    Object.keys(state.photoComments).forEach(function (pid) {
      if (!state.photos[pid]) { delete state.photoComments[pid]; return; }
      var arr = Array.isArray(state.photoComments[pid]) ? state.photoComments[pid] : [];
      state.photoComments[pid] = arr.map(normalizePhotoComment).filter(Boolean);
    });
  }

  /* ── 사진 조회 · 좋아요 ── */
  function findPhoto(pid) { return (state.photos && state.photos[pid]) ? state.photos[pid] : null; }
  function albumPhotos(gid) {
    var out = [];
    if (!state.photos) return out;
    Object.keys(state.photos).forEach(function (id) {
      var ph = state.photos[id];
      if (ph.kind === 'album' && ph.groupId === gid) out.push(ph);
    });
    return out.sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function profileGradPhotos(pid) {
    var out = [];
    if (!state.photos) return out;
    Object.keys(state.photos).forEach(function (id) {
      var ph = state.photos[id];
      if (ph.kind === 'grad' && ph.profileId === pid) out.push(ph);
    });
    return out.sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function profileLinkedAlbumPhotos(pid) {
    var out = [];
    if (!state.photos) return out;
    Object.keys(state.photos).forEach(function (id) {
      var ph = state.photos[id];
      if (ph.kind === 'album' && ph.profileId === pid) out.push(ph);
    });
    return out.sort(function (a, b) { return b.createdAt - a.createdAt; });
  }
  function photoLikeCount(ph) {
    if (!ph) return 0;
    return Math.max(0, Number(ph.likeBase) || 0) + (ph.liked ? 1 : 0);
  }
  function togglePhotoLike(pid) {
    var ph = findPhoto(pid);
    if (!ph) return;
    ph.liked = !ph.liked;
    if (!persistState()) { ph.liked = !ph.liked; return; }
    refreshPhotoUI(pid);
    showToast(ph.liked ? '❤️ 좋아요를 눌렀어요' : '좋아요를 취소했어요');
  }

  /* ── 사진 댓글 ── */
  function getPhotoComments(pid) {
    if (!state.photoComments || typeof state.photoComments !== 'object') state.photoComments = {};
    if (!Array.isArray(state.photoComments[pid])) state.photoComments[pid] = [];
    return state.photoComments[pid];
  }
  function photoCommentCount(pid) {
    if (!state.photoComments || !Array.isArray(state.photoComments[pid])) return 0;
    return state.photoComments[pid].length;
  }
  function findPhotoComment(pid, cid) {
    var arr = (state.photoComments && Array.isArray(state.photoComments[pid])) ? state.photoComments[pid] : [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === cid) return arr[i];
    return null;
  }
  function photoCommentItemHtml(pid, c) {
    var hue = hueOf(c.author || '동창회');
    return '<li class="pcmt-item' + (c.reported ? ' reported' : '') + '" data-pcid="' + esc(c.id) + '">' +
      '<span class="pcmt-av" style="background:linear-gradient(135deg,hsl(' + hue + ' 62% 48%),hsl(' + ((hue + 34) % 360) + ' 60% 36%))" aria-hidden="true">' + esc(firstChar(c.author || '동창회')) + '</span>' +
      '<div class="pcmt-b">' +
        '<div class="pcmt-meta"><b>' + esc(c.author) + '</b><span>' + esc(timeAgo(c.at)) + '</span>' +
          (c.mine ? '<span class="pcmt-mine-tag">내 댓글</span>' : '') +
          (c.reported ? '<span class="pcmt-rep-tag">신고 접수됨</span>' : '') +
        '</div>' +
        '<div class="pcmt-text">' + esc(c.text) + '</div>' +
        '<div class="pcmt-acts">' +
          (c.mine
            ? '<button class="pcmt-act del" type="button" data-pcmt-del="' + esc(c.id) + '" data-pcmt-photo="' + esc(pid) + '">삭제</button>'
            : (c.reported
              ? '<button class="pcmt-act" type="button" disabled>신고 완료</button>'
              : '<button class="pcmt-act" type="button" data-pcmt-report="' + esc(c.id) + '" data-pcmt-photo="' + esc(pid) + '">신고</button>')) +
        '</div>' +
      '</div>' +
    '</li>';
  }
  function photoCommentListHtml(pid) {
    var list = ((state.photoComments && Array.isArray(state.photoComments[pid])) ? state.photoComments[pid] : []).slice().sort(function (a, b) { return b.at - a.at; });
    if (!list.length) return '<li class="pcmt-empty">아직 댓글이 없어요. 첫 번째 따뜻한 한마디를 남겨 주세요!</li>';
    return list.map(function (c) { return photoCommentItemHtml(pid, c); }).join('');
  }
  function photoCommentsBoxHtml(pid, compact) {
    return '<div class="pcmt-box' + (compact ? ' compact' : '') + '" data-pcmt-for="' + esc(pid) + '">' +
      '<div class="pcmt-head"><b>💬 사진 댓글 <span class="pcmt-cnt">' + fmt(photoCommentCount(pid)) + '</span></b><small>1~60자 · 욕설·비방 자동 차단</small></div>' +
      '<ul class="pcmt-list">' + photoCommentListHtml(pid) + '</ul>' +
      '<div class="pcmt-form">' +
        '<input class="pcmt-input" type="text" maxlength="60" placeholder="사진에 따뜻한 한마디 남기기 (1~60자)" autocomplete="off" enterkeyhint="send" aria-label="사진 댓글 입력">' +
        '<button class="pcmt-send" type="button" data-pcmt-send="' + esc(pid) + '">등록</button>' +
      '</div>' +
      '<div class="pcmt-err" role="alert" hidden></div>' +
    '</div>';
  }
  function photoLikeBtnHtml(ph) {
    return '<button class="p-like' + (ph.liked ? ' on' : '') + '" type="button" data-photo-like="' + esc(ph.id) + '" aria-pressed="' + (ph.liked ? 'true' : 'false') + '" aria-label="사진 좋아요">❤️ 좋아요 <b>' + fmt(photoLikeCount(ph)) + '</b></button>';
  }
  function photoCmtBtnHtml(ph) {
    return '<button class="p-cmt-btn" type="button" data-photo-open="' + esc(ph.id) + '" aria-label="사진 댓글 보기">💬 댓글 <b data-photo-cmts="' + esc(ph.id) + '">' + fmt(photoCommentCount(ph.id)) + '</b></button>';
  }
  function refreshPhotoUI(pid) {
    if (typeof document === 'undefined') return;
    var ph = findPhoto(pid);
    var nodes = document.querySelectorAll('[data-photo-like="' + pid + '"]');
    for (var i = 0; i < nodes.length; i++) {
      var b = nodes[i];
      if (ph) {
        b.classList.toggle('on', !!ph.liked);
        b.setAttribute('aria-pressed', ph.liked ? 'true' : 'false');
        var cnt = b.querySelector('b'); if (cnt) cnt.textContent = fmt(photoLikeCount(ph));
      }
    }
    var cns = document.querySelectorAll('[data-photo-cmts="' + pid + '"]');
    for (var j = 0; j < cns.length; j++) cns[j].textContent = fmt(photoCommentCount(pid));
    var boxes = document.querySelectorAll('[data-pcmt-for="' + pid + '"]');
    for (var k = 0; k < boxes.length; k++) {
      var listEl = boxes[k].querySelector('.pcmt-list');
      if (listEl) listEl.innerHTML = photoCommentListHtml(pid);
      var cntEl = boxes[k].querySelector('.pcmt-cnt');
      if (cntEl) cntEl.textContent = fmt(photoCommentCount(pid));
      var errEl = boxes[k].querySelector('.pcmt-err');
      if (errEl) { errEl.textContent = ''; errEl.hidden = true; }
    }
  }
  function setPhotoCmtError(box, msg) {
    if (!box) return;
    var errEl = box.querySelector('.pcmt-err');
    if (!errEl) return;
    errEl.textContent = msg || '';
    errEl.hidden = !msg;
  }
  function submitPhotoComment(box) {
    if (!box) return;
    var pid = box.getAttribute('data-pcmt-for');
    if (!findPhoto(pid)) return;
    var input = box.querySelector('.pcmt-input');
    var text = (input && input.value ? input.value : '').replace(/\s+/g, ' ').trim();
    var author = defaultCmtAuthor();
    var len = Array.from(text).length;
    if (len < 1) { setPhotoCmtError(box, '댓글을 1자 이상 입력해 주세요.'); try { input.focus(); } catch (e) { } return; }
    if (len > CMT_MAX) { setPhotoCmtError(box, '댓글은 60자까지 남길 수 있어요.'); return; }
    if (badWordIn(text) || badWordIn(author)) {
      setPhotoCmtError(box, '사용할 수 없는 표현이 포함되어 있어요. 욕설·비방 대신 따뜻한 한마디 부탁해요. (금칙어 안내)');
      return;
    }
    var arr = getPhotoComments(pid);
    var item = { id: 'pc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), author: author, text: text, at: Date.now(), mine: true, reported: false };
    arr.push(item);
    if (arr.length > 60) state.photoComments[pid] = arr.slice(-60);
    if (!persistState()) {
      var cur = state.photoComments[pid];
      var idx = cur.indexOf(item); if (idx >= 0) cur.splice(idx, 1);
      return;
    }
    if (input) input.value = '';
    setPhotoCmtError(box, '');
    refreshPhotoUI(pid);
    showToast('사진 댓글을 남겼어요');
  }
  function askReportPhotoComment(pid, cid) {
    var c = findPhotoComment(pid, cid);
    if (!c) return;
    var cut = Array.from(c.text).slice(0, 40).join('');
    askConfirm({
      title: '사진 댓글 신고',
      desc: '“' + cut + (Array.from(c.text).length > 40 ? '…' : '') + '” 댓글을 신고할까요? 신고 내용은 이 기기에 기록되며 검토 후 조치됩니다.',
      okText: '신고 접수', danger: true,
      onOk: function () {
        c.reported = true;
        state.reports.push({ at: Date.now(), id: 'photo:' + pid, name: '졸업앨범 사진', reason: '사진 댓글 신고', detail: Array.from(c.text).slice(0, 60).join('') });
        if (state.reports.length > 200) state.reports = state.reports.slice(-200);
        persistState();
        refreshPhotoUI(pid);
        showToast('사진 댓글 신고가 접수되었어요. 검토 후 조치됩니다.');
      }
    });
  }
  function askDeletePhotoComment(pid, cid) {
    var c = findPhotoComment(pid, cid);
    if (!c || !c.mine) return;
    askConfirm({
      title: '내 댓글 삭제',
      desc: '내가 남긴 사진 댓글을 삭제할까요? 삭제한 댓글은 되돌릴 수 없어요.',
      okText: '삭제', danger: true,
      onOk: function () {
        state.photoComments[pid] = getPhotoComments(pid).filter(function (x) { return x.id !== cid; });
        if (!state.photoComments[pid].length) delete state.photoComments[pid];
        persistState();
        refreshPhotoUI(pid);
        showToast('사진 댓글을 삭제했어요');
      }
    });
  }

  /* ── 가상 일러스트 데모 (Canvas · 실존 인물 사진 절대 금지) ── */
  function albRR(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function albMosaicPx(ctx, x, y, w, h, block) {
    var W = ctx.canvas.width, H = ctx.canvas.height;
    x = Math.max(0, Math.round(x)); y = Math.max(0, Math.round(y));
    w = Math.min(W - x, Math.round(w)); h = Math.min(H - y, Math.round(h));
    if (w < 4 || h < 4) return;
    block = Math.max(4, Math.round(block) || 8);
    var bw = Math.max(1, Math.round(w / block)), bh = Math.max(1, Math.round(h / block));
    var t = document.createElement('canvas'); t.width = bw; t.height = bh;
    var tc = t.getContext('2d');
    tc.imageSmoothingEnabled = true;
    tc.drawImage(ctx.canvas, x, y, w, h, 0, 0, bw, bh);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(t, 0, 0, bw, bh, x, y, w, h);
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(15,20,30,.10)'; ctx.lineWidth = 1;
    var stepX = w / bw, stepY = h / bh;
    for (var gx = 1; gx < bw; gx++) { var px = Math.round(x + gx * stepX) + .5; ctx.beginPath(); ctx.moveTo(px, y); ctx.lineTo(px, y + h); ctx.stroke(); }
    for (var gy = 1; gy < bh; gy++) { var py = Math.round(y + gy * stepY) + .5; ctx.beginPath(); ctx.moveTo(x, py); ctx.lineTo(x + w, py); ctx.stroke(); }
    ctx.restore();
  }
  function albDemoKid(ctx, cx, baseY, s, shirt, hair, skin) {
    ctx.fillStyle = shirt;
    albRR(ctx, cx - 38 * s, baseY - 96 * s, 76 * s, 96 * s, 22 * s); ctx.fill();
    albRR(ctx, cx - 52 * s, baseY - 86 * s, 18 * s, 62 * s, 9 * s); ctx.fill();
    albRR(ctx, cx + 34 * s, baseY - 86 * s, 18 * s, 62 * s, 9 * s); ctx.fill();
    ctx.fillStyle = skin;
    albRR(ctx, cx - 10 * s, baseY - 112 * s, 20 * s, 22 * s, 8 * s); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.beginPath(); ctx.moveTo(cx - 16 * s, baseY - 96 * s); ctx.lineTo(cx, baseY - 78 * s); ctx.lineTo(cx + 16 * s, baseY - 96 * s); ctx.closePath(); ctx.fill();
    var hy = baseY - 136 * s, hr = 29 * s;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(cx, hy - 2 * s, hr + 1.5 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, hy - 12 * s, hr * 0.95, hr * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    // 기본 자동 블러(모자이크) — 데모 샘플도 얼굴은 가려져 있음
    albMosaicPx(ctx, cx - hr - 3 * s, hy - hr - 2 * s, (hr + 3 * s) * 2, (hr + 3 * s) * 2, Math.max(6, Math.round(hr / 2.6)));
  }
  function albDemoGradKid(ctx, cx, baseY, s, skin, hair, opts) {
    opts = opts || {};
    ctx.fillStyle = opts.gown || '#2C3550';
    ctx.beginPath();
    ctx.moveTo(cx - 44 * s, baseY);
    ctx.lineTo(cx - 26 * s, baseY - 122 * s);
    ctx.quadraticCurveTo(cx, baseY - 138 * s, cx + 26 * s, baseY - 122 * s);
    ctx.lineTo(cx + 44 * s, baseY);
    ctx.closePath(); ctx.fill();
    // 숄(스톨)
    ctx.fillStyle = opts.stole || '#F2C94C';
    ctx.beginPath(); ctx.moveTo(cx - 26 * s, baseY - 122 * s); ctx.lineTo(cx - 14 * s, baseY - 118 * s); ctx.lineTo(cx - 24 * s, baseY - 66 * s); ctx.lineTo(cx - 36 * s, baseY - 70 * s); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 26 * s, baseY - 122 * s); ctx.lineTo(cx + 14 * s, baseY - 118 * s); ctx.lineTo(cx + 24 * s, baseY - 66 * s); ctx.lineTo(cx + 36 * s, baseY - 70 * s); ctx.closePath(); ctx.fill();
    // 흰 깃
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.moveTo(cx - 16 * s, baseY - 120 * s); ctx.lineTo(cx, baseY - 98 * s); ctx.lineTo(cx + 16 * s, baseY - 120 * s); ctx.closePath(); ctx.fill();
    // 목 + 얼굴
    ctx.fillStyle = skin;
    albRR(ctx, cx - 9 * s, baseY - 136 * s, 18 * s, 22 * s, 8 * s); ctx.fill();
    var hy = baseY - 156 * s, hr = 25 * s;
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(cx, hy, hr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(cx, hy - 2 * s, hr + 1.5 * s, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, hy - 12 * s, hr * 0.92, hr * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    // 기본 자동 블러(모자이크)
    albMosaicPx(ctx, cx - hr - 3 * s, hy - hr - 2 * s, (hr + 3 * s) * 2, (hr + 3 * s) * 2, Math.max(6, Math.round(hr / 2.4)));
    // 학사모
    ctx.fillStyle = opts.cap || '#1B2238';
    albRR(ctx, cx - 12 * s, hy - hr - 15 * s, 24 * s, 12 * s, 4 * s); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 42 * s, hy - hr - 16 * s); ctx.lineTo(cx, hy - hr - 34 * s);
    ctx.lineTo(cx + 42 * s, hy - hr - 16 * s); ctx.lineTo(cx, hy - hr - 4 * s);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = opts.tassel || '#F2C94C'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, hy - hr - 22 * s); ctx.lineTo(cx + 34 * s, hy - hr - 18 * s); ctx.lineTo(cx + 38 * s, hy - hr + 6 * s); ctx.stroke();
    ctx.lineCap = 'butt';
  }
  function albSamplePill(ctx, W, H) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,20,30,.62)';
    albRR(ctx, 12, H - 36, 196, 24, 12); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('SAMPLE · 가상 일러스트', 22, H - 19);
    ctx.restore();
  }
  function demoAlbumDataUrl(variant) {
    variant = ((Number(variant) || 1) - 1) % 4 + 1;
    if (demoAlbumCache['a' + variant]) return demoAlbumCache['a' + variant];
    var W = 600, H = 420;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g;
    var hairs = ['#3B2A20', '#2B2B33', '#4A3220', '#2B2B33', '#3B2A20', '#4A3220'];
    var skins = ['#F7D3B5', '#F2C7A5', '#F9DAC0', '#EFBE9C', '#F7D3B5', '#F3CDAE'];
    if (variant === 1) {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FFE3A8'); g.addColorStop(0.55, '#FFF4DC'); g.addColorStop(1, '#FFF9EE');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFC94D'; ctx.beginPath(); ctx.arc(500, 74, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath(); ctx.arc(110, 78, 20, 0, Math.PI * 2); ctx.arc(140, 70, 26, 0, Math.PI * 2); ctx.arc(174, 82, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#EADBC4'; ctx.fillRect(170, 130, 260, 150);
      ctx.fillStyle = '#C9B18E'; ctx.beginPath(); ctx.moveTo(150, 132); ctx.lineTo(300, 84); ctx.lineTo(450, 132); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#9FC5E8';
      for (var r = 0; r < 2; r++) for (var c = 0; c < 5; c++) ctx.fillRect(192 + c * 46, 152 + r * 46, 28, 30);
      ctx.fillStyle = '#8B6F4E'; ctx.fillRect(284, 226, 32, 54);
      var cols = ['#EF5350', '#FBC02D', '#4C9DFF', '#26A69A', '#AB47BC'];
      ctx.strokeStyle = '#B08968'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 26); ctx.quadraticCurveTo(300, 64, 600, 26); ctx.stroke();
      for (var i = 0; i < 10; i++) {
        var tx = 30 + i * 60, ty = 30 + Math.sin((i / 9) * Math.PI) * 30;
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath(); ctx.moveTo(tx - 13, ty); ctx.lineTo(tx + 13, ty); ctx.lineTo(tx, ty + 26); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#A9D18E'; ctx.fillRect(0, 280, W, 140);
      ctx.fillStyle = '#E8A87C'; ctx.beginPath(); ctx.ellipse(300, 392, 270, 62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(300, 392, 236, 48, 0, 0, Math.PI * 2); ctx.stroke();
      var shirts1 = ['#4C9DFF', '#EF6C6C', '#7E57C2', '#26A69A', '#F2A63B', '#EC5F8E'];
      for (var k = 0; k < 5; k++) albDemoKid(ctx, 92 + k * 104, 372 - (k % 2) * 6, 1.0, shirts1[k], hairs[k], skins[k]);
    } else if (variant === 2) {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#F6EBD8'); g.addColorStop(1, '#EADCC4');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#C9A27A'; ctx.fillRect(0, 330, W, 90);
      ctx.fillStyle = 'rgba(0,0,0,.06)'; for (var fx = 0; fx < W; fx += 60) ctx.fillRect(fx, 330, 2, 90);
      ctx.fillStyle = '#8B5E3C'; albRR(ctx, 120, 48, 360, 196, 10); ctx.fill();
      ctx.fillStyle = '#2F6B5A'; albRR(ctx, 132, 60, 336, 172, 6); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(170, 106); ctx.lineTo(330, 106); ctx.moveTo(170, 136); ctx.lineTo(400, 136); ctx.moveTo(170, 166); ctx.lineTo(290, 166); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(390, 100, 18, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(390, 100); ctx.lineTo(390, 88); ctx.moveTo(390, 100); ctx.lineTo(400, 104); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(300, 34, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7A6A55'; ctx.lineWidth = 3; ctx.stroke();
      var shirts2 = ['#FFFFFF', '#CFE2FF', '#FFE0B2', '#D7F0DC', '#FFD6E0'];
      for (var k2 = 0; k2 < 5; k2++) albDemoKid(ctx, 88 + k2 * 106, 356, 0.86, shirts2[k2], hairs[k2 % hairs.length], skins[k2 % skins.length]);
      ctx.fillStyle = '#8B5A2B'; albRR(ctx, 34, 344, 532, 24, 6); ctx.fill();
      ctx.fillStyle = '#6D4520'; ctx.fillRect(60, 368, 14, 52); ctx.fillRect(526, 368, 14, 52);
    } else if (variant === 3) {
      g = ctx.createLinearGradient(0, 0, 0, 260);
      g.addColorStop(0, '#8FD3FF'); g.addColorStop(1, '#DDF3FF');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 260);
      ctx.fillStyle = '#FFD45E'; ctx.beginPath(); ctx.arc(94, 70, 32, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5A7184'; ctx.lineWidth = 3;
      [[210, 70], [242, 52], [470, 92]].forEach(function (p) {
        ctx.beginPath(); ctx.arc(p[0] - 8, p[1], 8, Math.PI * 1.1, Math.PI * 1.9); ctx.arc(p[0] + 8, p[1], 8, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
      });
      ctx.fillStyle = '#4FAEE0'; ctx.fillRect(0, 210, W, 90);
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
      for (var wv = 0; wv < 4; wv++) {
        ctx.beginPath();
        for (var wx = 0; wx <= W; wx += 12) { var wy = 228 + wv * 18 + Math.sin(wx / 22 + wv) * 4; if (wx === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy); }
        ctx.stroke();
      }
      ctx.fillStyle = '#F4E2B8'; ctx.beginPath(); ctx.moveTo(0, 300); ctx.quadraticCurveTo(300, 270, 600, 300); ctx.lineTo(600, 420); ctx.lineTo(0, 420); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFD54F'; albRR(ctx, 396, 150, 176, 92, 18); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; albRR(ctx, 412, 166, 52, 34, 6); ctx.fill(); albRR(ctx, 474, 166, 52, 34, 6); ctx.fill();
      ctx.fillStyle = '#37474F'; ctx.beginPath(); ctx.arc(440, 246, 16, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(528, 246, 16, 0, Math.PI * 2); ctx.fill();
      var shirts3 = ['#FF8A65', '#4FC3F7', '#AED581', '#BA68C8', '#FFD54F'];
      for (var k3 = 0; k3 < 5; k3++) {
        var kx = 78 + k3 * 100, ky = 390 - (k3 % 2) * 8;
        albDemoKid(ctx, kx, ky, 0.96, shirts3[k3], hairs[k3], skins[k3]);
        ctx.fillStyle = '#F5E1A4'; ctx.beginPath(); ctx.ellipse(kx, ky - 148, 44, 11, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(kx, ky - 152, 20, Math.PI, 0); ctx.fill();
      }
    } else {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#151B3D'); g.addColorStop(0.6, '#2A2358'); g.addColorStop(1, '#3A2A5C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd = mulberry32(7711);
      for (var st = 0; st < 46; st++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd() * 0.6).toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(rnd() * W, rnd() * 220, 1 + rnd() * 1.6, 0, Math.PI * 2); ctx.fill();
      }
      var beams = [[120, '#FF5A8A'], [300, '#5AA9FF'], [480, '#FFD45E']];
      beams.forEach(function (b) {
        ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = b[1];
        ctx.beginPath(); ctx.moveTo(b[0], 0); ctx.lineTo(b[0] - 110, 420); ctx.lineTo(b[0] + 110, 420); ctx.closePath(); ctx.fill(); ctx.restore();
      });
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(0, 300, W, 120);
      var shirts4 = ['#F06292', '#64B5F6', '#81C784', '#FFB74D', '#BA68C8', '#4DD0E1'];
      for (var k4 = 0; k4 < 6; k4++) {
        var kx4 = 56 + k4 * 98, ky4 = 396 - (k4 % 2) * 8;
        albDemoKid(ctx, kx4, ky4, 0.9, shirts4[k4], hairs[k4 % hairs.length], skins[k4 % skins.length]);
        ctx.strokeStyle = k4 % 2 ? '#7CFCD8' : '#FF8FB1'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(kx4 + 30, ky4 - 80); ctx.lineTo(kx4 + 42, ky4 - 128); ctx.stroke();
        ctx.lineCap = 'butt';
      }
    }
    albSamplePill(ctx, W, H);
    var url = cv.toDataURL('image/jpeg', ALBUM_JPEG_Q);
    demoAlbumCache['a' + variant] = url;
    return url;
  }
  function demoGradDataUrl(variant) {
    var v = ((Number(variant) || 5) - 5) % 4; if (v < 0) v += 4; v += 1;
    var key = 'g' + v;
    if (demoAlbumCache[key]) return demoAlbumCache[key];
    var W = 480, H = 480;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var g, hairs = ['#3B2A20', '#2B2B33', '#4A3220'], skins = ['#F7D3B5', '#F2C7A5', '#F9DAC0'];
    var gowns = ['#232B45', '#3A2C55', '#1F3340'];
    var stoles = ['#F2C94C', '#7CE0C3', '#FF9AA8'];
    if (v === 1) {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#FFD39A'); g.addColorStop(0.55, '#FFB79C'); g.addColorStop(1, '#FFE9D6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#FFE08A'; ctx.beginPath(); ctx.arc(376, 104, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#EBD3B8'; ctx.fillRect(70, 196, 340, 150);
      ctx.fillStyle = '#C9AE8C'; ctx.beginPath(); ctx.moveTo(50, 198); ctx.lineTo(240, 140); ctx.lineTo(430, 198); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#FFE9C9'; for (var w = 0; w < 4; w++) { albRR(ctx, 100 + w * 74, 226, 40, 46, 6); ctx.fill(); }
      ctx.fillStyle = '#8B6F4E'; ctx.fillRect(222, 292, 36, 54);
      ctx.fillStyle = '#6FA86B'; ctx.beginPath(); ctx.arc(28, 330, 58, 0, Math.PI * 2); ctx.arc(452, 330, 58, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C98A63'; ctx.fillRect(0, 410, W, 70);
      ctx.fillStyle = '#E2B58C'; ctx.beginPath(); ctx.moveTo(150, 480); ctx.lineTo(220, 410); ctx.lineTo(260, 410); ctx.lineTo(330, 480); ctx.closePath(); ctx.fill();
      for (var pf = 0; pf < 16; pf++) { ctx.fillStyle = pf % 2 ? 'rgba(255,190,205,.85)' : 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(30 + (pf * 97) % 440, 40 + (pf * 53) % 200, 5, 3, pf, 0, Math.PI * 2); ctx.fill(); }
      albDemoGradKid(ctx, 240, 462, 1.28, skins[0], hairs[0], { gown: gowns[0], stole: stoles[0] });
    } else if (v === 2) {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#9AD8FF'); g.addColorStop(1, '#E8F6FF');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(110, 90, 26, 0, Math.PI * 2); ctx.arc(150, 80, 34, 0, Math.PI * 2); ctx.arc(196, 94, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#C9AE8C'; ctx.fillRect(90, 230, 300, 120);
      ctx.fillStyle = '#E4D2B8'; ctx.beginPath(); ctx.moveTo(70, 232); ctx.lineTo(240, 176); ctx.lineTo(410, 232); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#A9D18E'; ctx.fillRect(0, 368, W, 112);
      var rnd2 = mulberry32(202);
      var cc = ['#EF5350', '#FBC02D', '#4C9DFF', '#26A69A', '#AB47BC', '#FF8A65'];
      for (var cf = 0; cf < 34; cf++) { ctx.fillStyle = cc[cf % cc.length]; ctx.save(); ctx.translate(rnd2() * W, rnd2() * 330); ctx.rotate(rnd2() * 3); ctx.fillRect(-5, -2.5, 10 + rnd2() * 6, 5); ctx.restore(); }
      albDemoGradKid(ctx, 158, 448, 1.12, skins[1], hairs[1], { gown: gowns[1], stole: stoles[1] });
      albDemoGradKid(ctx, 330, 454, 1.12, skins[2], hairs[2], { gown: gowns[0], stole: stoles[0] });
    } else if (v === 3) {
      ctx.fillStyle = '#F3E6CF'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#BEE3FF'; albRR(ctx, 54, 44, 210, 196, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(110, 110, 24, 0, Math.PI * 2); ctx.arc(144, 102, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#C8B08C'; ctx.lineWidth = 8; ctx.strokeRect(54, 44, 210, 196);
      ctx.beginPath(); ctx.moveTo(159, 44); ctx.lineTo(159, 240); ctx.moveTo(54, 142); ctx.lineTo(264, 142); ctx.stroke();
      ctx.fillStyle = '#2F6B5A'; albRR(ctx, 300, 60, 136, 164, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(322, 100); ctx.lineTo(414, 100); ctx.moveTo(322, 128); ctx.lineTo(398, 128); ctx.moveTo(322, 156); ctx.lineTo(380, 156); ctx.stroke();
      ctx.fillStyle = '#C9A27A'; ctx.fillRect(0, 420, W, 60);
      albDemoGradKid(ctx, 176, 468, 1.25, skins[0], hairs[2], { gown: gowns[0], stole: stoles[2] });
      // 졸업장 두루마리
      ctx.save(); ctx.translate(262, 336); ctx.rotate(-0.42);
      ctx.fillStyle = '#FFFFFF'; albRR(ctx, -40, -11, 80, 22, 10); ctx.fill();
      ctx.fillStyle = '#EF5350'; ctx.fillRect(-5, -11, 10, 22);
      ctx.restore();
    } else {
      g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#141A38'); g.addColorStop(0.6, '#332B5C'); g.addColorStop(1, '#3A2A5C');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var rnd3 = mulberry32(884);
      for (var st3 = 0; st3 < 60; st3++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + rnd3() * 0.6).toFixed(2) + ')'; ctx.beginPath(); ctx.arc(rnd3() * W, rnd3() * 300, 1 + rnd3() * 1.5, 0, Math.PI * 2); ctx.fill(); }
      [[112, 112, '#FFD45E'], [368, 96, '#FF7CA8'], [240, 60, '#7CD8FF']].forEach(function (fw) {
        ctx.strokeStyle = fw[2]; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
        for (var a = 0; a < 12; a++) { var ang = a * Math.PI / 6; ctx.beginPath(); ctx.moveTo(fw[0] + Math.cos(ang) * 12, fw[1] + Math.sin(ang) * 12); ctx.lineTo(fw[0] + Math.cos(ang) * 34, fw[1] + Math.sin(ang) * 34); ctx.stroke(); }
        ctx.globalAlpha = 1;
      });
      ctx.fillStyle = '#1E2340'; ctx.fillRect(0, 388, W, 92);
      albDemoGradKid(ctx, 104, 462, 1.0, skins[1], hairs[0], { gown: gowns[0], stole: stoles[0] });
      albDemoGradKid(ctx, 240, 470, 1.12, skins[0], hairs[1], { gown: gowns[1], stole: stoles[1] });
      albDemoGradKid(ctx, 376, 462, 1.0, skins[2], hairs[2], { gown: gowns[2], stole: stoles[2] });
    }
    albSamplePill(ctx, W, H);
    var url = cv.toDataURL('image/jpeg', ALBUM_JPEG_Q);
    demoAlbumCache[key] = url;
    return url;
  }
  function albumSrc(ph) {
    if (!ph) return '';
    if (ph.demo) return ph.kind === 'grad' ? demoGradDataUrl(ph.variant) : demoAlbumDataUrl(ph.variant);
    return ph.dataUrl || '';
  }

  /* ── 동창회 모임 카드 안 졸업앨범 섹션 ── */
  function albumGalleryHtml(g) {
    var list = albumPhotos(g.id);
    if (!list.length) return '<div class="album-empty">아직 앨범 사진이 없어요. 첫 추억을 안전하게 올려 보세요.</div>';
    return '<div class="album-grid">' + list.map(function (ph) { return albumCardHtml(ph, g); }).join('') + '</div>';
  }
  function albumCardHtml(ph, g) {
    var mine = ph.by === 'user';
    return '<article class="album-card' + (ph.demo ? ' demo' : '') + '" data-album-id="' + esc(ph.id) + '">' +
      '<button class="album-thumb-btn" type="button" data-photo-open="' + esc(ph.id) + '" aria-label="' + esc(ph.title || '졸업앨범 추억') + ' 크게 보기">' +
        '<span class="album-thumb">' +
          '<img src="' + albumSrc(ph) + '" alt="' + esc(ph.title || '졸업앨범 추억') + '" loading="lazy">' +
          '<span class="album-tag">' + (ph.demo ? '가상 일러스트 · 자동 블러' : '모자이크 합성 저장') + '</span>' +
          (ph.profileId ? '<span class="album-link-tag">📸 그때 그 시절</span>' : '') +
        '</span>' +
      '</button>' +
      '<div class="album-info"><b>' + esc(ph.title || '졸업앨범 추억') + '</b><small>' + (ph.year ? esc(ph.year) + ' · ' : '') + (mine ? '내가 올린 사진' : '모임 앨범') + '</small></div>' +
      '<div class="album-stats">' + photoLikeBtnHtml(ph) + photoCmtBtnHtml(ph) + '</div>' +
      '<div class="album-card-btns">' +
        (mine
          ? '<button class="alb-btn danger" type="button" data-album-del="' + esc(ph.id) + '" data-album-gid="' + esc(g.id) + '">삭제</button>'
          : '<button class="alb-btn report" type="button" data-album-report="' + esc(ph.id) + '" data-album-gid="' + esc(g.id) + '">내 사진 삭제 요청(신고)</button>') +
      '</div>' +
    '</article>';
  }
  function albumBlockHtml(g) {
    var list = albumPhotos(g.id);
    return '<div class="gc-sub-title"><span>📸 졸업앨범 (' + list.length + '장)</span><small>' + esc(ALBUM_SAFE_CHIPS.join(' · ')) + '</small></div>' +
      '<div class="album-box" aria-label="졸업앨범">' +
        '<div class="album-safe" role="note">' +
          '<span class="alb-chip">🔒 초대코드 모임 전용</span><span class="alb-chip">🌫️ 기본 블러 보호</span><span class="alb-chip">🚫 외부 유포 금지</span>' +
        '</div>' +
        albumGalleryHtml(g) +
        '<button class="btn btn-gold album-upload-btn" type="button" data-album-upload="' + esc(g.id) + '">+ 앨범 사진 올리기</button>' +
      '</div>';
  }

  /* ── 프로필 상세 시트: 📸 졸업사진 코너 (그때 vs 지금) ── */
  function renderGradBox(p) {
    if (!el.gradBody || !p) return;
    var gps = profileGradPhotos(p.id);
    var primary = gps[0] || null;
    var sig = p.id + '|' + (primary ? primary.id : '-') + '|' + (p.photo ? (p.photo.length + ':' + p.photo.slice(-18)) : '0') + '|' + gps.length + '|' + (p.user ? 'u' : 's');
    if (el.gradBody.dataset.sig === sig) return;
    el.gradBody.dataset.sig = sig;
    var isMe = !!p.user;
    var nm = displayName(p);
    var whenHtml;
    if (primary) {
      whenHtml = '<div class="grad-photo grad-when-img">' +
        '<img src="' + albumSrc(primary) + '" alt="' + esc(primary.title || '졸업사진') + '">' +
        '<button class="grad-open-btn" type="button" data-photo-open="' + esc(primary.id) + '" aria-label="졸업사진 크게 보기">크게 보기</button>' +
      '</div>' +
      '<div class="grad-cap">' + esc(primary.title || '졸업사진') + (primary.year ? ' · ' + esc(primary.year) : '') + '</div>' +
      '<div class="grad-photo-acts">' + photoLikeBtnHtml(primary) + photoCmtBtnHtml(primary) + '</div>' +
      (gps.length > 1 ? '<div class="grad-extra">' + gps.slice(1, 4).map(function (ph) {
        return '<button class="grad-extra-thumb" type="button" data-photo-open="' + esc(ph.id) + '" aria-label="졸업사진 더 보기"><img src="' + albumSrc(ph) + '" alt=""></button>';
      }).join('') + '</div>' : '');
    } else {
      whenHtml = '<div class="grad-photo grad-empty-photo">' +
        '<span class="grad-ph">' + (isMe ? '아직 졸업사진이 없어요<br><small>안전 모자이크 에디터로 올려 보세요</small>' : '등록된 졸업사진이 없어요') + '</span>' +
      '</div>';
    }
    if (isMe) {
      whenHtml += '<button class="btn btn-gold grad-btn" type="button" data-grad-upload="' + esc(p.id) + '">' + (primary ? '📸 졸업사진 바꾸기' : '📸 졸업사진 올리기') + '</button>';
    }
    var nowHtml;
    if (p.photo) {
      nowHtml = '<div class="grad-photo grad-now-img"><img src="' + p.photo + '" alt="' + esc(nm) + ' 지금 근황"></div>' +
        '<div class="grad-cap">지금 근황 · 프로필 사진</div>';
    } else {
      nowHtml = '<div class="grad-photo grad-now-empty" style="' + avatarStyle(nm) + '">' +
        '<span class="grad-initial" aria-hidden="true">' + esc(firstChar(nm)) + '</span>' +
        '<small>' + (isMe ? '프로필 사진을 올려 보세요' : '근황 사진 미등록') + '</small>' +
      '</div>' +
      '<div class="grad-cap">' + (isMe ? '지금 · 아직 사진 없음' : '지금 · 근황 미등록') + '</div>';
    }
    if (isMe) {
      nowHtml += '<div class="grad-photo-acts grad-now-acts">' +
        '<button class="grad-mini-btn" type="button" data-profc-photo-pick="1">' + (p.photo ? '🖼 프로필 사진 변경' : '🖼 프로필 사진 올리기') + '</button>' +
        (p.photo ? '<button class="grad-mini-btn del" type="button" data-profc-photo-del="1">삭제</button>' : '') +
      '</div>';
    }
    var html = '<div class="grad-grid">' +
      '<div class="grad-col"><div class="grad-col-head"><span class="grad-when">그때</span><small>졸업사진</small></div>' + whenHtml + '</div>' +
      '<div class="grad-col"><div class="grad-col-head"><span class="grad-when now">지금</span><small>프로필 사진 · 근황</small></div>' + nowHtml + '</div>' +
    '</div>';
    if (primary) html += photoCommentsBoxHtml(primary.id);
    el.gradBody.innerHTML = html;
  }
  function renderDetailAlbum(p) {
    if (!el.dAlbum || !el.dAlbumThumbs) return;
    var photos = p ? profileLinkedAlbumPhotos(p.id) : [];
    if (!photos.length) { el.dAlbum.hidden = true; el.dAlbumThumbs.innerHTML = ''; return; }
    el.dAlbum.hidden = false;
    el.dAlbumThumbs.innerHTML = photos.slice(0, 6).map(function (ph) {
      var g = ph.groupId ? findGroupById(ph.groupId) : null;
      return '<button class="d-album-thumb" type="button" data-photo-open="' + esc(ph.id) + '" aria-label="' + esc(ph.title || '그때 그 시절') + ' 보기">' +
        '<img src="' + albumSrc(ph) + '" alt="' + esc(ph.title || '그때 그 시절') + '" loading="lazy">' +
        '<span>' + esc(ph.year || (g ? String(g.gradYear) : '')) + '</span></button>';
    }).join('');
  }

  /* ── 사진 상세 모달 (크게 보기 · 좋아요 · 댓글) ── */
  function openPhotoModal(pid) {
    var ph = findPhoto(pid);
    if (!ph) return;
    photoPhotoId = pid;
    renderPhotoModal();
    openModal('photoModal');
  }
  function renderPhotoModal() {
    var ph = photoPhotoId ? findPhoto(photoPhotoId) : null;
    if (!ph || !el.photoTitle) return;
    el.photoTitle.textContent = ph.title || '졸업앨범 추억';
    el.photoImg.src = albumSrc(ph);
    el.photoImg.alt = ph.title || '졸업앨범 추억';
    var g = ph.kind === 'album' && ph.groupId ? findGroupById(ph.groupId) : null;
    var owner = ph.kind === 'grad' && ph.profileId ? findProfile(ph.profileId) : null;
    var meta = [];
    if (ph.year) meta.push(esc(ph.year));
    if (g) meta.push(esc(groupName(g)) + ' 졸업앨범');
    if (owner) meta.push(esc(displayName(owner)) + ' 졸업사진');
    meta.push(ph.demo ? '가상 일러스트 · 자동 블러 샘플' : '모자이크 합성 저장 · 원본 미보관');
    el.photoMeta.innerHTML = meta.map(function (m) { return '<span class="photo-chip">' + m + '</span>'; }).join('');
    var acts = photoLikeBtnHtml(ph);
    if (ph.kind === 'album') {
      acts += (ph.by === 'user'
        ? '<button class="alb-btn danger photo-del" type="button" data-album-del="' + esc(ph.id) + '" data-album-gid="' + esc(ph.groupId) + '">삭제</button>'
        : '<button class="alb-btn report photo-del" type="button" data-album-report="' + esc(ph.id) + '" data-album-gid="' + esc(ph.groupId) + '">내 사진 삭제 요청(신고)</button>');
    }
    el.photoActions.innerHTML = acts;
    el.photoComments.innerHTML = photoCommentsBoxHtml(ph.id);
  }

  /* ── 모임 앨범 사진 삭제 · 삭제 요청(신고) ── */
  function askDeleteAlbumPhoto(gid, pid) {
    var ph = findPhoto(pid);
    if (!ph || ph.by !== 'user') return;
    askConfirm({
      title: '내 앨범 사진 삭제',
      desc: '내가 올린 사진 ‘' + (ph.title || '졸업앨범 추억') + '’을 삭제할까요? 삭제하면 되돌릴 수 없어요.',
      okText: '삭제', danger: true,
      onOk: function () { deleteAlbumPhoto(gid, pid); }
    });
  }
  function deleteAlbumPhoto(gid, pid) {
    var ph = findPhoto(pid);
    if (!ph) return;
    delete state.photos[pid];
    if (state.photoComments && state.photoComments[pid]) delete state.photoComments[pid];
    persistState();
    if (photoPhotoId === pid) { photoPhotoId = null; closeModal('photoModal'); }
    renderAll();
    showToast('앨범 사진을 삭제했어요');
  }
  function askReportAlbumPhoto(gid, pid) {
    var ph = findPhoto(pid);
    if (!ph) return;
    askConfirm({
      title: '내 사진 삭제 요청(신고)',
      desc: '이 사진에 내 얼굴이 동의 없이 담겨 있다면 삭제를 요청할 수 있어요. 요청 즉시 이 기기에서 사진이 가려지고 삭제 요청 기록이 남습니다.',
      okText: '삭제 요청', danger: true,
      onOk: function () { reportAlbumPhoto(gid, pid); }
    });
  }
  function reportAlbumPhoto(gid, pid) {
    var ph = findPhoto(pid);
    if (!ph) return;
    delete state.photos[pid];
    if (state.photoComments && state.photoComments[pid]) delete state.photoComments[pid];
    state.albumReports.push({ at: Date.now(), photoId: pid, groupId: gid, title: ph.title || '', by: ph.by || 'demo' });
    if (state.albumReports.length > 200) state.albumReports = state.albumReports.slice(-200);
    persistState();
    if (photoPhotoId === pid) { photoPhotoId = null; closeModal('photoModal'); }
    renderAll();
    showToast('삭제 요청 접수 · 이 기기에서 사진을 가렸어요');
  }

  /* ── 원탭 안전 업로드 · 모자이크 에디터 모달 ── */
  var albClickGuard = 0;
  function setAlbumError(msg) {
    if (!el.albumError) return;
    el.albumError.textContent = msg || '';
    el.albumError.hidden = !msg;
  }
  function setAlbumNote(msg) {
    if (el.albumDetectNote) el.albumDetectNote.textContent = msg || '';
  }
  function updateAlbumBoxCount() {
    if (!el.albumBoxCount) return;
    var on = 0, off = 0;
    albBoxes.forEach(function (b) { if (b.on) on++; else off++; });
    el.albumBoxCount.textContent = '블러 ON ' + on + '개 · 공개(내 얼굴) ' + off + '개';
  }
  function albumResetEditor() {
    albSrc = null; albBoxes = []; albDrag = null;
    if (el.albumEditor) el.albumEditor.hidden = true;
    if (el.albumPicker) el.albumPicker.hidden = false;
    if (el.albumFileInput) el.albumFileInput.value = '';
    if (el.albumTitle) el.albumTitle.value = '';
    if (el.albumYear) el.albumYear.value = '';
    if (el.albumChkBlur) el.albumChkBlur.checked = false;
    if (el.albumChkAgree) el.albumChkAgree.checked = false;
    if (el.albumChkLink) el.albumChkLink.checked = false;
    if (el.albumBoxes) el.albumBoxes.innerHTML = '';
    if (el.albumCanvas) { try { el.albumCanvas.getContext('2d').clearRect(0, 0, el.albumCanvas.width, el.albumCanvas.height); } catch (e) { } }
    if (el.albumDetectNote) setAlbumNote('얼굴을 탭하거나 드래그해 블러 박스를 추가하세요 · 박스를 탭하면 블러 ON ↔ 공개(내 얼굴) 전환');
    if (el.albumBoxCount) el.albumBoxCount.textContent = '';
    if (el.albumPickerHint) el.albumPickerHint.textContent = '최대 960px로 자동 축소 · 모자이크 합성본 JPEG만 저장 · 원본 미보관';
    setAlbumError('');
  }
  function updateAlbumEditorLabels() {
    var isGrad = !!(albumTarget && albumTarget.type === 'grad');
    var mine = getUserProfile();
    if (el.albumModalTitle) el.albumModalTitle.textContent = isGrad ? '📸 졸업사진 올리기' : '📸 졸업앨범 사진 올리기';
    if (el.albumModalDesc) {
      el.albumModalDesc.innerHTML = isGrad
        ? '내 프로필 <b>졸업사진(그때)</b>으로 저장돼요. 얼굴은 <b>기본 모자이크</b>로 가린 뒤 <b>합성된 사진만</b> 저장되고 원본은 저장되지 않아요.'
        : '얼굴은 <b>기본 모자이크</b>로 가린 뒤, <b>모자이크가 합성된 사진만</b> 저장돼요. 원본은 저장되지 않아요.';
    }
    if (el.albumLinkRow) el.albumLinkRow.hidden = isGrad;
    if (el.albumLinkNote) el.albumLinkNote.hidden = isGrad || !!mine;
    if (el.albumChkLink) { el.albumChkLink.disabled = isGrad || !mine; if (isGrad || !mine) el.albumChkLink.checked = false; }
    if (el.albumSaveBtn) el.albumSaveBtn.textContent = isGrad ? '모자이크 합성 · 졸업사진 저장' : '모자이크 합성 · 앨범에 저장';
    if (el.albumGroupLabel) {
      var g = albumTarget && albumTarget.type === 'album' ? findGroupById(albumTarget.groupId) : null;
      el.albumGroupLabel.textContent = g ? '올릴 곳: ' + groupName(g) + ' 졸업앨범' : '올릴 곳: 내 프로필 졸업사진 코너 (그때)'; 
    }
  }
  function openAlbumEditor(target) {
    if (!target) return;
    if (target.type === 'album') {
      if (!findGroupById(target.groupId)) return;
      albumTarget = { type: 'album', groupId: target.groupId };
    } else if (target.type === 'grad') {
      var p = findProfile(target.profileId);
      if (!p || !p.user) { showToast('내 프로필에서만 졸업사진을 올릴 수 있어요', 'warn'); return; }
      albumTarget = { type: 'grad', profileId: target.profileId };
    } else return;
    albumResetEditor();
    updateAlbumEditorLabels();
    openModal('albumModal');
  }
  function handleAlbumFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { setAlbumError('이미지 파일(JPG · PNG · WebP)만 올릴 수 있어요.'); return; }
    if (file.size > 25 * 1024 * 1024) { setAlbumError('사진이 너무 커요. 25MB 이하 이미지를 선택해 주세요.'); return; }
    var reader = new FileReader();
    reader.onerror = function () { setAlbumError('사진을 읽지 못했어요. 다른 사진을 선택해 주세요.'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { setAlbumError('이미지를 불러올 수 없어요. 다른 사진을 선택해 주세요.'); };
      img.onload = function () { albumSetupImage(img); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function albumSetupImage(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) { setAlbumError('이미지를 불러올 수 없어요. 다른 사진을 선택해 주세요.'); return; }
    var scale = Math.min(1, ALBUM_MAX_DIM / Math.max(iw, ih));
    var w = Math.max(1, Math.round(iw * scale)), h = Math.max(1, Math.round(ih * scale));
    var src = document.createElement('canvas'); src.width = w; src.height = h;
    var sctx = src.getContext('2d');
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(img, 0, 0, w, h);
    albSrc = src; albBoxes = [];
    el.albumCanvas.width = w; el.albumCanvas.height = h;
    el.albumEditor.hidden = false;
    el.albumPicker.hidden = true;
    setAlbumError('');
    if (el.albumYear && !el.albumYear.value) {
      if (albumTarget && albumTarget.type === 'album') {
        var g = findGroupById(albumTarget.groupId);
        if (g) el.albumYear.value = String(g.gradYear);
      } else if (albumTarget && albumTarget.type === 'grad') {
        var pp = findProfile(albumTarget.profileId);
        var pg = pp && pp.groupId ? findGroupById(pp.groupId) : null;
        if (pg) el.albumYear.value = String(pg.gradYear);
      }
    }
    albRender();
    setAlbumNote('얼굴을 탭하거나 드래그해 블러 박스를 추가하세요 · 박스를 탭하면 블러 ON ↔ 공개(내 얼굴) 전환');
    albumAutoDetect(false);
  }
  function albClampBox(b) {
    b.w = Math.max(0.03, Math.min(1, b.w));
    b.h = Math.max(0.03, Math.min(1, b.h));
    b.x = Math.max(0, Math.min(1 - b.w, b.x));
    b.y = Math.max(0, Math.min(1 - b.h, b.y));
    return b;
  }
  function albMosaicRegion(ctx, b, W, H) {
    var x = Math.round(b.x * W), y = Math.round(b.y * H);
    var w = Math.round(b.w * W), h = Math.round(b.h * H);
    if (w < 4 || h < 4) return;
    var block = Math.max(8, Math.round(Math.min(w, h) / 9));
    albMosaicPx(ctx, x, y, w, h, block);
  }
  function albRender() {
    if (!albSrc || !el.albumCanvas) return;
    var cv = el.albumCanvas, ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.drawImage(albSrc, 0, 0);
    albBoxes.forEach(function (b) { if (b.on) albMosaicRegion(ctx, b, cv.width, cv.height); });
    renderAlbumBoxesDom();
    updateAlbumBoxCount();
  }
  function renderAlbumBoxesDom() {
    if (!el.albumBoxes) return;
    el.albumBoxes.innerHTML = albBoxes.map(function (b, i) {
      var on = b.on;
      return '<div class="alb-box ' + (on ? 'on' : 'off') + '" data-ambox="' + i + '" role="button" tabindex="0" aria-label="' + (on ? '블러 ON · 눌러서 공개(내 얼굴)로 전환' : '공개(내 얼굴) · 눌러서 블러 ON으로 전환') + '" style="left:' + (b.x * 100).toFixed(2) + '%;top:' + (b.y * 100).toFixed(2) + '%;width:' + (b.w * 100).toFixed(2) + '%;height:' + (b.h * 100).toFixed(2) + '%;">' +
        '<span class="alb-box-tag">' + (on ? '블러 ON' : '공개(내 얼굴)') + '</span>' +
        '<button class="alb-box-x" type="button" data-ambox-del="' + i + '" aria-label="블러 박스 삭제">×</button>' +
      '</div>';
    }).join('');
  }
  function albumAddPresetBoxes() {
    if (!albSrc) return 0;
    var presets = [
      { x: 0.10, y: 0.26, w: 0.24, h: 0.28 },
      { x: 0.38, y: 0.24, w: 0.24, h: 0.28 },
      { x: 0.66, y: 0.26, w: 0.24, h: 0.28 }
    ];
    var added = 0;
    presets.forEach(function (p) {
      var dup = albBoxes.some(function (b) { return Math.abs(b.x - p.x) < 0.05 && Math.abs(b.y - p.y) < 0.05 && Math.abs(b.w - p.w) < 0.05; });
      if (!dup) { albBoxes.push(albClampBox({ x: p.x, y: p.y, w: p.w, h: p.h, on: true })); added++; }
    });
    return added;
  }
  function albumAutoDetect(manual) {
    if (!albSrc) return;
    function presetFallback(reason) {
      if (manual) {
        var n = albumAddPresetBoxes();
        albRender();
        setAlbumNote(reason + ' · 얼굴 예상 위치에 블러 박스 ' + n + '개를 추가했어요. 탭하거나 드래그해 맞춰 주세요.');
      } else {
        setAlbumNote('얼굴을 탭하거나 드래그해 블러 박스를 추가하세요 · 박스를 탭하면 블러 ON ↔ 공개(내 얼굴) 전환');
      }
    }
    var FD = (typeof window !== 'undefined') ? window.FaceDetector : null;
    if (typeof FD !== 'function') { presetFallback('이 브라우저는 얼굴 자동 감지를 지원하지 않아요'); return; }
    try {
      var det = new FD({ fastMode: true, maxDetectedFaces: 16 });
      setAlbumNote('얼굴을 자동 감지하는 중…');
      Promise.resolve(det.detect(el.albumCanvas)).then(function (faces) {
        if (!albSrc) return;
        if (!faces || !faces.length) { presetFallback('얼굴을 자동으로 찾지 못했어요'); return; }
        var W = el.albumCanvas.width, H = el.albumCanvas.height, added = 0;
        faces.forEach(function (f) {
          var bb = f && f.boundingBox; if (!bb) return;
          var pad = 0.22;
          var x = (bb.x - bb.width * pad) / W, y = (bb.y - bb.height * pad) / H;
          var w = (bb.width * (1 + pad * 2)) / W, h = (bb.height * (1 + pad * 2)) / H;
          if (w < 0.02 || h < 0.02) return;
          albBoxes.push(albClampBox({ x: x, y: y, w: w, h: h, on: true })); added++;
        });
        albRender();
        setAlbumNote(added
          ? ('얼굴 ' + added + '개를 자동 감지해 기본 블러 박스를 만들었어요 · 공개할 내 얼굴 박스는 탭해서 공개(내 얼굴)로 바꾸세요')
          : '얼굴을 자동으로 찾지 못했어요 · 얼굴을 탭하거나 드래그해 블러 박스를 추가하세요');
      }).catch(function () { if (albSrc) presetFallback('얼굴 자동 감지에 실패했어요'); });
    } catch (e) { presetFallback('얼굴 자동 감지를 시작하지 못했어요'); }
  }
  function albumExportDataUrl() {
    var W = albSrc.width, H = albSrc.height;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(albSrc, 0, 0);
    albBoxes.forEach(function (b) { if (b.on) albMosaicRegion(ctx, b, W, H); });
    var url = cv.toDataURL('image/jpeg', ALBUM_JPEG_Q);
    if (url.length > 750000) url = cv.toDataURL('image/jpeg', 0.55);
    return url;
  }
  function saveAlbumPhoto() {
    if (!albSrc) { setAlbumError('사진을 먼저 선택해 주세요.'); return; }
    if (!albBoxes.length) { setAlbumError('얼굴을 가릴 블러 박스를 하나 이상 추가해 주세요. (‘전체 블러 초기화’ 버튼으로 사진 전체를 가릴 수도 있어요)'); return; }
    var blurOk = !!(el.albumChkBlur && el.albumChkBlur.checked);
    var agreeOk = !!(el.albumChkAgree && el.albumChkAgree.checked);
    if (!blurOk || !agreeOk) {
      setAlbumError(!blurOk ? '‘타인 얼굴 블러 보호 확인’에 체크해 주세요.' : '‘모임 내 추억 열람 전용 · 외부 유포/상업 판매 금지 동의’에 체크해 주세요.');
      return;
    }
    var tgt = albumTarget;
    if (!tgt) { setAlbumError('저장할 곳을 찾을 수 없어요.'); return; }
    if (tgt.type === 'album' && !findGroupById(tgt.groupId)) { setAlbumError('모임을 찾을 수 없어요. 모임을 다시 선택해 주세요.'); return; }
    if (tgt.type === 'grad') {
      var gp = findProfile(tgt.profileId);
      if (!gp || !gp.user) { setAlbumError('내 프로필을 찾을 수 없어요.'); return; }
    }
    var mine = getUserProfile();
    var link = tgt.type === 'album' && !!(el.albumChkLink && el.albumChkLink.checked && el.albumChkLink.disabled === false && mine);
    var dataUrl;
    try { dataUrl = albumExportDataUrl(); } catch (e) { setAlbumError('사진 저장 중 문제가 생겼어요. 다른 사진으로 다시 시도해 주세요.'); return; }
    if (!dataUrl || dataUrl.indexOf('data:image/jpeg') !== 0) { setAlbumError('사진을 저장할 수 없어요.'); return; }
    var title = (el.albumTitle && el.albumTitle.value ? el.albumTitle.value : '').trim().slice(0, ALBUM_TITLE_MAX) || (tgt.type === 'grad' ? '졸업사진' : '졸업앨범 추억');
    var year = (el.albumYear && el.albumYear.value ? el.albumYear.value : '').trim().replace(/[^0-9]/g, '').slice(0, 4);
    if (tgt.type === 'album' && albumPhotos(tgt.groupId).length >= ALBUM_MAX_PER_GROUP) {
      setAlbumError('이 모임 앨범은 최대 ' + ALBUM_MAX_PER_GROUP + '장까지 저장할 수 있어요. 기존 사진을 삭제해 주세요.'); return;
    }
    var gradProfile = tgt.type === 'grad' ? findProfile(tgt.profileId) : null;
    var photo = {
      id: 'ph_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      kind: tgt.type === 'grad' ? 'grad' : 'album',
      groupId: tgt.type === 'album' ? tgt.groupId : (gradProfile && gradProfile.groupId ? gradProfile.groupId : null),
      profileId: tgt.type === 'grad' ? tgt.profileId : (link ? mine.id : null),
      demo: false, variant: 0, dataUrl: dataUrl, title: title, year: year,
      by: 'user', createdAt: Date.now(), likeBase: 0, liked: false
    };
    var snapPhotos = JSON.stringify(state.photos);
    var snapCmts = JSON.stringify(state.photoComments);
    var removed = [];
    if (tgt.type === 'grad') {
      Object.keys(state.photos).forEach(function (id) {
        var p0 = state.photos[id];
        if (p0.kind === 'grad' && p0.profileId === tgt.profileId) removed.push(id);
      });
      removed.forEach(function (id) { delete state.photos[id]; if (state.photoComments) delete state.photoComments[id]; });
    }
    state.photos[photo.id] = photo;
    if (!persistState()) {
      try { state.photos = JSON.parse(snapPhotos); state.photoComments = JSON.parse(snapCmts); } catch (e) { }
      setAlbumError('저장 공간이 부족해요. 기존 사진을 삭제한 뒤 다시 시도해 주세요.');
      return;
    }
    closeModal('albumModal');
    renderAll();
    if (tgt.type === 'grad') showToast(removed.length ? '졸업사진을 바꿨어요 · 모자이크 합성본으로 저장' : '졸업사진을 저장했어요 · 모자이크 합성본만 보관');
    else showToast(link ? '모자이크 합성 사진을 저장하고 내 프로필 ‘그때 그 시절’에 연결했어요' : '모자이크 합성 사진을 졸업앨범에 저장했어요');
  }
  function albumNormPoint(e) {
    var r = el.albumBoxes.getBoundingClientRect();
    var x = r.width ? (e.clientX - r.left) / r.width : 0;
    var y = r.height ? (e.clientY - r.top) / r.height : 0;
    return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)), rw: r.width, rh: r.height };
  }
  function albumAddBoxFromPoints(a, b) {
    var x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
    var w = Math.abs(a.x - b.x), h = Math.abs(a.y - b.y);
    if (w * a.rw < 14 || h * a.rh < 14) {
      var bw = Math.min(0.32, 104 / a.rw), bh = Math.min(0.32, 104 / a.rh);
      x = a.x - bw / 2; y = a.y - bh / 2; w = bw; h = bh;
    }
    albBoxes.push(albClampBox({ x: x, y: y, w: w, h: h, on: true }));
    albRender();
    setAlbumError('');
    setAlbumNote('블러 박스를 추가했어요 · 박스를 탭하면 블러 ON ↔ 공개(내 얼굴) 전환, ×로 삭제');
  }
  function bindAlbumEditorEvents() {
    if (!el.albumPickBtn) return;
    el.albumPickBtn.addEventListener('click', function () { try { el.albumFileInput.click(); } catch (e) { } });
    el.albumFileInput.addEventListener('change', function () {
      var f = el.albumFileInput.files && el.albumFileInput.files[0];
      if (f) handleAlbumFile(f);
    });
    el.albumAutoBtn.addEventListener('click', function () { albumAutoDetect(true); });
    el.albumFullBlurBtn.addEventListener('click', function () {
      if (!albSrc) return;
      albBoxes = [{ x: 0, y: 0, w: 1, h: 1, on: true }];
      albRender();
      setAlbumError('');
      setAlbumNote('사진 전체를 블러로 초기화했어요 · 공개할 내 얼굴이 있으면 박스를 탭해 공개(내 얼굴)로 바꾸세요');
    });
    el.albumSaveBtn.addEventListener('click', saveAlbumPhoto);
    el.albumBoxes.addEventListener('click', function (e) {
      if (Date.now() - albClickGuard < 300) return;
      var del = e.target.closest('[data-ambox-del]');
      if (del) {
        var di = parseInt(del.getAttribute('data-ambox-del'), 10);
        if (isFinite(di) && di >= 0 && di < albBoxes.length) { albBoxes.splice(di, 1); albRender(); setAlbumError(''); }
        return;
      }
      var box = e.target.closest('[data-ambox]');
      if (box) {
        var i = parseInt(box.getAttribute('data-ambox'), 10);
        if (isFinite(i) && i >= 0 && i < albBoxes.length) { albBoxes[i].on = !albBoxes[i].on; albRender(); }
      }
    });
    el.albumBoxes.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var box = e.target.closest('[data-ambox]');
      if (!box) return;
      e.preventDefault();
      var i = parseInt(box.getAttribute('data-ambox'), 10);
      if (isFinite(i) && i >= 0 && i < albBoxes.length) { albBoxes[i].on = !albBoxes[i].on; albRender(); }
    });
    el.albumBoxes.addEventListener('pointerdown', function (e) {
      if (e.target !== el.albumBoxes) return;
      if (e.button != null && e.button !== 0) return;
      var pt = albumNormPoint(e);
      albDrag = { x0: pt.x, y0: pt.y, rw: pt.rw, rh: pt.rh, pointerId: e.pointerId };
      try { el.albumBoxes.setPointerCapture(e.pointerId); } catch (er) { }
      var ghost = document.createElement('div');
      ghost.className = 'alb-ghost';
      ghost.style.left = (pt.x * 100) + '%'; ghost.style.top = (pt.y * 100) + '%';
      ghost.style.width = '0%'; ghost.style.height = '0%';
      el.albumBoxes.appendChild(ghost);
      albDrag.ghost = ghost;
      e.preventDefault();
    });
    el.albumBoxes.addEventListener('pointermove', function (e) {
      if (!albDrag) return;
      var pt = albumNormPoint(e);
      var x = Math.min(albDrag.x0, pt.x), y = Math.min(albDrag.y0, pt.y);
      var w = Math.abs(pt.x - albDrag.x0), h = Math.abs(pt.y - albDrag.y0);
      if (albDrag.ghost) {
        albDrag.ghost.style.left = (x * 100) + '%'; albDrag.ghost.style.top = (y * 100) + '%';
        albDrag.ghost.style.width = (w * 100) + '%'; albDrag.ghost.style.height = (h * 100) + '%';
      }
    });
    function endDrag(e) {
      if (!albDrag) return;
      var d = albDrag; albDrag = null;
      try { el.albumBoxes.releasePointerCapture(d.pointerId); } catch (er) { }
      if (d.ghost && d.ghost.parentNode) d.ghost.parentNode.removeChild(d.ghost);
      var pt = albumNormPoint(e);
      albumAddBoxFromPoints({ x: d.x0, y: d.y0, rw: d.rw, rh: d.rh }, pt);
      albClickGuard = Date.now();
    }
    el.albumBoxes.addEventListener('pointerup', endDrag);
    el.albumBoxes.addEventListener('pointercancel', function () {
      if (albDrag && albDrag.ghost && albDrag.ghost.parentNode) albDrag.ghost.parentNode.removeChild(albDrag.ghost);
      albDrag = null;
    });
    [el.albumChkBlur, el.albumChkAgree, el.albumChkLink].forEach(function (c) { if (c) c.addEventListener('change', function () { setAlbumError(''); }); });
    if (el.albumTitle) el.albumTitle.addEventListener('input', function () { setAlbumError(''); });
  }

  /* ── 내 프로필 사진 (지금 근황) — 320×320 정사각형 JPEG ── */
  function renderIpoPhotoPreview() {
    if (!el.ipoPhotoPrev) return;
    if (ipoPhotoData) {
      el.ipoPhotoPrev.innerHTML = '<img src="' + ipoPhotoData + '" alt="내 프로필 사진 미리보기">';
      el.ipoPhotoPrev.classList.add('has');
      el.ipoPhotoPrev.dataset.ph = '1';
    } else {
      el.ipoPhotoPrev.innerHTML = '사진 없음';
      el.ipoPhotoPrev.classList.remove('has');
      delete el.ipoPhotoPrev.dataset.ph;
    }
    if (el.ipoPhotoClear) el.ipoPhotoClear.hidden = !ipoPhotoData;
    if (el.ipoPhotoPick) el.ipoPhotoPick.textContent = ipoPhotoData ? '사진 변경' : '사진 올리기';
  }
  function pickProfilePhoto(mode) {
    profPhotoTarget = mode || 'detail';
    var inp = $('profilePhotoInput');
    if (!inp) return;
    inp.value = '';
    try { inp.click(); } catch (e) { }
  }
  function resizeProfilePhotoDataUrl(img) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return '';
    var side = Math.min(iw, ih), sx = (iw - side) / 2, sy = (ih - side) / 2;
    var cv = document.createElement('canvas'); cv.width = PROF_PHOTO_SIZE; cv.height = PROF_PHOTO_SIZE;
    var ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, sy, side, side, 0, 0, PROF_PHOTO_SIZE, PROF_PHOTO_SIZE);
    var url = cv.toDataURL('image/jpeg', PROF_PHOTO_Q);
    if (url.length > PROF_PHOTO_MAX_LEN) url = cv.toDataURL('image/jpeg', 0.58);
    return url;
  }
  function applyProfilePhotoFromImg(img) {
    var url = resizeProfilePhotoDataUrl(img);
    if (!url) { showToast('사진을 처리하지 못했어요. 다른 사진으로 시도해 주세요', 'warn'); return; }
    if (profPhotoTarget === 'ipo') {
      ipoPhotoData = url;
      renderIpoPhotoPreview();
      showToast('프로필 사진을 준비했어요 · 등록하면 아바타에 표시돼요');
      return;
    }
    var p = getUserProfile();
    if (!p) { showToast('먼저 내 프로필을 등록해 주세요', 'warn'); return; }
    var prev = p.photo || '';
    p.photo = url;
    if (!persistState()) { p.photo = prev; return; }
    if (el.gradBody) delete el.gradBody.dataset.sig;
    renderAll();
    showToast('프로필 사진을 저장했어요 · 랭킹·모임·공유 카드 아바타에 반영돼요');
  }
  function handleProfilePhotoFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { showToast('이미지 파일(JPG · PNG · WebP)만 올릴 수 있어요', 'warn'); return; }
    if (file.size > 20 * 1024 * 1024) { showToast('사진이 너무 커요. 20MB 이하 이미지를 선택해 주세요', 'warn'); return; }
    var reader = new FileReader();
    reader.onerror = function () { showToast('사진을 읽지 못했어요. 다른 사진을 선택해 주세요', 'warn'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { showToast('이미지를 불러올 수 없어요. 다른 사진을 선택해 주세요', 'warn'); };
      img.onload = function () { applyProfilePhotoFromImg(img); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }
  function deleteProfilePhoto() {
    var p = getUserProfile();
    if (!p || !p.photo) return;
    askConfirm({
      title: '프로필 사진 삭제',
      desc: '내 프로필 사진(지금 근황)을 삭제할까요? 삭제하면 이니셜 아바타로 돌아가요.',
      okText: '삭제', danger: true,
      onOk: function () {
        var prev = p.photo; p.photo = '';
        if (!persistState()) { p.photo = prev; return; }
        if (el.gradBody) delete el.gradBody.dataset.sig;
        renderAll();
        showToast('프로필 사진을 삭제했어요 · 이니셜 아바타로 돌아갔어요');
      }
    });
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
    if (id === 'detailModal') { detail = null; stopCooldownTimer(); }
    if (id === 'confirmModal') confirmCb = null;
    if (id === 'reportModal') reportTargetId = null;
    if (id === 'editModal') editId = null;
    if (id === 'cardModal') { cardDataUrl = ''; cardBlob = null; }
    if (id === 'albumModal') albumResetEditor();
    if (id === 'photoModal') photoPhotoId = null;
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

  /* ─────────── 헤더 / 응원 포인트 ─────────── */
  function renderHeader() {
    el.totalAssets.textContent = fmt(state.points);
    el.cashVal.textContent = fmt(state.points);
    var cheered = myCheerTotal();
    el.cheerBadge.className = 'ret-badge ' + (cheered > 0 ? 'down' : 'flat');
    el.cheerBadge.textContent = '응원 중 ' + fmt(cheered) + ' P';
  }

  /* ─────────── 아바타 / 장착 표시 헬퍼 ─────────── */
  function avatarInnerHtml(p) {
    if (p && p.photo) return '<img class="avatar-img" src="' + p.photo + '" alt="">';
    return esc(firstChar(displayName(p)));
  }
  function avatarHtml(p, size) {
    var f = equippedFrame(p);
    var nm = displayName(p);
    var hasPhoto = !!(p && p.photo);
    return '<span class="avatar' + (size ? ' ' + size : '') + (f ? ' frame-' + f.key : '') + (hasPhoto ? ' has-photo' : '') + '" style="' + avatarStyle(nm) + '" aria-hidden="true">' + avatarInnerHtml(p) + '</span>';
  }
  function applyDetailAvatar(p) {
    if (!el.dAvatar || !p) return;
    var f = equippedFrame(p);
    el.dAvatar.className = 'avatar lg' + (f ? ' frame-' + f.key : '') + (p.photo ? ' has-photo' : '');
    el.dAvatar.setAttribute('style', avatarStyle(displayName(p)));
    el.dAvatar.innerHTML = avatarInnerHtml(p);
  }
  function equipChipsHtml(p) {
    if (!p || !p.user) return '';
    var out = '';
    var b = equippedBadge(p);
    if (b) out += '<span class="chip-eq badge-eq b-' + b.key + '">' + esc(b.name) + '</span>';
    if (boostActive()) out += '<span class="chip-eq badge-boost">상단 노출</span>';
    return out;
  }

  /* ─────────── 전체 랭킹 목록 ─────────── */
  function rowHtml(p, rank) {
    var nm = displayName(p);
    var tr = rankTrend(p, rank);
    var wc = weekCountOf(p);
    var boosted = !!(p.user && boostActive());
    var badges = '';
    if (p.user) {
      badges += '<span class="badge badge-mine">내 프로필</span>';
      var eb = equippedBadge(p);
      if (eb) badges += '<span class="badge badge-eq b-' + eb.key + '">' + esc(eb.name) + '</span>';
      if (boosted) badges += '<span class="badge badge-boost">상단 노출</span>';
    } else if (p.isNew) badges += '<span class="badge badge-new">NEW</span>';
    var g = p.groupId ? findGroupById(p.groupId) : null;
    var sub = '이번 주 응원 ' + fmt(wc) + '<span class="sep">·</span>' + (g ? esc(groupShort(g)) : '모임 없음');
    return '<li class="row' + (boosted ? ' boosted' : '') + '" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(nm) + ' ' + esc(p.category) + ', 응원 점수 ' + fmt(p.score) + '점, ' + rank + '위, 상세 보기">' +
      '<span class="rank' + (rank <= 3 ? ' top rank-' + rank : '') + '">' + rank + '</span>' +
      avatarHtml(p) +
      '<div class="row-main">' +
        '<div class="row-name"><span class="name">' + esc(nm) + '</span><span class="tag">' + esc(p.category) + '</span>' + badges + '</div>' +
        '<div class="row-sub">' + sub + '</div>' +
      '</div>' +
      '<div class="row-price"><div class="price">' + fmt(p.score) + '<i>점</i></div><div class="chg ' + tr.dir + '">' + tr.txt + '</div></div>' +
    '</li>';
  }

  function renderBoostBanner() {
    var b = el.boostBanner;
    if (!b) return;
    var sh = getShop();
    var mine = getUserProfile();
    if (!(sh.boostUntil > Date.now()) || !mine) {
      b.hidden = true; b.innerHTML = ''; return;
    }
    var rank = getRanks().get(mine.id) || 0;
    b.hidden = false;
    b.innerHTML = '<button class="bb-inner" type="button" data-boost-id="' + esc(mine.id) + '" aria-label="상단 노출 중인 내 프로필 ' + esc(displayName(mine)) + ' 상세 보기">' +
      '<span class="bb-tag">상단 노출</span>' +
      '<span class="bb-main">' +
        '<span class="bb-name">' + esc(displayName(mine)) + '</span>' +
        '<span class="bb-sub">랭킹 상단 추천 · 전체 ' + rank + '위 · 남은 <span class="boost-clock" data-until="' + sh.boostUntil + '">' + fmtRemain(sh.boostUntil - Date.now()) + '</span></span>' +
      '</span>' +
      '<span class="bb-price"><b>' + fmt(mine.score) + '<i>점</i></b><span class="flat">이번 주 ' + fmt(weekCountOf(mine)) + '</span></span>' +
    '</button>';
  }

  function renderProfileList() {
    var ranks = getRanks();
    var q = searchQuery.trim().toLowerCase();
    var list;
    if (rankFilter === 'new') {
      list = state.profiles.filter(function (p) { return p.isNew || p.user; })
        .sort(function (a, b) { return b.joinedAt - a.joinedAt; });
    } else if (rankFilter === 'mine') {
      list = state.profiles.filter(function (p) { return p.user; }).sort(byScore);
    } else {
      list = state.profiles.slice().sort(byScore);
    }
    if (q) {
      list = list.filter(function (p) {
        return (displayName(p) + ' ' + (p.alias || '') + ' ' + (p.realName || '') + ' ' + p.category + ' ' + (p.bio || '')).toLowerCase().indexOf(q) !== -1;
      });
    }

    var title = rankFilter === 'new' ? '신규 합류' : rankFilter === 'mine' ? '내 프로필' : '전체 랭킹';
    el.listTitle.textContent = title;
    el.listMeta.textContent = q
      ? '‘' + (searchQuery.trim().length > 12 ? searchQuery.trim().slice(0, 12) + '…' : searchQuery.trim()) + '’ 결과 ' + list.length + '명'
      : list.length + '명 · 갱신 ' + timeStr(lastUpdate);

    if (list.length) {
      el.emptyState.hidden = true;
      el.profileList.hidden = false;
      el.profileList.innerHTML = list.map(function (p) { return rowHtml(p, ranks.get(p.id)); }).join('');
      return;
    }

    el.profileList.innerHTML = '';
    el.profileList.hidden = true;
    el.emptyState.hidden = false;
    if (q) {
      el.emptyState.innerHTML = '<span class="e-icon">🔍</span><b>검색 결과가 없어요</b><span>다른 이름이나 분야로 검색해 보세요.</span>' +
        '<button class="btn btn-ghost" type="button" data-action="clear-search">검색어 지우기</button>';
    } else if (rankFilter === 'mine') {
      el.emptyState.innerHTML = '<span class="e-icon">🪪</span><b>아직 내 프로필이 없어요</b><span>‘내 프로필 등록’으로 나를 등록하고 우리 모임 랭킹에 합류해 보세요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="ipo">내 프로필 등록</button>';
    } else if (rankFilter === 'new') {
      el.emptyState.innerHTML = '<span class="e-icon">✨</span><b>아직 신규 합류가 없어요</b><span>내 프로필을 직접 등록해서 첫 번째 신규 동창이 되어 보세요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="ipo">내 프로필 등록</button>';
    } else {
      el.emptyState.innerHTML = '<span class="e-icon">⭐</span><b>등록된 동창이 없어요</b><span>첫 번째 동창으로 등록해 보세요.</span>' +
        '<button class="btn btn-gold" type="button" data-action="ipo">내 프로필 등록</button>';
    }
  }

  /* ─────────── 내 응원 (내가 응원한 친구 · 내 타이틀 투표) ─────────── */
  function renderMyCheers() {
    if (!el.myCheersPanel) return;
    var entries = Object.keys(state.myCheers || {}).map(function (pid) {
      var p = findProfile(pid);
      return p ? { p: p, c: state.myCheers[pid] } : null;
    }).filter(Boolean).sort(function (a, b) { return b.c.at - a.c.at; });

    var listHtml = entries.length ? entries.map(function (e) {
      var p = e.p, nm = displayName(p);
      return '<li class="mc-item" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(nm) + ' 프로필 보기">' +
        avatarHtml(p) +
        '<div class="mc-main">' +
          '<div class="mc-name"><span class="name">' + esc(nm) + '</span><span class="tag">' + esc(p.category) + '</span></div>' +
          '<div class="mc-sub">응원 점수 ' + fmt(p.score) + '점 · 이번 주 ' + fmt(weekCountOf(p)) + '응원 · ' + timeAgo(e.c.at) + '</div>' +
        '</div>' +
        '<div class="mc-right"><b>' + fmt(e.c.pts) + '<i>P</i></b><span>' + e.c.n + '회</span>' +
          '<button class="mc-cancel" type="button" data-cheer-cancel="' + p.id + '">응원 취소</button></div>' +
      '</li>';
    }).join('') : '<li class="mc-empty">아직 응원한 친구가 없어요. <b>전체 랭킹</b>에서 마음에 드는 동창에게 첫 응원 스티커를 보내 보세요.</li>';

    var voteHtml = TITLES.map(function (t) {
      var pid = state.titleVotes ? state.titleVotes[t.key] : null;
      var p = pid ? findProfile(pid) : null;
      return '<li class="tv-item">' +
        '<span class="tv-emoji" aria-hidden="true">' + t.emoji + '</span>' +
        '<div class="tv-main"><div class="tv-title">' + esc(t.name) + '</div><div class="tv-desc">' + esc(t.desc) + '</div></div>' +
        (p ? '<button class="tv-pick" type="button" data-open="' + p.id + '">' + esc(displayShort(p)) + ' <i>›</i></button>'
           : '<span class="tv-none">아직 투표 전</span>') +
      '</li>';
    }).join('');

    el.myCheersPanel.innerHTML =
      '<div class="mc-hero">' +
        '<div class="sheet-kicker">MY CHEERS</div>' +
        '<h2>내 응원</h2>' +
        '<p class="mc-desc">내가 보낸 응원 스티커와 추억 타이틀 투표 내역이에요. <b>응원 취소</b>를 누르면 보낸 포인트가 그대로 돌아와요.</p>' +
        '<div class="mc-stats">' +
          '<div class="mc-stat"><span>응원한 친구</span><b>' + entries.length + '명</b></div>' +
          '<div class="mc-stat"><span>응원 중 포인트</span><b>' + fmt(myCheerTotal()) + ' P</b></div>' +
          '<div class="mc-stat"><span>보낸 스티커</span><b>' + fmt(myCheerCount()) + '개</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="shop-section-title">응원한 친구 <small>' + entries.length + '명</small></div>' +
      '<ul class="mc-list">' + listHtml + '</ul>' +
      '<div class="shop-section-title">내가 남긴 타이틀 투표 <small>타이틀별 1표 · 변경 가능</small></div>' +
      '<ul class="tv-list">' + voteHtml + '</ul>';
  }

  /* ─────────── 동창회 모임 보드 (첫 화면) ─────────── */
  function renderGroups() {
    if (!el.groupList) return;
    var mine = getUserProfile();
    var myGid = mine && mine.groupId ? mine.groupId : null;
    if (el.groupCount) el.groupCount.textContent = '모임 ' + state.groups.length + '개';
    if (!state.groups || !state.groups.length) {
      el.groupPick.innerHTML = '';
      el.groupList.innerHTML = '<div class="group-empty">아직 모임이 없어요. ‘우리 모임 만들기’로 첫 모임을 만들어 보세요.</div>';
      return;
    }
    var active = activeGroupId && findGroupById(activeGroupId) ? activeGroupId
      : (myGid && findGroupById(myGid) ? myGid : state.groups[0].id);
    activeGroupId = active;

    el.groupPick.innerHTML = state.groups.map(function (g) {
      var on = g.id === active, isMine = myGid === g.id;
      return '<button class="gpick' + (on ? ' active' : '') + (isMine ? ' mine' : '') + '" type="button" data-pick-group="' + esc(g.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<b>' + esc(groupShort(g)) + '</b>' +
        '<small>' + (isMine ? '내 모임 · ' : '') + groupMembers(g.id).length + '명</small>' +
      '</button>';
    }).join('');

    var g = findGroupById(active);
    if (!g) { el.groupList.innerHTML = ''; return; }
    var board = groupBoard(g);
    var ranks = getRanks();
    var isMine = myGid === g.id;
    var memIds = board.members.map(function (p) { return p.id; });

    // 추억 타이틀 4종 1위 하이라이트 (이 모임 기준)
    var titleTiles = TITLES.map(function (t) {
      var l = titleLeader(t.key, memIds);
      var lp = l ? findProfile(l.id) : null;
      var has = !!(lp && l.count > 0);
      return '<div class="th-tile' + (has ? '' : ' empty') + '"' + (has ? ' role="button" tabindex="0" data-open="' + lp.id + '" aria-label="' + esc(t.name) + ' 1위 ' + esc(displayShort(lp)) + ' 프로필 보기"' : '') + '>' +
        '<span class="th-emoji" aria-hidden="true">' + t.emoji + '</span>' +
        '<span class="th-name">' + esc(t.name) + '</span>' +
        '<span class="th-leader">' + (has ? esc(displayShort(lp)) : '아직 투표 전') + '</span>' +
        '<span class="th-count">' + (has ? fmt(l.count) + '표' : '—') + '</span>' +
      '</div>';
    }).join('');

    var rows = board.members.map(function (p, i) {
      var rk = i + 1;
      var tr = rankTrend(p, ranks.get(p.id) || rk + 99);
      var nm = displayName(p);
      var isMvp = board.mvpId === p.id && board.mvpCount > 0;
      var badges = '';
      if (isMvp) badges += '<span class="mvp-badge">MVP</span>';
      if (p.user) badges += '<span class="badge badge-mine">내 프로필</span>';
      var eb = equippedBadge(p);
      if (eb) badges += '<span class="badge badge-eq b-' + eb.key + '">' + esc(eb.name) + '</span>';
      if (p.user && boostActive()) badges += '<span class="badge badge-boost">상단 노출</span>';
      return '<li class="grow' + (rk === 1 ? ' top1' : '') + (p.user ? ' isme' : '') + '" data-id="' + p.id + '" tabindex="0" role="button" aria-label="' + esc(nm) + ' 모임 ' + rk + '위, 응원 점수 ' + fmt(p.score) + '점">' +
        '<span class="grow-rank">' + rk + '</span>' +
        avatarHtml(p) +
        '<div class="grow-main"><div class="grow-name"><span class="name">' + esc(nm) + '</span>' + badges + '</div>' +
          '<div class="grow-sub">모임 ' + rk + '위 · 이번 주 ' + fmt(weekCountOf(p)) + '응원</div></div>' +
        '<div class="grow-price"><b>' + fmt(p.score) + '<i>점</i></b><span class="' + tr.dir + '">' + tr.txt + '</span></div>' +
      '</li>';
    }).join('');
    if (!rows) rows = '<li class="group-empty">아직 이 모임에 소속된 동창이 없어요. ‘모임 입장’으로 내 프로필을 연결해 보세요.</li>';

    var mvpHtml = '';
    if (board.mvpId && board.mvpCount > 0) {
      var mvp = findProfile(board.mvpId);
      mvpHtml = '<div class="gc-mvp"><span class="crown" aria-hidden="true">👑</span><span>주간 MVP</span><b>' + esc(displayName(mvp)) + '</b>' +
        '<span class="gc-mvp-week">이번 주 ' + fmt(board.mvpCount) + '응원</span></div>';
    }

    el.groupList.innerHTML = '<article class="group-card' + (isMine ? ' mine' : '') + '" data-group="' + esc(g.id) + '">' +
      '<div class="gc-head">' +
        '<span class="gc-emblem" aria-hidden="true">' + esc(firstChar(g.school)) + '</span>' +
        '<div class="gc-titles"><h3 class="gc-title">' + esc(groupName(g)) + ' <em>(' + esc(birthLabel(g)) + ')</em></h3>' +
          '<div class="gc-meta"><span class="gc-code">초대 코드 <b>' + esc(g.code) + '</b></span><span>' + esc(schoolMeta(g.schoolType).label) + '</span></div></div>' +
        (isMine ? '<span class="gc-mine-tag">내 모임 ✓</span>' : '<span class="gc-count">' + board.members.length + '명</span>') +
      '</div>' +
      mvpHtml +
      '<div class="gc-sub-title"><span>추억 타이틀 4종 1위</span><small>우리 모임 기준 · 타이틀을 눌러 1위 프로필 보기</small></div>' +
      '<div class="title-highlight" id="groupTitles">' + titleTiles + '</div>' +
      '<div class="gc-sub-title"><span>모임 랭킹</span><small>응원 점수 순 · ' + board.members.length + '명</small></div>' +
      '<ol class="gc-rank">' + rows + '</ol>' +
      albumBlockHtml(g) +
      '<div class="gc-actions">' +
        '<button class="btn btn-mint" type="button" data-group-card="' + esc(g.id) + '">단톡방 공유 카드</button>' +
        (isMine
          ? '<button class="btn btn-ghost" type="button" data-group-leave="' + esc(g.id) + '">모임 나가기</button>'
          : '<button class="btn btn-ghost" type="button" data-group-join="' + esc(g.id) + '">모임 입장</button>') +
      '</div>' +
    '</article>';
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
      if (st.active) {
        priceHtml = '<span class="si-status">사용 중 · 남은 <span class="boost-clock" data-until="' + sh.boostUntil + '">' + fmtRemain(sh.boostUntil - Date.now()) + '</span></span>';
        btn = '<button class="si-btn unequip" type="button" data-shop-action="boost-stop" data-id="' + it.id + '">노출 해제</button>';
      } else if (!getUserProfile()) {
        priceHtml = '<span class="si-price">' + fmt(it.price) + ' P</span>';
        btn = '<button class="si-btn buy" type="button" data-shop-action="buy" data-id="' + it.id + '">내 프로필 등록 후 구매</button>';
      } else if (state.points < it.price) {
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
        btn = state.points >= it.price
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
    var mine = getUserProfile();
    var frame = sh.frame && ITEM_MAP[sh.frame] && ITEM_MAP[sh.frame].type === 'frame' ? ITEM_MAP[sh.frame] : null;
    var badge = sh.badge && ITEM_MAP[sh.badge] && ITEM_MAP[sh.badge].type === 'badge' ? ITEM_MAP[sh.badge] : null;
    var nm = mine ? displayName(mine) : '';
    var bg = mine ? avatarStyle(nm) : 'background:linear-gradient(135deg,#3B5BDB,#1E2B57)';
    var chips = '';
    if (frame) chips += '<span class="chip-eq badge-eq f-' + frame.key + '">프레임 · ' + esc(frame.name) + '</span>';
    if (badge) chips += '<span class="chip-eq badge-eq b-' + badge.key + '">' + esc(badge.name) + '</span>';
    if (boostActive()) chips += '<span class="chip-eq badge-boost">상단 노출 24H</span>';
    if (!chips) chips = '<span class="sp-chips-empty">장착한 아이템이 없어요</span>';
    el.shopPreview.innerHTML =
      '<span class="avatar xl' + (frame ? ' frame-' + frame.key : '') + (mine && mine.photo ? ' has-photo' : '') + '" style="' + bg + '" aria-hidden="true">' + (mine && mine.photo ? '<img class="avatar-img" src="' + mine.photo + '" alt="">' : esc(mine ? firstChar(nm) : '나')) + '</span>' +
      '<div class="sp-info">' +
        '<div class="sp-label">내 프로필 미리보기</div>' +
        '<div class="sp-name">' + esc(mine ? nm : '아직 등록 전') + '</div>' +
        '<div class="sp-chips">' + chips + '</div>' +
        '<div class="sp-note">' + (mine ? '내 프로필(목록 아바타 · 상세 시트 · 공유 카드)에 바로 반영돼요.' : '‘내 프로필 등록’으로 등록하면 프레임·뱃지가 내 프로필에 바로 반영돼요.') + '</div>' +
      '</div>';
  }

  function renderShop() {
    if (!el.shopPanel) return;
    el.shopBalance.textContent = fmtP(state.points);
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
      if (!getUserProfile()) { showToast('먼저 ‘내 프로필 등록’으로 내 프로필을 만들어 주세요', 'warn'); return; }
      if (state.points < it.price) { showToast('포인트가 부족해요 · ' + fmtP(it.price - state.points) + ' 더 필요해요', 'warn'); return; }
      state.points -= it.price;
      sh.spent += it.price;
      sh.boostUntil = Date.now() + BOOST_MS;
      lastUpdate = Date.now();
      saveState();
      renderAll();
      showToast('24h 상단 노출 시작! 24시간 동안 랭킹 상단에 노출돼요');
      return;
    }
    if (sh.owned[id]) { equipItem(id); return; }
    if (state.points < it.price) { showToast('포인트가 부족해요 · ' + fmtP(it.price - state.points) + ' 더 필요해요', 'warn'); return; }
    state.points -= it.price;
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
    showToast('상단 노출을 해제했어요', 'warn');
  }

  /* ─────────── 프로필 상세 ─────────── */
  function openDetail(id) {
    var p = findProfile(id);
    if (!p) return;
    detail = { id: id };
    ensureWeekBars(p);
    fillDetailStatic(p);
    updateDetailLive();
    renderComments(id);
    if (el.cmtAuthor) el.cmtAuthor.value = defaultCmtAuthor();
    if (el.cmtErr) el.cmtErr.hidden = true;
    if (el.cmtInput) { el.cmtInput.value = ''; el.cmtLen.textContent = '0'; }
    openModal('detailModal');
    if (cooldownRemain(id) > 0) ensureCooldownTimer();
  }

  function fillDetailStatic(p) {
    var rank = getRanks().get(p.id) || 0;
    var nm = displayName(p);
    applyDetailAvatar(p);
    el.dName.textContent = nm;
    el.dCat.textContent = p.category;
    el.dBio.textContent = p.bio || '한줄 소개가 아직 없어요.';
    var chips = p.user
      ? '<span class="chip chip-mine">내 프로필</span>'
      : '<span class="chip chip-v">가상 동창</span>';
    if (p.isNew) chips += '<span class="chip chip-new">신규 합류</span>';
    var joined = (p.isNew && Date.now() - p.joinedAt < 86400 * 1000) ? '오늘 합류' : fmtDate(p.joinedAt) + ' 합류';
    chips += '<span class="chip chip-date">' + joined + '</span>';
    var g = p.groupId ? findGroupById(p.groupId) : null;
    el.dMeta.innerHTML = chips + '<span class="d-meta-txt">전체 ' + rank + '위' + (g ? ' · ' + esc(groupName(g)) : '') + '</span>';
    el.btnDelist.hidden = !p.user;
    el.btnEditProfile.hidden = !p.user;
    el.btnShare.textContent = p.user ? '내 프로필 링크 복사' : '링크 공유';
    el.cmtAuthor.value = defaultCmtAuthor();
    if (el.gradBody) delete el.gradBody.dataset.sig;
    var sc = document.querySelector('.detail-scroll');
    if (sc) sc.scrollTop = 0;
  }

  function updateDetailLive() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p) { closeModal('detailModal'); return; }
    var rank = getRanks().get(p.id) || 0;
    applyDetailAvatar(p);
    el.dBadges.innerHTML = equipChipsHtml(p);
    el.dPrice.innerHTML = fmt(p.score) + '<i>점</i>';
    el.dChg.className = 'd-chg flat';
    el.dChg.textContent = '이번 주 응원 ' + fmt(weekCountOf(p)) + ' · 인기 순위 ' + rank + '위';
    var c = myCheer(p.id);
    el.dHold.innerHTML = c
      ? ('내 응원 <b>' + fmt(c.pts) + ' P</b> · <b>' + c.n + '회</b><br>응원 취소 시 그대로 돌아와요')
      : '내 응원 <b>0 P</b><br>아직 응원하지 않은 동창';
    renderTitleGrid(p);
    renderAcquire(p);
    renderWeekBars(p);
    renderGradBox(p);
    renderDetailAlbum(p);
    updateCheerUI(p);
  }

  function renderTitleGrid(p) {
    if (!el.titleGrid) return;
    el.titleGrid.innerHTML = TITLES.map(function (t) {
      var cnt = titleCountOf(p.id, t.key);
      var gl = titleLeader(t.key);
      var mine = !state.titleVotes ? false : state.titleVotes[t.key] === p.id;
      var leaderTxt = (gl && gl.count > 0) ? ('전체 1위 ' + esc(displayShort(findProfile(gl.id))) + ' · ' + fmt(gl.count) + '표') : '아직 1위 없음';
      return '<button class="title-tile' + (mine ? ' voted' : '') + '" type="button" data-vote-title="' + t.key + '" aria-pressed="' + (mine ? 'true' : 'false') + '" aria-label="' + esc(t.name) + ' ' + (mine ? '투표 취소' : '1표 주기') + '">' +
        '<span class="tt-top"><span class="tt-emoji" aria-hidden="true">' + t.emoji + '</span><span class="tt-name">' + esc(t.name) + '</span></span>' +
        '<span class="tt-desc">' + esc(t.desc) + '</span>' +
        '<span class="tt-leader">' + leaderTxt + '</span>' +
        '<span class="tt-foot"><span class="tt-count">이 프로필 ' + fmt(cnt) + '표</span><span class="tt-vote">' + (mine ? '✓ 내 1표' : '1표 주기') + '</span></span>' +
      '</button>';
    }).join('');
  }

  function renderAcquire(p) {
    if (!el.acquireGrid) return;
    var cnt = 0;
    el.acquireGrid.innerHTML = TITLES.map(function (t) {
      var l = titleLeader(t.key);
      var on = !!(l && l.id === p.id && l.count > 0);
      if (on) cnt++;
      return '<div class="aq-tile' + (on ? ' on' : '') + '">' +
        '<span class="aq-emoji" aria-hidden="true">' + t.emoji + '</span>' +
        '<span class="aq-name">' + esc(t.name) + '</span>' +
        '<span class="aq-state">' + (on ? '획득 ✓' : '미획득') + '</span>' +
      '</div>';
    }).join('');
    el.acquireSub.textContent = cnt > 0 ? ('1위 타이틀 ' + cnt + '개 보유') : '아직 1위 타이틀 없음';
  }

  function renderWeekBars(p) {
    if (!el.weekBars) return;
    ensureWeekBars(p);
    var bars = p.weekBars;
    var max = 1;
    for (var k = 0; k < 7; k++) if (bars[k] > max) max = bars[k];
    var WDAY = ['일', '월', '화', '수', '목', '금', '토'];
    var now = new Date();
    var html = '';
    for (var i = 0; i < 7; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (6 - i));
      var h = Math.round(bars[i] / max * 100);
      html += '<div class="wb-col' + (i === 6 ? ' today' : '') + (bars[i] === 0 ? ' zero' : '') + '" aria-label="' + WDAY[d.getDay()] + '요일 ' + bars[i] + '응원">' +
        '<span class="wb-num">' + fmt(bars[i]) + '</span>' +
        '<div class="wb-track"><i style="height:' + Math.max(5, h) + '%"></i></div>' +
        '<span class="wb-day">' + WDAY[d.getDay()] + '</span>' +
      '</div>';
    }
    el.weekBars.innerHTML = html;
    el.weekSub.textContent = '이번 주 ' + fmt(weekCountOf(p)) + '응원 · 최근 7일';
  }

  /* ─────────── 응원 / 응원 취소 ─────────── */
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
      var p = findProfile(detail.id);
      if (!p) { stopCooldownTimer(); return; }
      updateCheerUI(p);
      if (cooldownRemain(detail.id) <= 0) stopCooldownTimer();
    }, 100);
  }

  function updateCheerUI(p) {
    if (!detail || !el.btnCheer10) return;
    var c = myCheer(p.id);
    var myN = c ? c.n : 0;
    var cd = cooldownRemain(p.id);
    var selfCap = p.user && myN >= OWN_CHEER_CAP;
    el.myCheerInfo.textContent = c ? ('내 응원 ' + fmt(c.pts) + ' P · ' + c.n + '회') : '내 응원 0 P';
    el.btnCheer10.disabled = cd > 0 || selfCap || state.points < 10;
    el.btnCheer100.disabled = cd > 0 || selfCap || state.points < 100;
    el.btnCheerCancel.disabled = cd > 0 || !c;
    if (cd > 0) {
      el.cheerMsg.className = 'trade-msg cool';
      el.cheerMsg.textContent = '연속 응원 쿨다운 · ' + (cd / 1000).toFixed(1) + '초 후 다시 응원할 수 있어요.';
      return;
    }
    var msg = '';
    if (selfCap) msg = '내 프로필은 공정한 랭킹을 위해 셀프 응원을 총 ' + OWN_CHEER_CAP + '회까지만 보낼 수 있어요. (' + myN + '/' + OWN_CHEER_CAP + '회)';
    else if (state.points < 10) msg = '응원 포인트가 부족해요. 출석 체크와 오늘의 미션으로 포인트를 받아 보세요.';
    else if (p.user) msg = '내 프로필 셀프 응원 ' + myN + ' / ' + OWN_CHEER_CAP + '회 · 셀프 응원은 랭킹 공정을 위해 제한돼요.';
    el.cheerMsg.className = 'trade-msg';
    el.cheerMsg.textContent = msg;
  }

  function cheerTo(pid, amount) {
    var p = findProfile(pid);
    if (!p) return;
    if (CHEER_STICKERS.indexOf(amount) === -1) return;
    if (cooldownRemain(pid) > 0) { if (detail && detail.id === pid) updateCheerUI(p); return; }
    var c = myCheer(pid);
    var myN = c ? c.n : 0;
    if (p.user && myN + 1 > OWN_CHEER_CAP) {
      showToast('내 프로필 셀프 응원은 총 ' + OWN_CHEER_CAP + '회까지예요', 'warn');
      if (detail && detail.id === pid) updateCheerUI(p);
      return;
    }
    if (state.points < amount) {
      showToast('응원 포인트가 부족해요 · ' + fmtP(amount - state.points) + ' 더 필요해요', 'warn');
      if (detail && detail.id === pid) updateCheerUI(p);
      return;
    }
    state.points -= amount;
    p.score += amount;
    ensureWeekBars(p);
    p.weekBars[6] += 1;
    state.myCheers[pid] = { pts: (c ? c.pts : 0) + amount, n: myN + 1, at: Date.now() };
    p.updatedAt = Date.now();
    var first = markMission('firstCheer');
    state.cooldowns[pid] = Date.now() + CHEER_COOLDOWN_MS;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    ensureCooldownTimer();
    showToast(fmtP(amount) + ' 응원 스티커! ' + displayShort(p) + ' 응원 점수 +' + fmt(amount) + (first ? ' · 오늘 첫 응원 미션 달성 (+1,000 P 받기)' : ''));
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { } }
  }

  function cancelCheer(pid) {
    var p = findProfile(pid);
    if (!p) return;
    var c = myCheer(pid);
    if (!c) return;
    if (cooldownRemain(pid) > 0) { if (detail && detail.id === pid) updateCheerUI(p); return; }
    state.points += c.pts;
    p.score = Math.max(0, p.score - c.pts);
    ensureWeekBars(p);
    p.weekBars[6] = Math.max(0, p.weekBars[6] - c.n);
    delete state.myCheers[pid];
    p.updatedAt = Date.now();
    state.cooldowns[pid] = Date.now() + CHEER_COOLDOWN_MS;
    lastUpdate = Date.now();
    saveState();
    renderAll();
    ensureCooldownTimer();
    showToast('응원 취소 · ' + fmtP(c.pts) + '가 내 응원 포인트로 돌아왔어요');
  }

  /* ─────────── 공유 / 신고 / 프로필 삭제 ─────────── */
  function shareUrlFor(p) {
    return location.href.split('#')[0].split('?')[0] + '?s=' + encodeURIComponent(p.id);
  }
  function qrUrlFor(p) {
    return SITE_BASE + '?s=' + encodeURIComponent(p.id);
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
  function shareProfile() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p) return;
    var nm = displayName(p);
    var url = shareUrlFor(p);
    if (!p.user && navigator.share) {
      navigator.share({
        title: nm + ' · STAR Stock 동창회 랭킹',
        text: nm + ' — 응원 점수 ' + fmt(p.score) + '점 | STAR Stock 동창회 랭킹',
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
      showToast(ok ? (p.user ? '내 프로필 링크를 복사했어요' : '프로필 링크를 복사했어요') : '링크를 복사하지 못했어요', ok ? '' : 'warn');
    });
  }

  function openReport() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p) return;
    reportTargetId = p.id;
    el.reportName.textContent = displayName(p);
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
    var p = reportTargetId ? findProfile(reportTargetId) : null;
    state.reports.push({
      at: Date.now(), id: reportTargetId, name: p ? displayName(p) : '',
      reason: sel.value, detail: el.reportDetail.value.trim()
    });
    if (state.reports.length > 200) state.reports = state.reports.slice(-200);
    saveState();
    closeModal('reportModal');
    showToast('신고가 접수되었어요. 검토 후 조치됩니다.');
  }

  function askDelist() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p || !p.user) return;
    var c = myCheer(p.id);
    askConfirm({
      title: '‘' + displayName(p) + '’ 프로필 삭제',
      desc: '프로필이 랭킹에서 즉시 삭제되고 복구할 수 없어요.' +
        (c ? ' 내가 보낸 응원 ' + fmtP(c.pts) + '는 내 응원 포인트로 돌아갑니다.' : '') +
        ' 이 프로필에 남긴 친구 한마디와 타이틀 투표도 함께 정리됩니다.',
      okText: '프로필 삭제',
      danger: true,
      onOk: function () { delistProfile(p.id); }
    });
  }
  function delistProfile(id) {
    var idx = -1;
    for (var i = 0; i < state.profiles.length; i++) if (state.profiles[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var p = state.profiles[idx];
    var c = myCheer(id);
    if (c) { state.points += c.pts; delete state.myCheers[id]; }
    if (state.comments && state.comments[id]) delete state.comments[id];
    if (state.cooldowns && state.cooldowns[id]) delete state.cooldowns[id];
    if (state.titleCounts && state.titleCounts[id]) delete state.titleCounts[id];
    TITLES.forEach(function (t) {
      if (state.titleVotes && state.titleVotes[t.key] === id) state.titleVotes[t.key] = null;
    });
    state.profiles.splice(idx, 1);
    lastUpdate = Date.now();
    saveState();
    closeModal('detailModal');
    renderAll();
    showToast(displayShort(p) + ' 프로필을 삭제했어요');
  }

  /* ─────────── 내 프로필 등록 ─────────── */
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
    ipoPhotoData = '';
    renderIpoPhotoPreview();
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
    var dup = state.profiles.some(function (p) { return norm(p.alias || p.name) === norm(alias); });
    if (dup) { err('같은 활동명의 프로필이 이미 있어요. 다른 활동명으로 등록해 주세요.', el.ipoAlias); return; }
    if (!el.ipoConsent.checked) { err('본인 직접 등록 동의에 체크해 주세요.'); return; }

    var now = Date.now();
    var id = 'u' + now.toString(36) + Math.random().toString(36).slice(2, 5);
    var p = {
      id: id, realName: realName, alias: alias, maskReal: maskReal, name: '',
      category: category, bio: bio || '한줄 소개 준비 중', photo: ipoPhotoData || '',
      user: true, score: NEW_PROFILE_SCORE,
      weekBars: [0, 0, 0, 0, 0, 0, 0], barsDate: todayKey(),
      joinedAt: now, isNew: true, groupId: null, prevRank: null, updatedAt: now
    };
    p.name = composeDisplayName(realName, alias, maskReal);
    var groupMsg = '';
    if (state.pendingGroupId) {
      var pg = findGroupById(state.pendingGroupId);
      if (pg) {
        p.groupId = pg.id;
        groupMsg = ' · ‘' + groupName(pg) + '’ 모임에 소속됐어요';
        activeGroupId = pg.id;
      }
      state.pendingGroupId = null;
    }
    state.profiles.push(p);
    if (!state.titleCounts) state.titleCounts = {};
    state.titleCounts[id] = zeroTitleRow();
    lastUpdate = now;
    saveState();
    closeModal('ipoModal');
    renderAll();
    showToast(alias + ' 프로필 등록 완료! 기본 응원 점수 1,000점' + groupMsg);
    setTimeout(function () { openDetail(id); }, 280);
  }

  /* ─────────── 활동명·한줄소개 수정 ─────────── */
  function updateEditPreview() {
    if (!el.editPreview) return;
    var p = editId ? findProfile(editId) : null;
    var real = p && p.realName ? p.realName : '';
    var alias = el.editAlias.value.trim();
    var mask = el.editMask.disabled ? false : !!el.editMask.checked;
    var shown = real ? (mask ? maskRealName(real) : real) : (mask ? '홍*동' : '홍길동');
    el.editPreview.innerHTML = '표시 예시 <b>' + esc(shown + ' (' + (alias || '활동명') + ')') + '</b>';
  }
  function openEdit() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p || !p.user) return;
    editId = p.id;
    el.editRealName.textContent = p.realName || '—';
    el.editAlias.value = p.alias || p.name;
    el.editBio.value = (p.bio && p.bio !== '한줄 소개 준비 중') ? p.bio : '';
    el.editMask.checked = !!p.maskReal;
    el.editMask.disabled = !p.realName;
    el.editAliasCount.textContent = String(el.editAlias.value.length);
    el.editBioCount.textContent = String(el.editBio.value.length);
    el.editError.hidden = true;
    updateEditPreview();
    openModal('editModal');
  }
  function submitEdit() {
    var p = editId ? findProfile(editId) : null;
    if (!p) return;
    var alias = el.editAlias.value.trim().replace(/\s+/g, ' ');
    var bio = el.editBio.value.trim().replace(/\s+/g, ' ');
    var maskReal = el.editMask.disabled ? !!p.maskReal : !!el.editMask.checked;
    function err(m, focusEl) {
      el.editError.textContent = m;
      el.editError.hidden = false;
      if (focusEl) { try { focusEl.focus(); } catch (e) { } }
    }
    if (alias.length < 2) { err('활동명을 2자 이상 입력해 주세요.', el.editAlias); return; }
    if (alias.length > 12) { err('활동명은 12자 이하로 입력해 주세요.', el.editAlias); return; }
    if (!/^[가-힣a-zA-Z0-9 ._·-]+$/.test(alias)) { err('활동명에는 한글·영문·숫자·공백만 사용할 수 있어요.', el.editAlias); return; }
    function norm(x) { return String(x).replace(/\s+/g, '').toLowerCase(); }
    var dup = state.profiles.some(function (o) { return o.id !== p.id && norm(o.alias || o.name) === norm(alias); });
    if (dup) { err('같은 활동명의 프로필이 이미 있어요. 다른 활동명으로 바꿔 주세요.', el.editAlias); return; }

    p.alias = alias;
    p.bio = bio || '한줄 소개 준비 중';
    p.maskReal = maskReal;
    p.name = composeDisplayName(p.realName, p.alias, p.maskReal);
    p.updatedAt = Date.now();
    lastUpdate = Date.now();
    saveState();
    closeModal('editModal');
    if (detail && detail.id === p.id) {
      el.dName.textContent = displayName(p);
      el.dBio.textContent = p.bio;
      el.dAvatar.setAttribute('style', avatarStyle(displayName(p)));
    }
    renderAll();
    showToast('활동명·한줄소개를 수정했어요');
  }

  /* ─────────── 공유 카드 (Canvas 1080×1350 PNG) ─────────── */
  var CARD_FONT = '"Noto Sans CJK KR","Noto Sans KR","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Segoe UI",sans-serif';

  function loadLogo() {
    if (logoPromise) return logoPromise;
    logoPromise = new Promise(function (resolve) {
      try {
        var img = new Image();
        img.onload = function () { resolve(img); };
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
  function cvAvatarSquare(ctx, nm, x, y, s, r) {
    var hue = hueOf(nm);
    var ag = ctx.createLinearGradient(x, y, x + s, y + s);
    ag.addColorStop(0, 'hsl(' + hue + ' 62% 48%)');
    ag.addColorStop(1, 'hsl(' + ((hue + 34) % 360) + ' 60% 36%)');
    cvRR(ctx, x, y, s, s, r); ctx.fillStyle = ag; ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 ' + Math.round(s * 0.48) + 'px ' + CARD_FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(firstChar(nm), x + s / 2, y + s / 2 + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  }

  function cvAvatarPhoto(ctx, img, x, y, s, r) {
    if (!img) return false;
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return false;
    var side = Math.min(iw, ih), sx = (iw - side) / 2, sy = (ih - side) / 2;
    ctx.save();
    cvRR(ctx, x, y, s, s, r); ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, sx, sy, side, side, x, y, s, s);
    ctx.restore();
    cvRR(ctx, x, y, s, s, r);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.stroke();
    return true;
  }
  function loadCardPhotoImg(url) {
    return new Promise(function (resolve) {
      if (!url) { resolve(null); return; }
      try {
        var img = new Image();
        img.onload = function () { resolve(img); };
        img.onerror = function () { resolve(null); };
        img.src = url;
      } catch (e) { resolve(null); }
    });
  }
  function loadCardPhotoMap(map) {
    var ids = Object.keys(map || {});
    return Promise.all(ids.map(function (id) { return loadCardPhotoImg(map[id]); })).then(function (imgs) {
      var out = {};
      ids.forEach(function (id, i) { if (imgs[i]) out[id] = imgs[i]; });
      return out;
    });
  }
  /* ── 프로필 공유 카드 (내 순위 + 획득 타이틀 + QR) ── */
  function drawProfileCard(cv, p, logo, photoImg) {
    var W = 1080, H = 1350;
    var ctx = cv.getContext('2d');
    var rank = getRanks().get(p.id) || 0;
    var nm = displayName(p);
    var achieved = TITLES.filter(function (t) { var l = titleLeader(t.key); return !!(l && l.id === p.id && l.count > 0); });

    // 배경
    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#111A2E'); bg.addColorStop(0.5, '#0B0E14'); bg.addColorStop(1, '#070A12');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var g1 = ctx.createRadialGradient(930, 40, 0, 930, 40, 640);
    g1.addColorStop(0, 'rgba(127,168,255,0.24)'); g1.addColorStop(1, 'rgba(127,168,255,0)');
    ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
    var g2 = ctx.createRadialGradient(120, 1340, 0, 120, 1340, 640);
    g2.addColorStop(0, 'rgba(16,185,129,0.20)'); g2.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1;
    for (var gx = 60; gx < W; gx += 60) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (var gy = 60; gy < H; gy += 60) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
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
    ctx.fillText('동창회 랭킹 · CLASS REUNION', 184, 146);
    cvPill(ctx, '무료 게임', W - 68 - 132, 82, { font: '700 22px ' + CARD_FONT, padX: 16, h: 46, bg: 'rgba(249,195,78,0.14)', stroke: 'rgba(249,195,78,0.4)', color: '#FFD873' });

    ctx.beginPath(); ctx.moveTo(68, 188); ctx.lineTo(W - 68, 188);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 2; ctx.stroke();

    // 아바타 + 프레임
    var ax = 68, ay = 232, as = 208;
    if (!(photoImg && cvAvatarPhoto(ctx, photoImg, ax, ay, as, 56))) cvAvatarSquare(ctx, nm, ax, ay, as, 56);
    var frame = equippedFrame(p);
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

    // 인기 순위
    var rx = ax + as + 44;
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('전체 인기 순위', rx, ay + 42);
    var rankTxt = '#' + rank;
    ctx.fillStyle = '#FFD873'; ctx.font = '800 104px ' + CARD_FONT;
    ctx.fillText(rankTxt, rx, ay + 150);
    var rankW = ctx.measureText(rankTxt).width;
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 40px ' + CARD_FONT;
    ctx.fillText('위', rx + rankW + 10, ay + 144);
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 24px ' + CARD_FONT;
    ctx.fillText('동창 ' + state.profiles.length + '명 중', rx, ay + 194);

    // 이름
    var namePx = cvFitPx(ctx, nm, W - 136, '800', 76, 40);
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 ' + namePx + 'px ' + CARD_FONT;
    ctx.textAlign = 'left';
    ctx.fillText(nm, 68, 560);

    // 칩
    var cx = 68, cy = 586;
    var chipFont = '700 24px ' + CARD_FONT;
    cx += cvPill(ctx, p.category, cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(127,168,255,0.14)', stroke: 'rgba(127,168,255,0.3)', color: '#A6BBDF' }) + 10;
    if (p.user) {
      cx += cvPill(ctx, '내 프로필', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(25,195,125,0.14)', stroke: 'rgba(25,195,125,0.34)', color: '#5FE0AC' }) + 10;
      var eb = equippedBadge(p);
      if (eb) {
        var bcol = eb.key === 'founder' ? '#FFD873' : eb.key === 'cheerking' ? '#FF8B95' : '#C9B2FF';
        var bbg = eb.key === 'founder' ? 'rgba(249,195,78,0.16)' : eb.key === 'cheerking' ? 'rgba(240,68,82,0.16)' : 'rgba(168,130,255,0.18)';
        cx += cvPill(ctx, eb.name, cx, cy, { font: chipFont, padX: 18, h: 46, bg: bbg, stroke: bcol, color: bcol }) + 10;
      }
      if (boostActive()) cx += cvPill(ctx, '상단 노출 24H', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(249,195,78,0.9)', color: '#241500' }) + 10;
    } else {
      cx += cvPill(ctx, '가상 동창', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(127,168,255,0.12)', stroke: 'rgba(127,168,255,0.24)', color: '#A6BBDF' }) + 10;
      if (p.isNew) cx += cvPill(ctx, '신규 합류', cx, cy, { font: chipFont, padX: 18, h: 46, bg: 'rgba(249,195,78,0.14)', stroke: 'rgba(249,195,78,0.3)', color: '#FFD873' }) + 10;
    }

    // 응원 점수 + 이번 주 응원
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('응원 점수', 68, 712);
    var scoreTxt = fmt(p.score);
    ctx.fillStyle = '#EDF1F8'; ctx.font = '800 116px ' + CARD_FONT;
    ctx.fillText(scoreTxt, 68, 822);
    var sw = ctx.measureText(scoreTxt).width;
    ctx.fillStyle = '#7E899C'; ctx.font = '800 44px ' + CARD_FONT;
    ctx.fillText('점', 68 + sw + 14, 820);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('이번 주 응원', W - 68, 712);
    var wkTxt = fmt(weekCountOf(p)) + '회';
    ctx.fillStyle = '#5FE0AC'; ctx.font = '800 76px ' + CARD_FONT;
    ctx.fillText(wkTxt, W - 68, 812);
    ctx.textAlign = 'left';

    // 획득 타이틀
    ctx.fillStyle = '#7E899C'; ctx.font = '700 26px ' + CARD_FONT;
    ctx.fillText('획득 타이틀 · 추억 타이틀 4종 1위', 68, 924);
    var tGap = 12, tW = Math.floor((W - 136 - tGap * 3) / 4), tY = 950, tH = 112;
    TITLES.forEach(function (t, i) {
      var tx = 68 + i * (tW + tGap);
      var on = achieved.some(function (a) { return a.key === t.key; });
      cvRR(ctx, tx, tY, tW, tH, 24);
      ctx.fillStyle = on ? 'rgba(249,195,78,0.16)' : 'rgba(255,255,255,0.035)'; ctx.fill();
      ctx.strokeStyle = on ? 'rgba(249,195,78,0.62)' : 'rgba(255,255,255,0.10)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 36px ' + CARD_FONT;
      ctx.fillStyle = on ? '#FFFFFF' : 'rgba(255,255,255,0.28)';
      ctx.fillText(t.emoji, tx + tW / 2, tY + 34);
      var tPx = cvFitPx(ctx, t.name, tW - 24, '800', 26, 16);
      ctx.font = '800 ' + tPx + 'px ' + CARD_FONT;
      ctx.fillStyle = on ? '#FFE7A8' : 'rgba(255,255,255,0.30)';
      ctx.fillText(t.name, tx + tW / 2, tY + 72);
      ctx.font = '700 20px ' + CARD_FONT;
      ctx.fillStyle = on ? '#FFD873' : 'rgba(255,255,255,0.24)';
      ctx.fillText(on ? '1위 획득' : '미획득', tx + tW / 2, tY + 96);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    });

    // 링크 필
    var linkW = 718;
    cvRR(ctx, 68, 1136, linkW, 66, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#B8C1D1';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var linkTxt = '86inho-arch.github.io/star-stock/?s=' + p.id;
    var linkPx = cvFitPx(ctx, linkTxt, linkW - 44, '600', 27, 15);
    ctx.font = '600 ' + linkPx + 'px ' + CARD_FONT;
    ctx.fillText(linkTxt, 68 + linkW / 2, 1136 + 34);

    // QR 코드 (우측 하단 · 실제 스캔 가능)
    var qrBox = 210, qrX = W - 68 - qrBox, qrY = 1116;
    if (window.StarQR) window.StarQR.draw(ctx, qrUrlFor(p), qrX, qrY, qrBox);
    cvRR(ctx, qrX + 1, qrY + 1, qrBox - 2, qrBox - 2, 14);
    ctx.strokeStyle = 'rgba(11,14,20,0.14)'; ctx.lineWidth = 2; ctx.stroke();

    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 20px ' + CARD_FONT;
    ctx.fillText('QR 스캔으로 내 프로필 바로 열기', 70, 1234);

    ctx.textAlign = 'center';
    var cx2 = 68 + linkW / 2;
    var ftTxt = 'STAR Stock · 동창회 랭킹 · 무료 응원 게임';
    var ftPx = cvFitPx(ctx, ftTxt, linkW, '700', 26, 18);
    ctx.fillStyle = '#FFD873'; ctx.font = '700 ' + ftPx + 'px ' + CARD_FONT;
    ctx.fillText(ftTxt, cx2, 1272);
    var flTxt = '현금 환전 불가 · 본인 직접 등록 · 초기 프로필은 가상 인물';
    var flPx = cvFitPx(ctx, flTxt, linkW, '600', 20, 13);
    ctx.fillStyle = '#8C97AA'; ctx.font = '600 ' + flPx + 'px ' + CARD_FONT;
    ctx.fillText(flTxt, cx2, 1304);
  }

  function buildProfileCard(p, noLogo) {
    return loadCardPhotoImg(p.photo || '').then(function (photoImg) {
      return (noLogo ? Promise.resolve(null) : loadLogo()).then(function (logo) {
        var cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 1350;
        drawProfileCard(cv, p, logo, photoImg);
        var dataUrl;
        try { dataUrl = cv.toDataURL('image/png'); }
        catch (e) { if (!noLogo) return buildProfileCard(p, true); throw e; }
        return new Promise(function (resolve) {
          cv.toBlob(function (blob) { resolve({ canvas: cv, dataUrl: dataUrl, blob: blob }); }, 'image/png');
        });
      });
    });
  }

  function openShareCard() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p) return;
    buildProfileCard(p, false).then(function (res) {
      cardDataUrl = res.dataUrl;
      cardBlob = res.blob;
      el.cardPreviewImg.src = cardDataUrl;
      openModal('cardModal');
    }).catch(function () {
      showToast('프로필 카드를 만들지 못했어요', 'warn');
    });
  }

  function downloadCard() {
    if (!cardDataUrl) return;
    var id = detail ? detail.id : 'profile';
    var a = document.createElement('a');
    a.href = cardDataUrl;
    a.download = 'star-stock-profile-' + id + '.png';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('프로필 공유 카드 PNG를 저장했어요');
  }

  function fallbackCardShare(p) {
    copyText(displayName(p) + ' — 응원 점수 ' + fmt(p.score) + '점 | STAR Stock 동창회 랭킹\n' + shareUrlFor(p)).then(function (ok) {
      if (ok) {
        var newly = markMission('cardShare');
        showToast(newly ? '프로필 카드 공유 완료! 오늘 미션 달성 · +1,500 P 받기' : '이 브라우저는 파일 공유 미지원 · 링크를 복사했어요');
      } else {
        showToast('공유하지 못했어요 · PNG 저장을 이용해 주세요', 'warn');
      }
    });
  }
  function shareCard() {
    if (!detail) return;
    var p = findProfile(detail.id);
    if (!p) return;
    var blob = cardBlob;
    try {
      if (blob && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], 'star-stock-profile.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({
            files: [file],
            title: displayName(p) + ' · STAR Stock 동창회 랭킹',
            text: displayName(p) + ' — 응원 점수 ' + fmt(p.score) + '점 | STAR Stock 동창회 랭킹'
          }).then(function () {
            var newly = markMission('cardShare');
            showToast(newly ? '프로필 카드를 공유했어요 · 오늘 미션 달성 (+1,500 P 받기)' : '프로필 카드를 공유했어요');
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallbackCardShare(p);
          });
          return;
        }
      }
    } catch (e) { /* fall through */ }
    fallbackCardShare(p);
  }

  /* ══════════════════════════════════════════════
     친구 한마디 (일촌평 댓글)
     ══════════════════════════════════════════════ */
  function seedComments() {
    var now = Date.now();
    var H = 3600 * 1000;
    var raw = {
      s01: [
        { a: '박지훈', t: '야 요즘 잘 나가는구나! 다음 모임 총무 당첨ㅋㅋ', h: 5 },
        { a: '김서연', t: '라이브 무대 진짜 멋졌어 · 우리 반 자랑거리 ㅎㅎ', h: 27 }
      ],
      s02: [
        { a: '이준', t: '드라마 주연 축하해!! 다음 모임 때 사인 받을게ㅋㅋ', h: 9 },
        { a: '최유리', t: '어릴 때부터 연기 잘하더니 결국 해냈네 · 축하해!', h: 40 }
      ],
      s03: [
        { a: '정민아', t: '오랜만에 영상 봤는데 웃겨서 한참 봤어 ㅋㅋㅋ', h: 14 }
      ],
      s04: [
        { a: '한예린', t: '스타일 진짜 좋다 · 우리 모임 패션왕 인정!', h: 20 }
      ],
      s05: [
        { a: '강현우', t: '자작곡 들어봤어 · 다음 모임에서 라이브 한 곡 해줘!', h: 31 }
      ],
      s06: [
        { a: '윤소라', t: '눈빛 연기 뭐야 · 다음 모임 총무 당첨ㅋㅋ', h: 18 }
      ],
      s07: [
        { a: '전지호', t: '새벽 방송 보다가 잠 깼어 ㅋㅋㅋ 다음엔 우리 모임 이름도 불러 줘', h: 7 }
      ],
      s10: [
        { a: '오동민', t: '요리 영상 보고 따라했는데 성공! 다음 모임엔 이거 들고 갈게', h: 23 }
      ],
      s13: [
        { a: '김서연', t: '그림 너무 좋다 · 우리 동창회 공식 일러스트레이터 합격!', h: 12 }
      ],
      s14: [
        { a: '신하은', t: '노래 진짜 잘 부른다 · 다음 모임 노래방 1등 예약', h: 16 }
      ]
    };
    var out = {};
    Object.keys(raw).forEach(function (sid) {
      out[sid] = raw[sid].map(function (c, i) {
        return { id: 'c_seed_' + sid + '_' + i, author: c.a, text: c.t, at: now - c.h * H, mine: false, reported: false };
      });
    });
    return out;
  }
  function normalizeComment(c) {
    if (!c || typeof c !== 'object') return null;
    var text = String(c.text == null ? '' : c.text).replace(/\s+/g, ' ').trim();
    if (!text) return null;
    if (Array.from(text).length > CMT_MAX) text = Array.from(text).slice(0, CMT_MAX).join('');
    var author = String(c.author == null ? '' : c.author).replace(/\s+/g, ' ').trim();
    if (!author) author = '일촌';
    if (Array.from(author).length > CMT_AUTHOR_MAX) author = Array.from(author).slice(0, CMT_AUTHOR_MAX).join('');
    return {
      id: typeof c.id === 'string' && c.id ? c.id : 'c' + hashStr(text + author + (c.at || '')).toString(36),
      author: author, text: text,
      at: typeof c.at === 'number' && isFinite(c.at) ? c.at : Date.now(),
      mine: !!c.mine, reported: !!c.reported
    };
  }
  function getComments(pid) {
    if (!state.comments || typeof state.comments !== 'object') state.comments = {};
    if (!Array.isArray(state.comments[pid])) state.comments[pid] = [];
    return state.comments[pid];
  }
  function filterNormalize(t) {
    return String(t || '').toLowerCase().replace(/[\s\-_.,~!@#$%^&*()+=|\\/:;"'<>{}\[\]?]/g, '');
  }
  function badWordIn(text) {
    var norm = filterNormalize(text);
    if (!norm) return null;
    var collapsed = norm.replace(/(.)\1+/g, '$1');
    for (var i = 0; i < BAD_WORDS.length; i++) {
      var w = BAD_WORDS[i];
      if (norm.indexOf(w) !== -1 || collapsed.indexOf(w) !== -1) return w;
    }
    return null;
  }
  function timeAgo(ts) {
    var diff = Date.now() - ts;
    if (!isFinite(diff) || diff < 0) diff = 0;
    var m = Math.floor(diff / 60000);
    if (m < 1) return '방금 전';
    if (m < 60) return m + '분 전';
    var h = Math.floor(m / 60);
    if (h < 24) return h + '시간 전';
    var d = Math.floor(h / 24);
    if (d < 7) return d + '일 전';
    var dt = new Date(ts);
    return (dt.getMonth() + 1) + '.' + dt.getDate() + ' ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes());
  }
  function defaultCmtAuthor() {
    if (state && typeof state.cmtAuthorName === 'string' && state.cmtAuthorName) return state.cmtAuthorName;
    var mine = (state && state.profiles) ? getUserProfile() : null;
    return (mine && (mine.alias || '').trim()) || '일촌';
  }

  function setCmtError(msg) {
    if (!el.cmtErr) return;
    if (!msg) { el.cmtErr.hidden = true; el.cmtErr.textContent = ''; return; }
    el.cmtErr.textContent = msg; el.cmtErr.hidden = false;
  }
  function renderComments(pid) {
    pid = pid || (detail ? detail.id : null);
    if (!pid || !el.cmtList) return;
    var list = getComments(pid).slice().sort(function (a, b) { return b.at - a.at; });
    el.cmtCount.textContent = '(' + list.length + ')';
    if (!list.length) {
      el.cmtList.innerHTML = '<div class="cmt-empty">아직 한마디가 없어요. 첫 번째 따뜻한 한마디를 남겨 주세요!</div>';
      return;
    }
    el.cmtList.innerHTML = list.map(function (c) {
      var hue = hueOf(c.author || '일촌');
      return '<div class="cmt' + (c.reported ? ' reported' : '') + '" data-cmt="' + esc(c.id) + '">' +
        '<span class="cmt-av" style="background:linear-gradient(135deg,hsl(' + hue + ' 62% 48%),hsl(' + ((hue + 34) % 360) + ' 60% 36%))" aria-hidden="true">' + esc(firstChar(c.author || '일촌')) + '</span>' +
        '<div class="cmt-b">' +
          '<div class="cmt-meta"><b>' + esc(c.author) + '</b><span title="' + esc(fmtDate(c.at) + ' ' + pad2(new Date(c.at).getHours()) + ':' + pad2(new Date(c.at).getMinutes())) + '">' + esc(timeAgo(c.at)) + '</span>' +
            (c.mine ? '<span class="cmt-mine-tag">내 한마디</span>' : '') +
            (c.reported ? '<span class="cmt-rep-tag">신고 접수됨</span>' : '') +
          '</div>' +
          '<div class="cmt-text">' + esc(c.text) + '</div>' +
          '<div class="cmt-acts">' +
            (c.reported ? '<button class="cmt-act" type="button" disabled>신고 완료</button>' : '<button class="cmt-act" type="button" data-cmt-report="' + esc(c.id) + '">신고</button>') +
            (c.mine ? '<button class="cmt-act del" type="button" data-cmt-del="' + esc(c.id) + '">삭제</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }
  function submitComment() {
    if (!detail) return;
    var p = findProfile(detail.id); if (!p) return;
    var text = (el.cmtInput.value || '').replace(/\s+/g, ' ').trim();
    var author = (el.cmtAuthor.value || '').replace(/\s+/g, ' ').trim() || defaultCmtAuthor();
    var len = Array.from(text).length;
    if (len < 1) { setCmtError('한마디를 1자 이상 입력해 주세요.'); try { el.cmtInput.focus(); } catch (e) { } return; }
    if (len > CMT_MAX) { setCmtError('한마디는 60자까지 남길 수 있어요.'); return; }
    if (Array.from(author).length > CMT_AUTHOR_MAX) { setCmtError('작성자 이름은 10자 이하로 입력해 주세요.'); return; }
    if (badWordIn(text) || badWordIn(author)) {
      setCmtError('사용할 수 없는 표현이 포함되어 있어요. 욕설·비방 대신 따뜻한 한마디 부탁해요. (금칙어 안내)');
      return;
    }
    var arr = getComments(p.id);
    arr.push({
      id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      author: author, text: text, at: Date.now(), mine: true, reported: false
    });
    if (arr.length > 60) state.comments[p.id] = arr.slice(-60);
    state.cmtAuthorName = author;
    saveState();
    el.cmtInput.value = '';
    el.cmtLen.textContent = '0';
    el.cmtAuthor.value = author;
    setCmtError('');
    renderComments(p.id);
    showToast('친구 한마디를 남겼어요');
  }
  function findComment(pid, cid) {
    var arr = getComments(pid);
    for (var i = 0; i < arr.length; i++) if (arr[i].id === cid) return arr[i];
    return null;
  }
  function askReportComment(pid, cid) {
    var c = findComment(pid, cid); if (!c) return;
    var p = findProfile(pid);
    var cut = Array.from(c.text).slice(0, 40).join('');
    askConfirm({
      title: '한마디 신고',
      desc: '“' + cut + (Array.from(c.text).length > 40 ? '…' : '') + '” 한마디를 신고할까요? 신고 내용은 이 기기에 기록되며 검토 후 조치됩니다.',
      okText: '신고 접수',
      danger: true,
      onOk: function () {
        c.reported = true;
        state.reports.push({ at: Date.now(), id: pid, name: p ? displayName(p) : '', reason: '친구 한마디 신고', detail: Array.from(c.text).slice(0, 60).join('') });
        if (state.reports.length > 200) state.reports = state.reports.slice(-200);
        saveState();
        renderComments(pid);
        showToast('한마디 신고가 접수되었어요. 검토 후 조치됩니다.');
      }
    });
  }
  function askDeleteComment(pid, cid) {
    var c = findComment(pid, cid); if (!c || !c.mine) return;
    askConfirm({
      title: '내 한마디 삭제',
      desc: '내가 남긴 한마디를 삭제할까요? 삭제한 한마디는 되돌릴 수 없어요.',
      okText: '삭제',
      danger: true,
      onOk: function () {
        state.comments[pid] = getComments(pid).filter(function (x) { return x.id !== cid; });
        if (!state.comments[pid].length) delete state.comments[pid];
        saveState();
        renderComments(pid);
        showToast('한마디를 삭제했어요');
      }
    });
  }

  /* ══════════════════════════════════════════════
     동창회 모임 만들기 / 입장
     ══════════════════════════════════════════════ */
  function setGroupError(which, msg) {
    var box = which === 'join' ? el.groupError2 : el.groupError;
    if (!box) return;
    if (!msg) { box.hidden = true; box.textContent = ''; return; }
    box.textContent = msg; box.hidden = false;
  }
  function syncGroupModeUi() {
    if (!el.groupModeTabs) return;
    el.groupModeTabs.querySelectorAll('.seg-btn').forEach(function (b) {
      var on = b.dataset.gmode === groupMode;
      b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on));
    });
    el.groupCreatePane.hidden = groupMode !== 'create';
    el.groupJoinPane.hidden = groupMode !== 'join';
    el.groupModalTitle.textContent = groupMode === 'join' ? '모임 입장' : '우리 모임 만들기';
  }
  function syncSchoolTypeTabs() {
    if (!el.schoolTypeTabs) return;
    el.schoolTypeTabs.querySelectorAll('.seg-btn').forEach(function (b) {
      var on = b.dataset.stype === newGroupType;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
    if (el.schoolTypeHint) el.schoolTypeHint.textContent = schoolMeta(newGroupType).hint;
  }
  function previewExampleTitle() {
    var meta = schoolMeta(newGroupType);
    return groupTitle({ schoolType: newGroupType, school: meta.exampleSchool, gradYear: meta.exampleYear });
  }
  function updateGroupPreview() {
    if (!el.groupPreview) return;
    var raw = (el.groupGradYear.value || '').replace(/[^0-9]/g, '').slice(0, 4);
    if (el.groupGradYear.value !== raw) el.groupGradYear.value = raw;
    var school = (el.groupSchool.value || '').trim();
    var yr = raw.length === 4 ? parseInt(raw, 10) : NaN;
    var meta = schoolMeta(newGroupType);
    var head = '<span class="gp-pre-label">모임 이름 미리보기</span>';
    if (school && isFinite(yr) && yr >= 1950 && yr <= 2027) {
      var g = { schoolType: newGroupType, school: school, gradYear: yr };
      el.groupPreview.innerHTML = head + '<b>' + esc(groupTitle(g)) + '</b>' +
        '<small>출생연도 ' + birthOf(g) + '년 · ' + esc(meta.label) + ' 졸업연도 − ' + meta.offset + ' 기준 (한국 학제)</small>';
    } else if (isFinite(yr) && (yr < 1950 || yr > 2027)) {
      el.groupPreview.innerHTML = head + '<b>졸업연도를 1950~2027 사이로 입력해 주세요</b><small>한국 학제 기준 자동 계산</small>';
    } else {
      el.groupPreview.innerHTML = head + '<b>학교명과 졸업연도를 입력하면 자동으로 계산돼요</b><small>예: ' + esc(previewExampleTitle()) + '</small>';
    }
  }
  function renderJoinList() {
    if (!el.groupJoinList) return;
    var mine = getUserProfile();
    var myGid = mine && mine.groupId ? mine.groupId : null;
    el.groupJoinList.innerHTML = state.groups.map(function (g) {
      var n = groupMembers(g.id).length;
      var on = myGid === g.id;
      return '<button class="gjoin-item" type="button" data-join-group="' + esc(g.id) + '"' + (on ? ' disabled' : '') + '>' +
        '<span class="gc-emblem" aria-hidden="true">' + esc(firstChar(g.school)) + '</span>' +
        '<span class="gjoin-txt"><b>' + esc(groupTitle(g)) + '</b><small>' + (on ? '내 모임 ✓ · 이미 입장 중' : ('모임 ' + n + '명 · 초대 코드 ' + esc(g.code))) + '</small></span>' +
        '<span class="gjoin-go">' + (on ? '입장 중' : '입장') + '</span>' +
      '</button>';
    }).join('');
  }
  function openGroupModal(mode) {
    groupMode = mode === 'join' ? 'join' : 'create';
    newGroupType = '고';
    if (el.groupSchool) el.groupSchool.value = '';
    if (el.groupGradYear) el.groupGradYear.value = '';
    if (el.groupCode) el.groupCode.value = '';
    setGroupError('create', ''); setGroupError('join', '');
    syncGroupModeUi();
    syncSchoolTypeTabs();
    updateGroupPreview();
    renderJoinList();
    openModal('groupModal');
  }
  function joinGroup(gid) {
    var g = findGroupById(gid);
    if (!g) return;
    var mine = getUserProfile();
    closeModal('groupModal');
    if (!mine) {
      state.pendingGroupId = gid;
      activeGroupId = gid;
      saveState();
      renderGroups();
      showToast('모임 입장 준비 완료 · ‘내 프로필 등록’을 하면 이 모임에 소속돼요');
      setTimeout(function () { openIpo(); }, 280);
      return;
    }
    mine.groupId = gid;
    state.pendingGroupId = null;
    activeGroupId = gid;
    saveState();
    renderAll();
    showToast(groupName(g) + ' 모임에 입장했어요 · 내 프로필이 소속됐어요');
  }
  function leaveGroup(gid) {
    var g = findGroupById(gid);
    if (!g) return;
    askConfirm({
      title: '모임 나가기',
      desc: '‘' + groupTitle(g) + '’ 모임에서 내 프로필 연결을 해제해요. 모임과 다른 친구들은 그대로 남아 있어요.',
      okText: '나가기',
      danger: true,
      onOk: function () {
        var mine = getUserProfile();
        if (mine && mine.groupId === gid) mine.groupId = null;
        saveState();
        renderAll();
        showToast('모임 연결을 해제했어요');
      }
    });
  }
  function submitGroupCreate() {
    var school = (el.groupSchool.value || '').trim().replace(/\s+/g, ' ');
    var yrRaw = (el.groupGradYear.value || '').replace(/[^0-9]/g, '');
    function err(m, f) { setGroupError('create', m); if (f) { try { f.focus(); } catch (e) { } } }
    if (school.length < 2) { err('학교명을 2자 이상 입력해 주세요.', el.groupSchool); return; }
    if (!/^[가-힣a-zA-Z0-9 ]+$/.test(school)) { err('학교명은 한글·영문·숫자로 입력해 주세요.', el.groupSchool); return; }
    if (Array.from(school).length > 12) { err('학교명은 12자 이하로 입력해 주세요.', el.groupSchool); return; }
    if (yrRaw.length !== 4) { err('졸업연도를 4자리로 입력해 주세요. 예: 2005', el.groupGradYear); return; }
    var yr = parseInt(yrRaw, 10);
    if (!(yr >= 1950 && yr <= 2027)) { err('졸업연도는 1950~2027 사이로 입력해 주세요.', el.groupGradYear); return; }
    function norm(x) { return String(x).replace(/\s+/g, '').toLowerCase(); }
    var dup = state.groups.some(function (g) { return g.gradYear === yr && norm(g.school) === norm(school); });
    if (dup) { err('같은 학교·졸업연도의 모임이 이미 있어요. ‘모임 입장’에서 입장해 주세요.', el.groupSchool); return; }
    var id = 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var code = genGroupCode();
    state.groups.push({ id: id, code: code, schoolType: newGroupType, school: school, gradYear: yr, createdAt: Date.now() });
    saveState();
    var g = findGroupById(id);
    closeModal('groupModal');
    showToast('모임을 만들었어요 · ' + groupTitle(g));
    joinGroup(id);
  }
  function submitGroupJoinByCode() {
    var code = (el.groupCode.value || '').trim().toUpperCase();
    if (code.length < 4) { setGroupError('join', '초대 코드를 4자 이상 입력해 주세요.'); try { el.groupCode.focus(); } catch (e) { } return; }
    var g = findGroupByCode(code);
    if (!g) { setGroupError('join', '그 초대 코드의 모임을 찾을 수 없어요. 코드를 다시 확인해 주세요.'); return; }
    joinGroup(g.id);
  }

  /* ══════════════════════════════════════════════
     단톡방 공유 카드 (모임 랭킹 카드 PNG 1080×1350 + QR)
     ══════════════════════════════════════════════ */
  function groupShareUrlFor(g) {
    return SITE_BASE + '?g=' + encodeURIComponent(g.id);
  }
  function groupShareText(g) {
    return groupTitle(g) + ' — 우리 모임 랭킹 | STAR Stock 동창회 응원 게임';
  }
  function drawGroupCard(cv, g, logo, dark, photoMap) {
    var W = 1080, H = 1350;
    var ctx = cv.getContext('2d');
    var P = dark ? {
      page: '#0B0E14', card: '#151C2A', card2: '#1E2739', line: '#2A374F', text: '#F3F5F9', text2: '#C2CBD9',
      muted: '#8B97AB', accent: '#FFD45C',
      mvpBg: 'rgba(255,212,92,0.16)', mvpInk: '#FFD45C',
      medal: ['#FFD45C', '#C7CFD9', '#E0A170'], medalInk: ['#241500', '#1A2230', '#2B1A0B'],
      stroke: 'rgba(255,255,255,0.14)', topStroke: 'rgba(255,212,92,0.45)',
      tileOnBg: 'rgba(255,212,92,0.14)', tileOnLine: 'rgba(255,212,92,0.55)', tileOffBg: 'rgba(255,255,255,0.04)', tileOffLine: 'rgba(255,255,255,0.10)'
    } : {
      page: '#F2F4F6', card: '#FFFFFF', card2: '#F2F4F6', line: '#E5E8EB', text: '#191F28', text2: '#4E5968',
      muted: '#8B95A1', accent: '#3182F6',
      mvpBg: 'rgba(242,169,59,0.18)', mvpInk: '#A45E00',
      medal: ['#F2B233', '#B9C3D0', '#D08A4A'], medalInk: ['#3A2600', '#1A2230', '#FFFFFF'],
      stroke: 'rgba(25,31,40,0.12)', topStroke: 'rgba(242,169,59,0.55)',
      tileOnBg: 'rgba(242,169,59,0.16)', tileOnLine: 'rgba(232,150,42,0.55)', tileOffBg: 'rgba(25,31,40,0.03)', tileOffLine: 'rgba(25,31,40,0.10)'
    };
    var board = groupBoard(g);
    var top3 = board.members.slice(0, 3);
    var memIds = board.members.map(function (p) { return p.id; });
    var ranks = getRanks();

    // 배경 + 메인 카드
    ctx.fillStyle = P.page; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.shadowColor = dark ? 'rgba(0,0,0,0.5)' : 'rgba(25,31,40,0.12)';
    ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    cvRR(ctx, 40, 40, W - 80, H - 80, 56); ctx.fillStyle = P.card; ctx.fill();
    ctx.restore();
    cvRR(ctx, 41, 41, W - 82, H - 82, 55); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();

    // 헤더: SS 로고 + 브랜드
    if (logo) {
      ctx.save(); cvRR(ctx, 92, 88, 88, 88, 26); ctx.clip(); ctx.drawImage(logo, 92, 88, 88, 88); ctx.restore();
    } else {
      cvRR(ctx, 92, 88, 88, 88, 26); ctx.fillStyle = '#101829'; ctx.fill();
      ctx.fillStyle = '#F9C34E'; ctx.font = '800 44px ' + CARD_FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('SS', 136, 134); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = '800 44px ' + CARD_FONT;
    ctx.fillStyle = P.text; ctx.fillText('STAR ', 204, 142);
    var wStar = ctx.measureText('STAR ').width;
    ctx.fillStyle = P.accent; ctx.fillText('Stock', 204 + wStar, 142);
    ctx.fillStyle = P.muted; ctx.font = '700 22px ' + CARD_FONT;
    ctx.fillText('동창회 랭킹 · CLASS REUNION', 204, 180);

    ctx.font = '700 22px ' + CARD_FONT;
    var gpTxt = '무료 게임';
    var gpW = ctx.measureText(gpTxt).width + 32;
    cvPill(ctx, gpTxt, W - 92 - gpW, 106, { font: '700 22px ' + CARD_FONT, padX: 16, h: 46, bg: dark ? 'rgba(255,212,92,0.12)' : 'rgba(49,130,246,0.10)', stroke: dark ? 'rgba(255,212,92,0.4)' : 'rgba(49,130,246,0.3)', color: P.accent });

    ctx.beginPath(); ctx.moveTo(92, 216); ctx.lineTo(W - 92, 216); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();

    // 모임 제목
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = P.accent; ctx.font = '800 26px ' + CARD_FONT;
    ctx.fillText('우리 모임 랭킹', 92, 270);
    var line1 = groupName(g);
    var l1Px = cvFitPx(ctx, line1, W - 184, '800', 66, 40);
    ctx.fillStyle = P.text; ctx.font = '800 ' + l1Px + 'px ' + CARD_FONT;
    ctx.fillText(line1, 92, 350);
    var line2 = '(' + birthLabel(g) + ')';
    var l2Px = cvFitPx(ctx, line2, W - 184, '800', 48, 32);
    ctx.fillStyle = P.accent; ctx.font = '800 ' + l2Px + 'px ' + CARD_FONT;
    ctx.fillText(line2, 92, 418);

    // 모임 인원 · 주간 MVP 필
    var cx = 92, cy = 450;
    cx += cvPill(ctx, '모임 ' + board.members.length + '명', cx, cy, { font: '700 24px ' + CARD_FONT, padX: 16, h: 44, bg: P.card2, stroke: P.line, color: P.text2 }) + 10;
    if (board.mvpId && board.mvpCount > 0) {
      var mv = findProfile(board.mvpId);
      var mvTxt = '주간 MVP ' + displayShort(mv) + ' · 이번 주 ' + fmt(board.mvpCount) + '응원';
      cvPill(ctx, mvTxt, cx, cy, { font: '800 24px ' + CARD_FONT, padX: 16, h: 44, bg: P.mvpBg, color: P.mvpInk });
    }

    // TOP 3
    for (var i = 0; i < 3; i++) {
      var y = 524 + i * 122;
      var p = top3[i];
      cvRR(ctx, 92, y, W - 184, 108, 28);
      ctx.fillStyle = P.card2; ctx.fill();
      if (i === 0) { ctx.strokeStyle = P.topStroke; ctx.lineWidth = 2; ctx.stroke(); }
      if (!p) {
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = P.muted; ctx.font = '700 28px ' + CARD_FONT;
        ctx.fillText((i + 1) + '위 · 아직 순위가 없어요', 130, y + 56);
        ctx.textBaseline = 'alphabetic';
        continue;
      }
      var nm = displayName(p);
      ctx.beginPath(); ctx.arc(156, y + 54, 30, 0, Math.PI * 2);
      ctx.fillStyle = P.medal[i]; ctx.fill();
      ctx.fillStyle = P.medalInk[i]; ctx.font = '800 32px ' + CARD_FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), 156, y + 56);
      if (!(photoMap && photoMap[p.id] && cvAvatarPhoto(ctx, photoMap[p.id], 200, y + 16, 76, 24))) cvAvatarSquare(ctx, nm, 200, y + 16, 76, 24);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      var nPx = cvFitPx(ctx, nm, 320, '800', 36, 22);
      ctx.fillStyle = P.text; ctx.font = '800 ' + nPx + 'px ' + CARD_FONT;
      ctx.fillText(nm, 300, y + 54);
      var nW = ctx.measureText(nm).width;
      if (board.mvpId === p.id && board.mvpCount > 0) {
        cvPill(ctx, 'MVP', 300 + nW + 12, y + 22, { font: '800 22px ' + CARD_FONT, padX: 12, h: 40, bg: P.mvpBg, color: P.mvpInk });
      }
      ctx.fillStyle = P.muted; ctx.font = '700 23px ' + CARD_FONT;
      ctx.fillText('모임 ' + (i + 1) + '위 · 이번 주 ' + fmt(weekCountOf(p)) + '응원', 300, y + 88);
      ctx.textAlign = 'right';
      ctx.fillStyle = P.text; ctx.font = '800 38px ' + CARD_FONT;
      ctx.fillText(fmt(p.score) + '점', W - 122, y + 54);
      ctx.fillStyle = P.accent; ctx.font = '800 24px ' + CARD_FONT;
      ctx.fillText('전체 ' + (ranks.get(p.id) || (i + 1)) + '위', W - 122, y + 88);
    }

    // 추억 타이틀 1위 밴드
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = P.accent; ctx.font = '800 26px ' + CARD_FONT;
    ctx.fillText('추억 타이틀 4종 1위', 92, 920);
    var tGap = 12, tW = Math.floor((W - 184 - tGap * 3) / 4), tY = 934, tH = 100;
    TITLES.forEach(function (t, i) {
      var tx = 92 + i * (tW + tGap);
      var l = titleLeader(t.key, memIds);
      var has = !!(l && l.count > 0);
      var lp = has ? findProfile(l.id) : null;
      cvRR(ctx, tx, tY, tW, tH, 22);
      ctx.fillStyle = has ? P.tileOnBg : P.tileOffBg; ctx.fill();
      ctx.strokeStyle = has ? P.tileOnLine : P.tileOffLine; ctx.lineWidth = 2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 30px ' + CARD_FONT;
      ctx.fillStyle = has ? P.text : P.muted;
      ctx.fillText(t.emoji + ' ' + t.name, tx + tW / 2, tY + 28);
      var lPx = cvFitPx(ctx, has ? displayShort(lp) : '아직 투표 전', tW - 20, '800', 24, 15);
      ctx.font = '800 ' + lPx + 'px ' + CARD_FONT;
      ctx.fillStyle = has ? P.text : P.muted;
      ctx.fillText(has ? displayShort(lp) : '아직 투표 전', tx + tW / 2, tY + 60);
      ctx.font = '700 20px ' + CARD_FONT;
      ctx.fillStyle = has ? P.accent : P.muted;
      ctx.fillText(has ? fmt(l.count) + '표' : '—', tx + tW / 2, tY + 84);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    });

    // 하단 정보 (좌측)
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = P.text2; ctx.font = '700 24px ' + CARD_FONT;
    ctx.fillText('초대 코드', 92, 1116);
    var codeW = ctx.measureText('초대 코드').width;
    ctx.fillStyle = P.text; ctx.font = '800 30px ' + CARD_FONT;
    ctx.fillText(g.code, 92 + codeW + 12, 1118);
    var urlTxt = '86inho-arch.github.io/star-stock/?g=' + g.id;
    var uPx = cvFitPx(ctx, urlTxt, 640, '600', 23, 14);
    ctx.fillStyle = P.muted; ctx.font = '600 ' + uPx + 'px ' + CARD_FONT;
    ctx.fillText(urlTxt, 92, 1162);
    ctx.fillStyle = P.text; ctx.font = '800 27px ' + CARD_FONT;
    ctx.fillText('무료 동창회 응원 게임', 92, 1214);
    ctx.fillStyle = P.muted; ctx.font = '600 22px ' + CARD_FONT;
    ctx.fillText('현금 환전 불가 · 본인 직접 등록 · 초기 프로필은 가상 인물', 92, 1250);
    ctx.fillStyle = P.accent; ctx.font = '800 23px ' + CARD_FONT;
    ctx.fillText('QR 스캔으로 우리 모임 바로 입장', 92, 1288);

    // QR 코드 (우측 하단 · 실제 스캔 가능)
    var qrBox = 196, qrX = W - 92 - qrBox, qrY = 1052;
    if (window.StarQR) window.StarQR.draw(ctx, groupShareUrlFor(g), qrX, qrY, qrBox);
    cvRR(ctx, qrX + 1, qrY + 1, qrBox - 2, qrBox - 2, 16);
    ctx.strokeStyle = P.stroke; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = P.muted; ctx.font = '700 20px ' + CARD_FONT;
    ctx.fillText('QR 스캔으로 입장', qrX + qrBox / 2, qrY + qrBox + 24);
  }

  function buildGroupCard(g, noLogo, dark) {
    var top3 = groupBoard(g).members.slice(0, 3);
    var urlMap = {};
    top3.forEach(function (p) { if (p && p.photo) urlMap[p.id] = p.photo; });
    return loadCardPhotoMap(urlMap).then(function (photoMap) {
      return (noLogo ? Promise.resolve(null) : loadLogo()).then(function (logo) {
        var cv = document.createElement('canvas');
        cv.width = 1080; cv.height = 1350;
        drawGroupCard(cv, g, logo, dark, photoMap);
        var dataUrl;
        try { dataUrl = cv.toDataURL('image/png'); }
        catch (e) { if (!noLogo) return buildGroupCard(g, true, dark); throw e; }
        return new Promise(function (resolve) {
          cv.toBlob(function (blob) { resolve({ canvas: cv, dataUrl: dataUrl, blob: blob }); }, 'image/png');
        });
      });
    });
  }
  function openGroupCard(gid) {
    var g = findGroupById(gid);
    if (!g) return;
    groupCardId = gid;
    var dark = currentTheme() === 'dark';
    buildGroupCard(g, false, dark).then(function (res) {
      groupCardDataUrl = res.dataUrl;
      groupCardBlob = res.blob;
      el.groupCardImg.src = groupCardDataUrl;
      openModal('groupCardModal');
    }).catch(function () {
      showToast('모임 랭킹 카드를 만들지 못했어요', 'warn');
    });
  }
  function downloadGroupCard() {
    if (!groupCardDataUrl) return;
    var a = document.createElement('a');
    a.href = groupCardDataUrl;
    a.download = 'star-stock-group-' + (groupCardId || 'group') + '.png';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('모임 랭킹 카드 PNG를 저장했어요');
  }
  function fallbackGroupCardShare(g) {
    copyText(groupShareText(g) + '\n' + groupShareUrlFor(g)).then(function (ok) {
      if (ok) {
        var newly = markMission('cardShare');
        showToast(newly ? '모임 링크를 복사했어요 · 오늘 미션 달성 (+1,500 P 받기)' : '모임 링크를 복사했어요 · 단톡방에 붙여 넣어 보세요');
      } else {
        showToast('이 브라우저는 파일 공유 미지원 · PNG 저장을 이용해 주세요', 'warn');
      }
    });
  }
  function shareGroupCard() {
    var g = groupCardId ? findGroupById(groupCardId) : null;
    if (!g) return;
    var blob = groupCardBlob;
    try {
      if (blob && navigator.canShare && typeof File === 'function') {
        var file = new File([blob], 'star-stock-group-' + g.id + '.png', { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: groupName(g) + ' · STAR Stock', text: groupShareText(g) }).then(function () {
            var newly = markMission('cardShare');
            showToast(newly ? '모임 랭킹 카드를 공유했어요 · 오늘 미션 달성 (+1,500 P 받기)' : '모임 랭킹 카드를 공유했어요');
          }).catch(function (err) {
            if (err && err.name === 'AbortError') return;
            fallbackGroupCardShare(g);
          });
          return;
        }
      }
    } catch (e) { /* fall through */ }
    fallbackGroupCardShare(g);
  }

  /* ─────────── 초기화 ─────────── */
  function askReset() {
    askConfirm({
      title: '데모 초기화',
      desc: '모든 응원·타이틀 투표·내 응원 내역·직접 등록한 프로필·상점 구매/장착 기록·신고 기록이 삭제되고, 100,000 P의 초기 상태로 돌아갑니다.',
      okText: '초기화',
      danger: true,
      onOk: resetAll
    });
  }
  function resetAll() {
    state = createInitialState();
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(LEGACY_KEY); } catch (e) { }
    saveState();
    lastUpdate = Date.now();
    rankFilter = 'all';
    activeTab = 'group';
    activeGroupId = null;
    if (el.filterChips) el.filterChips.querySelectorAll('.chip-btn').forEach(function (b) { var on = b.dataset.filter === 'all'; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    el.searchInput.value = ''; searchQuery = ''; el.searchClear.hidden = true;
    if (el.tabs) el.tabs.querySelectorAll('.tab').forEach(function (t) { var on = t.dataset.tab === 'group'; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); });
    closeAllModals();
    renderAll();
    showToast('초기화되었습니다. 100,000 P로 새로 시작해요');
  }

  /* ─────────── 시계 (상단 노출 카운트다운) ─────────── */
  function refreshBoostClocks() {
    var sh = getShop();
    var now = Date.now();
    if (sh.boostUntil > 0 && sh.boostUntil <= now) {
      sh.boostUntil = 0;
      saveState();
      renderAll();
      showToast('24h 상단 노출이 종료되었어요', 'warn');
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

  /* ─────────── 화면 렌더 ─────────── */
  function renderMain() {
    var isGroup = activeTab === 'group';
    var isAll = activeTab === 'all';
    var isMy = activeTab === 'mycheers';
    var isShop = activeTab === 'shop';
    el.searchBox.hidden = !isAll;
    el.filterChips.hidden = !isAll;
    el.listHead.hidden = !isAll;
    el.profileList.hidden = !isAll;
    el.emptyState.hidden = true;
    el.groupPanel.hidden = !isGroup;
    el.myCheersPanel.hidden = !isMy;
    el.shopPanel.hidden = !isShop;
    el.adSlot.hidden = !isAll;
    if (isAll) {
      renderBoostBanner();
      renderProfileList();
    } else {
      el.boostBanner.hidden = true;
      el.boostBanner.innerHTML = '';
    }
    if (isGroup) renderGroups();
    if (isMy) renderMyCheers();
    if (isShop) renderShop();
  }

  function renderAll() {
    renderHeader();
    renderDaily();
    renderMain();
    if (detail) updateDetailLive();
  }

  /* ─────────── 이벤트 바인딩 ─────────── */
  function cacheEls() {
    el.totalAssets = $('totalAssets');
    el.cashVal = $('cashVal');
    el.cheerBadge = $('cheerBadge');
    el.btnNotice = $('btnNotice');
    el.btnNotice2 = $('btnNotice2');
    el.btnIpo = $('btnIpo');
    el.btnReset = $('btnReset');
    el.searchInput = $('searchInput');
    el.searchClear = $('searchClear');
    el.searchBox = $('searchBox');
    el.tabs = $('tabs');
    el.boostBanner = $('boostBanner');
    el.listHead = $('listHead');
    el.listTitle = $('listTitle');
    el.listMeta = $('listMeta');
    el.profileList = $('profileList');
    el.emptyState = $('emptyState');
    el.adSlot = $('adSlot');
    el.toast = $('toast');

    el.dailyBar = $('dailyBar'); el.btnAttend = $('btnAttend'); el.dbIco = $('dbIco');
    el.dbAttendTitle = $('dbAttendTitle'); el.dbAttendSub = $('dbAttendSub');
    el.btnMissions = $('btnMissions'); el.dbMissionSub = $('dbMissionSub');
    el.dailyModal = $('dailyModal'); el.dailyStreakTxt = $('dailyStreakTxt');
    el.streakTrack = $('streakTrack'); el.dailyAttendBtn = $('dailyAttendBtn');
    el.dailyAttendNote = $('dailyAttendNote'); el.missionList = $('missionList');

    el.myCheersPanel = $('myCheersPanel');

    el.shopPanel = $('shopPanel');
    el.shopBalance = $('shopBalance');
    el.shopPreview = $('shopPreview');
    el.shopFrames = $('shopFrames');
    el.shopBadges = $('shopBadges');
    el.shopBoosts = $('shopBoosts');

    el.dAvatar = $('dAvatar'); el.dName = $('dName'); el.dCat = $('dCat'); el.dBadges = $('dBadges');
    el.dBio = $('dBio'); el.dMeta = $('dMeta');
    el.dPrice = $('dPrice'); el.dChg = $('dChg'); el.dHold = $('dHold');
    el.titleGrid = $('titleGrid'); el.acquireGrid = $('acquireGrid'); el.acquireSub = $('acquireSub');
    el.weekBars = $('weekBars'); el.weekSub = $('weekSub');
    el.myCheerInfo = $('myCheerInfo');
    el.btnCheer10 = $('btnCheer10'); el.btnCheer100 = $('btnCheer100'); el.btnCheerCancel = $('btnCheerCancel');
    el.cheerMsg = $('cheerMsg');
    el.btnCard = $('btnCard'); el.btnShare = $('btnShare'); el.btnReport = $('btnReport'); el.btnDelist = $('btnDelist');
    el.btnEditProfile = $('btnEditProfile');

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

    el.btnTheme = $('btnTheme'); el.themeIco = $('themeIco');
    el.filterChips = $('filterChips');
    el.groupPanel = $('groupPanel'); el.groupList = $('groupList'); el.groupPick = $('groupPick');
    el.groupCount = $('groupCount'); el.btnGroupCreate = $('btnGroupCreate'); el.btnGroupJoin = $('btnGroupJoin');
    el.groupModal = $('groupModal'); el.groupModalTitle = $('groupModalTitle');
    el.groupModeTabs = $('groupModeTabs'); el.groupCreatePane = $('groupCreatePane'); el.groupJoinPane = $('groupJoinPane');
    el.schoolTypeTabs = $('schoolTypeTabs'); el.schoolTypeHint = $('schoolTypeHint');
    el.groupSchool = $('groupSchool'); el.groupGradYear = $('groupGradYear'); el.groupPreview = $('groupPreview');
    el.groupError = $('groupError'); el.groupCreateSubmit = $('groupCreateSubmit');
    el.groupJoinList = $('groupJoinList'); el.groupCode = $('groupCode'); el.groupError2 = $('groupError2'); el.groupJoinSubmit = $('groupJoinSubmit');
    el.groupCardModal = $('groupCardModal'); el.groupCardImg = $('groupCardImg');
    el.groupCardDownloadBtn = $('groupCardDownloadBtn'); el.groupCardShareBtn = $('groupCardShareBtn');
    el.cmts = $('cmts'); el.cmtCount = $('cmtCount'); el.cmtList = $('cmtList');
    el.cmtAuthor = $('cmtAuthor'); el.cmtInput = $('cmtInput'); el.cmtSubmit = $('cmtSubmit');
    el.cmtErr = $('cmtErr'); el.cmtLen = $('cmtLen');

    // v4.2 졸업앨범 · 졸업사진 코너 · 사진 모달 · 프로필 사진
    el.albumModal = $('albumModal'); el.albumModalTitle = $('albumModalTitle'); el.albumModalDesc = $('albumModalDesc');
    el.albumGroupLabel = $('albumGroupLabel'); el.albumFileInput = $('albumFileInput'); el.albumPickBtn = $('albumPickBtn');
    el.albumPicker = $('albumPicker'); el.albumPickerHint = $('albumPickerHint'); el.albumEditor = $('albumEditor');
    el.albumCanvas = $('albumCanvas'); el.albumBoxes = $('albumBoxes'); el.albumAutoBtn = $('albumAutoBtn');
    el.albumFullBlurBtn = $('albumFullBlurBtn'); el.albumDetectNote = $('albumDetectNote'); el.albumBoxCount = $('albumBoxCount');
    el.albumTitle = $('albumTitle'); el.albumYear = $('albumYear');
    el.albumChkBlur = $('albumChkBlur'); el.albumChkAgree = $('albumChkAgree'); el.albumChkLink = $('albumChkLink');
    el.albumLinkRow = $('albumLinkRow'); el.albumLinkNote = $('albumLinkNote');
    el.albumError = $('albumError'); el.albumSaveBtn = $('albumSaveBtn');
    el.photoModal = $('photoModal'); el.photoTitle = $('photoTitle'); el.photoImg = $('photoImg');
    el.photoMeta = $('photoMeta'); el.photoActions = $('photoActions'); el.photoComments = $('photoComments');
    el.gradBox = $('gradBox'); el.gradBody = $('gradBody'); el.gradSub = $('gradSub');
    el.dAlbum = $('dAlbum'); el.dAlbumThumbs = $('dAlbumThumbs');
    el.ipoPhotoPrev = $('ipoPhotoPrev'); el.ipoPhotoPick = $('ipoPhotoPick'); el.ipoPhotoClear = $('ipoPhotoClear');
    el.profilePhotoInput = $('profilePhotoInput');
  }

  function setTab(tab) {
    var b = el.tabs.querySelector('.tab[data-tab="' + tab + '"]');
    if (!b) return;
    activeTab = tab;
    Array.prototype.forEach.call(el.tabs.querySelectorAll('.tab'), function (t) {
      var on = t === b;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', String(on));
    });
    renderMain();
  }

  function bindEvents() {
    // 헤더 / 푸터
    el.btnNotice.addEventListener('click', function () { openModal('noticeModal'); });
    el.btnNotice2.addEventListener('click', function () { openModal('noticeModal'); });
    el.btnIpo.addEventListener('click', openIpo);
    el.btnReset.addEventListener('click', askReset);
    el.btnTheme.addEventListener('click', toggleTheme);

    // 전체 랭킹 필터 칩 (전체 · 신규 합류 · 내 프로필)
    el.filterChips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip-btn');
      if (!b) return;
      rankFilter = b.dataset.filter || 'all';
      Array.prototype.forEach.call(el.filterChips.querySelectorAll('.chip-btn'), function (t) {
        var on = t === b;
        t.classList.toggle('active', on);
        t.setAttribute('aria-pressed', String(on));
      });
      renderProfileList();
    });

    // 모임 만들기 / 입장 버튼
    el.btnGroupCreate.addEventListener('click', function () { openGroupModal('create'); });
    el.btnGroupJoin.addEventListener('click', function () { openGroupModal('join'); });

    // 모임 선택 칩
    el.groupPick.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pick-group]');
      if (!b) return;
      activeGroupId = b.dataset.pickGroup;
      saveState();
      renderGroups();
    });

    // 동창회 모임 보드
    el.groupPanel.addEventListener('click', function (e) {
      var cardBtn = e.target.closest('[data-group-card]');
      if (cardBtn) { openGroupCard(cardBtn.dataset.groupCard); return; }
      var joinBtn = e.target.closest('[data-group-join]');
      if (joinBtn) { joinGroup(joinBtn.dataset.groupJoin); return; }
      var leaveBtn = e.target.closest('[data-group-leave]');
      if (leaveBtn) { leaveGroup(leaveBtn.dataset.groupLeave); return; }
      var openBtn = e.target.closest('[data-open]');
      if (openBtn && openBtn.dataset.open) { openDetail(openBtn.dataset.open); return; }
      var gr = e.target.closest('.grow');
      if (gr && gr.dataset.id) openDetail(gr.dataset.id);
    });
    el.groupPanel.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target.closest('.grow, .th-tile[data-open]');
      if (!t) return;
      var id = t.dataset.id || t.dataset.open;
      if (id) { e.preventDefault(); openDetail(id); }
    });

    // 모임 만들기 / 입장 모달
    el.groupModeTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      groupMode = b.dataset.gmode === 'join' ? 'join' : 'create';
      setGroupError('create', ''); setGroupError('join', '');
      syncGroupModeUi();
      if (groupMode === 'join') renderJoinList();
    });
    el.schoolTypeTabs.addEventListener('click', function (e) {
      var b = e.target.closest('.seg-btn');
      if (!b) return;
      newGroupType = b.dataset.stype || '고';
      syncSchoolTypeTabs();
      updateGroupPreview();
      setGroupError('create', '');
    });
    el.groupSchool.addEventListener('input', function () { setGroupError('create', ''); updateGroupPreview(); });
    el.groupGradYear.addEventListener('input', function () { setGroupError('create', ''); updateGroupPreview(); });
    el.groupCreateSubmit.addEventListener('click', submitGroupCreate);
    el.groupJoinList.addEventListener('click', function (e) {
      var b = e.target.closest('[data-join-group]');
      if (b) joinGroup(b.dataset.joinGroup);
    });
    el.groupCode.addEventListener('input', function () { setGroupError('join', ''); });
    el.groupJoinSubmit.addEventListener('click', submitGroupJoinByCode);
    el.groupCode.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitGroupJoinByCode(); } });
    el.groupCardDownloadBtn.addEventListener('click', downloadGroupCard);
    el.groupCardShareBtn.addEventListener('click', shareGroupCard);

    // 내 응원 탭
    el.myCheersPanel.addEventListener('click', function (e) {
      var cancel = e.target.closest('[data-cheer-cancel]');
      if (cancel) { cancelCheer(cancel.dataset.cheerCancel); return; }
      var open = e.target.closest('[data-open]');
      if (open && open.dataset.open) { openDetail(open.dataset.open); return; }
      var item = e.target.closest('.mc-item');
      if (item && item.dataset.id) openDetail(item.dataset.id);
    });
    el.myCheersPanel.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var item = e.target.closest('.mc-item');
      if (item && item.dataset.id) { e.preventDefault(); openDetail(item.dataset.id); }
    });

    // 친구 한마디 (일촌평)
    el.cmtSubmit.addEventListener('click', submitComment);
    el.cmtInput.addEventListener('input', function () {
      var n = Array.from((el.cmtInput.value || '').replace(/\s+/g, ' ').trim()).length;
      el.cmtLen.textContent = String(n);
      if (!el.cmtErr.hidden) setCmtError('');
    });
    el.cmtInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitComment(); } });
    el.cmtAuthor.addEventListener('input', function () { if (!el.cmtErr.hidden) setCmtError(''); });
    el.cmtList.addEventListener('click', function (e) {
      if (!detail) return;
      var rep = e.target.closest('[data-cmt-report]');
      if (rep) { askReportComment(detail.id, rep.dataset.cmtReport); return; }
      var del = e.target.closest('[data-cmt-del]');
      if (del) { askDeleteComment(detail.id, del.dataset.cmtDel); return; }
    });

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
      setTab(b.dataset.tab);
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

    // 상단 노출 배너
    el.boostBanner.addEventListener('click', function (e) {
      var b = e.target.closest('[data-boost-id]');
      if (b) openDetail(b.dataset.boostId);
    });

    // 검색
    el.searchInput.addEventListener('input', function () {
      searchQuery = el.searchInput.value;
      el.searchClear.hidden = !searchQuery;
      renderProfileList();
    });
    el.searchClear.addEventListener('click', function () {
      el.searchInput.value = '';
      searchQuery = '';
      el.searchClear.hidden = true;
      renderProfileList();
      try { el.searchInput.focus(); } catch (e) { }
    });

    // 전체 랭킹 목록 → 상세
    el.profileList.addEventListener('click', function (e) {
      var row = e.target.closest('.row');
      if (row) openDetail(row.dataset.id);
    });
    el.profileList.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        var row = e.target.closest('.row');
        if (row) { e.preventDefault(); openDetail(row.dataset.id); }
      }
    });

    // 빈 상태 버튼
    el.emptyState.addEventListener('click', function (e) {
      var b = e.target.closest('[data-action]');
      if (!b) return;
      var a = b.dataset.action;
      if (a === 'clear-search') {
        el.searchInput.value = ''; searchQuery = ''; el.searchClear.hidden = true; renderProfileList();
      } else if (a === 'ipo') {
        openIpo();
      } else if (a === 'goto') {
        var tb = el.tabs.querySelector('.tab[data-tab="' + b.dataset.tab + '"]');
        if (tb) tb.click();
      }
    });

    // 상세: 추억 타이틀 투표
    el.titleGrid.addEventListener('click', function (e) {
      if (!detail) return;
      var b = e.target.closest('[data-vote-title]');
      if (!b) return;
      voteTitle(b.dataset.voteTitle, detail.id);
    });

    // 상세: 응원 스티커 · 응원 취소
    el.btnCheer10.addEventListener('click', function () { if (detail) cheerTo(detail.id, 10); });
    el.btnCheer100.addEventListener('click', function () { if (detail) cheerTo(detail.id, 100); });
    el.btnCheerCancel.addEventListener('click', function () { if (detail) cancelCheer(detail.id); });

    el.btnCard.addEventListener('click', openShareCard);
    el.btnShare.addEventListener('click', shareProfile);
    el.btnReport.addEventListener('click', openReport);
    el.btnDelist.addEventListener('click', askDelist);
    el.btnEditProfile.addEventListener('click', openEdit);

    // 프로필 카드 모달
    el.cardDownloadBtn.addEventListener('click', downloadCard);
    el.cardShareBtn.addEventListener('click', shareCard);

    // 프로필 등록 폼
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

    // v4.2 졸업앨범 에디터
    bindAlbumEditorEvents();

    // v4.2 전역 위임: 사진 좋아요 · 사진 열기 · 사진 댓글 · 앨범/졸업사진/프로필 사진 버튼
    document.addEventListener('click', function (e) {
      var likeBtn = e.target.closest('[data-photo-like]');
      if (likeBtn) { togglePhotoLike(likeBtn.getAttribute('data-photo-like')); return; }
      var openBtn = e.target.closest('[data-photo-open]');
      if (openBtn) { openPhotoModal(openBtn.getAttribute('data-photo-open')); return; }
      var sendBtn = e.target.closest('[data-pcmt-send]');
      if (sendBtn) { submitPhotoComment(sendBtn.closest('.pcmt-box')); return; }
      var repC = e.target.closest('[data-pcmt-report]');
      if (repC) { askReportPhotoComment(repC.getAttribute('data-pcmt-photo'), repC.getAttribute('data-pcmt-report')); return; }
      var delC = e.target.closest('[data-pcmt-del]');
      if (delC) { askDeletePhotoComment(delC.getAttribute('data-pcmt-photo'), delC.getAttribute('data-pcmt-del')); return; }
      var upBtn = e.target.closest('[data-album-upload]');
      if (upBtn) { openAlbumEditor({ type: 'album', groupId: upBtn.getAttribute('data-album-upload') }); return; }
      var gradBtn = e.target.closest('[data-grad-upload]');
      if (gradBtn) { openAlbumEditor({ type: 'grad', profileId: gradBtn.getAttribute('data-grad-upload') }); return; }
      var delA = e.target.closest('[data-album-del]');
      if (delA) { askDeleteAlbumPhoto(delA.getAttribute('data-album-gid'), delA.getAttribute('data-album-del')); return; }
      var repA = e.target.closest('[data-album-report]');
      if (repA) { askReportAlbumPhoto(repA.getAttribute('data-album-gid'), repA.getAttribute('data-album-report')); return; }
      var profPick = e.target.closest('[data-profc-photo-pick]');
      if (profPick) { pickProfilePhoto('detail'); return; }
      var profDel = e.target.closest('[data-profc-photo-del]');
      if (profDel) { deleteProfilePhoto(); return; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var inp = e.target.closest ? e.target.closest('.pcmt-input') : null;
      if (!inp) return;
      e.preventDefault();
      submitPhotoComment(inp.closest('.pcmt-box'));
    });
    if (el.ipoPhotoPick) el.ipoPhotoPick.addEventListener('click', function () { pickProfilePhoto('ipo'); });
    if (el.ipoPhotoClear) el.ipoPhotoClear.addEventListener('click', function () { ipoPhotoData = ''; renderIpoPhotoPreview(); });
    if (el.profilePhotoInput) el.profilePhotoInput.addEventListener('change', function () {
      var f = el.profilePhotoInput.files && el.profilePhotoInput.files[0];
      if (f) handleProfilePhotoFile(f);
      el.profilePhotoInput.value = '';
    });
  }

  /* ─────────── 딥링크 (?s=프로필 · ?g=모임) ─────────── */
  function focusGroupCard(gid) {
    if (!el.groupList) return;
    var card = el.groupList.querySelector('.group-card[data-group="' + gid + '"]');
    var g = findGroupById(gid);
    if (!card) return;
    try { card.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { try { card.scrollIntoView(); } catch (e2) { } }
    card.classList.add('flash');
    setTimeout(function () { card.classList.remove('flash'); }, 1600);
    if (g) showToast('초대받은 모임을 열었어요 · ' + groupName(g));
  }
  function handleDeepLink() {
    var params = null;
    try { params = new URLSearchParams(location.search); } catch (e) { }
    if (!params) return;
    var sid = params.get('s');
    var gparam = params.get('g');
    if (sid && findProfile(sid)) {
      setTimeout(function () { openDetail(sid); }, 150);
      return;
    }
    if (gparam) {
      var g = findGroupById(gparam) || findGroupByCode(gparam);
      if (g) {
        activeGroupId = g.id;
        saveState();
        setTab('group');
        setTimeout(function () { focusGroupCard(g.id); }, 140);
      } else {
        setTimeout(function () { showToast('초대한 모임을 찾을 수 없어요 · 초대 코드를 확인해 주세요', 'warn'); }, 300);
      }
    }
  }

  /* ─────────── 시작 ─────────── */
  function init() {
    state = loadState();
    saveState();
    cacheEls();
    var th = 'light';
    try { th = localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { }
    applyTheme(th, false);
    bindEvents();
    lastUpdate = Date.now();
    renderAll();
    startClock();
    handleDeepLink();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

"use strict";
// ============================================================
// ★ 여기만 바꾸면 설정이 바뀌어요
// ============================================================
const FRESH_DAYS = 7;                 // 이 기간 안에 올라온 메뉴에 '새로 올라옴'을 붙여요
const RECENT_DAYS = 30;               // '최근 30일 출시' 보기 기간
const LAST_KEY = "cafe-last-brand";   // 마지막으로 본 카페 기억용 (저장이 막혀도 괜찮아요)
const PAGE_SIZE = 12;                 // 카페 목록은 12개씩 보여주고 '더 보기'로 늘려요
const POLL_MS = 2000;                // 갱신 중일 때 진행 상태를 확인하는 간격(2초)
const POLL_MAX_MS = 4 * 60 * 1000;    // 이 시간 넘게 안 끝나면 기다리기를 멈춰요 (서버 제한은 3분)
const POLL_FAIL_MAX = 3;              // 연속으로 이만큼 연결이 실패하면 서버가 꺼진 것으로 봐요

// 찜·알림·방문 기록 (모두 이 기기의 브라우저에만 저장돼요. 서버로 보내지 않아요)
const FAV_KEY = "cafe-favs-v1";             // ["브랜드id|메뉴key", ...]
const NAMES_KEY = "cafe-fav-names-v1";      // 찜한 메뉴 이름 기억용 (목록에서 사라져도 이름을 보여 주려고)
const FOLLOW_KEY = "cafe-follow-v1";        // 관심 카페 id 목록
const VISIT_KEY = "cafe-last-visit-v1";     // 마지막 방문 시각(ISO)
const PREV_KEY = "cafe-prev-visit-v1";      // (세션) 이번 방문 전의 방문 시각 — 새로고침해도 같은 기준
const ACK_KEY = "cafe-ack-v1";              // (세션) '확인했어요'를 눌렀는가
const DAYS_KEY = "cafe-visit-days-v1";      // 방문한 날짜 목록 (한국 날짜 기준)
const DAYS_KEEP = 60;                       // 방문 날짜는 최근 60일까지만 보관
const MINI_MAX = 6;                         // 알림 카드에 보여줄 대표 메뉴 수
const NOTES_KEY = "cafe-price-notes-v1";   // 내 가격 메모 { "브랜드id|메뉴key": { a: 금액, d: "YYYY-MM-DD" } }
const NOTE_MAX = 1000000;                  // 메모로 받는 가격의 위쪽 한도(원)
const NOTE_OLD_DAYS = 60;                  // 이 기간보다 오래된 메모는 'N일 전 메모'로 보여요
const REF_OLD_DAYS = 90;                   // 이 기간보다 오래된 참고 가격 기사에는 '오래된 자료' 안내를 붙여요
const FAVS_ID = "__favs";
const NUTRI = [                             // [데이터 이름, 화면 라벨, 단위]
  ["kcal", "칼로리", "kcal"], ["sugar_g", "당류", "g"], ["caffeine_mg", "카페인", "mg"],
  ["protein_g", "단백질", "g"], ["fat_g", "지방", "g"], ["sodium_mg", "나트륨", "mg"],
  ["carbs_g", "탄수화물", "g"], ["volume_ml", "용량", "ml"],
];

const SERVER_OFF_MSG = "서버가 꺼져 있어요. local-web\\start.bat 을 더블클릭해 주세요.";

const $ = (id) => document.getElementById(id);
const MODE_TAG = {
  official:    ["공식 신메뉴 표시", "official"],
  estimated:   ["신메뉴 추정", "est"],
  unsupported: ["자동 확인 불가", "none"],
};

// 화면이 기억하는 값들
const S = {
  data: null,            // /api/menus 결과 (없으면 null)
  current: null,         // 선택된 카페 id
  recentOnly: false,     // '최근 출시만' 보기
  limit: PAGE_SIZE,      // 지금 보여주는 카드 개수
  menusState: "loading", // loading | ok | down | nodata | error
  menusMsg: "",          // 메뉴를 못 불러왔을 때 서버가 준 설명
  serverDown: false,
  generatedAt: null,     // /api/status 의 generatedAt
  lastRun: null,         // /api/status 의 lastRun
  resultFresh: false,    // 이 화면에서 방금 갱신한 결과인가?
  running: false,        // 갱신 진행 중인가? (중복 클릭 방지)
  cooldownEnd: 0,        // 쿨다운이 끝나는 시각(ms)
  msg: null,             // 일시적 안내 { tone, text, help }
  ready: false,          // 쿨다운이 막 끝났는가? ("이제 다시 갱신할 수 있어요" 덧붙이기)
  view: "brand",         // brand(카페 보기) | favs(찜 보기)
  favs: [],              // 찜한 메뉴 ["브랜드id|key", ...]
  favNames: {},          // { "브랜드id|key": 이름 }
  follows: [],           // 관심 카페 id 목록
  prevVisit: null,       // 이번 방문 전의 방문 시각(ISO). 첫 방문이면 null
  acked: false,          // 알림 카드를 '확인했어요'로 접었는가(세션 동안)
  opener: null,          // 상세 창을 열기 전에 포커스가 있던 곳
  notes: {},             // 내 가격 메모 { "브랜드id|key": { a, d } }
};

// ---------- 작은 도구들 ----------
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;   // textContent라서 외부 글이 코드로 실행되지 않아요
  return e;
}
function setText(node, text) { if (node.textContent !== text) node.textContent = text; }
function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 저장이 막혀도 괜찮아요 */ } }
function sGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
function sSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* 막혀도 괜찮아요 */ } }
function sDel(k) { try { sessionStorage.removeItem(k); } catch (e) { /* 막혀도 괜찮아요 */ } }
function readList(k) {   // 저장된 글자 목록을 안전하게 읽어요 (깨져 있으면 빈 목록)
  try { const a = JSON.parse(safeGet(k) || "[]"); return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch (e) { return []; }
}
function readMap(k) {
  try { const o = JSON.parse(safeGet(k) || "{}"); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; }
}
function dayStr(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function koreaToday() {   // 한국 날짜(YYYY-MM-DD). 시간대를 못 쓰는 브라우저면 이 기기의 날짜를 써요
  try {
    const t = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return t;
  } catch (e) { /* 아래로 */ }
  return dayStr(new Date());
}
const fmtMD = (s) => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(s || ""); return m ? Number(m[1]) + "/" + Number(m[2]) : ""; };
function announce(t) { const p = $("liveMsg"); if (p) { p.textContent = ""; setTimeout(() => { p.textContent = t; }, 30); } }
const isHttps = (u) => typeof u === "string" && /^https:\/\//i.test(u);
const isHttp = (u) => typeof u === "string" && /^https?:\/\//i.test(u);

function parseDay(s) {
  const m = typeof s === "string" && /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}
function daysAgo(s) {
  const then = parseDay(s);
  if (!then) return null;
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((now - then) / 86400000);
}
function isFresh(i) {
  const a = daysAgo(i.released), b = daysAgo(i.firstSeen);
  return (a !== null && a >= 0 && a <= FRESH_DAYS) || (b !== null && b >= 0 && b <= FRESH_DAYS);
}
function fmtDay(s) { const d = parseDay(s); return d ? (d.getMonth() + 1) + "/" + d.getDate() : ""; }
function fmtDateTime(iso) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return "";
  return d.toLocaleString("ko-KR", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
function fmtLeft(sec) {   // 스크린리더도 읽기 쉽게 "4분 32초" 형태로 써요
  const m = Math.floor(sec / 60), s = sec % 60;
  return m > 0 ? m + "분 " + s + "초" : s + "초";
}
// 카페 사이트의 오류 글(HTTP 403 등)을 쉬운 말로 바꿔요. 원문은 괄호 안에 남겨요.
function friendlyReason(raw) {
  const t = String(raw || "").trim();
  const m = /(?:HTTP\s*)?\b([45]\d\d)\b/i.exec(t);
  const code = m ? Number(m[1]) : 0;
  if (code === 401 || code === 403 || code === 429) return "공식 사이트가 접속을 막았어요(HTTP " + code + ")";
  if (code === 404) return "공식 사이트 주소가 바뀐 것 같아요(HTTP 404)";
  if (code >= 500) return "공식 사이트가 지금 응답하지 않아요(HTTP " + code + ")";
  return "공식 사이트를 읽지 못했어요" + (t ? "(" + t + ")" : "");
}
// 분류 앞의 원본 코드 "(CF)" 같은 것은 화면에서만 지워요 (데이터는 그대로)
function cleanCategory(c) { return String(c || "").replace(/^\s*\([A-Za-z]{1,5}\)\s*/, "").trim(); }
// 출시일 최신순 → 처음 발견한 날 최신순 → 원래 순서
function sorted(items) {
  return items.map((it, idx) => ({ it, idx })).sort((x, y) => {
    const rx = x.it.released || "", ry = y.it.released || "";
    if (rx !== ry) return ry.localeCompare(rx);
    const fx = x.it.firstSeen || "", fy = y.it.firstSeen || "";
    if (fx !== fy) return fy.localeCompare(fx);
    return x.idx - y.idx;
  }).map((o) => o.it);
}

// ---------- 서버와 이야기하기 ----------
// 연결 자체가 안 되면(서버 꺼짐) network:true 인 오류를 던져요.
async function api(path, opts) {
  let res;
  try {
    res = await fetch(path, Object.assign({ cache: "no-store" }, opts));
  } catch (e) {
    const err = new Error("network"); err.network = true; throw err;
  }
  let body = null;
  try { body = await res.json(); } catch (e) { body = null; }
  return { ok: res.ok, status: res.status, body };
}
const bodyMsg = (b, fallback) => (b && typeof b.message === "string" && b.message) ? b.message : fallback;

// ---------- 중요한 안내(서버 꺼짐) ----------
function setServerDown(down) {
  S.serverDown = down;
  const box = $("notice");
  renderRefresh();   // 서버가 꺼지면 갱신 버튼도 함께 잠가요
  if (!down) { box.hidden = true; box.textContent = ""; return; }
  if (!box.hidden) return;
  box.textContent = "";
  const first = el("p", "");
  first.append("서버가 꺼져 있어요. ", el("code", "", "local-web\\start.bat"), " 을 더블클릭해 주세요.");   // 윈도우 글꼴이 \ 를 ₩ 로 보여 줘서 고정폭 글꼴로 써요
  box.append(first);
  box.append(el("p", "help", "서버를 켠 뒤에 아래 '다시 확인' 버튼을 눌러 주세요. (검은 창을 닫으면 서버가 꺼져요.)"));
  const b = el("button", "btn", "다시 확인");
  b.type = "button";
  b.onclick = () => { init(); };
  box.append(b);
  box.hidden = false;
}

// ---------- 메뉴 불러오기 ----------
async function loadMenus() {
  if (!S.data) { S.menusState = "loading"; renderAll(); }
  let r;
  try {
    r = await api("/api/menus");
  } catch (e) {
    setServerDown(true);
    if (!S.data) { S.menusState = "down"; }
    renderAll();
    return false;
  }
  setServerDown(false);
  if (!r.ok) {
    if (!S.data) {
      S.menusState = r.status === 404 ? "nodata" : "error";
      S.menusMsg = bodyMsg(r.body, r.status === 404
        ? "아직 수집된 데이터가 없어요. '지금 최신으로 갱신'을 눌러 주세요."
        : "신메뉴 목록을 불러오지 못했어요. 잠시 뒤 '다시 불러오기'를 눌러 주세요.");
    }
    renderAll();
    return false;
  }
  const j = r.body;
  if (!j || !Array.isArray(j.brands)) {
    if (!S.data) { S.menusState = "error"; S.menusMsg = "신메뉴 파일의 모양이 이상해요. '지금 최신으로 갱신'을 눌러 새로 받아 보세요."; }
    renderAll();
    return false;
  }
  j.brands = j.brands.filter((b) => b && typeof b === "object").map((b) => Object.assign({}, b, {
    items: Array.isArray(b.items) ? b.items.filter((i) => i && typeof i === "object") : [],
  }));
  S.data = j;
  S.menusState = j.brands.length ? "ok" : "nodata";
  if (!j.brands.length) S.menusMsg = "카페 목록이 비어 있어요. '지금 최신으로 갱신'을 눌러 새로 받아 보세요.";
  if (!S.data.brands.some((b) => b.id === S.current)) {
    const last = safeGet(LAST_KEY);
    const followed = S.follows.map((id) => S.data.brands.find((b) => b.id === id)).find(Boolean);   // 관심 카페 중 첫 번째가 먼저
    const pick = followed || S.data.brands.find((b) => b.id === last) || S.data.brands.find((b) => b.items.length) || S.data.brands[0];
    S.current = pick ? pick.id : null;
  }
  rememberNames();
  renderAll();
  return true;
}

// ---------- 화면 그리기: 위쪽 ----------
function lastCheckedIso() {
  return (S.lastRun && S.lastRun.finishedAt) || S.generatedAt || (S.data && S.data.generatedAt) || null;
}
// ---------- 읽기 전용 웹 버전 (Vercel) ----------
// 배포된 웹 버전은 서버(갱신 기능)가 없어요. /api/status 가 readOnly:true 를 알려주면
// 갱신 버튼 영역과 '내 PC 전용' 안내를 숨기고, 웹 버전 안내를 보여줘요.
// 내 PC 서버는 readOnly 를 보내지 않으니 이 코드는 실행되지 않아요.
function applyReadOnly() {
  S.readOnly = true;
  const section = document.querySelector("section.refresh");
  if (section) section.hidden = true;
  document.querySelectorAll(".local-only").forEach((e) => { e.hidden = true; });
  document.querySelectorAll(".web-only").forEach((e) => { e.hidden = false; });
  document.title = "프랜차이즈 카페 신메뉴 (웹 버전)";
}

function renderUpdated() {
  const p = $("updated");
  const t = fmtDateTime(lastCheckedIso());
  if (!t) { setText(p, S.menusState === "loading" ? "불러오는 중..." : "마지막 확인 시각을 알 수 없어요"); return; }
  if (S.readOnly) { setText(p, "신메뉴 목록이 마지막으로 바뀐 때: " + t + " · 3시간마다 자동 확인"); return; }   // 웹 버전: 이 시각은 '확인'이 아니라 '목록이 바뀐' 시각이에요
  let text = "마지막 확인: " + t;
  const saved = S.generatedAt || (S.data && S.data.generatedAt);
  const savedText = fmtDateTime(saved);
  if (savedText && savedText !== t) text += " · 목록이 마지막으로 바뀐 때: " + savedText;   // 같은 시각이면 한 번만 보여줘요
  setText(p, text);
}

// ---------- 새 메뉴 알림 카드 (앱 안 알림) ----------
// 방문 기준 시각: 이 세션의 '이전 방문 시각'을 sessionStorage 에 고정해서, 새로고침해도 같은 기준으로 보여 줘요.
function initVisit() {
  let prev = null, have = false;
  const v = sGet(PREV_KEY);
  if (v !== null) { prev = v === "none" ? null : v; have = true; }
  if (!have) {
    prev = safeGet(VISIT_KEY) || null;
    sSet(PREV_KEY, prev || "none");
    safeSet(VISIT_KEY, new Date().toISOString());   // 세션 시작: 마지막 방문을 '지금'으로 갱신
  }
  if (prev && isNaN(new Date(prev))) prev = null;
  S.prevVisit = prev;
  S.acked = sGet(ACK_KEY) === "1";
  recordVisitDay();
}
// 방문한 날짜 기록 (하루 한 번, 최근 60일까지만)
function readVisitDays() {
  return readList(DAYS_KEY).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
}
function recordVisitDay() {
  const today = koreaToday();
  const days = readVisitDays();
  if (!days.includes(today)) {
    days.push(today);
    safeSet(DAYS_KEY, JSON.stringify(days.slice(-DAYS_KEEP)));
  }
}

// '마지막 방문 이후 새 메뉴'를 날짜 단위로 계산해요 (released 또는 firstSeen 이 기준일 이후)
function computeNews() {
  const today = dayStr(new Date());
  let first = true, cutoff;
  const pv = S.prevVisit ? new Date(S.prevVisit) : null;
  if (pv && !isNaN(pv)) { first = false; cutoff = dayStr(pv); }
  else { const c = new Date(); c.setDate(c.getDate() - FRESH_DAYS); cutoff = dayStr(c); }
  const entries = [];
  S.data.brands.forEach((b) => {
    if (b.status === "unsupported") return;
    b.items.forEach((i) => {
      const ds = [i.released, i.firstSeen].filter((d) => parseDay(d) && d >= cutoff && d <= today);
      if (ds.length) entries.push({ b, i, date: ds.sort().pop(), follow: S.follows.includes(b.id) });
    });
  });
  entries.sort((x, y) => (y.follow - x.follow) || y.date.localeCompare(x.date));
  const byBrand = [];
  S.data.brands.forEach((b) => {
    const n = entries.filter((e) => e.b === b).length;
    if (n) byBrand.push({ b, n, follow: S.follows.includes(b.id) });
  });
  byBrand.sort((x, y) => (y.follow - x.follow));
  return { first, cutoff, entries, byBrand, followN: entries.filter((e) => e.follow).length };
}

function renderAlert() {
  const box = $("news");
  if (!S.data) { box.hidden = true; return; }
  box.hidden = false;
  box.textContent = "";
  const nw = computeNews();
  const n = nw.entries.length;
  box.className = "news" + (n ? " has-new" : "");

  if (S.acked) {   // 접힌 모양
    box.classList.add("done");
    box.append(el("span", "", "🔔 새 메뉴 알림을 확인했어요" + (n ? " (" + n + "개)" : "") + "."));
    const re = el("button", "linkbtn", "다시 보기");
    re.type = "button";
    re.onclick = () => { S.acked = false; sDel(ACK_KEY); renderAlert(); const t = $("newsTitle"); if (t) t.focus(); };
    box.append(re);
    return;
  }

  const title = el("h2", "", nw.first
    ? (n ? "처음 오셨네요! 최근 " + FRESH_DAYS + "일에 올라온 메뉴예요" : "처음 오셨네요! 최근 " + FRESH_DAYS + "일에 새로 올라온 메뉴는 없어요")
    : (n ? "마지막 방문(" + fmtMD(nw.cutoff) + ") 이후 새 메뉴 " + n + "개" : "마지막 방문 이후 새로 올라온 메뉴는 없어요 ✅"));
  title.id = "newsTitle"; title.tabIndex = -1;
  box.append(title);
  if (nw.first && n) box.append(el("p", "news-note", "새 메뉴 " + n + "개"));

  if (S.follows.length) {
    const f = el("p", "follow-line");
    f.append("🔔 ");
    if (nw.followN) { f.append("관심 카페 새 메뉴 ", el("b", "", nw.followN + "개")); }
    else f.append("관심 카페에는 새 메뉴가 없어요");
    box.append(f);
  } else if (n) {
    box.append(el("p", "news-note", "카페 화면에서 '🔔 이 카페 새 메뉴 알림 받기'를 켜면, 그 카페 새 메뉴를 맨 앞에 보여 드려요."));
  }

  if (n) {
    const pills = el("div", "pills");
    nw.byBrand.forEach((x) => {
      const pb = el("button", "pill" + (x.follow ? " follow" : ""), (x.follow ? "🔔 " : "") + (x.b.name || x.b.id) + " " + x.n + "개");
      pb.type = "button";
      pb.onclick = () => { selectBrand(x.b.id); $("panel").focus(); };
      pills.append(pb);
    });
    box.append(pills);
    const ul = el("ul", "minis");
    nw.entries.slice(0, MINI_MAX).forEach((e) => {
      const li = el("li");
      const mb = el("button", "mini");
      mb.type = "button";
      const th = el("span", "thumb");
      if (isHttps(e.i.image)) {
        const img = document.createElement("img");
        img.alt = ""; img.loading = "lazy"; img.referrerPolicy = "no-referrer";
        img.onerror = () => { th.textContent = "☕"; };
        img.src = e.i.image;
        th.append(img);
      } else th.textContent = "☕";
      const tx = el("span", "mtext");
      tx.append(el("span", "mname", String(e.i.name || "이름 없음")), priceSlot(e.b.id, e.i), el("span", "mbrand", (e.follow ? "🔔 " : "") + (e.b.name || e.b.id)));
      mb.append(th, tx);
      mb.onclick = () => openDetail(e.b, e.i, mb);
      li.append(mb);
      ul.append(li);
    });
    box.append(ul);
    if (n > MINI_MAX) box.append(el("p", "news-note", "그 밖의 " + (n - MINI_MAX) + "개는 카페 버튼을 눌러 확인해 보세요."));
  } else {
    const have = S.data.brands.filter((b) => b.status !== "unsupported" && b.items.length);
    if (have.length) box.append(el("p", "news-note", "지금 신메뉴가 있는 카페: " + have.map((b) => (b.name || b.id) + " " + b.items.length + "개").join(", ") + ". 카페 버튼을 눌러 보세요."));
  }

  const ok = el("button", "btn ack", "확인했어요");
  ok.type = "button";
  ok.onclick = () => {
    S.acked = true; sSet(ACK_KEY, "1");
    safeSet(VISIT_KEY, new Date().toISOString());   // 이번 확인 시각을 기억해요
    renderAlert();
    const re = box.querySelector(".linkbtn"); if (re) re.focus();
    announce("새 메뉴 알림을 확인했어요.");
  };
  box.append(ok);
}

// ---------- 가격: 참고 가격(기사 출처) + 내 가격 메모 ----------
// 공식 사이트는 가격을 알려주지 않아요. 그래서 화면의 가격은 항상 '누가 알려준 값인지' 구분해서 보여줘요.
//  · 참고 가격: data 의 item.refPrice (금액과 출처가 갖춰진 것만 보여줘요)
//  · 내 가격 메모: 내가 직접 확인해 적은 값 (이 기기의 브라우저에만 저장돼요)
const won = (n) => n.toLocaleString("ko-KR") + "원";
function validRef(i) {
  const r = i && i.refPrice;
  if (!r || typeof r !== "object") return null;
  const s = r.source;
  if (typeof r.amount !== "number" || !isFinite(r.amount) || r.amount <= 0) return null;
  if (!s || typeof s !== "object" || !s.publisher || !isHttps(s.url)) return null;
  return r;
}
function readNotes() {   // 깨진 값은 걸러내요
  const o = readMap(NOTES_KEY), out = {};
  Object.keys(o).forEach((k) => {
    const v = o[k];
    if (v && typeof v === "object" && Number.isInteger(v.a) && v.a >= 1 && v.a <= NOTE_MAX && parseDay(v.d)) out[k] = { a: v.a, d: v.d };
  });
  return out;
}
function noteOf(bid, key) { return S.notes[bid + "|" + key] || null; }
function noteCount() { return Object.keys(S.notes).length; }
function saveNotes() {   // 저장이 막혀 있으면 false (이번 화면에서만 기억해요)
  const text = JSON.stringify(S.notes);
  safeSet(NOTES_KEY, text);
  return safeGet(NOTES_KEY) === text;
}
// 카드용 작은 가격 줄: 내 메모가 있으면 그것을, 없으면 '참고' 값을 보여줘요 (둘 다 없으면 null)
function priceLine(bid, i) {
  const n = noteOf(bid, i.key), r = validRef(i);
  if (n) return el("span", "pline mine", "내 메모 " + won(n.a));
  if (r) return el("span", "pline ref", "참고 " + won(r.amount));
  return null;
}
function priceSlot(bid, i) {   // 나중에 메모가 바뀌어도 그 자리만 고치도록 자리를 만들어 둬요
  const slot = el("span", "pslot");
  slot.dataset.pid = bid + "|" + i.key;
  const l = priceLine(bid, i);
  if (l) slot.append(l);
  return slot;
}
function syncPriceUi() {
  document.querySelectorAll(".pslot[data-pid]").forEach((slot) => {
    const [bid, ...rest] = slot.dataset.pid.split("|");
    const key = rest.join("|");
    const b = S.data && S.data.brands.find((x) => x.id === bid);
    const it = b && b.items.find((x) => x.key === key);
    slot.textContent = "";
    const l = it && priceLine(bid, it);
    if (l) slot.append(l);
  });
  renderUsage();
}
function noteAgeText(n) {
  const d = daysAgo(n.d);
  if (d !== null && d > NOTE_OLD_DAYS) return d + "일 전 메모 (가격이 바뀌었을 수 있어요)";
  return n.d.slice(5).replace("-", "/") + " 확인";   // 예: 12/03 확인
}
// 상세 창의 가격 영역
function buildPriceBox(b, i) {
  const box = el("section", "d-price");
  box.setAttribute("aria-label", "가격 정보");

  const r = validRef(i);
  if (r) {
    const s = r.source;
    const ref = el("div", "ref-box");
    let main = "참고 가격 " + won(r.amount);
    if (r.unit && r.unit !== "원") main += " / " + String(r.unit);
    if (r.basis) main += " (" + String(r.basis) + ")";
    ref.append(el("p", "ref-main", main));
    const when = parseDay(s.publishedAt) ? fmtLongDay(s.publishedAt) : "";
    ref.append(el("p", "ref-src", "출처: " + String(s.publisher) + (when ? " · " + when : "") + " · 공식 사이트 값이 아니에요. 매장마다 다를 수 있어요."));
    const age = daysAgo(s.publishedAt);
    if (age !== null && age > REF_OLD_DAYS) ref.append(el("p", "ref-src", "오래된 자료일 수 있어요."));
    const a = el("a", "ref-link", "기사 보기 ↗");
    a.href = s.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    if (s.title) a.setAttribute("aria-label", "기사 보기 (새 탭): " + String(s.title));
    ref.append(a);
    box.append(ref);
  }

  // 내 가격 메모
  const memo = el("div", "memo-box");
  const lab = el("label", "memo-label", "내 가격 메모 (내가 확인한 가격)");
  lab.htmlFor = "noteInput";
  const row = el("div", "memo-row");
  const inp = el("input", "memo-input");
  inp.id = "noteInput"; inp.type = "number"; inp.min = "1"; inp.max = String(NOTE_MAX); inp.step = "1";
  inp.setAttribute("inputmode", "numeric");
  inp.setAttribute("autocomplete", "off");
  inp.setAttribute("aria-describedby", "noteErr");
  const unit = el("span", "memo-unit", "원");
  unit.setAttribute("aria-hidden", "true");
  const save = el("button", "btn small", "저장"); save.type = "button";
  const clear = el("button", "btn small", "지우기"); clear.type = "button";
  row.append(inp, unit, save, clear);
  const err = el("p", "memo-err"); err.id = "noteErr";      // 잘못 입력하면 여기에 안내가 나와요 (role=alert)
  err.setAttribute("role", "alert");
  const saved = el("p", "memo-saved");
  memo.append(lab, row, err, saved);
  box.append(memo);

  const paint = () => {
    const n = noteOf(b.id, i.key);
    saved.textContent = n ? "내 메모 " + won(n.a) + " · " + noteAgeText(n) : "아직 적어 둔 메모가 없어요.";
    clear.disabled = !n;
  };
  const showErr = (t) => {
    err.textContent = t;
    inp.setAttribute("aria-invalid", t ? "true" : "false");
  };
  const doSave = () => {
    const raw = inp.value.trim();
    const isInt = /^\d+$/.test(raw);
    if (!isInt) { showErr("숫자만 입력해 주세요 (예: 6300)"); inp.focus(); return; }
    if (Number(raw) < 1 || Number(raw) > NOTE_MAX) { showErr("1원에서 1,000,000원 사이의 숫자를 입력해 주세요"); inp.focus(); return; }
    showErr("");
    S.notes[b.id + "|" + i.key] = { a: Number(raw), d: koreaToday() };
    const kept = saveNotes();
    inp.value = "";
    paint(); syncPriceUi();
    if (!kept) showErr("이 브라우저는 저장이 막혀 있어요. 이 화면을 닫으면 메모가 사라져요.");
    announce("내 가격 메모를 저장했어요: " + won(S.notes[b.id + "|" + i.key].a));
  };
  save.onclick = doSave;
  clear.onclick = () => {
    if (!noteOf(b.id, i.key)) return;
    delete S.notes[b.id + "|" + i.key];
    saveNotes();
    showErr("");
    inp.value = "";
    paint(); syncPriceUi();
    inp.focus();   // 눌렀던 버튼이 꺼지면서 포커스를 잃지 않게 입력칸으로 옮겨요
    announce("내 가격 메모를 지웠어요.");
  };
  inp.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { ev.preventDefault(); doSave(); } });   // Esc 는 기본 동작(창 닫기)을 그대로 써요
  inp.addEventListener("input", () => { if (err.textContent) showErr(""); });
  paint();

  // 항상 남겨 두는 한 줄
  box.append(el("p", "price", "가격은 공식 사이트에 없어요. 공식 앱·매장에서 확인해 주세요."));
  return box;
}

// ---------- 찜 · 관심 카페 ----------
const favId = (bid, key) => bid + "|" + key;
function saveFavs() { safeSet(FAV_KEY, JSON.stringify(S.favs)); safeSet(NAMES_KEY, JSON.stringify(S.favNames)); }
function isFav(bid, key) { return S.favs.includes(favId(bid, key)); }
function toggleFav(bid, item) {
  const id = favId(bid, item.key);
  const on = S.favs.includes(id);
  if (on) { S.favs = S.favs.filter((x) => x !== id); }
  else { S.favs.push(id); S.favNames[id] = String(item.name || ""); }
  saveFavs();
  syncFavUi();
  announce(on ? "찜을 해제했어요: " + (item.name || "") : "찜했어요: " + (item.name || ""));
  return !on;
}
function removeFavById(id) {
  S.favs = S.favs.filter((x) => x !== id);
  saveFavs(); syncFavUi();
}
function rememberNames() {   // 찜한 메뉴의 이름을 최신으로 맞춰요 (나중에 목록에서 사라져도 이름을 보여 주려고)
  let changed = false;
  S.favs.forEach((id) => {
    const [bid, ...rest] = id.split("|");
    const key = rest.join("|");
    const b = S.data && S.data.brands.find((x) => x.id === bid);
    const it = b && b.items.find((x) => x.key === key);
    if (it && it.name && S.favNames[id] !== String(it.name)) { S.favNames[id] = String(it.name); changed = true; }
  });
  if (changed) safeSet(NAMES_KEY, JSON.stringify(S.favNames));
}
// 하트 버튼: 카드·상세 창에서 같은 모양
function makeFavBtn(bid, item, cls, withLabel) {
  const b = el("button", "fav " + cls);
  b.type = "button";
  b.dataset.fid = favId(bid, item.key);
  b.setAttribute("aria-label", "찜: " + String(item.name || "이름 없음"));
  const on = isFav(bid, item.key);
  b.setAttribute("aria-pressed", on ? "true" : "false");
  const heart = el("span", "heart", on ? "♥" : "♡");
  heart.setAttribute("aria-hidden", "true");
  b.append(heart);
  if (withLabel) b.append(el("span", "flabel", "찜"));
  b.onclick = (ev) => {
    ev.stopPropagation();   // 카드 안의 하트를 눌러도 상세가 열리지 않게 해요
    toggleFav(bid, item);
    if (S.view === "favs" && !$("detail").open) { renderPanel(); const h = $("favsTitle"); if (h) h.focus(); }
  };
  return b;
}
function syncFavUi() {
  const set = new Set(S.favs);
  document.querySelectorAll(".fav[data-fid]").forEach((b) => {
    const on = set.has(b.dataset.fid);
    b.setAttribute("aria-pressed", on ? "true" : "false");
    setText(b.querySelector(".heart"), on ? "♥" : "♡");
  });
  const fc = document.querySelector(".favchip .favn");
  if (fc) setText(fc, String(S.favs.length));
  renderUsage();
}
function toggleFollow(b) {
  const on = S.follows.includes(b.id);
  S.follows = on ? S.follows.filter((x) => x !== b.id) : S.follows.concat(b.id);
  safeSet(FOLLOW_KEY, JSON.stringify(S.follows));
  renderChips();
  renderAlert();
  renderUsage();
  announce((b.name || b.id) + (on ? " 새 메뉴 알림을 껐어요." : " 새 메뉴 알림을 켰어요."));
  return !on;
}

// ---------- 화면 그리기: 카페 칩 ----------
function renderChips() {
  const chips = $("chips");
  const focusId = document.activeElement && document.activeElement.parentNode === chips ? document.activeElement.dataset.id : null;
  chips.textContent = "";
  if (!S.data) return;
  S.data.brands.forEach((b) => {
    const on = S.view === "brand" && b.id === S.current;
    const btn = el("button", "chip" + (on ? " active" : ""));
    btn.type = "button";
    btn.dataset.id = b.id;
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.append(b.name || b.id);
    if (b.status !== "unsupported") btn.append(el("span", "cnt", b.items.length + "개"));
    if (S.follows.includes(b.id)) {
      const f = el("span", "bell", "🔔");
      f.setAttribute("aria-hidden", "true");
      btn.append(f, el("span", "sr-only", " (관심 카페)"));
    }
    if (b.status === "error") {
      const w = el("span", "warnmark", "⚠");
      w.setAttribute("aria-hidden", "true");
      btn.append(w, el("span", "sr-only", " (최근 갱신 실패, 이전 목록)"));
    }
    if (b.items.some(isFresh)) {
      btn.append(el("span", "dot"));
      btn.append(el("span", "sr-only", " (새로 올라온 메뉴 있음)"));
    }
    btn.onclick = () => selectBrand(b.id);
    chips.append(btn);
    if (b.id === focusId) btn.focus();
  });
  const fb = el("button", "chip favchip" + (S.view === "favs" ? " active" : ""));
  fb.type = "button";
  fb.dataset.id = FAVS_ID;
  fb.setAttribute("aria-pressed", S.view === "favs" ? "true" : "false");
  const h = el("span", "", "♥");
  h.setAttribute("aria-hidden", "true");
  fb.append(h, " 찜 ", el("span", "favn", String(S.favs.length)));
  fb.onclick = showFavs;
  chips.append(fb);
  if (focusId === FAVS_ID) fb.focus();
}

function syncChipState() {
  for (const c of $("chips").children) {
    const on = S.view === "favs" ? c.dataset.id === FAVS_ID : c.dataset.id === S.current;
    c.classList.toggle("active", on);
    c.setAttribute("aria-pressed", on ? "true" : "false");
  }
}
function selectBrand(id) {
  S.current = id;
  S.view = "brand";
  S.recentOnly = false;
  S.limit = PAGE_SIZE;
  safeSet(LAST_KEY, id);
  syncChipState();
  renderPanel();
}
function showFavs() {
  S.view = "favs";
  syncChipState();
  renderPanel();
}

// ---------- 화면 그리기: 선택한 카페 ----------
function stateCard(title, msg, btnLabel, onClick) {
  const card = el("div", "state-card");
  card.setAttribute("role", "status");
  card.append(el("h2", "", title));
  if (msg) card.append(el("p", "", msg));
  if (btnLabel) {
    const b = el("button", "btn", btnLabel);
    b.type = "button"; b.onclick = onClick;
    card.append(b);
  }
  return card;
}

function renderPanel() {
  const panel = $("panel");
  panel.textContent = "";

  if (S.menusState === "loading" && !S.data) {
    const c = el("div", "state-card");
    c.setAttribute("role", "status");
    c.append(el("span", "spin on"));
    c.firstChild.setAttribute("aria-hidden", "true");
    c.append(el("span", "", "신메뉴를 불러오는 중이에요..."));
    panel.append(c);
    return;
  }
  if (!S.data) {
    if (S.menusState === "down") {
      panel.append(stateCard("신메뉴를 아직 불러오지 못했어요", "서버가 꺼져 있어서 목록을 가져올 수 없어요. 위의 안내대로 서버를 켠 뒤 '다시 불러오기'를 눌러 주세요.", "다시 불러오기", init));
    } else if (S.menusState === "nodata") {
      panel.append(stateCard("보여 드릴 신메뉴가 아직 없어요", S.menusMsg, "다시 불러오기", loadMenus));
    } else {
      panel.append(stateCard("신메뉴를 불러오지 못했어요", S.menusMsg, "다시 불러오기", loadMenus));
    }
    return;
  }

  if (S.serverDown) {
    const a = el("div", "alert", "⚠ 서버와 연결되지 않아서, 화면에 이미 불러온 이전 목록을 보여 드리고 있어요. 최신과 다를 수 있어요.");
    panel.append(a);
  }

  if (S.view === "favs") { renderFavsView(panel); return; }

  const b = S.data.brands.find((x) => x.id === S.current);
  if (!b) {
    panel.append(stateCard("카페를 골라 주세요", "위의 카페 버튼을 누르면 그 카페의 신메뉴가 보여요."));
    return;
  }

  const head = el("div", "panel-head");
  head.append(el("h2", "", b.name || b.id));
  const isErr = b.status === "error";
  const [label, cls] = isErr ? ["이전 목록(갱신 실패)", "est"] : (MODE_TAG[b.mode] || MODE_TAG.unsupported);
  head.append(el("span", "tag " + cls, label));
  if (isHttp(b.site) && b.status !== "unsupported") {
    const a = el("a", "site", "공식 사이트에서 보기 ↗");
    a.href = b.site; a.target = "_blank"; a.rel = "noopener noreferrer";
    head.append(a);
  }
  panel.append(head);
  if (b.status !== "unsupported") {   // 관심 카페 🔔 토글
    const fl = el("button", "follow-btn");
    fl.type = "button";
    const paint = (on) => {
      fl.classList.toggle("on", on);
      fl.setAttribute("aria-pressed", on ? "true" : "false");
      fl.textContent = "";
      fl.append(el("span", "", "🔔 이 카페 새 메뉴 알림 받기"), el("span", "fstate", on ? "켜짐" : "꺼짐"));
    };
    paint(S.follows.includes(b.id));
    fl.onclick = () => paint(toggleFollow(b));
    panel.append(fl);
  }
  if (b.note) panel.append(el("p", "note", b.note));

  // 확인 시각: 오류 카페의 checkedAt 은 '실패한 시도'의 시각이라, 성공한 시각(lastOk)만 보여줘요
  if (b.status !== "unsupported") {
    const when = fmtDateTime(isErr ? b.lastOk : b.checkedAt);
    if (when) panel.append(el("p", "checked", (isErr ? "마지막으로 성공한 확인: " : "이 카페는 ") + when + (isErr ? "" : "에 확인했어요.")));
  }

  if (isErr) {
    const when = fmtDateTime(b.lastOk) || "기록 없음";
    panel.append(el("div", "alert", "⚠ 최근 갱신에서 " + friendlyReason(b.error) + ". 아래는 " + when + "에 마지막으로 확인한 목록(이전 목록)이라 최신과 다를 수 있어요. PC에서 '신메뉴갱신.bat'을 실행하거나 아래쪽 '지금 최신으로 갱신' 버튼으로 다시 시도해 보세요."));
  }
  if (b.mode === "estimated" && !isErr) {
    panel.append(el("div", "alert", "공식 신메뉴 표시가 아니에요. 최근 등록된 메뉴를 추정한 거예요."));
  }
  if (b.status === "unsupported") {
    const box = el("div", "empty", "이 카페는 신메뉴를 자동으로 확인할 수 없어요. 아래 버튼으로 공식 사이트에서 직접 확인해 주세요.");
    if (isHttp(b.site)) {
      box.append(el("br"));
      const a = el("a", "btn", (b.name || "카페") + " 공식 사이트 열기 ↗");
      a.href = b.site; a.target = "_blank"; a.rel = "noopener noreferrer";
      box.append(a);
    }
    panel.append(box);
    return;
  }

  const hasDates = b.items.some((i) => parseDay(i.released));
  const gridBox = el("div", "");
  if (hasDates) {
    const tools = el("div", "tools");
    tools.setAttribute("role", "group");
    tools.setAttribute("aria-label", "보기 방식");
    [["전체 신메뉴 " + b.items.length + "개", false], ["최근 " + RECENT_DAYS + "일 출시", true]].forEach(([text, flag]) => {
      const t = el("button", "", text);
      t.type = "button";
      t.setAttribute("aria-pressed", flag === S.recentOnly ? "true" : "false");
      t.onclick = () => {
        S.recentOnly = flag;
        S.limit = PAGE_SIZE;
        for (const x of tools.children) x.setAttribute("aria-pressed", x === t ? "true" : "false");
        renderGrid(gridBox, b);
      };
      tools.append(t);
    });
    panel.append(tools);
  }
  panel.append(gridBox);
  renderGrid(gridBox, b);
}

// 메뉴 카드: 카드(사진+글자) 전체가 '상세 보기' 버튼이고, ♥ 버튼은 따로 있어서 서로 방해하지 않아요
function badgesFor(b, i) {
  const badges = el("span", "badges");
  if (isFresh(i)) badges.append(el("span", "badge fresh", "새로 올라옴"));
  if (b.status === "error") badges.append(el("span", "badge est", "이전 목록"));
  else badges.append(el("span", b.mode === "estimated" ? "badge est" : "badge", b.mode === "estimated" ? "신메뉴 추정" : "공식 NEW"));
  return badges;
}
function picFor(i, cls) {
  const pic = el("span", cls || "pic");
  const fallback = () => {
    pic.textContent = "";
    pic.append(el("span", "", "☕"), el("small", "", "사진 없음"));
    pic.firstChild.setAttribute("aria-hidden", "true");
  };
  if (isHttps(i.image)) {
    const img = document.createElement("img");
    img.alt = "";                       // 바로 아래에 메뉴 이름이 있어서 사진 설명은 비워요
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.onerror = fallback;             // 사진이 안 열리면 컵 모양으로 대신해요
    img.src = i.image;
    pic.append(img);
  } else { fallback(); }
  return pic;
}
function buildCard(b, i, showBrand) {
  const card = el("li", "item");
  const open = el("button", "open");
  open.type = "button";
  open.append(picFor(i));
  const body = el("span", "body");
  body.append(badgesFor(b, i));
  body.append(el("span", "name", String(i.name || "이름 없음")));
  body.append(priceSlot(b.id, i));
  if (i.en) body.append(el("span", "en", String(i.en)));
  const day = fmtDay(i.released);
  const meta = [showBrand ? (b.name || b.id) : "", cleanCategory(i.category), day ? (b.mode === "estimated" ? "사이트 등록 " + day : day + " 출시") : ""].filter(Boolean).join(" · ");
  if (meta) body.append(el("span", "cat", meta));
  if (i.desc) body.append(el("span", "desc", String(i.desc)));
  open.append(body);
  open.onclick = () => openDetail(b, i, open);
  card.append(open);
  card.append(makeFavBtn(b.id, i, "on-card", false));
  return card;
}

function renderGrid(box, b) {
  box.textContent = "";
  let items = sorted(b.items);
  if (S.recentOnly) items = items.filter((i) => { const d = daysAgo(i.released); return d !== null && d >= 0 && d <= RECENT_DAYS; });
  if (items.length === 0) {
    const e = el("div", "empty", S.recentOnly ? "최근 " + RECENT_DAYS + "일 안에 출시된 신메뉴가 없어요. '전체 신메뉴'를 눌러 보세요." : "지금 공식 사이트에 표시된 신메뉴가 없어요.");
    e.setAttribute("role", "status");
    box.append(e);
    return;
  }
  const grid = el("ul", "grid");
  items.slice(0, S.limit).forEach((i) => grid.append(buildCard(b, i, false)));
  box.append(grid);
  const rest = items.length - S.limit;
  if (rest > 0) {
    const wrap = el("div", "more");
    const more = el("button", "btn", "더 보기 (" + Math.min(PAGE_SIZE, rest) + "개 더, 남은 " + rest + "개)");
    more.type = "button";
    more.onclick = () => {
      const firstNew = S.limit;
      S.limit += PAGE_SIZE;
      renderGrid(box, b);
      const again = box.querySelector(".more .btn");
      if (again) again.focus();                                   // 계속 누를 수 있게 버튼에 포커스 유지
      else { const c = box.querySelectorAll(".item .open")[firstNew]; if (c) c.focus(); }
    };
    wrap.append(more);
    box.append(wrap);
  }
}

// ---------- 찜 보기: 모든 카페에서 찜한 메뉴를 한 목록으로 ----------
function renderFavsView(panel) {
  const head = el("div", "panel-head");
  const h = el("h2", "", "♥ 내가 찜한 메뉴");
  h.id = "favsTitle"; h.tabIndex = -1;
  head.append(h, el("span", "tag official", S.favs.length + "개"));
  panel.append(head);
  if (!S.favs.length) {
    panel.append(el("div", "empty", "카드의 ♥를 눌러 마음에 드는 메뉴를 모아 보세요"));
    return;
  }
  const grid = el("ul", "grid");
  S.favs.slice().reverse().forEach((id) => {
    const [bid, ...rest] = id.split("|");
    const key = rest.join("|");
    const b = S.data.brands.find((x) => x.id === bid);
    const it = b && b.items.find((x) => x.key === key);
    if (it) { grid.append(buildCard(b, it, true)); return; }
    // 지금 데이터에 없는 찜 (신메뉴 목록에서 빠졌거나 카페를 읽지 못한 경우)
    const li = el("li", "item gone");
    const body = el("div", "body");
    const nm = S.favNames[id] || "저장해 둔 메뉴";
    body.append(el("span", "name", nm));
    body.append(el("span", "cat", b ? (b.name || b.id) : bid));
    body.append(el("span", "gone-msg", "지금은 신메뉴 목록에 없어요"));
    const rm = el("button", "btn small", "찜 해제");
    rm.type = "button";
    rm.setAttribute("aria-label", "찜 해제: " + nm);
    rm.onclick = () => {
      removeFavById(id);
      announce("찜을 해제했어요: " + nm);
      renderPanel();
      const t = $("favsTitle"); if (t) t.focus();
    };
    body.append(rm);
    li.append(body);
    grid.append(li);
  });
  panel.append(grid);
}

// ---------- 상세 보기 (dialog) ----------
function fmtLongDay(s) { const d = parseDay(s); return d ? d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일" : ""; }
function openDetail(b, i, opener) {
  const dlg = $("detail");
  S.opener = opener || document.activeElement;
  dlg.textContent = "";

  const top = el("div", "d-top");
  const close = el("button", "btn small d-close", "닫기 ✕");
  close.type = "button";
  close.onclick = () => dlg.close();
  top.append(close);
  dlg.append(top);

  dlg.append(picFor(i, "d-pic"));
  const body = el("div", "d-body");
  body.append(badgesFor(b, i));
  const h = el("h2", "d-title", String(i.name || "이름 없음"));
  h.id = "dTitle";
  body.append(h);
  if (i.en) body.append(el("p", "en", String(i.en)));
  const cat = cleanCategory(i.category);
  body.append(el("p", "cat", [b.name || b.id, cat].filter(Boolean).join(" · ")));
  const rel = fmtLongDay(i.released), seen = fmtLongDay(i.firstSeen);
  if (rel) body.append(el("p", "cat", (b.mode === "estimated" ? "사이트 등록일: " : "출시일: ") + rel));
  else if (seen) body.append(el("p", "cat", "처음 발견한 날: " + seen));
  if (i.desc) body.append(el("p", "d-desc", String(i.desc)));

  // 영양정보: 숫자로 온 항목만 보여줘요
  const nu = i.nutrition && typeof i.nutrition === "object" ? i.nutrition : {};
  const rows = NUTRI.filter(([k]) => typeof nu[k] === "number" && isFinite(nu[k]));
  if (rows.length) {
    const t = el("table", "nutri");
    t.append(el("caption", "", "영양정보"));
    const tb = el("tbody");
    rows.forEach(([k, label, unit]) => {
      const tr = el("tr");
      const th = el("th", "", label); th.scope = "row";
      tr.append(th, el("td", "", nu[k].toLocaleString("ko-KR") + " " + unit));
      tb.append(tr);
    });
    t.append(tb);
    body.append(t);
    body.append(el("p", "note", "기준(사이즈·1회 제공량)은 카페마다 달라요. 정확한 값은 공식 사이트에서 확인해 주세요."));
  } else {
    body.append(el("p", "nonutri", "영양정보: 이 카페는 공식 사이트에서 가져오지 못했어요"));
  }
  body.append(buildPriceBox(b, i));

  const acts = el("div", "d-actions");
  const link = isHttp(i.detailUrl) ? i.detailUrl : (isHttp(i.url) ? i.url : (isHttp(b.site) ? b.site : ""));
  if (link) {
    const a = el("a", "btn", "공식 사이트에서 보기 ↗");
    a.href = link; a.target = "_blank"; a.rel = "noopener noreferrer";
    acts.append(a);
  }
  acts.append(makeFavBtn(b.id, i, "on-dialog", true));
  body.append(acts);
  dlg.append(body);

  document.body.classList.add("modal-open");    // 뒤 화면이 같이 스크롤되지 않게 해요
  if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
}
function setupDialog() {
  const dlg = $("detail");
  dlg.addEventListener("close", () => {
    document.body.classList.remove("modal-open");
    const o = S.opener; S.opener = null;
    if (S.view === "favs") renderPanel();       // 상세에서 찜을 해제했으면 찜 목록에서도 빠져요
    if (o && o.isConnected) o.focus();          // 열기 전 자리로 돌아가요
    else { const t = $("favsTitle") || $("panel"); t.focus(); }
  });
  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close(); });   // 바깥(어두운 곳)을 눌러도 닫혀요
}

// ---------- 내 사용 기록 (이 기기 안에만 저장돼요) ----------
function usageSummary() {
  const days = readVisitDays();
  return { n: days.length, first: days[0] || "", last: days[days.length - 1] || "" };
}
function usageLine() {
  const u = usageSummary();
  return "방문일수 " + u.n + " / 찜 " + S.favs.length + " / 가격메모 " + noteCount() + " / 관심 카페 " + S.follows.length + " / 첫 방문 " + (u.first || "기록 없음");
}
function renderUsage() {
  const box = $("usage");
  const keep = box.querySelector(".u-out");   // 복사 결과 문구는 다시 그려도 유지해요
  const keepText = keep ? keep.textContent : "";
  box.hidden = false;
  box.textContent = "";
  const u = usageSummary();
  const h = el("h2", "", "내 사용 기록");
  h.id = "usageTitle";
  box.append(h);
  const p = el("p", "u-main");
  if (u.n <= 1) p.textContent = "첫 방문이에요 · 찜 " + S.favs.length + "개 · 가격 메모 " + noteCount() + "개 · 관심 카페 " + S.follows.length + "곳";
  else p.textContent = "이 기기에서 방문한 날 " + u.n + "일 (첫 방문 " + fmtMD(u.first) + " · 가장 최근 " + fmtMD(u.last) + ") · 찜 " + S.favs.length + "개 · 가격 메모 " + noteCount() + "개 · 관심 카페 " + S.follows.length + "곳";
  box.append(p);
  box.append(el("p", "note", "이 기록은 이 기기 안에만 저장되고 서버로 보내지 않아요. 개인정보를 모으지 않아요."));
  const row = el("div", "u-row");
  const cp = el("button", "btn small", "기록 복사");
  cp.type = "button";
  const out = el("p", "note u-out", keepText && keepText.indexOf("복사했어요") === 0 ? keepText : "");
  out.setAttribute("role", "status");
  const manual = (line) => {   // 복사가 막힌 브라우저: 선택하기 쉬운 글자로 보여줘요
    const inp = el("input", "u-input");
    inp.type = "text"; inp.readOnly = true; inp.value = line;
    inp.setAttribute("aria-label", "복사할 기록 한 줄");
    out.textContent = "복사가 막혀 있어요. 아래 글자를 직접 복사해 주세요. ";
    out.append(inp);
    inp.focus(); inp.select();
  };
  cp.onclick = async () => {
    const line = usageLine();
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("no-clipboard");
      await navigator.clipboard.writeText(line);
      out.textContent = "복사했어요: " + line;
    } catch (e) { manual(line); }
  };
  row.append(cp);
  box.append(row, out);
}

function renderAll() {
  renderUpdated();
  renderAlert();
  renderChips();
  renderPanel();
  renderUsage();
}

// ---------- 갱신 영역 ----------
function cooldownLeft() { return Math.max(0, Math.ceil((S.cooldownEnd - Date.now()) / 1000)); }

// 마지막 실행 결과를 쉬운 말로 바꿔요
function resultView(lr) {
  const prefix = S.resultFresh ? "" : "서버를 켠 뒤 마지막 갱신: ";
  const summary = Array.isArray(lr.summary) ? lr.summary : [];
  if (!lr.ok) {
    return {
      tone: "error",
      text: prefix + "갱신하지 못했어요. " + (lr.error || "원인을 알 수 없어요."),
      help: "화면의 이전 목록은 그대로예요. 인터넷 연결을 확인하고 5분쯤 뒤에 다시 눌러 보세요. 계속 안 되면 서버(검은 창)를 껐다 켜 보세요.",
      summary,
    };
  }
  const bad = summary.filter((s) => s.status === "error");
  if (bad.length) {
    return {
      tone: "warn",
      text: prefix + "갱신을 마쳤어요. 다만 " + bad.map((s) => s.name || s.id).join(", ") + " 쪽은 공식 사이트를 읽지 못해서 이전 목록을 그대로 보여 드려요.",
      help: "공식 사이트가 잠시 막혔거나 모양이 바뀌었을 수 있어요. 잠시 뒤 다시 눌러 보세요.",
      summary,
    };
  }
  if (lr.changed === false) {
    return { tone: "ok", text: prefix + "갱신을 마쳤어요. 새로 바뀐 신메뉴는 없어요. (확인은 정상적으로 끝났어요.)", summary };
  }
  return { tone: "ok", text: prefix + "갱신을 마쳤어요. 신메뉴 목록을 새로 불러왔어요.", summary };
}

function renderRefresh() {
  const btn = $("refreshBtn");
  const status = $("refreshStatus");
  const detail = $("refreshDetail");
  const timer = $("refreshTimer");
  const left = cooldownLeft();
  const spin = btn.querySelector(".spin");

  const down = S.serverDown && !S.running;
  const disabled = S.running || left > 0 || down;
  btn.setAttribute("aria-disabled", disabled ? "true" : "false");   // disabled 대신 aria-disabled: 키보드 포커스가 사라지지 않게
  spin.classList.toggle("on", S.running);
  setText($("refreshLabel"), S.running ? "가져오는 중..." : (down ? "서버를 먼저 켜 주세요" : (left > 0 ? "잠시 뒤 다시 갱신할 수 있어요" : "지금 최신으로 갱신")));

  if (S.running) {
    setText(timer, S.runStart ? Math.floor((Date.now() - S.runStart) / 1000) + "초 지남" : "");
  } else if (left > 0 && !down) {
    setText(timer, "다시 누를 수 있을 때까지 " + fmtLeft(left));   // 글자로 써 두어 스크린리더가 읽을 수 있어요 (자동 낭독은 하지 않아요)
  } else {
    setText(timer, "");
  }

  // 상태 문장: 진행 중 > 일시 안내(S.msg) > 마지막 실행 결과 > 기본 안내
  // 완료 요약(summary)은 다음 갱신을 시작할 때까지 계속 보여줘요 (쿨다운이 끝나도 사라지지 않아요)
  let tone = "", text = "", help = "", summary = null;
  const res = S.lastRun ? resultView(S.lastRun) : null;
  if (S.running) {
    text = "공식 사이트에서 가져오는 중... 보통 몇십 초에서 2분 걸려요. 창을 닫지 말고 기다려 주세요.";
  } else if (down) {
    if (S.msg) ({ tone, text, help } = S.msg);   // 서버 꺼짐 안내는 위쪽 박스가 하므로 여기서는 겹치지 않게 비워요
  } else {
    if (S.msg) ({ tone, text, help } = S.msg);
    else if (res) ({ tone, text, help } = res);
    if (res) summary = res.summary;
    if (!S.msg && S.ready && left === 0) text = (text ? text + " " : "") + "이제 다시 갱신할 수 있어요.";
    if (!text) text = left > 0
      ? "방금 갱신해서 잠시 쉬는 중이에요. 공식 사이트에 부담을 주지 않도록 갱신은 5분에 한 번만 할 수 있어요."
      : "공식 사이트에서 신메뉴를 다시 가져와요. 보통 몇십 초에서 2분 걸려요.";
  }
  status.className = "status" + (tone ? " " + tone : "");
  setText(status, text);

  detail.textContent = "";
  const hasSummary = summary && summary.length;
  if (!S.running && (help || hasSummary)) {
    if (help) detail.append(el("p", "help", help));
    if (hasSummary) {
      const ul = el("ul");
      summary.forEach((s) => {
        const name = s.name || s.id || "";
        let li;
        if (s.status === "ok") li = el("li", "", "✔ " + name + " " + (typeof s.count === "number" ? s.count + "개" : "확인함"));
        else if (s.status === "error") li = el("li", "err", "✘ " + name + " 읽지 못함" + (s.error ? " — " + friendlyReason(s.error) : ""));
        else li = el("li", "na", "– " + name + " 자동 확인 불가");
        ul.append(li);
      });
      detail.append(ul);
    }
    detail.hidden = false;
  } else {
    detail.hidden = true;
  }
}

// ----- 쿨다운 / 진행 시간 표시 (1초마다) -----
let tickTimer = null;
function ensureTick() {
  if (tickTimer) return;
  tickTimer = setInterval(() => {
    if (!S.running && cooldownLeft() === 0) {
      clearInterval(tickTimer); tickTimer = null;
      if (S.cooldownEnd) {   // 방금 쿨다운이 끝났어요
        S.cooldownEnd = 0;
        S.msg = null;
        S.ready = true;      // 결과 요약은 그대로 두고 "이제 다시 갱신할 수 있어요"만 덧붙여요
        renderRefresh();
        loadStatus();        // 서버 시계와 어긋났는지 한 번 더 확인해요
      }
      return;
    }
    renderRefresh();
  }, 1000);
}
function startCooldown(sec) {
  S.cooldownEnd = sec > 0 ? Date.now() + sec * 1000 : 0;
  if (sec > 0) ensureTick();
}

// ----- 상태 읽기 -----
function applyStatus(s) {
  if (!s || typeof s !== "object") return;
  if (s.readOnly === true && !S.readOnly) applyReadOnly();
  S.generatedAt = typeof s.generatedAt === "string" ? s.generatedAt : null;
  S.lastRun = s.lastRun && typeof s.lastRun === "object" ? s.lastRun : null;
  const sec = Number(s.cooldownSeconds);
  if (!s.refreshing && sec > 0) {
    startCooldown(Math.ceil(sec));
    S.ready = false;
  } else if (!s.refreshing) {
    S.cooldownEnd = 0;
  }
  renderUpdated();
  renderRefresh();
}

async function loadStatus() {
  let r;
  try { r = await api("/api/status"); } catch (e) { return null; }
  if (!r.ok || !r.body) return null;
  if (r.body.refreshing && !S.running) {   // 다른 곳에서 이미 갱신 중이면 이어서 지켜봐요
    S.msg = null;
    beginRunning(Date.now() - 1000, false);
  }
  applyStatus(r.body);
  return r.body;
}

// ----- 갱신 진행 지켜보기 -----
let pollTimer = null, pollStart = 0, pollFails = 0, staleTries = 0, clickTime = 0;
function beginRunning(since, expectFresh) {
  S.running = true;
  S.runStart = since;
  S.lastRun = null; S.ready = false;   // 새 갱신을 시작하면 지난 결과 요약을 치워요
  clickTime = expectFresh ? since : 0;
  staleTries = 0; pollFails = 0; pollStart = Date.now();
  renderRefresh();
  ensureTick();
  clearTimeout(pollTimer);
  pollTimer = setTimeout(poll, POLL_MS);
}
function stopRunning() {
  S.running = false;
  clearTimeout(pollTimer); pollTimer = null;
}

async function poll() {
  let r = null;
  try { r = await api("/api/status"); } catch (e) { r = null; }
  if (!r || !r.ok || !r.body) {
    pollFails++;
    if (pollFails >= POLL_FAIL_MAX) {
      stopRunning();
      setServerDown(true);
      S.msg = { tone: "error", text: "서버와 연결이 끊겨서 갱신이 끝났는지 알 수 없어요.", help: "서버를 켠 뒤 화면을 새로고침(F5)해서 결과를 확인해 주세요." };
      renderAll(); renderRefresh();
      return;
    }
    pollTimer = setTimeout(poll, POLL_MS);
    return;
  }
  pollFails = 0;
  setServerDown(false);
  const s = r.body;
  if (s.refreshing) {
    if (Date.now() - pollStart > POLL_MAX_MS) {
      stopRunning();
      S.msg = { tone: "error", text: "갱신이 너무 오래 걸려서 기다리기를 멈췄어요.", help: "서버가 계속 작업 중일 수 있어요. 몇 분 뒤 화면을 새로고침(F5)해서 결과를 확인해 주세요." };
      renderRefresh();
      return;
    }
    renderRefresh();
    pollTimer = setTimeout(poll, POLL_MS);
    return;
  }
  // 끝났다고 하지만, 우리가 방금 누른 실행의 결과가 아직 아닐 수 있어요
  if (clickTime) {
    const fin = s.lastRun && Date.parse(s.lastRun.finishedAt);
    if (!(fin >= clickTime - 2000) && staleTries < 5) {
      staleTries++;
      pollTimer = setTimeout(poll, POLL_MS);
      return;
    }
  }
  await finishRun(s);
}

async function finishRun(s) {
  stopRunning();
  S.msg = null;
  S.resultFresh = true;
  applyStatus(s);
  if (s.lastRun && s.lastRun.ok) {
    const ok = await loadMenus();   // 선택한 카페는 그대로 두고 목록만 새로 불러와요
    if (!ok && S.data) {
      S.msg = { tone: "warn", text: "갱신은 끝났지만 새 목록을 화면에 불러오지 못했어요.", help: "화면을 새로고침(F5)해 보세요." };
    }
  }
  renderRefresh();
}

// ----- 버튼 누르기 -----
async function onRefresh() {
  if (S.running) return;                        // 갱신 중에는 눌러도 아무 일도 없어요 (중복 방지)
  const left = cooldownLeft();
  if (left > 0) {                               // 쿨다운 중에 눌러도 무반응이 아니라 이유를 알려줘요 (role=status 영역)
    S.msg = { tone: "warn", text: "방금 갱신했어요. " + fmtLeft(left) + " 뒤에 다시 누를 수 있어요." };
    renderRefresh();
    return;
  }
  if (S.serverDown) return;                     // 서버가 꺼져 있으면 위쪽 안내의 '다시 확인'을 쓰게 해요
  S.running = true;                             // await 전에 바로 잠가서 빠른 두 번 클릭도 막아요
  S.msg = null; S.resultFresh = true;
  const t0 = Date.now();
  S.runStart = t0;
  renderRefresh();
  ensureTick();

  let r;
  try {
    r = await api("/api/refresh", { method: "POST", headers: { "X-Requested-With": "cafe-local" } });
  } catch (e) {
    S.running = false;
    setServerDown(true);   // 안내는 위쪽 '서버가 꺼져 있어요' 박스가 맡아요 (같은 말을 두 번 쓰지 않아요)
    renderRefresh();
    return;
  }
  setServerDown(false);
  if (r.status === 202) { beginRunning(t0, true); return; }
  if (r.status === 409) {
    S.msg = null;
    beginRunning(t0 - 1000, false);
    return;
  }
  S.running = false;
  if (r.status === 429) {
    const sec = Number(r.body && r.body.retryAfterSeconds);
    startCooldown(sec > 0 ? Math.ceil(sec) : 300);
    // 서버 문구의 남은 시간은 금방 낡아서, 줄어드는 숫자는 버튼 옆 카운트다운으로만 보여줘요
    S.msg = { tone: "warn", text: "방금 갱신해서 잠시 쉬는 중이에요. 공식 사이트에 부담을 주지 않도록 5분에 한 번만 갱신할 수 있어요. 버튼 옆 시간이 끝나면 다시 눌러 주세요." };
  } else if (r.status === 403) {
    S.msg = { tone: "error", text: bodyMsg(r.body, "서버가 이 요청을 허락하지 않았어요."), help: "화면을 새로고침(F5)한 뒤 다시 눌러 보세요. 그래도 안 되면 주소창이 " + location.origin + " 인지 확인해 주세요." };
  } else {
    S.msg = { tone: "error", text: bodyMsg(r.body, "갱신을 시작하지 못했어요."), help: "잠시 뒤 다시 눌러 보세요. 계속 안 되면 서버(검은 창)를 껐다 켜 주세요." };
  }
  renderRefresh();
}

$("refreshBtn").addEventListener("click", onRefresh);

// 다른 창을 보다가 돌아왔을 때, 쿨다운이나 서버 상태가 어긋났으면 다시 맞춰요
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && !S.running && (S.cooldownEnd || S.serverDown)) loadStatus();
});

// ---------- 시작 ----------
async function init() {
  await Promise.all([loadMenus(), loadStatus()]);
  renderAll();
  renderRefresh();
}
S.favs = readList(FAV_KEY);
S.favNames = readMap(NAMES_KEY);
S.follows = readList(FOLLOW_KEY);
S.notes = readNotes();
initVisit();
setupDialog();
renderRefresh();
init();

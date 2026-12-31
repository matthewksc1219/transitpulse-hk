"use strict";
/* 港行到站 TransitPulse HK — vanilla JS，無 build step。
   數據：官方開放 API 直連（CORS 已實測 *）；目錄索引建置時由 scripts/build_data.py 生成。
   私隱：定位只在裝置即時用，唔儲存唔上傳；收藏/設定/AI Key 只存裝置。 */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const L = window.TPLib;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- i18n ---------- */
const I18N = {
  tc: { skip:"跳去主要內容", appName:"港行到站", searchPh:"想去邊度？路線／車站／地址", statusLoading:"車務狀況載入中…",
    nextTrain:"下班車", nextBus:"下班巴士", plan:"最佳路線", bookmarks:"書籤", nearbyMap:"附近地圖", collapse:"收起", expand:"展開",
    fullscreen:"全屏", nearby:"附近", frequent:"常用", mtrTitle:"港鐵 · 輕鐵 · 港鐵巴士", lrtTitle:"輕鐵", mtrBusTitle:"港鐵巴士",
    busTitle:"九巴 · 龍運 · 城巴 · 嶼巴 · 小巴", busSearchPh:"輸入路線號碼，例如 968、A21、11、44", planTitle:"最佳路線", from:"起點", to:"終點",
    fromPh:"目前定位／車站／地址", toPh:"車站／地址／地點", swap:"交換", sortFast:"最快", sortWalk:"最少步行",
    sortTransfer:"最少轉車", sortCheap:"最平", sortAccess:"無障礙優先", planGo:"搵最佳路線", aiExplain:"AI 白話解釋",
    planNote:"步行時間以直線距離估算；等候以班距／即時到站估算，唔係保證。", meTitle:"我的",
    tabHome:"主頁", tabMtr:"港鐵", tabBus:"巴士", tabPlan:"規劃", tabMe:"我的",
    locating:"定位中…", locDenied:"未取得定位。你可以搜尋車站／路線，或者撳掣再試定位。",
    locRetry:"再試定位", locManual:"手動搜尋", nearestStation:"最近車站", walk:"步行", minutes:"分鐘",
    leaveIn:"幾時出門", leaveNow:"而家出門", leaveMissed:"呢班趕唔切，睇下一班", buffer:"緩衝",
    updated:"更新", source:"來源", noService:"暫無班次", suspended:"服務暫停", fetchFail:"取唔到資料，請稍後再試",
    lastTrainPassed:"尾班可能已過（按時間表）", fav:"收藏", unfav:"取消收藏", share:"分享", setFrom:"設為起點", setTo:"設為終點",
    direction:"方向", fare:"車費", fullFare:"全程車費", firstLast:"首／尾班（時間表）", headway:"約每", alight:"落車提示",
    soon:"即將到站", platform:"月台", towards:"往", arriving:"即將抵達", scheduled:"原定班次",
    general:"一般", advanced:"進階", simpleMode:"一般模式", advMode:"進階模式",
    earliest:"最早到達", byDist:"最近距離", addPlace:"加常用地點", home:"屋企", work:"公司", school:"學校",
    planVia:"中途點（可選）", departAt:"幾點出發", arriveBy:"幾點前到達", now:"而家",
    tightTransfer:"接駁好緊", backup:"後備方案", tripHistory:"行程記錄", retrip:"一撳重搭", clear:"清除",
    startTrip:"開始行程", inTrip:"行程進行中", nextStop:"下一站", etaDest:"預計到達",
    aiTitle:"AI 問路助手", aiNote:"AI 只解釋本機算好嘅真方案，唔會自己作時間。", aiLocal:"本機模式",
    settings:"設定", language:"語言", fontSize:"字體大小", theme:"深色／OLED", contrast:"高對比", motion:"減少動畫",
    notify:"到站／落車通知", vibrate:"震動", smartFav:"智能常用（本機）", powerSave:"省電模式（減少刷新）",
    dataHealth:"數據健康燈", dataSources:"資料來源與日期", reportErr:"回報錯誤", about:"關於與限制",
    morning:"晨早一覽", weatherWarn:"天氣警告", noWarn:"現時無天氣警告", incidents:"交通事故",
    lastResult:"上次結果", offline:"離線，顯示上次結果", install:"加入主畫面", close:"關閉",
    total:"總時間", walkTotal:"步行", waitTotal:"等候（估）", transfers:"轉車", fareTotal:"車費合計",
    fareDetail:"車費明細", fareNA:"未提供", steps:"逐步指引", openNav:"步行導航交地圖 App",
    glance:"👀 鄰近一眼睇晒", nearbyLife:"附近生活", nearbyStops:"📍 附近車站", routes:"路線", nearbyBus:"⚡ 附近最近巴士", busStops:"📍 附近巴士站", searchRoute:"搜尋路線", moreOptions:"更多選項", posBtn:"📍 目前位置", viaPh:"例如：先去學校", listView:"列表", gridView:"九宮格", showMap:"顯示", prefModes:"交通偏好", onlyMtr:"只搭港鐵", noBus:"唔搭巴士", allModes:"全部交通",
  },
  sc: { skip:"跳去主要内容", appName:"港行到站", searchPh:"想去哪里？路线／车站／地址", statusLoading:"车务状况载入中…",
    nextTrain:"下班车", nextBus:"下班巴士", plan:"最佳路线", bookmarks:"书签", nearbyMap:"附近地图", collapse:"收起", expand:"展开",
    fullscreen:"全屏", nearby:"附近", frequent:"常用", mtrTitle:"港铁 · 轻铁 · 港铁巴士", lrtTitle:"轻铁", mtrBusTitle:"港铁巴士",
    busTitle:"九巴 · 龙运 · 城巴 · 屿巴 · 小巴", busSearchPh:"输入路线号码，例如 968、A21、1", planTitle:"最佳路线", from:"起点", to:"终点",
    fromPh:"目前定位／车站／地址", toPh:"车站／地址／地点", swap:"交换", sortFast:"最快", sortWalk:"最少步行",
    sortTransfer:"最少转车", sortCheap:"最平", sortAccess:"无障碍优先", planGo:"找最佳路线", aiExplain:"AI 白话解释",
    planNote:"步行时间以直线距离估算；等候以班距／即时到站估算，不是保证。", meTitle:"我的",
    tabHome:"主页", tabMtr:"港铁", tabBus:"巴士", tabPlan:"规划", tabMe:"我的",
    locating:"定位中…", locDenied:"未取得定位。你可以搜寻车站／路线，或按按钮再试定位。",
    locRetry:"再试定位", locManual:"手动搜寻", nearestStation:"最近车站", walk:"步行", minutes:"分钟",
    leaveIn:"何时出门", leaveNow:"现在出门", leaveMissed:"这班赶不及，看下一班", buffer:"缓冲",
    updated:"更新", source:"来源", noService:"暂无班次", suspended:"服务暂停", fetchFail:"取不到资料，请稍后再试",
    lastTrainPassed:"尾班可能已过（按时间表）", fav:"收藏", unfav:"取消收藏", share:"分享", setFrom:"设为起点", setTo:"设为终点",
    direction:"方向", fare:"车费", fullFare:"全程车费", firstLast:"首／尾班（时间表）", headway:"约每", alight:"下车提示",
    soon:"即将到站", platform:"月台", towards:"往", arriving:"即将抵达", scheduled:"原定班次",
    general:"一般", advanced:"进阶", simpleMode:"一般模式", advMode:"进阶模式",
    earliest:"最早到达", byDist:"最近距离", addPlace:"加常用地点", home:"家里", work:"公司", school:"学校",
    planVia:"中途点（可选）", departAt:"几点出发", arriveBy:"几点前到达", now:"现在",
    tightTransfer:"接驳很紧", backup:"后备方案", tripHistory:"行程记录", retrip:"一按重搭", clear:"清除",
    startTrip:"开始行程", inTrip:"行程进行中", nextStop:"下一站", etaDest:"预计到达",
    aiTitle:"AI 问路助手", aiNote:"AI 只解释本机算好的真方案，不会自己作时间。", aiLocal:"本机模式",
    settings:"设置", language:"语言", fontSize:"字体大小", theme:"深色／OLED", contrast:"高对比", motion:"减少动画",
    notify:"到站／下车通知", vibrate:"震动", smartFav:"智能常用（本机）", powerSave:"省电模式（减少刷新）",
    dataHealth:"数据健康灯", dataSources:"资料来源与日期", reportErr:"回报错误", about:"关于与限制",
    morning:"晨早一览", weatherWarn:"天气警告", noWarn:"现时无天气警告", incidents:"交通事故",
    lastResult:"上次结果", offline:"离线，显示上次结果", install:"加入主画面", close:"关闭",
    total:"总时间", walkTotal:"步行", waitTotal:"等候（估）", transfers:"转车", fareTotal:"车费合计",
    fareDetail:"车费明细", fareNA:"未提供", steps:"逐步指引", openNav:"步行导航交地图 App",
    glance:"👀 邻近一眼看完", nearbyLife:"附近生活", nearbyStops:"📍 附近车站", routes:"路线", nearbyBus:"⚡ 附近最近巴士", busStops:"📍 附近巴士站", searchRoute:"搜寻路线", moreOptions:"更多选项", posBtn:"📍 目前位置", viaPh:"例如：先去学校", listView:"列表", gridView:"九宫格", showMap:"显示", prefModes:"交通偏好", onlyMtr:"只搭港铁", noBus:"不搭巴士", allModes:"全部交通",
  },
  en: { skip:"Skip to content", appName:"TransitPulse HK", searchPh:"Where to? Route / station / address", statusLoading:"Loading service status…",
    nextTrain:"Next train", nextBus:"Next bus", plan:"Best route", bookmarks:"Bookmarks", nearbyMap:"Nearby map", collapse:"Collapse", expand:"Expand",
    fullscreen:"Fullscreen", nearby:"Nearby", frequent:"Frequent", mtrTitle:"MTR · Light Rail · MTR Bus", lrtTitle:"Light Rail", mtrBusTitle:"MTR Bus",
    busTitle:"KMB · LWB · Citybus · NLB · Minibus", busSearchPh:"Route no., e.g. 968, A21, 1", planTitle:"Best route", from:"From", to:"To",
    fromPh:"Current location / station / address", toPh:"Station / address / place", swap:"Swap", sortFast:"Fastest", sortWalk:"Least walk",
    sortTransfer:"Fewest transfers", sortCheap:"Cheapest", sortAccess:"Step-free first", planGo:"Find best route", aiExplain:"AI plain explanation",
    planNote:"Walking estimated from straight-line distance; waiting estimated from headway/live ETA, not guaranteed.", meTitle:"Me",
    tabHome:"Home", tabMtr:"MTR", tabBus:"Bus", tabPlan:"Plan", tabMe:"Me",
    locating:"Locating…", locDenied:"No location yet. Search a station/route, or tap to retry.",
    locRetry:"Retry location", locManual:"Search manually", nearestStation:"Nearest station", walk:"Walk", minutes:"min",
    leaveIn:"When to leave", leaveNow:"Leave now", leaveMissed:"Too tight for this one — next departure", buffer:"buffer",
    updated:"Updated", source:"Source", noService:"No departures", suspended:"Service suspended", fetchFail:"Could not fetch data, try again",
    lastTrainPassed:"Last service may have passed (timetable)", fav:"Save", unfav:"Saved", share:"Share", setFrom:"Set as start", setTo:"Set as destination",
    direction:"Direction", fare:"Fare", fullFare:"Full fare", firstLast:"First/last (timetable)", headway:"every ~", alight:"Alight alert",
    soon:"Arriving soon", platform:"Platform", towards:"to", arriving:"Arriving", scheduled:"Scheduled",
    general:"Simple", advanced:"Advanced", simpleMode:"Simple mode", advMode:"Advanced mode",
    earliest:"Earliest arrival", byDist:"Nearest", addPlace:"Add place", home:"Home", work:"Work", school:"School",
    planVia:"Via (optional)", departAt:"Depart at", arriveBy:"Arrive by", now:"Now",
    tightTransfer:"Tight connection", backup:"Backup plan", tripHistory:"Trip history", retrip:"Ride again", clear:"Clear",
    startTrip:"Start trip", inTrip:"Trip in progress", nextStop:"Next stop", etaDest:"ETA",
    aiTitle:"AI route assistant", aiNote:"AI only explains locally computed real plans; it never invents times.", aiLocal:"On-device mode",
    settings:"Settings", language:"Language", fontSize:"Font size", theme:"Dark / OLED", contrast:"High contrast", motion:"Reduce motion",
    notify:"Arrival / alight notifications", vibrate:"Vibration", smartFav:"Smart frequent (on-device)", powerSave:"Power save (less refresh)",
    dataHealth:"Data health", dataSources:"Data sources & dates", reportErr:"Report error", about:"About & limits",
    morning:"Morning glance", weatherWarn:"Weather warnings", noWarn:"No weather warnings now", incidents:"Traffic incidents",
    lastResult:"Last result", offline:"Offline — showing last result", install:"Add to home screen", close:"Close",
    total:"Total", walkTotal:"Walk", waitTotal:"Wait (est.)", transfers:"Transfers", fareTotal:"Total fare",
    fareDetail:"Fare breakdown", fareNA:"Not provided", steps:"Step by step", openNav:"Walking nav in map app",
    glance:"👀 Nearby at a glance", nearbyLife:"Nearby life", nearbyStops:"📍 Nearby stops", routes:"Routes", nearbyBus:"⚡ Next buses near you", busStops:"📍 Nearby bus stops", searchRoute:"Search route", moreOptions:"More options", posBtn:"📍 Current location", viaPh:"e.g. via school", listView:"List", gridView:"Grid", showMap:"Show", prefModes:"Mode preference", onlyMtr:"MTR only", noBus:"No bus", allModes:"All modes",
  },
};
const store = {
  get(k, d) { try { const v = localStorage.getItem("tp_" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("tp_" + k, JSON.stringify(v)); } catch {} },
};
const S = {
  lang: store.get("lang", "tc"), mode: store.get("mode", "simple"),
  font: store.get("font", "normal"), theme: store.get("theme", "auto"),
  contrast: store.get("contrast", false), motion: store.get("motion", false),
  powerSave: store.get("powerSave", false), notify: store.get("notify", false), elder: store.get("elder", false),
  vibrate: store.get("vibrate", false), smart: store.get("smart", true),
  morning: store.get("morning", true), pref: store.get("pref", "all"),
  favs: store.get("favs", []), places: store.get("places", []),
  recent: store.get("recent", []), recentPlaces: store.get("recentPlaces", []), trips: store.get("trips", []),
  usage: store.get("usage", {}), reports: store.get("reports", []),
  aiSlots: store.get("aiSlots", []), // [{provider,model,key}] 只存裝置
  pos: null, posState: "idle", view: "home", nearbySort: "earliest", radius: store.get("radius", 500),
  mapFilter: new Set(["mtr", "lrt", "mtrbus", "kmb", "ctb", "nlb", "gmb"]),
  data: {}, health: {}, lastPlans: null, planSort: "fast",
  planFrom: null, planTo: null, planVia: null, trip: null, alight: null,
};
const t = k => (I18N[S.lang] && I18N[S.lang][k]) || I18N.tc[k] || k;
const tri = (tc, sc, en) => S.lang === "en" ? en : S.lang === "sc" ? sc : tc;
const nameOf = o => S.lang === "en" ? (o.en || o.tc) : S.lang === "sc" ? (o.sc || o.tc) : o.tc;
function applyI18n() {
  document.documentElement.lang = S.lang === "en" ? "en" : S.lang === "sc" ? "zh-Hans" : "zh-Hant-HK";
  $$("[data-i18n]").forEach(el => el.textContent = t(el.dataset.i18n));
  $$("[data-i18n-ph]").forEach(el => el.placeholder = t(el.dataset.i18nPh));
  const bl = $("#btn-lang"); if (bl) bl.textContent = S.lang === "tc" ? "繁" : S.lang === "sc" ? "简" : "EN";
  const bm = $("#btn-mode"); if (bm) bm.textContent = S.mode === "simple" ? t("general") : t("advanced");
  $$("#radius-chips button").forEach(b => {
    const r = +b.dataset.radius;
    b.textContent = r >= 1000 ? (r / 1000) + tri("公里", "公里", " km") : r + tri("米", "米", " m");
  });
}
function applyPrefs() {
  const h = document.documentElement;
  h.dataset.mode = S.mode; h.dataset.font = S.font;
  const dark = S.theme === "dark" || (S.theme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  h.dataset.theme = dark ? "dark" : "light";
  h.dataset.contrast = S.contrast ? "high" : "";
  h.dataset.motion = S.motion ? "reduce" : ""; h.dataset.elder = S.elder ? "1" : "";
  applyI18n();
}

/* ---------- 數據載入（平行、快取、去重、逾時） ---------- */
const inflight = new Map(), etaCache = new Map();
async function fetchJSON(url, opts = {}) {
  const key = (opts.method || "GET") + url + (opts.body || "");
  if (inflight.has(key)) return inflight.get(key);
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeout || 8000);
    const t0 = performance.now();
    try {
      const { timeout: _t, health: _h, ...fetchOpts } = opts;
      const r = await fetch(url, { ...fetchOpts, signal: ctrl.signal,
        headers: { ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const d = await r.json();
      if (opts.health) S.health[opts.health] = { ok: true, at: Date.now(), ms: Math.round(performance.now() - t0) };
      return d;
    } catch (e) {
      if (opts.health) S.health[opts.health] = { ok: false, at: Date.now(), err: String(e.message || e) };
      throw e;
    } finally { clearTimeout(timer); inflight.delete(key); }
  })();
  inflight.set(key, p);
  return p;
}
async function loadData(name) {
  if (S.data[name]) return S.data[name];
  const t0 = performance.now();
  S.data[name] = await fetchJSON("data/" + name + ".json");
  S.health["index_" + name] = { ok: true, at: Date.now(), ms: Math.round(performance.now() - t0) };
  return S.data[name];
}
const loadAll = () => Promise.all([loadData("rail"), loadData("kmb"), loadData("ctb"), loadData("td"), loadData("meta"), loadData("nlb"), loadData("gmb")]);

/* ---------- 七類 ETA 引擎（港鐵/輕鐵/港鐵巴士/九巴龍運/城巴/嶼巴/專線小巴） ---------- */
const API = {
  mtr: (line, sta) => `https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php?line=${line}&sta=${sta}&lang=${S.lang === "en" ? "EN" : "TC"}`,
  lrt: id => `https://rt.data.gov.hk/v1/transport/mtr/lrt/getSchedule?station_id=${id}&with_special=1`,
  mtrbus: "https://rt.data.gov.hk/v1/transport/mtr/bus/getSchedule",
  kmbStopEta: id => `https://data.etabus.gov.hk/v1/transport/kmb/stop-eta/${id}`,
  kmbEta: (id, route, st) => `https://data.etabus.gov.hk/v1/transport/kmb/eta/${id}/${route}/${st}`,
  ctbStopEta: id => `https://rt.data.gov.hk/v1/transport/batch/stop-eta/CTB/${id}`,
  ctbEta: (id, route) => `https://rt.data.gov.hk/v2/transport/citybus/eta/CTB/${id}/${route}`,
  nlbStopEta: id => `https://rt.data.gov.hk/v1/transport/batch/stop-eta/NLB/${id}?lang=${S.lang === "en" ? "en" : S.lang === "sc" ? "zh-hans" : "zh-hant"}`,
  gmbStopEta: id => `https://data.etagmb.gov.hk/eta/stop/${id}`,
  traffic: "https://resource.data.one.gov.hk/td/en/specialtrafficnews.xml",
  hkoWarn: "https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=",
  hko: type => `https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=${type}&lang=${S.lang === "en" ? "en" : S.lang === "sc" ? "sc" : "tc"}`,
  als: q => `https://www.als.gov.hk/lookup?q=${encodeURIComponent(q)}&n=10`,
};
function cacheEta(key, val) { etaCache.set(key, { val, at: Date.now() }); store.set("etaCache", { [key]: { val, at: Date.now() } }); return val; }
function cachedEta(key) { return etaCache.get(key) || store.get("etaCache", {})[key] || null; }
/* 舊 ETA 標示：任何一部分係快取/失敗後備或過時，都要標「上次結果＋時間」唔好扮即時 */
function etaStaleInfo(parts) {
  const list = (parts || []).filter(Boolean);
  if (!list.length) return null;
  const oldest = Math.min(...list.map(p => p.at || Date.now()));
  const fromCache = list.some(p => p.cached || (p.error && p.list && p.list.length));
  if (!fromCache && L.staleLevel(oldest) === "fresh") return null;
  return { at: oldest, minsAgo: Math.max(1, Math.round((Date.now() - oldest) / 60000)) };
}
function etaStaleHtml(parts) {
  const s = etaStaleInfo(parts);
  if (!s) return "";
  return `<p class="fineprint stale-note">⚠ ${t("lastResult")} ${L.clockOf(new Date(s.at).toISOString())}` +
    tri(`（${s.minsAgo} 分鐘前，唔係即時）`, `（${s.minsAgo} 分钟前，不是即时）`, ` (${s.minsAgo} min ago, not live)`) + `</p>`;
}

async function etaMtrStation(code) {
  const rail = S.data.rail, st = rail.stations[code];
  const out = [], fetchedAt = Date.now();
  // 一綫失敗（例如 429）唔好拖死全站其他綫
  const settled = await Promise.allSettled(st.lines.map(async line => {
    const d = await fetchJSON(API.mtr(line, code), { health: "mtr" });
    const node = d.data && d.data[`${line}-${code}`];
    if (!node) return;
    for (const dir of ["UP", "DOWN"]) for (const tr of node[dir] || []) {
      // valid/ttnt 官方字典標 dummy，但 ttnt 係官方顯示分鐘；valid=N 唔代表冇車（機場快綫香港站實測），唔好隱藏
      const dest = rail.stations[tr.dest];
      const ttnt = parseInt(tr.ttnt, 10);
      out.push({ mode: "mtr", op: "MTR", line, dir, route: rail.lineInfo[line][S.lang === "en" ? 1 : 0],
        destTc: dest ? dest.tc : tr.dest, destEn: dest ? dest.en : tr.dest, plat: tr.plat,
        eta: tr.time.replace(" ", "T") + "+08:00",
        minsAtFetch: isNaN(ttnt) ? null : ttnt, fetchedAt,
        delay: d.isdelay === "Y", remark: d.isdelay === "Y" ? (S.lang === "en" ? "Delayed" : "延誤") : "",
        alert: d.status !== 1 && d.message && d.message !== "successful" ? d.message : "" });
    }
  }));
  if (!out.length && settled.every(x => x.status === "rejected")) throw settled[0].reason;
  return out.sort((a, b) => new Date(a.eta) - new Date(b.eta));
}
async function etaLrtStop(id) {
  const d = await fetchJSON(API.lrt(id), { health: "lrt" });
  const out = [], fetchedAt = Date.now();
  const flipPhaseMs = L.lrtFlipPhaseMs(d.system_time);
  for (const p of d.platform_list || []) for (const r of p.route_list || []) {
    const mins = L.parseLrtMins(r.time_en, r.time_ch);
    if (mins === null) continue; // "-" 已離站/無資料，官方唔顯示，唔好排第一顯示「—」
    out.push({ mode: "lrt", op: "LRT", route: r.route_no, dir: String(p.platform_id), plat: p.platform_id,
      destTc: r.dest_ch, destEn: r.dest_en, minsAtFetch: mins, fetchedAt, flipPhaseMs,
      eta: new Date(fetchedAt + mins * 60000).toISOString(),
      remark: r.routeRemarkChi2 || r.additionalInfo1 || "" });
  }
  return out.sort((a, b) => a.minsAtFetch - b.minsAtFetch);
}
async function etaMtrBusRoute(route) {
  const d = await fetchJSON(API.mtrbus, { method: "POST", health: "mtrbus",
    body: JSON.stringify({ language: S.lang === "en" ? "en" : "zh", routeName: route }) });
  return d; // {busStop:[{busStopId,bus:[{arrivalTimeText,arrivalTimeInSecond,departureTimeText,isSuspended}]}]}
}
function mtrBusStopEta(d, stopId) {
  const bs = (d.busStop || []).find(x => x.busStopId === stopId);
  if (!bs) return { list: [], suspended: false };
  const fetchedAt = Date.now();
  const list = (bs.bus || []).map(b => {
    const mins = L.mtrBusMins(b.arrivalTimeInSecond, b.departureTimeInSecond);
    const sec = parseInt(b.arrivalTimeInSecond, 10), dep = parseInt(b.departureTimeInSecond, 10);
    const useSec = sec >= 0 && sec < 7200 ? sec : dep >= 0 && dep < 7200 ? dep : null;
    return { mins, minsAtFetch: mins, fetchedAt,
             eta: useSec === null ? null : new Date(fetchedAt + useSec * 1000).toISOString(),
             text: b.arrivalTimeText || b.departureTimeText || "", scheduled: b.isScheduled === "1",
             delay: b.isDelayed === "1" };
  }).filter(x => x.mins !== null).sort((a, b) => a.mins - b.mins);
  return { list, suspended: bs.isSuspended === "1" };
}
async function etaKmbStop(id) {
  const d = await fetchJSON(API.kmbStopEta(id), { health: "kmb" });
  return (d.data || []).filter(x => x.eta).map(x => ({ mode: "kmb", op: x.co || "KMB", route: x.route,
    dir: x.dir, serviceType: x.service_type, seq: x.seq, destTc: x.dest_tc, destEn: x.dest_en, destSc: x.dest_sc,
    eta: x.eta, remark: x.rmk_tc, scheduled: /原定|Scheduled/.test(x.rmk_tc + x.rmk_en) }));
}
async function etaCtbStop(id) {
  const d = await fetchJSON(API.ctbStopEta(id), { health: "ctb" });
  return (d.data || []).filter(x => x.eta).map(x => {
    const rt = S.data.ctb.routes[x.route];
    return { mode: "ctb", op: "CTB", route: x.route, dir: x.dir, seq: x.seq,
      destTc: rt ? (x.dir === "O" ? rt[1] : rt[0]) : x.dest, destEn: rt ? (x.dir === "O" ? rt[3] : rt[2]) : x.dest,
      eta: x.eta, remark: x.rmk || "" };
  });
}
async function etaBusRouteStop(op, stopId, route, serviceType) {
  if (op === "CTB") {
    const d = await fetchJSON(API.ctbEta(stopId, route), { health: "ctb" });
    return (d.data || []).filter(x => x.eta).map(x => ({ mode: "ctb", op, route, dir: x.dir, seq: x.seq,
      destTc: x.dest_tc, destEn: x.dest_en, eta: x.eta, remark: x.rmk_tc }));
  }
  const d = await fetchJSON(API.kmbEta(stopId, route, serviceType || 1), { health: "kmb" });
  return (d.data || []).filter(x => x.eta).map(x => ({ mode: "kmb", op: x.co || "KMB", route, dir: x.dir,
    serviceType: x.service_type, seq: x.seq, destTc: x.dest_tc, destEn: x.dest_en, eta: x.eta, remark: x.rmk_tc,
    scheduled: /原定|Scheduled/.test((x.rmk_tc || "") + (x.rmk_en || "")) }));
}

async function etaNlbStop(id) {
  // 嶼巴官方 batch stop-eta：一站全部路線；noGPS=1 即按時間表推算（原定班次），唔扮實時 GPS
  const d = await fetchJSON(API.nlbStopEta(id), { health: "nlb" });
  const routes = (S.data.nlb || {}).routes || {};
  return (d.data || []).filter(x => x.eta).map(x => {
    const match = Object.values(routes).find(r => r[0] === x.route && (r[2] === x.dest || r[5] === x.dest || r[4] === x.dest));
    return { mode: "nlb", op: "NLB", route: x.route, dir: x.dest,
      destTc: match ? match[2] : x.dest, destEn: match ? match[4] : x.dest, destSc: match ? match[6] : x.dest,
      eta: x.eta, scheduled: String(x.noGPS) === "1",
      remark: [x.routeVariantName, String(x.wheelChair) === "1" ? "♿" : ""].filter(Boolean).join(" ") };
  });
}
async function etaGmbStop(id) {
  // 專線小巴官方 ETA（運輸署）：一站全部路線方向；remarks「未開出」= 原定班次
  const d = await fetchJSON(API.gmbStopEta(id), { health: "gmb" });
  const routes = (S.data.gmb || {}).routes || {}, out = [];
  for (const row of d.data || []) {
    const r = routes[String(row.route_id)]; if (!r) continue;
    const dir = r[3][String(row.route_seq)]; if (!dir) continue;
    for (const e of row.eta || []) {
      if (!e.timestamp) continue;
      out.push({ mode: "gmb", op: "GMB", route: r[1], routeId: String(row.route_id),
        dir: String(row.route_seq), region: r[0],
        destTc: dir[1], destEn: dir[3], destSc: dir[5], eta: e.timestamp,
        scheduled: /未開出|未开出|Scheduled/.test((e.remarks_tc || "") + (e.remarks_en || "")),
        remark: e.remarks_tc && !/未開出/.test(e.remarks_tc) ? e.remarks_tc : "" });
    }
  }
  return out;
}

/* ---------- 車站宇宙與附近 ---------- */
const uniqModes = stops => [...new Set(stops.map(s => s.mode))];
const MODE_LABEL = { mtr: "港鐵", lrt: "輕鐵", mtrbus: "港鐵巴士", kmb: "九巴", ctb: "城巴", nlb: "嶼巴", gmb: "專線小巴" };
const MODE_ICON = { mtr: "🚇", lrt: "🚈", mtrbus: "🚐", kmb: "🚌", ctb: "🚍", nlb: "🏝️", gmb: "🚐" };
function allStops() {
  if (S._stops) return S._stops;
  if (!S.data.rail || !S.data.kmb || !S.data.ctb) return [];
  const out = [], { rail, kmb, ctb } = S.data;
  for (const [code, s] of Object.entries(rail.stations))
    if (s.lat) out.push({ key: "mtr:" + code, mode: "mtr", id: code, tc: s.tc + "站", en: s.en + " Station", lat: s.lat, lon: s.lon });
  for (const [id, s] of Object.entries(rail.lrtStops))
    if (s.lat) out.push({ key: "lrt:" + id, mode: "lrt", id, tc: s.tc + "輕鐵站", en: s.en + " LRT Stop", lat: s.lat, lon: s.lon });
  const mbSeen = new Map();
  for (const [id, s] of Object.entries(rail.busStops)) {
    const k = s[0] + "|" + s[2].toFixed(3) + "|" + s[3].toFixed(3);
    if (!mbSeen.has(k)) mbSeen.set(k, { key: "mtrbus:" + id, mode: "mtrbus", id, tc: s[0], en: s[1], lat: s[2], lon: s[3], stopIds: [] });
    mbSeen.get(k).stopIds.push(id);
  }
  out.push(...mbSeen.values());
  for (const [id, s] of Object.entries(kmb.stops))
    out.push({ key: "kmb:" + id, mode: "kmb", id, tc: s[0], en: s[1], sc: s[2], lat: s[3], lon: s[4] });
  for (const [id, s] of Object.entries(ctb.stops))
    out.push({ key: "ctb:" + id, mode: "ctb", id, tc: s[0], en: s[1], sc: s[2], lat: s[3], lon: s[4] });
  for (const [id, s] of Object.entries((S.data.nlb || {}).stops || {}))
    out.push({ key: "nlb:" + id, mode: "nlb", id, tc: s[0], en: s[1], sc: s[2], lat: s[3], lon: s[4] });
  for (const [id, s] of Object.entries((S.data.gmb || {}).stops || {}))
    out.push({ key: "gmb:" + id, mode: "gmb", id, tc: s[0], en: s[1], sc: s[2], lat: s[3], lon: s[4] });
  return S._stops = out;
}
function nearbyStops(pos, limit) {
  return allStops().filter(s => S.mapFilter.has(s.mode))
    .map(s => ({ ...s, dist: L.haversine(pos, s) }))
    .sort((a, b) => a.dist - b.dist).slice(0, limit || 60);
}
const etaMem = new Map();
async function stopEtas(stop) {
  const hit = etaMem.get(stop.key);
  const ttl = (stop.mode === "lrt" || stop.mode === "mtr") ? 15000 : 30000;
  if (hit && Date.now() - hit.at < ttl) return hit;
  try {
    let list = [];
    if (stop.mode === "mtr") list = await etaMtrStation(stop.id);
    else if (stop.mode === "lrt") list = await etaLrtStop(stop.id);
    else if (stop.mode === "kmb") list = await etaKmbStop(stop.id);
    else if (stop.mode === "ctb") list = await etaCtbStop(stop.id);
    else if (stop.mode === "nlb") list = await etaNlbStop(stop.id);
    else if (stop.mode === "gmb") list = await etaGmbStop(stop.id);
    else if (stop.mode === "mtrbus") {
      const routes = routesAtMtrBusStop(stop);
      const parts = await Promise.all(routes.slice(0, 6).map(async r => {
        const d = await etaMtrBusRoute(r.route);
        const { list: l, suspended } = mtrBusStopEta(d, r.sid); // API 冇呢個方向站就冇班次，唔借另一方向
        return l.map(x => ({ mode: "mtrbus", op: "MTR Bus", route: r.route, dir: r.dir,
          destTc: r.destTc, destEn: r.destEn, eta: x.eta, minsAtFetch: x.minsAtFetch, fetchedAt: x.fetchedAt, suspended, scheduled: x.scheduled }));
      }));
      list = parts.flat();
    }
    // 聯營合併：巴士同路線同方向去重
    if (stop.mode === "kmb" || stop.mode === "ctb") list = L.mergeJointEtas(list);
    list.sort((a, b) => new Date(a.eta) - new Date(b.eta));
    const out = { list, at: Date.now(), error: null }; etaMem.set(stop.key, out);
    cacheEta("stop:" + stop.key, list); return out;
  } catch (e) {
    const c = cachedEta("stop:" + stop.key);
    return { list: c ? c.val : [], at: c ? c.at : Date.now(), error: e, cached: !!c };
  }
}
function routesAtMtrBusStop(stop) {
  const out = [];
  for (const [route, r] of Object.entries(S.data.rail.busRoutes))
    for (const [dir, ids] of Object.entries(r.dirs)) {
      // 方向專屬站 ID：唔可以用另一方向嘅站 ID 查班次
      // （舊 bug：K54A 兩方向共用 D010，往兆康同往和田都顯示 41 分鐘）
      const sid = ids.find(id => stop.stopIds.includes(id));
      if (sid) {
        const last = S.data.rail.busStops[ids[ids.length - 1]];
        out.push({ route, dir, sid, destTc: last ? last[0] : r.tc, destEn: last ? last[1] : r.en });
      }
    }
  return out;
}
function etaRowHtml(e, showRoute = true) {
  const mins = L.displayMins(e);
  const soon = mins !== null && mins <= 3;
  const dest = S.lang === "en" ? e.destEn : S.lang === "sc" ? (e.destSc || e.destTc) : e.destTc;
  const ops = e.ops ? e.ops.join("+") : e.op;
  return `<div class="eta-row">
    ${showRoute ? `<span class="route-no">${esc(e.route)}</span>` : ""}
    <span class="eta-dest">${esc(t("towards"))} ${esc(dest)}${e.plat ? ` · ${t("platform")} ${esc(e.plat)}` : ""}
      <small class="dist">${esc(ops)}${e.scheduled ? " · " + t("scheduled") : ""}${e.remark ? " · " + esc(e.remark) : ""}</small></span>
    <span class="eta-times"><b class="${soon ? "soon" : ""}" data-eta-epoch="${e.eta ? new Date(e.eta).getTime() : ""}" data-mins-at-fetch="${e.minsAtFetch ?? ""}" data-fetched-at="${e.fetchedAt ?? ""}" data-flip-phase="${e.flipPhaseMs ?? ""}">${soon ? "⚡" : ""}${esc(L.fmtEta(mins, S.lang))}</b>
      <small>${e.eta ? L.clockOf(e.eta) : ""}</small></span></div>`;
}

function compactEtaHtml(groups, limit = 3, showAll = false) {
  const rows = (showAll ? groups : groups.slice(0, limit)).map(g => {
    const e = g[0];
    const dest = S.lang === "en" ? e.destEn : S.lang === "sc" ? (e.destSc || e.destTc) : e.destTc;
    const ops = [...new Set(g.flatMap(x => x.ops || [x.op]))].join("+");
    const mins = g.map(x => L.displayMins(x));
    const sched = g.some(x => x.scheduled);
    return `<div class="compact-row">
      <button class="compact-main" data-compact-toggle aria-expanded="false" aria-label="${esc(e.route)} ${esc(dest || "")}">
        <span class="route-no">${esc(e.route)}</span>
        <span class="eta-dest">${esc(t("towards"))} ${esc(dest || "")}${e.plat ? ` · ${t("platform")} ${esc(e.plat)}` : ""}
          <small class="dist">${esc(ops)}${sched ? " · " + t("scheduled") : ""}</small>${stabilityBadge(e)}</span>
        <span class="compact-mins">${mins.map((m,i)=>`<strong class="${i===0?(m<=3?"soon-min first":"first"):""}" data-eta-epoch="${g[i].eta ? new Date(g[i].eta).getTime() : ""}" data-mins-at-fetch="${g[i].minsAtFetch ?? ""}" data-fetched-at="${g[i].fetchedAt ?? ""}" data-flip-phase="${g[i].flipPhaseMs ?? ""}">${esc(L.fmtEta(m,S.lang))}</strong>`).join("<span class=\"dot-sep\">・</span>")}</span>
      </button>
      <div class="compact-detail" hidden>${g.map(x => etaRowHtml(x)).join("")}</div>
    </div>`;
  }).join("");
  const more = !showAll && groups.length > limit
    ? `<button class="mini-btn show-all-routes" data-show-all>${tri(`顯示全部 ${groups.length} 條路線方向`,`显示全部 ${groups.length} 条路线方向`,`Show all ${groups.length} routes`)} ▾</button>` : "";
  return rows + more;
}

function groupEtas(list, perGroup = 3) {
  const g = new Map();
  for (const e of list) {
    const k = e.mode + "|" + e.route + "|" + e.dir + "|" + (e.destTc || "");
    if (!g.has(k)) g.set(k, []);
    if (g.get(k).length < perGroup) g.get(k).push(e);
  }
  return [...g.values()];
}

/* ---------- Toast / Alert / Sheet（popup 合併去重） ---------- */
let toastTimer, lastAlertKey = "", lastAlertAt = 0;
function toast(msg) {
  const el = $("#toast"); el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.hidden = true, 3400);
}
function alertCard(key, title, bodyHtml, actions) {
  const now = Date.now();
  if (key === lastAlertKey && now - lastAlertAt < 120000) return; // 去重，唔連環彈
  lastAlertKey = key; lastAlertAt = now;
  const el = $("#alert-card");
  el.innerHTML = `<strong id="alert-title">${esc(title)}</strong><div>${bodyHtml}</div>
    <div class="chips">${(actions || []).map((a, i) => `<button data-alert-act="${i}">${esc(a.label)}</button>`).join("")}
    <button data-alert-act="x">${t("close")}</button></div>`;
  el.hidden = false;
  el.querySelectorAll("[data-alert-act]").forEach(b => b.onclick = () => {
    el.hidden = true;
    const a = actions && actions[+b.dataset.alertAct];
    if (a && a.fn) a.fn();
  });
  if (S.vibrate && navigator.vibrate) navigator.vibrate([120, 60, 120]);
}
let sheetCleanup = null, lastFocus = null;
function openSheet(title, bodyHtml, onMount) {
  lastFocus = document.activeElement;
  $("#sheet-body").innerHTML = `<h2 id="sheet-title">${esc(title)}</h2>` + bodyHtml;
  $("#sheet").hidden = false; $("#sheet-backdrop").hidden = false;
  $("#sheet-close").focus();
  if (onMount) sheetCleanup = onMount($("#sheet-body")) || null;
}
function closeSheet() {
  $("#sheet").hidden = true; $("#sheet-backdrop").hidden = true;
  if (sheetCleanup) { sheetCleanup(); sheetCleanup = null; }
  if (lastFocus) lastFocus.focus();
}
$("#sheet-close").onclick = closeSheet;
$("#sheet-backdrop").onclick = closeSheet;
document.addEventListener("keydown", e => { if (e.key === "Escape") { closeSheet(); $("#alert-card").hidden = true; } });
(function sheetDrag() {
  let startY = null;
  const sheet = $("#sheet");
  sheet.addEventListener("touchstart", e => { if (sheet.scrollTop <= 0) startY = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener("touchmove", e => {
    if (startY !== null && e.touches[0].clientY - startY > 90) { closeSheet(); startY = null; }
  }, { passive: true });
})();

/* ---------- 地圖引擎（自寫 slippy map，OSM 圖磚＋標示，失敗有列表後備） ---------- */
class MiniMap {
  constructor(el, opts = {}) {
    this.el = el; this.center = opts.center || { lat: 22.35, lon: 114.15 }; this.zoom = opts.zoom || 15;
    this.markers = []; this.line = null; this.onTap = opts.onTap || null; this.me = null;
    el.innerHTML = `<div class="tiles"></div><svg class="route-line"></svg><div class="pins"></div>
      <div class="map-ctrl"><button data-z="1" aria-label="放大">＋</button><button data-z="-1" aria-label="縮小">－</button>
      <button data-loc="1" aria-label="我的位置">◎</button></div>
      <div class="attrib">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors</div>
      <div class="map-overlay" hidden></div>`;
    el.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { this.zoom = Math.min(18, Math.max(11, this.zoom + (+b.dataset.z))); this.render(); });
    el.querySelector("[data-loc]").onclick = () => { if (S.pos) { this.center = S.pos; this.render(); } else requestLocation(); };
    this.bindDrag(); this.render();
  }
  project(p) {
    const scale = 256 * 2 ** this.zoom;
    const x = (p.lon + 180) / 360 * scale;
    const y = (1 - Math.log(Math.tan(p.lat * Math.PI / 180) + 1 / Math.cos(p.lat * Math.PI / 180)) / Math.PI) / 2 * scale;
    const c = this.projectRaw(this.center);
    return { x: x - c.x + this.el.clientWidth / 2, y: y - c.y + this.el.clientHeight / 2 };
  }
  projectRaw(p) {
    const scale = 256 * 2 ** this.zoom;
    return { x: (p.lon + 180) / 360 * scale,
             y: (1 - Math.log(Math.tan(p.lat * Math.PI / 180) + 1 / Math.cos(p.lat * Math.PI / 180)) / Math.PI) / 2 * scale };
  }
  unproject(x, y) {
    const scale = 256 * 2 ** this.zoom, c = this.projectRaw(this.center);
    const px = c.x + x - this.el.clientWidth / 2, py = c.y + y - this.el.clientHeight / 2;
    const lon = px / scale * 360 - 180;
    const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * py / scale))) * 180 / Math.PI;
    return { lat, lon };
  }
  render() {
    if (!this.el.clientWidth || this.el.closest(".collapsed")) return; // 摺疊/隱藏唔載入圖磚，展開先載
    const z = this.zoom, c = this.projectRaw(this.center);
    const x0 = Math.floor((c.x - this.el.clientWidth / 2) / 256), x1 = Math.floor((c.x + this.el.clientWidth / 2) / 256);
    const y0 = Math.floor((c.y - this.el.clientHeight / 2) / 256), y1 = Math.floor((c.y + this.el.clientHeight / 2) / 256);
    let html = "";
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++)
      html += `<img class="tile" alt="" loading="lazy" src="https://tile.openstreetmap.org/${z}/${x}/${y}.png"
        style="left:${x * 256 - c.x + this.el.clientWidth / 2}px;top:${y * 256 - c.y + this.el.clientHeight / 2}px"
        onload="this.dataset.ok=1" onerror="this.style.display='none';this.dataset.err=1">`;
    this.el.querySelector(".tiles").innerHTML = html;
    this.tileTotal = (x1-x0+1)*(y1-y0+1);
    clearTimeout(this.tileTimer);
    this.tileTimer = setTimeout(() => {
      const imgs = [...this.el.querySelectorAll("img.tile")];
      const ok = imgs.filter(i => i.complete && i.naturalWidth > 0).length;
      const allDone = imgs.every(i => i.complete);
      if (!ok && imgs.length && allDone) this.showOverlay("🗺 地圖底圖載入唔到（網絡問題），附近車站列表喺下面照睇到。", "重試地圖", () => this.render());
      else if (!this.noPos) this.hideOverlay();
    }, 8000);
    const pins = this.el.querySelector(".pins");
    pins.innerHTML = this.markers.map((m, i) => {
      const p = this.project(m);
      if (p.x < -40 || p.y < -40 || p.x > this.el.clientWidth + 40 || p.y > this.el.clientHeight + 40) return "";
      return `<button class="pin" data-pin="${i}" style="left:${p.x}px;top:${p.y}px" aria-label="${esc(m.label || "")}">
        <span style="background:${m.color || "#d97706"}"><i>${m.icon || "●"}</i></span></button>`;
    }).join("") + (this.me ? (() => { const p = this.project(this.me);
      return `<div class="me-dot" style="left:${p.x}px;top:${p.y}px" aria-label="我的位置"></div>`; })() : "");
    pins.querySelectorAll("[data-pin]").forEach(b => b.onclick = ev => {
      ev.stopPropagation(); const m = this.markers[+b.dataset.pin]; if (m.onClick) m.onClick(m);
    });
    const svg = this.el.querySelector("svg.route-line");
    svg.setAttribute("viewBox", `0 0 ${this.el.clientWidth} ${this.el.clientHeight}`);
    svg.innerHTML = this.line ? `<polyline points="${this.line.map(p => { const q = this.project(p); return q.x + "," + q.y; }).join(" ")}"
      fill="none" stroke="#d97706" stroke-width="5" stroke-linejoin="round" stroke-opacity=".85"/>` : "";
  }
  showOverlay(msg, btnLabel, fn) {
    const ov = this.el.querySelector(".map-overlay"); if (!ov) return;
    ov.hidden = false;
    ov.innerHTML = `<p>${esc(msg)}</p>${btnLabel ? `<button class="primary map-overlay-btn">${esc(btnLabel)}</button>` : ""}`;
    const b = ov.querySelector(".map-overlay-btn"); if (b) b.onclick = fn;
  }
  hideOverlay() { const ov = this.el.querySelector(".map-overlay"); if (ov) ov.hidden = true; }
  bindDrag() {
    let drag = null, pinch = null, moved = false;
    const el = this.el;
    el.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY }; moved = false; el.setPointerCapture(e.pointerId); });
    el.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      const c = this.unproject(this.el.clientWidth / 2 - dx, this.el.clientHeight / 2 - dy);
      this.center = c; drag = { x: e.clientX, y: e.clientY }; this.render();
    });
    el.addEventListener("pointerup", e => {
      if (!moved && this.onTap && !e.target.closest(".pin,.map-ctrl")) {
        const r = el.getBoundingClientRect();
        this.onTap(this.unproject(e.clientX - r.left, e.clientY - r.top));
      }
      drag = null;
    });
    el.addEventListener("wheel", e => { e.preventDefault();
      this.zoom = Math.min(18, Math.max(11, this.zoom + (e.deltaY < 0 ? 1 : -1))); this.render(); }, { passive: false });
    el.addEventListener("touchmove", e => {
      if (e.touches.length === 2) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        if (pinch && Math.abs(d - pinch) > 40) { this.zoom = Math.min(18, Math.max(11, this.zoom + (d > pinch ? 1 : -1))); pinch = d; this.render(); }
        else pinch = d;
      }
    }, { passive: true });
    el.addEventListener("touchend", () => pinch = null);
  }
  fit(points) {
    if (!points.length) return;
    const lats = points.map(p => p.lat), lons = points.map(p => p.lon);
    this.center = { lat: (Math.min(...lats) + Math.max(...lats)) / 2, lon: (Math.min(...lons) + Math.max(...lons)) / 2 };
    const span = Math.max(Math.max(...lats) - Math.min(...lats), (Math.max(...lons) - Math.min(...lons)) * 0.9);
    this.zoom = span > 0.25 ? 11 : span > 0.12 ? 12 : span > 0.06 ? 13 : span > 0.03 ? 14 : span > 0.015 ? 15 : 16;
    this.render();
  }
}
let homeMap = null, planMap = null;
const MODE_COLOR = { mtr: "#c0392b", lrt: "#7c3aed", mtrbus: "#0891b2", kmb: "#dc2626", ctb: "#2563eb", nlb: "#b45309", gmb: "#16a34a" };

/* ---------- 定位（只在裝置即時用） ---------- */
function requestLocation(userInitiated) {
  // 用戶撳掣先算同意（onclick 傳入 event 都係用戶主動）；fresh 開頁唔自動彈定位
  if (userInitiated) store.set("locConsent", true);
  if (!navigator.geolocation) { S.posState = "unsupported"; renderHero(); return; }
  S.posState = "locating"; renderHero();
  navigator.geolocation.getCurrentPosition(
    p => { store.set("locConsent", true); S.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; S.posAccuracy = p.coords.accuracy; S.posState = "ok"; onLocated(); startWatch(); },
    e => { S.posState = e.code === 1 ? "denied" : "failed"; renderHero(); renderNearby(); },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
}
/* fresh 開頁：已同意過（本機記錄或瀏覽器已授權）先自動定位，否則先講明用途俾用戶揀 */
async function maybeAutoLocate() {
  if (store.get("locConsent", false)) { requestLocation(false); return; }
  S.posState = "consent"; renderHero(); renderNearby();
}
function locConsentHtml() {
  return `<div class="big">📍 ${tri("用定位睇附近車站？", "用定位看附近车站？", "Use location for nearby stops?")}</div>
    <p>${tri("定位用嚟計最近車站、步行距離同趕唔趕得切。", "定位用来计算最近车站、步行距离和赶不赶得及。", "Location works out nearest stops, walking distance and whether you can catch the next departure.")}</p>
    <p class="fineprint">${tri("私隱分層：① 定位只喺你部裝置即時計算，唔儲存、唔上傳；② 地址搜尋只傳你打嘅文字去地政總署；③ AI 只傳你打嘅文字同方案摘要，唔傳座標；④ 收藏／設定／Key 只存裝置；⑤ 交接去叫車平台唔會自動傳定位。",
      "隐私分层：① 定位只在你的装置即时计算，不储存、不上传；② 地址搜寻只传你打的文字去地政总署；③ AI 只传你打的文字和方案摘要，不传坐标；④ 收藏／设置／Key 只存装置；⑤ 交接去叫车平台不会自动传定位。",
      "Privacy, in layers: ① location is calculated on your device only — never stored or uploaded; ② address search sends only the text you type to the Lands Department; ③ AI receives only your text and a plan summary, never coordinates; ④ saves/settings/keys stay on-device; ⑤ handoffs never send your location automatically.")}</p>
    <div class="chips"><button class="primary" data-loc-consent>${tri("允許定位", "允许定位", "Allow location")}</button>
    <button data-loc-decline>${tri("唔用定位，手動搜尋", "不用定位，手动搜寻", "No location — search manually")}</button></div>`;
}
function bindLocConsent(root) {
  root.querySelectorAll("[data-loc-consent]").forEach(b => b.onclick = () => requestLocation(true));
  root.querySelectorAll("[data-loc-decline]").forEach(b => b.onclick = () => {
    S.posState = "manual"; renderHero(); renderNearby(); $("#global-search").focus();
  });
}
let watchId = null;
function startWatch() {
  if (watchId !== null || !navigator.geolocation) return;
  watchId = navigator.geolocation.watchPosition(p => {
    const np = { lat: p.coords.latitude, lon: p.coords.longitude };
    if (S.pos && L.haversine(S.pos, np) < 40) return; // 移動 40 米先刷新鄰近排
    S.pos = np; S.posAccuracy = p.coords.accuracy;
    if (S.view === "home" && !document.hidden) { renderHero(); renderNearby(); }
  }, () => {}, { enableHighAccuracy: false, maximumAge: 30000, timeout: 20000 });
}
async function onLocated() {
  S.nearby = nearbyStops(S.pos);
  renderHero(); renderNearby(); updateHomeMap();
  if (!S.planFrom) setPlanPoint("from", { label: S.lang === "en" ? "Current location" : "目前定位", ...S.pos, isPos: true }, false);
  syncPosButtons();
}
function nearestByMode(pos) {
  const stops = nearbyStops(pos, 400), out = {};
  for (const s of stops) if (!out[s.mode]) out[s.mode] = s;
  return out;
}
async function renderHero() {
  const el = $("#hero");
  if (S.posState === "consent" || S.posState === "idle") {
    el.innerHTML = locConsentHtml(); bindLocConsent(el); return;
  }
  if (S.posState === "locating") {
    el.innerHTML = `<div class="big">📍 ${t("locating")}</div><p class="fineprint">${tri("定位只在裝置即時用，唔儲存、唔上傳。", "定位只在装置即时用，不储存、不上传。", "Location is used on this device only, never stored or uploaded.")}</p>`;
    return;
  }
  if (!S.pos) {
    el.innerHTML = `<div class="big">📍 ${t("nearestStation")}</div><p>${t("locDenied")}</p>
      <div class="chips"><button class="primary" id="hero-retry">${t("locRetry")}</button>
      <button id="hero-search">${t("locManual")}</button></div>`;
    $("#hero-retry").onclick = requestLocation;
    $("#hero-search").onclick = () => $("#global-search").focus();
    return;
  }
  const near = nearestByMode(S.pos);
  const first = Object.values(near).sort((a, b) => a.dist - b.dist)[0];
  if (!first) { el.innerHTML = `<div class="big">${t("noService")}</div>`; return; }
  el.innerHTML = `<div class="fineprint">${t("nearestStation")} · ${MODE_LABEL[first.mode]}</div>
    <div class="big">${esc(nameOf(first))}</div>
    <div>${t("walk")} ${L.fmtDist(first.dist)} · ${t("walk")}約 ${Math.max(1, Math.round(L.walkMinutes(first.dist)))} ${t("minutes")}</div>
    <div id="hero-eta"><p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p></div>`;
  const heroPart = await stopEtas(first);
  const { list, at, error } = heroPart;
  const groups = groupEtas(list, 3).slice(0, S.mode === "simple" ? 2 : 4);
  const walkMin = L.walkMinutes(first.dist);
  let leaveHtml = "";
  const next = list.find(e => e.eta);
  if (next) {
    const lv = L.leaveNow(next.eta, walkMin, 2);
    leaveHtml = `<p class="leave">⏰ ${t("leaveIn")}：${lv.missed ? t("leaveMissed") :
      lv.inMin <= 0 ? t("leaveNow") + "！" : `${lv.inMin} ${t("minutes")}後出門（${L.clockOf(new Date(lv.leaveAt).toISOString())}）`}</p>`;
    if (lv.urgent && S.notify) notifyOnce("leave-" + first.key + next.eta, "⏰ " + t("leaveNow"),
      `${nameOf(first)} ${next.route} ${L.fmtEta(L.displayMins(next), S.lang)}`, "#home");
  }
  $("#hero-eta").innerHTML = (error && !list.length ? `<p class="warn-text">${t("fetchFail")}</p>` :
    compactEtaHtml(groups, groups.length, true) || `<p>${t("noService")}</p>`) +
    leaveHtml + etaStaleHtml([heroPart]) + `<p class="fineprint">${t("updated")} ${L.clockOf(new Date(at).toISOString())} · ${t("source")} ${MODE_LABEL[first.mode]}</p>
    <div class="chips"><button data-hero-open>${tri("全部班次", "全部班次", "All departures")}</button>
    <button data-hero-plan>${t("plan")}</button></div>`;
  $("#hero-eta").classList.toggle("stale", !!etaStaleInfo([heroPart]));
  el.querySelector("[data-hero-open]").onclick = () => openStopSheet(first);
  el.querySelector("[data-hero-plan]").onclick = () => { switchView("plan"); $("#plan-to").focus(); };
}

/* ---------- 附近列表（合併卡＋最早到達排序） ---------- */
let nearbyCards = [];
async function renderNearby() {
  const el = $("#nearby-list");
  if (!S.pos) {
    el.innerHTML = `<div class="card"><p class="big">📍 ${t("locDenied")}</p>
      <button class="primary big" id="nearby-locate">${tri("允許定位","允许定位","Allow location")}</button>
      <button class="ghost big" id="nearby-manual">${t("locManual")}</button></div>`;
    $("#nearby-locate").onclick = requestLocation;
    $("#nearby-manual").onclick = () => { window.scrollTo({top:0}); $("#global-search").focus(); };
    renderGlance(); updateHomeMap();
    return;
  }
  const limit = S.mode === "simple" ? 14 : 30;
  const stops = nearbyStops(S.pos, 120).filter(s => s.dist < 1500).slice(0, 60);
  nearbyCards = L.pinWatched(L.mergeNearbyStops(stops), isWatchedCard).slice(0, limit);
  const savedKey = store.get("expandedStop", null);
  let expandedKey = nearbyCards.some(c => c.key === savedKey) ? savedKey : nearbyCards[0]?.key;
  $$("[data-nsort]").forEach(b => b.setAttribute("aria-pressed", b.dataset.nsort === S.nearbySort));
  el.innerHTML = nearbyCards.map((c, i) => {
      const open = c.key === expandedKey;
      return `<div class="stop-card ${open ? "open" : "folded"}" data-card="${i}" data-key="${esc(c.key)}">
      <button class="stop-head-btn" data-fold="${i}" aria-expanded="${open}">
        <span class="stop-head">${isWatchedCard(c) && c.dist <= 1000 ? `<span class="mode-badge m-watch">${WATCH_LABEL()}</span>` : ""}${uniqModes(c.stops).map(m => `<span class="mode-badge m-${m}">${MODE_LABEL[m]}</span>`).join("")}
        <strong>${esc(S.lang === "en" ? c.en : c.tc)}</strong>
        <span class="dist">${t("walk")} ${L.fmtDist(c.dist)} · 約 ${Math.max(1, Math.round(L.walkMinutes(c.dist)))} ${t("minutes")}</span>
        <span class="next-fast" data-next>…</span><span class="fold-arrow" aria-hidden="true">${open ? "▾" : "▸"}</span></span>
      </button>
      <div class="card-body" ${open ? "" : "hidden"}><div class="card-eta"><p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p></div>
      <button class="mini-btn" data-open-sheet="${i}">${tri("全部班次／收藏／規劃","全部班次／收藏／规划","All departures / save / plan")} ›</button></div></div>`;
    }).join("");
    el.querySelectorAll("[data-fold]").forEach(b => b.onclick = () => {
    const card = nearbyCards[+b.dataset.fold];
    const wasOpen = card.key === expandedKey;
    expandedKey = wasOpen ? null : card.key;
    store.set("expandedStop", expandedKey);
    el.querySelectorAll(".stop-card").forEach(node => {
      const open = node.dataset.key === expandedKey;
      node.classList.toggle("open", open); node.classList.toggle("folded", !open);
      node.querySelector(".card-body").hidden = !open;
      node.querySelector("[data-fold]").setAttribute("aria-expanded", open);
      node.querySelector(".fold-arrow").textContent = open ? "▾" : "▸";
    });
  });
  el.querySelectorAll("[data-open-sheet]").forEach(b => b.onclick = () => {
    const c = nearbyCards[+b.dataset.openSheet]; openStopSheet(c.stops[0], c);
  });
  renderGlance();
  const fillCards = async (fromIdx, toIdx) => {
  for (let _b = fromIdx; _b < toIdx; _b += 4) await Promise.all(nearbyCards.slice(_b, Math.min(_b + 4, toIdx)).map(async (c, _j) => { const i = _b + _j;
    const parts = await Promise.all(c.stops.map(s => stopEtas(s)));
    const list = L.mergeJointEtas(parts.flatMap(p => p.list)).sort((a, b) => new Date(a.eta) - new Date(b.eta));
    c.etas = list; c.at = Math.min(...parts.map(p => p.at)); c.error = parts.every(p => p.error); c.parts = parts;
    const walk = L.walkMinutes(c.dist);
    const catchable = list.find(e => L.displayMins(e) >= walk);
    c.earliestArrival = catchable ? walk + Math.max(0, L.displayMins(catchable) - walk) : 999;
    const node = el.querySelector(`[data-card="${i}"]`);
    if (!node) return;
    const groups = groupEtas(list, 3);
    c.groups = groups;
    const first = list[0];
    node.querySelector("[data-next]").textContent = first
      ? `⚡ ${first.route} ${L.fmtEta(L.displayMins(first), S.lang)}` : (c.error ? t("fetchFail") : t("noService"));
    const card = node.querySelector(".card-eta");
    const routeLimit = S.mode === "simple" ? 3 : 5;
    card.innerHTML = (c.error && !list.length ? `<p class="warn-text">${t("fetchFail")}</p>` :
      compactEtaHtml(groups, routeLimit) || `<p>${t("noService")}</p>`) +
      etaStaleHtml(parts) + `<p class="fineprint">${t("updated")} ${L.clockOf(new Date(Math.max(...parts.map(p => p.at))).toISOString())}</p>`;
    card.classList.toggle("stale", !!etaStaleInfo(parts));
    const showAll = card.querySelector("[data-show-all]");
    if (showAll) showAll.onclick = () => {
      card.innerHTML = etaStaleHtml(c.parts || []) + compactEtaHtml(groups, groups.length, true);
    };
    if (S.notify && list.length && L.displayMins(list[0]) <= 3 && c.dist < 400)
      alertCard("soon-" + c.key + list[0].eta, "⚡ " + t("soon"),
        `${esc(c.tc)} ${esc(list[0].route)} ${esc(L.fmtEta(L.displayMins(list[0]), S.lang))}`,
        [{ label: S.lang === "en" ? "View" : "查看", fn: () => openStopSheet(c.stops[0]) }]);
  }));
  };
  await fillCards(0, Math.min(6, nearbyCards.length));
  if (nearbyCards.length > 6)
    (window.requestIdleCallback || (f => setTimeout(f, 2500)))(() => fillCards(6, nearbyCards.length));
  if (S.nearbySort === "earliest") {
    const sorted = [...nearbyCards].sort((a, b) =>
      ((isWatchedCard(b) && b.dist <= 1000) - (isWatchedCard(a) && a.dist <= 1000)) ||
      (a.earliestArrival ?? 999) - (b.earliestArrival ?? 999) || a.dist - b.dist);
    sorted.map(c => el.querySelector(`[data-card="${nearbyCards.indexOf(c)}"]`)).forEach(n => n && el.appendChild(n));
  }
  $("#home-updated").textContent = `${t("updated")} ${L.clockOf(new Date().toISOString())} · ${t("source")} DATA.GOV.HK / 營運商`;
  updateHomeMap();
}
function mapMarkers() {
  return nearbyCards.flatMap(c => c.stops.filter(s => S.mapFilter.has(s.mode)).map(s => ({
    lat: s.lat, lon: s.lon, color: MODE_COLOR[s.mode], icon: MODE_ICON[s.mode],
    label: nameOf(s), onClick: () => openStopSheet(s, c) })));
}
function updateHomeMap() {
  if (!homeMap) return;
  homeMap.me = S.pos;
  homeMap.noPos = !S.pos;
  if (S.pos) { homeMap.center = S.pos; homeMap.hideOverlay(); }
  else homeMap.showOverlay("📍 未取得定位，允許定位先睇到附近車站地圖；或者用上面搜尋車站／路線。", "允許定位", requestLocation);
  homeMap.markers = mapMarkers();
  homeMap.render();
}


/* 鄰近一眼睇晒：頂部橫排揀站＋大字列表＋趕唔趕得切 */
function bearingArrow(from, to) {
  const y = Math.sin((to.lon - from.lon) * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180);
  const x = Math.cos(from.lat * Math.PI / 180) * Math.sin(to.lat * Math.PI / 180) -
    Math.sin(from.lat * Math.PI / 180) * Math.cos(to.lat * Math.PI / 180) * Math.cos((to.lon - from.lon) * Math.PI / 180);
  const deg = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  const dirs = S.lang === "en" ? ["⬆ N","↗ NE","➡ E","↘ SE","⬇ S","↙ SW","⬅ W","↖ NW"]
    : S.lang === "sc" ? ["⬆ 北","↗ 东北","➡ 东","↘ 东南","⬇ 南","↙ 西南","⬅ 西","↖ 西北"]
    : ["⬆ 北","↗ 東北","➡ 東","↘ 東南","⬇ 南","↙ 西南","⬅ 西","↖ 西北"];
  return dirs[Math.round(deg / 45) % 8];
}
function catchLabel(etaMin, walkMin) {
  if (etaMin >= walkMin + 1) return `<span class="catch ok">✅ ${tri("趕得切","赶得及","You can make it")}</span>`;
  if (etaMin >= walkMin - 1) return `<span class="catch run">🏃 ${tri("要跑","要跑","Hurry")}</span>`;
  return `<span class="catch miss">✕ ${tri("趕唔切，搭下班","赶不及，搭下班","Too tight — next one")}</span>`;
}
/* 首屏主角：最近一班大卡，一眼決定出唔出門 */
function renderGlanceHero(e, parts) {
  const el = $("#glance-hero"); if (!el) return;
  if (!e) { el.innerHTML = ""; return; }
  const walk = L.walkMinutes(e.dist);
  const dest = S.lang === "en" ? e.destEn : e.destTc;
  el.innerHTML = `<button class="glance-hero${etaStaleInfo(parts) ? " stale" : ""}" id="glance-hero-btn">
    <span class="gh-main">
      <span class="gh-stop">${esc(S.lang === "en" ? e.card.en : e.card.tc)}</span>
      <span class="gh-sub">${Math.round(e.dist)} ${tri("米","米","m")} · ${tri("行約","步行约","walk ~")}${Math.max(1, Math.round(walk))} ${t("minutes")} ${bearingArrow(S.pos, e.card)}</span>
      <span class="gh-route"><strong>${esc(e.route)}</strong> ${esc(t("towards"))} ${esc(dest || "")}${e.plat ? ` · ${t("platform")} ${esc(e.plat)}` : ""}</span>
      <span class="gh-leave">${(() => {
        const gap = e.mins - walk;
        if (gap > 1) { const lv = Math.floor(gap - 1);
          return "⏰ " + tri(`${lv} 分鐘後出門（${L.clockOf(new Date(Date.now() + lv * 60000).toISOString())}）`,
            `${lv} 分钟后出门（${L.clockOf(new Date(Date.now() + lv * 60000).toISOString())}）`,
            `Leave in ${lv} min (${L.clockOf(new Date(Date.now() + lv * 60000).toISOString())})`); }
        if (gap >= -1) return "⏰ " + tri("而家出門！", "现在出门！", "Leave now!");
        return "✕ " + tri("呢班趕唔切，睇下一班", "这班赶不及，看下一班", "Too tight — next one"); })()}</span>
    </span>
    <span class="gh-mins"><strong class="${e.mins <= 3 ? "soon-min" : ""}" data-eta-epoch="${e.eta ? new Date(e.eta).getTime() : ""}" data-mins-at-fetch="${e.minsAtFetch ?? ""}" data-fetched-at="${e.fetchedAt ?? ""}" data-flip-phase="${e.flipPhaseMs ?? ""}">${esc(L.fmtEta(e.mins, S.lang))}</strong>${catchLabel(e.mins, walk)}</span>
  </button>`;
  el.querySelector("#glance-hero-btn").onclick = () => openStopSheet(e.card.stops[0], e.card);
}
function pickHero(list, cards) {
  const catchable = e => e.mins >= L.walkMinutes(e.dist) - 1;
  return list.find(e => e.card.key === cards[0].key && catchable(e))
    || list.find(catchable) || list[0];
}
async function renderGlance() {
  const strip = $("#nearby-strip"), list = $("#glance-list");
  if (!strip || !S.pos) {
    if (strip) strip.innerHTML = `<div class="loc-cta"><p>📍 ${S.posState === "consent" ? tri("用定位睇附近車站、步行距離同趕唔趕得切？", "用定位看附近车站、步行距离和赶不赶得及？", "Use location for nearby stops, walking distance and catchability?") : t("locDenied")}</p>
      <button class="primary big" id="glance-locate">${tri("允許定位","允许定位","Allow location")}</button>
      <button class="ghost big" id="glance-manual">${t("locManual")}</button>
      <p class="fineprint">${tri("定位只喺裝置即時用，唔儲存唔上傳。或者手動揀地區：","定位只在装置即时用，不储存不上传。或者手动选地区：","Location stays on-device, never stored or uploaded. Or pick an area:")}</p>
      <div class="chips" style="justify-content:center">${["天水圍","元朗","屯門","荃灣","旺角","中環","沙田","將軍澳"].map(a=>`<button data-area="${a}">${a}</button>`).join("")}</div></div>`;
    const gl = $("#glance-locate"); if (gl) gl.onclick = requestLocation;
    strip.querySelectorAll("[data-area]").forEach(b => b.onclick = () => setManualArea(b.dataset.area));
    const gm = $("#glance-manual"); if (gm) gm.onclick = () => { window.scrollTo({top:0}); $("#global-search").focus(); };
    if (list) list.innerHTML = "";
    return;
  }
  // 半徑內冇站自動擴大，同下面附近列表（1500 米）用同一邏輯，唔好一邊話冇一邊有
  const wanted = S.radius || 500;
  const allNear = nearbyStops(S.pos, 200);
  let radius = wanted, cards = [];
  for (const r of [300, 500, 1000, 1500].filter(x => x >= wanted)) {
    radius = r;
    cards = L.mergeNearbyStops(allNear.filter(x => x.dist <= r)).slice(0, 20);
    if (cards.length) break;
  }
  // 關注置頂：1 公里內已關注站即使超出所選半徑都置頂顯示（標明），唔好要用戶加大半徑先見到
  const watchedCards = L.mergeNearbyStops(allNear.filter(x => x.dist <= 1000)).filter(isWatchedCard);
  const extraWatched = watchedCards.filter(w => !cards.some(c => c.key === w.key));
  if (extraWatched.length) cards = [...extraWatched, ...cards].slice(0, 20);
  cards = L.pinWatched(cards, isWatchedCard);
  const expanded = radius > wanted;
  if (expanded && radius <= 1000) { // 同步 chip 高亮到實際半徑，唔好標示同內容唔一致
    $$("#radius-chips button").forEach(x => x.setAttribute("aria-pressed", +x.dataset.radius === radius));
  }
  const radiusLabel = r => r >= 1000 ? (r / 1000) + tri(" 公里", " 公里", " km") : r + tri(" 米", " 米", " m");
  $("#glance-note").textContent =
    (expanded ? tri(`${radiusLabel(wanted)}內未有車站，已自動擴大至 ${radiusLabel(radius)}。`,
      `${radiusLabel(wanted)}内未有车站，已自动扩大至 ${radiusLabel(radius)}。`,
      `No stops within ${radiusLabel(wanted)} — widened to ${radiusLabel(radius)}.`) + " " : "") +
    tri(`半徑 ${radiusLabel(radius)} · 步行距離為直線，分鐘以路網係數估算`,
      `半径 ${radiusLabel(radius)} · 步行距离为直线，分钟以路网系数估算`,
      `Radius ${radiusLabel(radius)} · straight-line distance, walk time estimated`) +
    (S.posAccuracy ? tri(` · 定位誤差約 ±${Math.round(S.posAccuracy)} 米${S.posAccuracy > 80 ? "（較唔準，距離只供參考）" : ""}`,
      ` · 定位误差约 ±${Math.round(S.posAccuracy)} 米${S.posAccuracy > 80 ? "（较不准，距离只供参考）" : ""}`,
      ` · GPS ±${Math.round(S.posAccuracy)} m${S.posAccuracy > 80 ? " (rough — distances indicative)" : ""}`) : "");
  if (!cards.length) {
    const nearest = allNear[0];
    strip.innerHTML = `<p class="fineprint">${tri("1.5 公里內未有車站", "1.5 公里内未有车站", "No stops within 1.5 km")}` +
      (nearest ? tri(`，最近係${esc(nameOf(nearest))}約 ${L.fmtDist(nearest.dist)}。`, `，最近是${esc(nameOf(nearest))}约 ${L.fmtDist(nearest.dist)}。`, `; nearest is ${esc(nameOf(nearest))}, about ${L.fmtDist(nearest.dist)} away.`) : "。") + `</p>`;
    list.innerHTML = ""; const gh = $("#glance-hero"); if (gh) gh.innerHTML = ""; return;
  }
  strip.innerHTML = cards.map((c, i) => `<button class="strip-card" role="option" data-glance="${i}"
      aria-selected="${i === (S.glanceIdx || 0)}">
      <span class="strip-icons">${isWatchedCard(c) && c.dist <= 1000 ? "★" : ""}${uniqModes(c.stops).map(m => MODE_ICON[m]).join("")}</span>
      <strong>${esc(S.lang === "en" ? c.en : c.tc)}</strong>
      <span class="strip-dist">${Math.round(c.dist)} ${tri("米","米","m")} · ${tri("行約","步行约","walk ~")}${Math.max(1, Math.round(L.walkMinutes(c.dist)))} ${t("minutes")}</span>
      <span class="strip-dir">${bearingArrow(S.pos, c)}</span></button>`).join("");
  const showNearest = async () => {
    S.glanceIdx = -1;
    strip.querySelectorAll("[data-glance]").forEach(b => b.setAttribute("aria-selected", "false"));
    list.innerHTML = `<p class="fineprint">⚡ ${tri("附近最近到站載入中…","附近最近到站载入中…","Loading nearest departures…")}</p>`;
    const top = cards.slice(0, 10);
    const all = [], allParts = [];
    for (let b = 0; b < top.length; b += 5) {
      const parts = await Promise.all(top.slice(b, b + 5).map(async c => {
        const ps = await Promise.all(c.stops.map(x => stopEtas(x)));
        allParts.push(...ps);
        return { c, list: L.mergeJointEtas(ps.flatMap(x => x.list)) };
      }));
      for (const { c, list: l } of parts) for (const e of l.slice(0, 6))
        all.push({ ...e, card: c, dist: c.dist, mins: L.displayMins(e) });
      // 漸進顯示：第一批到先出，唔等全部查完先有畫面（下面完整版會覆蓋）
      if (b === 0 && all.length) {
        const early = [...all].filter(e => e.mins !== null && e.mins !== undefined)
          .sort((a, x) => a.mins - x.mins).slice(0, 10);
        renderGlanceHero(pickHero(early, cards), allParts);
      }
    }
    const seen = new Set();
    const sorted = L.pinWatched(all.filter(e => e.mins !== null && e.mins !== undefined)
      .sort((a, b) => ((a.mins < L.walkMinutes(a.dist) - 1) - (b.mins < L.walkMinutes(b.dist) - 1)) || a.mins - b.mins)
      .filter(e => { const k = e.mode + "|" + e.route + "|" + e.dir + "|" + e.card.key + "|" + e.mins; if (seen.has(k)) return false; seen.add(k); return true; }),
      e => e.card.stops.some(st => isWatchedEta(e, st.key))).slice(0, 10);
    renderGlanceHero(pickHero(sorted, cards), allParts);
    list.innerHTML = etaStaleHtml(allParts) + `<p class="fineprint" style="margin:4px 0">⚡ ${tri("附近最近到站（撳上面車站睇嗰站全部）","附近最近到站（按上面车站看该站全部）","Nearest departures (tap a stop above for all)")}</p>` +
      (sorted.length ? sorted.map((e, i) => {
        const walk = L.walkMinutes(e.dist);
        return `<button class="bn-row glance-dep" data-dep="${i}">
          <span class="route-no">${esc(e.route)}</span>
          <span class="eta-dest">${e.card.stops.some(st => isWatchedEta(e, st.key)) && e.dist <= 1000 ? `<span class="mode-badge m-watch">${WATCH_LABEL()}</span> ` : ""}${esc(t("towards"))} ${esc(S.lang === "en" ? e.destEn : e.destTc)}${e.plat ? ` · ${t("platform")} ${esc(e.plat)}` : ""}</span>
          <small class="dist bn-dist">${esc(S.lang === "en" ? e.card.en : e.card.tc)} · ${Math.round(e.dist)} ${tri("米","米","m")} · ${tri("行約","步行约","walk ~")}${Math.max(1, Math.round(walk))} ${t("minutes")} ${bearingArrow(S.pos, e.card)}</small>
          <span class="bn-mins"><strong class="${e.mins <= 3 ? "soon-min" : ""}" data-eta-epoch="${e.eta ? new Date(e.eta).getTime() : ""}" data-mins-at-fetch="${e.minsAtFetch ?? ""}" data-fetched-at="${e.fetchedAt ?? ""}" data-flip-phase="${e.flipPhaseMs ?? ""}">${esc(L.fmtEta(e.mins, S.lang))}</strong>${catchLabel(e.mins, walk)}</span></button>`;
      }).join("") : `<p>${t("fetchFail")}</p>`);
    list.querySelectorAll("[data-dep]").forEach(b => b.onclick = () => {
      const e = sorted[+b.dataset.dep]; openStopSheet(e.card.stops[0], e.card);
    });
  };
  const show = async i => {
    S.glanceIdx = i;
    strip.querySelectorAll("[data-glance]").forEach((b, j) => b.setAttribute("aria-selected", j === i));
    const c = cards[i], walk = L.walkMinutes(c.dist);
    list.innerHTML = `<p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p>`;
    const parts = await Promise.all(c.stops.map(x => stopEtas(x)));
    const etas = L.mergeJointEtas(parts.flatMap(x => x.list)).sort((a, b) => new Date(a.eta) - new Date(b.eta));
    const groups = groupEtas(etas, 3).slice(0, 6);
    list.innerHTML = etaStaleHtml(parts) + (groups.length ? compactEtaHtml(groups, groups.length, true)
      : `<p class="glance-none">${parts.every(x => x.error) ? t("fetchFail") : t("noService") + "（尾班已過／暫無班次）"}</p>`) +
      `<button class="mini-btn" id="glance-back">⚡ ${tri("返去附近最近到站","返回附近最近到站","Back to nearest")}</button>`;
    const back = list.querySelector("#glance-back"); if (back) back.onclick = showNearest;
  };
  strip.querySelectorAll("[data-glance]").forEach(b => b.onclick = () => show(+b.dataset.glance));
  showNearest();
}

/* ---------- 車務狀況 / 事故 / 天氣 ---------- */
let trafficNews = store.get("trafficCache", { news: [], at: 0 }).news || [];
let trafficState = { ok: null, at: 0, lastOkAt: store.get("trafficCache", { at: 0 }).at || 0 };
let trafficInflight = null;
function loadStatus() {
  if (trafficInflight) return trafficInflight;
  trafficInflight = loadStatusInner().finally(() => { trafficInflight = null; });
  return trafficInflight;
}
async function loadStatusInner() {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000); // 逾時快速失敗，唔准無限「載入中」
    let r;
    try { r = await fetch(API.traffic, { signal: ctrl.signal }); }
    finally { clearTimeout(timer); }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const text = await r.text();
    const doc = new DOMParser().parseFromString(text, "text/xml");
    const parsed = [...doc.querySelectorAll("message")].map(m => ({
      id: m.querySelector("msgID")?.textContent, status: m.querySelector("CurrentStatus")?.textContent,
      tc: m.querySelector("ChinText")?.textContent?.trim(), en: m.querySelector("EngText")?.textContent?.trim(),
      date: m.querySelector("ReferenceDate")?.textContent })).filter(x => x.tc);
    trafficNews = parsed;
    trafficState = { ok: true, at: Date.now(), lastOkAt: Date.now() };
    store.set("trafficCache", { news: parsed.slice(0, 30), at: trafficState.lastOkAt });
    S.health.traffic = { ok: true, at: Date.now() };
  } catch (e) {
    trafficState = { ok: false, at: Date.now(), lastOkAt: trafficState.lastOkAt };
    S.health.traffic = { ok: false, at: Date.now(), err: String(e) };
  }
  const active = trafficNews.filter(x => x.status === "2" || x.status === "1");
  $("#status-dot").className = "dot" + (!trafficState.ok ? " bad" : active.length ? " warn" : " ok");
  $("#status-text").textContent = !trafficState.ok
    ? tri(`交通消息取唔到${trafficState.lastOkAt ? `（最後成功 ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())}）` : ""}，撳入重試`,
        `交通消息取不到${trafficState.lastOkAt ? `（最后成功 ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())}）` : ""}，按入重试`,
        `Traffic news unavailable${trafficState.lastOkAt ? ` (last OK ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())})` : ""} — tap to retry`)
    : active.length
      ? `${t("incidents")} ${active.length}：${S.lang === "en" ? active[0].en : active[0].tc || ""}`
      : tri(`車務狀況：暫無重大事故報告（${L.clockOf(new Date(trafficState.lastOkAt).toISOString())} 更新）`,
          `车务状况：暂无重大事故报告（${L.clockOf(new Date(trafficState.lastOkAt).toISOString())} 更新）`,
          `Traffic: no major incidents reported (updated ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())})`);
  renderMorning(active);
  checkSubscriptions();
}
$("#status-strip").onclick = () => {
  const failNote = !trafficState.ok
    ? `<p class="warn-text">${tri("交通消息取唔到，唔代表冇事故。", "交通消息取不到，不代表没有事故。", "Traffic news unavailable — that does not mean there are no incidents.")}` +
      (trafficState.lastOkAt ? tri(`最後成功 ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())}，下面係上次結果。`, `最后成功 ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())}，下面是上次结果。`, ` Last OK ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())}; showing last result below.`) : "") +
      `</p><div class="chips"><button class="primary" id="traffic-retry">${tri("重試", "重试", "Retry")}</button></div>`
    : `<p class="fineprint">${t("updated")} ${L.clockOf(new Date(trafficState.lastOkAt).toISOString())} · ${t("source")} ${tri("運輸署特別交通消息", "运输署特别交通消息", "TD Special Traffic News")}</p>`;
  openSheet(t("incidents"), failNote + (trafficNews.length ? trafficNews.slice(0, 20).map(x =>
    `<div class="step"><span class="ic">⚠</span><div>${esc(S.lang === "en" ? x.en : x.tc)}
     <div class="fineprint">${esc(x.date || "")} · ${t("source")} ${tri("運輸署特別交通消息", "运输署特别交通消息", "TD Special Traffic News")}</div></div></div>`).join("")
    : trafficState.ok ? `<p>${tri("暫無重大事故報告", "暂无重大事故报告", "No major incidents reported")}</p>` : ""),
    body => { const b = body.querySelector("#traffic-retry"); if (b) b.onclick = async () => { b.disabled = true; await loadStatus(); $("#status-strip").click(); }; });
};
async function renderMorning(active) {
  if (!Array.isArray(active)) active = trafficNews.filter(x => x.status === "2" || x.status === "1");
  const el = $("#morning-card");
  if (!S.morning) { el.hidden = true; return; }
  const warn = weatherState.warnings.length
    ? weatherState.warnings.map(w => w.name).filter(Boolean).join("、")
    : weatherState.error ? t("fetchFail") : t("noWarn");
  el.hidden = false;
  el.innerHTML = `<div class="card-head"><strong>🌅 ${t("morning")}</strong><span class="spacer"></span>
    <button class="mini-btn" id="morning-off">${t("close")}</button></div>
    <div>🌦 ${t("weatherWarn")}：${esc(warn)}</div>
    <div>🚧 ${t("incidents")}：${trafficState.ok === false ? tri("取唔到", "取不到", "unavailable") : (active ? active.length : 0)}</div>
    <div id="morning-fav" class="fineprint"></div>`;
  $("#morning-off").onclick = () => { S.morning = false; store.set("morning", false); el.hidden = true; };
  const favRoute = S.favs.find(f => f.type === "route");
  if (favRoute) $("#morning-fav").textContent = `★ ${favRoute.label}`;
}


/* ---------- 訂閱通知（本機層；真背景推送見 README 下一批） ---------- */
function checkSubscriptions() {
  if (!S.notify) return;
  const cats = store.get("notifyCats", { incident: true, station: true, weather: true, reminder: true });
  const quiet = store.get("quietHours", true);
  const hour = new Date().getHours();
  if (quiet && (hour >= 23 || hour < 7)) return;
  const today = new Date().toDateString();
  let sent = store.get("notifySent", { day: today, count: 0, seen: [] });
  if (sent.day !== today) sent = { day: today, count: 0, seen: sent.seen.slice(-100) };
  const keywords = [...store.get("subs", []).map(x => x.keyword),
    ...S.favs.map(f => f.label.split(" ")[0]), ...S.places.map(p => p.name)];
  const fire = (id, title, body, hash) => {
    if (sent.seen.includes(id) || sent.count >= 10) return;
    sent.seen.push(id); sent.count++;
    store.set("notifySent", sent);
    notifyOnce(id, title, body, hash);
    alertCard(id, title, esc(body), []);
  };
  if (cats.incident || cats.station) {
    for (const m of trafficNews.filter(x => x.status !== "3")) {
      const hit = keywords.some(k => k && k.length >= 2 && (m.tc || "").includes(k));
      if (hit) fire("traffic-" + m.id, "🚧 車務／車站安排（運輸署）",
        (m.tc || "").slice(0, 120) + "（" + (m.date || "") + "）", "#home");
    }
  }
  if (cats.weather && weatherState.warnings.length)
    fire("weather-" + weatherState.warnings.map(w => w.code).join("-"),
      "🌦 天氣警告（天文台）", weatherState.warnings.map(w => w.name).join("、"), "#home");
}

/* ---------- 收藏 / 常用地點 / 智能常用 ---------- */
function isFav(key) { return S.favs.some(f => f.key === key); }
/* 關注置頂（參考 Check車先模式）：關注車線或單站，1 公里內置頂顯示，標 ★已關注 */
const WATCH_LABEL = () => tri("★ 已關注", "★ 已关注", "★ Watching");
function stopRouteIndex() {
  if (S._stopRoutes) return S._stopRoutes;
  const idx = new Map();
  const add = (key, op, route, dir) => {
    if (!idx.has(key)) idx.set(key, new Set());
    idx.get(key).add(op + "|" + route + "|" + (dir || ""));
  };
  const { rail, kmb, ctb, nlb, gmb } = S.data;
  if (rail) {
    for (const [route, r] of Object.entries(rail.busRoutes))
      for (const [dir, ids] of Object.entries(r.dirs)) ids.forEach(id => add("mtrbus:" + id, "MTRBUS", route, dir));
    for (const [line, codes] of Object.entries(rail.lines)) codes.forEach(c => add("mtr:" + c, "MTR", line, ""));
    for (const [route, ids] of Object.entries(rail.lrtRoutes)) ids.forEach(id => add("lrt:" + id, "LRT", route, ""));
  }
  if (kmb) for (const [k, r] of Object.entries(kmb.routes)) {
    const [route, dir] = k.split("|"); (r[6] || []).forEach(id => add("kmb:" + id, "KMB", route, dir));
  }
  if (ctb) for (const [k, ids] of Object.entries(ctb.routeStops)) {
    const [route, dir] = k.split("|"); ids.forEach(id => add("ctb:" + id, "CTB", route, dir));
  }
  if (nlb) for (const r of Object.values(nlb.routes)) (r[7] || []).forEach(id => add("nlb:" + id, "NLB", r[0], ""));
  if (gmb) for (const [rid, r] of Object.entries(gmb.routes))
    for (const [seq, dir] of Object.entries(r[3])) (dir[6] || []).forEach(id => add("gmb:" + id, "GMB", rid, seq));
  return S._stopRoutes = idx;
}
function favMatchesRoute(f, op, route, dir) {
  if (f.type !== "route" && f.type !== "route-stop") return false;
  if (f.op !== op || String(f.route) !== String(route)) return false;
  // 關注成條線（無指定站）跟方向；關注單站由 stopKey 把關，方向唔再卡
  if (f.type === "route" && f.dir && dir && String(f.dir) !== String(dir) &&
      !["MTR", "LRT", "NLB"].includes(op)) return false;
  return true;
}
function isWatchedStop(stop) {
  if (!stop) return false;
  if (S.favs.some(f => f.type === "stop" && f.key === stop.key)) return true;
  if (S.favs.some(f => f.type === "route-stop" && f.stopKey === stop.key)) return true;
  const routes = stopRouteIndex().get(stop.key);
  if (!routes) return false;
  return S.favs.some(f => f.type === "route" &&
    [...routes].some(rk => { const [op, route, dir] = rk.split("|"); return favMatchesRoute(f, op, route, dir); }));
}
function isWatchedCard(card) { return (card.stops || []).some(isWatchedStop); }
function etaOp(e) {
  return e.mode === "mtr" ? "MTR" : e.mode === "lrt" ? "LRT" : e.mode === "mtrbus" ? "MTRBUS"
    : e.mode === "kmb" ? (e.op === "LWB" ? "KMB" : e.op) : e.mode === "ctb" ? "CTB"
    : e.mode === "nlb" ? "NLB" : e.mode === "gmb" ? "GMB" : e.op;
}
function isWatchedEta(e, stopKey) {
  const op = etaOp(e), route = e.mode === "gmb" ? e.routeId : e.mode === "mtr" ? e.line : e.route;
  return S.favs.some(f =>
    (f.type === "stop" && stopKey && f.key === stopKey) ||
    (f.type === "route-stop" && stopKey && f.stopKey === stopKey && favMatchesRoute(f, op, route, e.dir)) ||
    (f.type === "route" && favMatchesRoute(f, op, route, e.dir)));
}
function toggleFav(item) {
  if (isFav(item.key)) S.favs = S.favs.filter(f => f.key !== item.key);
  else S.favs.unshift(item);
  store.set("favs", S.favs); renderFavList(); renderPlaces();
  toast(isFav(item.key) ? "★ " + t("fav") : t("unfav"));
}
function recordUsage(key, label) {
  if (!S.smart) return;
  const h = new Date().getHours(), bucket = h < 11 ? "am" : h < 17 ? "pm" : "eve";
  const u = S.usage[key] || { label, am: 0, pm: 0, eve: 0 };
  u.label = label; u[bucket]++; S.usage[key] = u; store.set("usage", S.usage);
}
function smartSuggestions() {
  const h = new Date().getHours(), bucket = h < 11 ? "am" : h < 17 ? "pm" : "eve";
  return Object.entries(S.usage).map(([key, u]) => ({ key, label: u.label, score: u[bucket] * 2 + u.am + u.pm + u.eve }))
    .sort((a, b) => b.score - a.score).slice(0, 4);
}
function renderPlaces() {
  const el = $("#places-row");
  const commute = (() => {
    const home = S.places.find(p => p.name === t("home")), work = S.places.find(p => p.name === t("work"));
    if (!home || !work) return "";
    const morning = new Date().getHours() < 13;
    const dest = morning ? work : home;
    return `<button data-commute="${esc(dest.name)}">🧭 ${morning ? "返工" : "返屋企"} → ${esc(dest.name)}</button>`;
  })();
  el.innerHTML = commute + S.places.map((p, i) =>
    `<button data-place="${i}">⌂ ${esc(p.name)}</button>`).join("") +
    `<button data-add-place>＋ ${t("addPlace")}</button>`;
  el.querySelectorAll("[data-place]").forEach(b => b.onclick = () => {
    const p = S.places[+b.dataset.place];
    setPlanPoint("to", { label: p.name, lat: p.lat, lon: p.lon });
    if (S.pos) setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }, false);
    switchView("plan"); runPlan();
  });
  const c = el.querySelector("[data-commute]");
  if (c) c.onclick = () => el.querySelectorAll("[data-place]")[
    S.places.findIndex(p => p.name === c.dataset.commute)]?.click();
  el.querySelector("[data-add-place]").onclick = () => openPlaceEditor();
}
function openPlaceEditor() {
  openSheet(t("addPlace"), `
    <div class="plan-form">
      <label>${S.lang === "en" ? "Name" : "名稱"}<input id="pl-name" type="text" placeholder="${t("home")} / ${t("work")} / ${t("school")}"></label>
      <label>${S.lang === "en" ? "Address / station" : "地址／車站"}<input id="pl-addr" type="search"></label>
      <div id="pl-sug" class="sug"></div>
      <p class="fineprint">${S.lang === "en" ? "Stored on this device only." : "只存呢部裝置，唔上傳。"}</p>
    </div>`, body => {
    let picked = null;
    const addr = body.querySelector("#pl-addr");
    attachPlaceSuggest(addr, body.querySelector("#pl-sug"), pt => {
      picked = pt; addr.value = pt.label; recordRecentPlace(pt);
      const name = body.querySelector("#pl-name").value.trim() || pt.label;
      S.places.push({ name, lat: pt.lat, lon: pt.lon });
      store.set("places", S.places); renderPlaces(); closeSheet(); toast("⌂ " + name);
    });
  });
}
function renderFavList() {
  const el = $("#fav-list");
  const smart = S.smart ? smartSuggestions() : [];
  el.innerHTML =
    (smart.length ? `<h3>✦ ${S.lang === "en" ? "Smart frequent (on-device)" : "智能常用（本機推測）"}</h3>` +
      smart.map(s => `<button class="result-row" data-smart="${esc(s.key)}">★ ${esc(s.label)}</button>`).join("") : "") +
    (S.favs.length ? S.favs.map((f, i) => `<div class="result-row"><span>${f.type === "route" ? "🚌" : "📍"}</span>
      <button class="grow" style="text-align:left" data-fav="${i}">${esc(f.label)}</button>
      <button data-fav-del="${i}" aria-label="${t("clear")}">✕</button></div>`).join("")
      : `<div class="card"><p>${S.lang === "en" ? "No bookmarks yet. Tap ★ on a station or route." : "未有書籤。喺車站／路線撳 ★ 收藏。"}</p></div>`) +
    (S.recent.length ? `<h3>${S.lang === "en" ? "Recent searches" : "最近搜尋"}</h3>` +
      S.recent.slice(0, 6).map(r => `<button class="result-row" data-recent="${esc(r)}">↺ ${esc(r)}</button>`).join("") : "");
  el.querySelectorAll("[data-fav]").forEach(b => b.onclick = () => openFav(S.favs[+b.dataset.fav]));
  el.querySelectorAll("[data-fav-del]").forEach(b => b.onclick = () => {
    S.favs.splice(+b.dataset.favDel, 1); store.set("favs", S.favs); renderFavList(); });
  el.querySelectorAll("[data-smart]").forEach(b => b.onclick = () => {
    const f = S.favs.find(x => x.key === b.dataset.smart);
    if (f) openFav(f); else toast(b.textContent.trim());
  });
  el.querySelectorAll("[data-recent]").forEach(b => b.onclick = () => {
    $("#global-search").value = b.dataset.recent; doGlobalSearch(b.dataset.recent); });
}
function openFav(f) {
  recordUsage(f.key, f.label);
  if (f.type === "route") openRouteSheet(f.op, f.route, f.dir, f.serviceType);
  else if (f.type === "route-stop") openRouteSheet(f.op, f.route, f.dir, f.serviceType, f.stopId);
  else {
    const stop = allStops().find(s => s.key === f.key);
    if (stop) openStopSheet(stop);
  }
}

/* ---------- 分享 / 通知 ---------- */
async function shareText(title, text, url) {
  const data = { title, text, url: url || location.href };
  if (navigator.share) { try { await navigator.share(data); return; } catch {} }
  try { await navigator.clipboard.writeText(text + "\n" + data.url); toast(S.lang === "en" ? "Copied" : "已複製"); }
  catch { toast(text); }
}
const notified = new Set();
async function notifyOnce(key, title, body, hash) {
  if (!S.notify || notified.has(key) || !("Notification" in window) || Notification.permission !== "granted") return;
  notified.add(key);
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body, icon: "icons/icon-192.png", badge: "icons/favicon-32.png",
      vibrate: S.vibrate ? [150, 80, 150] : undefined, data: { url: location.pathname + (hash || "") }, tag: key };
    if (reg) await reg.showNotification(title, opts); else new Notification(title, opts);
  } catch {}
}
async function requestNotify() {
  if (!("Notification" in window)) { toast(S.lang === "en" ? "Notifications not supported here" : "呢個瀏覽器唔支援通知"); return false; }
  const p = await Notification.requestPermission();
  if (p === "granted") { toast("🔔 " + t("notify")); return true; }
  toast(S.lang === "en" ? "Notification permission not granted" : "未允許通知，可喺瀏覽器設定開啟");
  return false;
}
function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.15, ctx.currentTime); o.start(); o.stop(ctx.currentTime + 0.35);
  } catch {}
}

/* ---------- 車站詳情彈卡 ---------- */
async function openStopSheet(stop, card) {
  recordUsage(stop.key, nameOf(stop));
  const stops = card ? card.stops : [stop];
  const dist = S.pos ? L.haversine(S.pos, stop) : null;
  const favItem = { key: stop.key, type: "stop", label: nameOf(stop) };
  openSheet(nameOf(stop), `
    <div class="chips">${uniqModes(stops).map(m => `<span class="mode-badge m-${m}">${MODE_LABEL[m]}</span>`).join("")}
      ${dist !== null ? `<span class="dist">${t("walk")} ${L.fmtDist(dist)} · 約 ${Math.max(1, Math.round(L.walkMinutes(dist)))} ${t("minutes")}</span>` : ""}</div>
    <div id="stop-eta"><p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p></div>
    <div class="chips">
      <button id="ss-fav">${isFav(stop.key) ? "★ " + t("unfav") : "☆ " + t("fav")}</button>
      <button id="ss-from">${t("setFrom")}</button><button id="ss-to">${t("setTo")}</button>
      <button id="ss-share">${t("share")}</button>
      <button id="ss-read" class="adv-only">🔊 ${S.lang === "en" ? "Read aloud" : "朗讀"}</button>
      <button id="ss-report" class="adv-only">${t("reportErr")}</button>
    </div>
    <p class="fineprint" id="ss-meta"></p>
    <div class="fineprint" id="ss-facilities">${stationFacilitiesHtml(stops)}</div>`, body => {
    let timer = null, lastList = [];
    const load = async () => {
      const parts = await Promise.all(stops.map(s => stopEtas(s)));
      const list = L.mergeJointEtas(parts.flatMap(p => p.list)).sort((a, b) => new Date(a.eta) - new Date(b.eta));
      lastList = list;
      const groups = groupEtas(list, 3);
      const at = Math.max(...parts.map(p => p.at));
      const etaBox = body.querySelector("#stop-eta");
      etaBox.innerHTML = etaStaleHtml(parts) + (compactEtaHtml(groups, groups.length, true) ||
        `<p>${parts.some(p => p.error) ? t("fetchFail") : t("noService")}</p>`);
      etaBox.classList.toggle("stale", !!etaStaleInfo(parts));
      body.querySelector("#ss-meta").textContent =
        `${t("updated")} ${L.clockOf(new Date(at).toISOString())} · ${t("source")} DATA.GOV.HK`;
      // 尾班守護：收藏站最後一班在 30 分鐘內提示（按即時 ETA，標明）
      if (isFav(stop.key) && list.length) {
        const last = list[list.length - 1], mins = L.displayMins(last);
        if (mins !== null && mins <= 30)
          alertCard("last-" + stop.key, "🌙 " + (S.lang === "en" ? "Last departures soon" : "尾班車將至"),
            `${esc(nameOf(stop))} ${esc(last.route)} ${esc(L.fmtEta(mins, S.lang))}（${S.lang === "en" ? "by live ETA" : "按即時到站"}）`);
      }
    };
    load();
    timer = setInterval(load, S.powerSave ? 120000 : 45000);
    body.querySelector("#ss-fav").onclick = e => { toggleFav(favItem); e.target.textContent = isFav(stop.key) ? "★ " + t("unfav") : "☆ " + t("fav"); };
    body.querySelector("#ss-from").onclick = () => { setPlanPoint("from", { label: nameOf(stop), lat: stop.lat, lon: stop.lon, stopKey: stop.key }); closeSheet(); switchView("plan"); };
    body.querySelector("#ss-to").onclick = () => { setPlanPoint("to", { label: nameOf(stop), lat: stop.lat, lon: stop.lon, stopKey: stop.key }); closeSheet(); switchView("plan"); };
    body.querySelector("#ss-share").onclick = () => shareText(nameOf(stop),
      `${nameOf(stop)}：` + lastList.slice(0, 3).map(e => `${e.route} ${L.fmtEta(L.displayMins(e), S.lang)}`).join("、"));
    body.querySelector("#ss-read").onclick = () => speak(lastList.slice(0, 4).map(e =>
      `${e.route} ${t("towards")} ${e.destTc}，${L.fmtEta(L.displayMins(e), S.lang)}`).join("。") || t("noService"));
    body.querySelector("#ss-report").onclick = () => reportError(nameOf(stop));
    return () => clearInterval(timer);
  });
}
function stationFacilitiesHtml(stops) {
  const mtr = stops.find(x => x.mode === "mtr");
  if (!mtr) return "";
  const st = S.data.rail.stations[mtr.id];
  const n = st ? S.data.rail.barrierFree[st.id] : null;
  return `♿ ${tri("無障礙設施", "无障碍设施", "Barrier-free facilities")}` +
    (n ? tri(`：官方 CSV 列 ${n} 項（資料日期較舊，唔係即時狀態）`, `：官方 CSV 列 ${n} 项（资料日期较旧，不是即时状态）`, `: ${n} listed in official CSV (dated file, not live status)`) : "") +
    ` · <a href="https://www.mtr.com.hk/ch/customer/services/station.html" target="_blank" rel="noopener">${tri("出口／設施官方頁", "出口／设施官方页", "Official exits & facilities")}</a>` +
    tri("（出口資料官方開放數據未有，唔估）", "（出口资料官方开放数据未有，不估）", " (no open exit data — not estimated)");
}
function speak(text) {
  if (!("speechSynthesis" in window)) { toast(S.lang === "en" ? "Speech not supported" : "唔支援朗讀"); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = S.lang === "en" ? "en-HK" : "zh-HK"; u.rate = 0.95;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function reportError(label) {
  const note = prompt(S.lang === "en" ? "What is wrong? (saved on device only)" : "邊度有錯？（只存裝置）", label + "：");
  if (!note) return;
  S.reports.push({ at: new Date().toISOString(), label, note });
  store.set("reports", S.reports);
  shareText(t("reportErr"), `[TransitPulse HK ${t("reportErr")}]\n${note}\n${new Date().toLocaleString()}`);
}

/* ---------- 路線詳情（時間軸逐站 ETA） ---------- */
function routeInfo(op, route, dir, serviceType) {
  const { rail, kmb, ctb, td, nlb, gmb } = S.data;
  if (op === "NLB") {
    const r = (nlb || {}).routes?.[route]; if (!r) return null;
    const other = Object.entries(nlb.routes).find(([id, x]) =>
      id !== String(route) && x[0] === r[0] && x[1] === r[2] && x[2] === r[1]);
    return { title: "嶼巴 " + r[0], mode: "nlb", routeNo: r[0], otherRoute: other ? other[0] : null,
      stops: r[7].map(id => ({ id, key: "nlb:" + id, tc: nlb.stops[id]?.[0] || id,
        en: nlb.stops[id]?.[1] || id, sc: nlb.stops[id]?.[2],
        lat: nlb.stops[id]?.[3], lon: nlb.stops[id]?.[4] })),
      destTc: r[2], origTc: r[1], fare: r[8], headway: null };
  }
  if (op === "GMB") {
    const r = (gmb || {}).routes?.[route]; if (!r) return null;
    const d = r[3][String(dir)] || r[3]["1"]; if (!d) return null;
    const regionLabel = r[0] === "NT" ? "新界" : r[0] === "KLN" ? "九龍" : "港島";
    return { title: `專線小巴 ${r[1]}（${regionLabel}）`, mode: "gmb", routeNo: r[1],
      stops: d[6].map(id => ({ id, key: "gmb:" + id, tc: gmb.stops[id]?.[0] || id,
        en: gmb.stops[id]?.[1] || id, sc: gmb.stops[id]?.[2],
        lat: gmb.stops[id]?.[3], lon: gmb.stops[id]?.[4] })),
      destTc: d[1], origTc: d[0], fare: null,
      headway: d[7] ? { first: d[7], last: d[8], headway: d[9] } : null };
  }
  if (op === "MTR") {
    const line = route, codes = rail.lines[line] || [];
    const seq = dir === "DOWN" ? [...codes].reverse() : codes;
    return { title: rail.lineInfo[line][S.lang === "en" ? 1 : 0], mode: "mtr",
      stops: seq.map(c => ({ id: c, tc: rail.stations[c].tc + "站", en: rail.stations[c].en + " Station",
        lat: rail.stations[c].lat, lon: rail.stations[c].lon })),
      destTc: rail.stations[seq[seq.length - 1]]?.tc, fare: null, headway: null };
  }
  if (op === "LRT") {
    const ids = rail.lrtRoutes[route] || [];
    const seq = dir === "2" ? [...ids].reverse() : ids;
    return { title: "輕鐵 " + route, mode: "lrt",
      stops: seq.map(id => ({ id, tc: rail.lrtStops[id].tc + "輕鐵站", en: rail.lrtStops[id].en,
        lat: rail.lrtStops[id].lat, lon: rail.lrtStops[id].lon })),
      destTc: rail.lrtStops[seq[seq.length - 1]]?.tc, fare: null, headway: null };
  }
  if (op === "MTRBUS") {
    const r = rail.busRoutes[route], ids = (r.dirs[dir] || r.dirs.O || []);
    return { title: "港鐵巴士 " + route, mode: "mtrbus",
      stops: ids.map(id => ({ id, tc: rail.busStops[id][0], en: rail.busStops[id][1],
        lat: rail.busStops[id][2], lon: rail.busStops[id][3] })),
      destTc: rail.busStops[ids[ids.length - 1]]?.[0], fare: r.fare, headway: null };
  }
  if (op === "CTB") {
    const r = ctb.routes[route], ids = ctb.routeStops[`${route}|${dir}`] || [];
    const hw = td.headway[`CTB|${route}|${dir === "O" ? 1 : 2}`] || td.headway[`KMB+CTB|${route}|${dir === "O" ? 1 : 2}`];
    return { title: "城巴 " + route, mode: "ctb",
      stops: ids.map(id => ({ id, tc: ctb.stops[id]?.[0] || id, en: ctb.stops[id]?.[1] || id,
        sc: ctb.stops[id]?.[2], lat: ctb.stops[id]?.[3], lon: ctb.stops[id]?.[4] })),
      destTc: dir === "O" ? r[1] : r[0], origTc: dir === "O" ? r[0] : r[1],
      fare: (td.busFares[`CTB|${route}`] || td.busFares[`KMB+CTB|${route}`] || [])[0], headway: hw };
  }
  const k = `${route}|${dir}|${serviceType || 1}`, r = kmb.routes[k];
  if (!r) return null;
  const hw = td.headway[`KMB|${route}|${dir === "O" ? 1 : 2}`] || td.headway[`LWB|${route}|${dir === "O" ? 1 : 2}`] ||
             td.headway[`KMB+CTB|${route}|${dir === "O" ? 1 : 2}`];
  return { title: "九巴 " + route, mode: "kmb",
    stops: r[6].map(id => ({ id, tc: kmb.stops[id]?.[0] || id, en: kmb.stops[id]?.[1] || id,
      sc: kmb.stops[id]?.[2], lat: kmb.stops[id]?.[3], lon: kmb.stops[id]?.[4] })),
    destTc: r[1], origTc: r[0],
    fare: (td.busFares[`KMB|${route}`] || td.busFares[`LWB|${route}`] || td.busFares[`KMB+CTB|${route}`] || [])[0],
    headway: hw };
}
async function routeStopEta(op, route, dir, serviceType, stop) {
  if (op === "MTR") {
    const list = await etaMtrStation(stop.id);
    return list.filter(e => e.line === route && e.dir === dir);
  }
  if (op === "LRT") {
    const list = await etaLrtStop(stop.id);
    return list.filter(e => e.route === route);
  }
  if (op === "NLB") {
    const info = routeInfo(op, route, dir, serviceType);
    const list = await etaNlbStop(stop.id);
    return list.filter(e => e.route === info.routeNo && L.normDest(e.destTc) === L.normDest(info.destTc));
  }
  if (op === "GMB") {
    const list = await etaGmbStop(stop.id);
    return list.filter(e => e.routeId === String(route) && e.dir === String(dir));
  }
  if (op === "MTRBUS") {
    const d = await etaMtrBusRoute(route);
    const { list, suspended } = mtrBusStopEta(d, stop.id);
    return list.map(x => ({ mode: "mtrbus", op: "MTR Bus", route, dir, eta: x.eta, minsAtFetch: x.minsAtFetch, fetchedAt: x.fetchedAt,
      destTc: "", suspended, scheduled: x.scheduled }));
  }
  // 巴士：聯營綫同時查另一間（同名站附近配對）
  const mine = await etaBusRouteStop(op, stop.id, route, serviceType);
  let other = [];
  try {
    const otherMode = op === "CTB" ? "kmb" : "ctb";
    const cand = allStops().filter(s => s.mode === otherMode && s.lat &&
      L.haversine(stop, s) < 80);
    for (const c of cand.slice(0, 2)) {
      const l = await etaBusRouteStop(otherMode === "ctb" ? "CTB" : "KMB", c.id, route, serviceType);
      // 聯營兩間 O/I 可以相反，以目的地配對唔用 dir
      const wantDest = L.normDest(routeInfo(op, route, dir, serviceType)?.destTc);
      other.push(...l.filter(e => !wantDest || L.normDest(e.destTc) === wantDest));
      if (other.length) break;
    }
  } catch {}
  return L.mergeJointEtas([...mine.filter(e => e.dir === dir), ...other])
    .sort((a, b) => new Date(a.eta) - new Date(b.eta));
}
function openRouteSheet(op, route, dir = "O", serviceType = 1, focusStopId = null) {
  const info = routeInfo(op, route, dir, serviceType);
  if (!info) { toast(t("fetchFail")); return; }
  recordUsage(`route:${op}:${route}:${dir}`, info.title + " " + t("towards") + " " + (info.destTc || ""));
  const favItem = { key: `route:${op}:${route}:${dir}:${serviceType}`, type: "route", op, route, dir, serviceType,
    label: `${info.title} ${t("towards")} ${info.destTc || ""}` };
  const otherDir = op === "MTR" ? (dir === "UP" ? "DOWN" : "UP")
    : op === "LRT" || op === "GMB" ? (String(dir) === "1" ? "2" : "1")
    : op === "NLB" ? dir : (dir === "O" ? "I" : "O");
  const hw = info.headway;
  openSheet(info.title, `
    <p><strong>${esc(info.origTc || "")} → ${esc(info.destTc || "")}</strong></p>
    <div class="chips">
      <button id="rs-dir">⇄ ${t("direction")}</button>
      <button id="rs-fav">${isFav(favItem.key) ? "★ " + t("unfav") : "☆ " + t("fav")}</button>
      <button id="rs-share">${t("share")}</button>
      <button id="rs-alight">🔔 ${t("alight")}</button>
    </div>
    <p class="fineprint">
      ${info.fare ? `${t("fullFare")} $${esc(info.fare)}（${t("source")} ${op === "MTRBUS" ? "港鐵" : "運輸署"}）· ` : ""}
      ${hw ? `${t("firstLast")} ${esc(hw.first)}–${esc(hw.last)}${hw.headway ? ` · ${t("headway")} ${hw.headway} ${t("minutes")}` : ""}` :
        tri("首尾班／完整時間表官方開放數據未齊，以即時到站為準", "首尾班／完整时间表官方开放数据未齐，以即时到站为准", "Full timetable not in open data — use live ETA")}
    </p>
    <div id="rs-eta" class="card" style="margin:6px 0"><p class="fineprint">${tri("撳車站睇即時到站", "按车站看即时到站", "Tap a stop for live ETA")}</p></div>
    <div class="timeline" id="rs-timeline">
      ${info.stops.map((s, i) => `<button class="tl-stop" data-stop="${i}"><span class="tl-dot"></span>
        <span>${esc(S.lang === "en" ? s.en : s.tc)}${S.pos && s.lat ? ` <small class="dist">${L.fmtDist(L.haversine(S.pos, s))}</small>` : ""}</span></button>`).join("")}
    </div>`, body => {
    let timer = null, sel = null;
    const loadEta = async stop => {
      sel = stop;
      body.querySelectorAll(".tl-stop").forEach((b, i) => b.classList.toggle("sel", info.stops[i] === stop));
      const box = body.querySelector("#rs-eta");
      box.innerHTML = `<strong>${esc(S.lang === "en" ? stop.en : stop.tc)}</strong><p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p>`;
      try {
        const list = await routeStopEta(op, route, dir, serviceType, stop);
        const walk = S.pos && stop.lat ? L.walkMinutes(L.haversine(S.pos, stop)) : null;
        const next = list.find(e => e.eta);
        let leave = "";
        if (next && walk !== null) {
          const lv = L.leaveNow(next.eta, walk, 2);
          leave = `<p class="leave" style="font-weight:700;color:var(--accent2)">⏰ ${t("leaveIn")}：${
            lv.missed ? t("leaveMissed") : lv.inMin <= 0 ? t("leaveNow") + "！" : lv.inMin + " " + t("minutes") + "後"}</p>`;
        }
        const watchItem = { key: `watch:${op}:${route}:${dir}:${stop.id}`, type: "route-stop",
          op, route, dir, serviceType, stopId: stop.id, stopKey: stop.key || (info.mode + ":" + stop.id),
          label: `${info.title} ${t("towards")} ${info.destTc || ""} · ${stop.tc}` };
        box.innerHTML = `<strong>${esc(S.lang === "en" ? stop.en : stop.tc)}</strong>` +
          (list.slice(0, 3).map(e => etaRowHtml({ ...e, destTc: e.destTc || info.destTc }, false)).join("") ||
           `<p>${t("noService")}${hw && isAfterLast(hw) ? " · " + t("lastTrainPassed") : ""}</p>`) +
          leave + `<div class="chips"><button id="rs-watch">${isFav(watchItem.key)
            ? "★ " + tri("已關注呢站（1公里內置頂）", "已关注这站（1公里内置顶）", "Watching this stop (pinned within 1 km)")
            : "☆ " + tri("關注呢站（1公里內置頂）", "关注这站（1公里内置顶）", "Watch this stop (pin within 1 km)")}</button></div>` +
          `<p class="fineprint">${t("updated")} ${L.clockOf(new Date().toISOString())}</p>`;
        const wb = box.querySelector("#rs-watch");
        if (wb) wb.onclick = () => { toggleFav(watchItem); loadEta(stop); };
      } catch {
        // 取唔到 ETA 都俾用戶關注呢站，唔好因網絡問題冇得關注
        const watchItem = { key: `watch:${op}:${route}:${dir}:${stop.id}`, type: "route-stop",
          op, route, dir, serviceType, stopId: stop.id, stopKey: stop.key || (info.mode + ":" + stop.id),
          label: `${info.title} ${t("towards")} ${info.destTc || ""} · ${stop.tc}` };
        box.innerHTML = `<strong>${esc(S.lang === "en" ? stop.en : stop.tc)}</strong>` +
          `<p class="warn-text">${t("fetchFail")}</p>` +
          `<div class="chips"><button id="rs-watch">${isFav(watchItem.key)
            ? "★ " + tri("已關注呢站（1公里內置頂）", "已关注这站（1公里内置顶）", "Watching this stop (pinned within 1 km)")
            : "☆ " + tri("關注呢站（1公里內置頂）", "关注这站（1公里内置顶）", "Watch this stop (pin within 1 km)")}</button></div>`;
        const wb = box.querySelector("#rs-watch");
        if (wb) wb.onclick = () => { toggleFav(watchItem); loadEta(stop); };
      }
    };
    body.querySelectorAll(".tl-stop").forEach(b => b.onclick = () => loadEta(info.stops[+b.dataset.stop]));
    const focus = focusStopId ? info.stops.find(s => s.id === focusStopId) :
      (S.pos ? [...info.stops].filter(s => s.lat).sort((a, b) => L.haversine(S.pos, a) - L.haversine(S.pos, b))[0] : info.stops[0]);
    if (focus) loadEta(focus);
    timer = setInterval(() => { if (sel) loadEta(sel); }, S.powerSave ? 120000 : 45000);
    body.querySelector("#rs-dir").onclick = () => info.otherRoute
      ? openRouteSheet(op, info.otherRoute, dir, serviceType)
      : openRouteSheet(op, route, otherDir, serviceType);
    body.querySelector("#rs-fav").onclick = e => { toggleFav(favItem); e.target.textContent = isFav(favItem.key) ? "★ " + t("unfav") : "☆ " + t("fav"); };
    body.querySelector("#rs-share").onclick = () => shareText(info.title,
      `${info.title} ${t("towards")} ${info.destTc} — ${t("appName")}`,
      location.origin + location.pathname + `?route=${op}:${route}:${dir}:${serviceType}`);
    body.querySelector("#rs-alight").onclick = () => startAlight(op, route, dir, info);
    return () => clearInterval(timer);
  });
}
function isAfterLast(hw) {
  const now = new Date(), cur = now.getHours() * 60 + now.getMinutes();
  const [h, m] = (hw.last || "0:0").split(":").map(Number);
  let last = h * 60 + m; if (last < 240) last += 1440;
  const curAdj = cur < 240 ? cur + 1440 : cur;
  return curAdj > last + 30;
}
/* 落車提示：前景 GPS + 手動逐站，唔扮背景追蹤 */
function startAlight(op, route, dir, info) {
  let idx = 0, watch = null;
  openSheet("🔔 " + t("alight") + " · " + info.title, `
    <p class="fineprint">${S.lang === "en"
      ? "Works while the app is open (foreground GPS). It is not background tracking."
      : "App 開住先運作（前景 GPS），唔係背景追蹤。鎖屏請同時留意車廂廣播。"}</p>
    <label>${S.lang === "en" ? "Alight at" : "邊站落車"}
      <select id="al-stop" style="width:100%;font:inherit;padding:12px;border-radius:12px">
      ${info.stops.map((s, i) => `<option value="${i}">${esc(s.tc)}</option>`).join("")}</select></label>
    <div id="al-status" class="card"></div>
    <div class="chips"><button class="primary" id="al-next">${S.lang === "en" ? "Passed a stop (manual)" : "已過一站（手動）"}</button>
    <button id="al-stop-btn">${t("close")}</button></div>`, body => {
    const selEl = body.querySelector("#al-stop");
    selEl.value = String(info.stops.length - 1);
    const render = () => {
      const target = +selEl.value, remain = target - idx;
      body.querySelector("#al-status").innerHTML =
        `<div class="big" style="font-size:1.3rem;font-weight:800">${remain > 0
          ? `${t("nextStop")}：${esc(info.stops[Math.min(idx + 1, target)]?.tc || "")} · ${S.lang === "en" ? remain + " stops to go" : "仲有 " + remain + " 站"}`
          : remain === 0 ? "⚡ " + t("soon") + "：" + esc(info.stops[target].tc)
          : "⚠ " + (S.lang === "en" ? "You may have passed your stop" : "可能已過站")}</div>`;
      if (remain === 1 || remain === 0) {
        alertCard("alight-" + route + target, "🔔 " + t("alight"),
          `${esc(info.stops[target].tc)}${remain === 1 ? "（下一站）" : ""}`);
        notifyOnce("alight-" + route + target + Date.now(), "🔔 " + t("alight"), info.stops[target].tc);
        if (S.vibrate && navigator.vibrate) navigator.vibrate([200, 100, 200]);
        beep();
      }
    };
    selEl.onchange = render; render();
    body.querySelector("#al-next").onclick = () => { idx++; render(); };
    body.querySelector("#al-stop-btn").onclick = () => closeSheet();
    if (navigator.geolocation) {
      watch = navigator.geolocation.watchPosition(p => {
        const pos = { lat: p.coords.latitude, lon: p.coords.longitude };
        let best = idx, bestD = Infinity;
        info.stops.forEach((s, i) => { if (s.lat) { const d = L.haversine(pos, s); if (d < bestD) { bestD = d; best = i; } } });
        if (bestD < 250 && best !== idx) { idx = best; render(); }
      }, () => toast(S.lang === "en" ? "GPS interrupted — use manual button" : "定位中斷，請用手動掣"),
      { enableHighAccuracy: true, maximumAge: 5000 });
    }
    return () => { if (watch !== null) navigator.geolocation.clearWatch(watch); };
  });
}

/* ---------- 搜尋（離線索引 + ALS 地址） ---------- */
const debounce = (fn, ms) => { let tmr; return (...a) => { clearTimeout(tmr); tmr = setTimeout(() => fn(...a), ms); }; };
function searchLocal(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const out = [];
  const { rail, kmb, ctb } = S.data;
  if (!rail || !kmb || !ctb) return [];
  // 路線號碼
  const routeHits = new Set();
  for (const k of Object.keys(kmb.routes)) {
    const [route, dir, st] = k.split("|");
    if (route.toLowerCase() === q || route.toLowerCase().startsWith(q)) {
      const key = "KMB:" + k;
      if (!routeHits.has(key)) { routeHits.add(key);
        out.push({ type: "route", op: "KMB", route, dir, serviceType: st,
          label: `九巴 ${route} ${t("towards")} ${kmb.routes[k][1]}`, sub: kmb.routes[k][0] + " → " + kmb.routes[k][1] }); }
    }
  }
  for (const route of Object.keys(ctb.routes))
    if (route.toLowerCase() === q || route.toLowerCase().startsWith(q))
      out.push({ type: "route", op: "CTB", route, dir: "O", label: `城巴 ${route} ${t("towards")} ${ctb.routes[route][1]}`,
        sub: ctb.routes[route][0] + " → " + ctb.routes[route][1] });
  for (const route of Object.keys(rail.busRoutes))
    if (route.toLowerCase() === q)
      out.push({ type: "route", op: "MTRBUS", route, dir: "O", label: `港鐵巴士 ${route}`, sub: rail.busRoutes[route].tc });
  for (const route of Object.keys(rail.lrtRoutes))
    if (route === q) out.push({ type: "route", op: "LRT", route, dir: "1", label: `輕鐵 ${route}`, sub: "" });
  for (const [rid, r] of Object.entries((S.data.nlb || {}).routes || {}))
    if (r[0].toLowerCase() === q || r[0].toLowerCase().startsWith(q))
      out.push({ type: "route", op: "NLB", route: rid, dir: "1",
        label: `嶼巴 ${r[0]} ${t("towards")} ${r[2]}`, sub: r[1] + " → " + r[2] });
  for (const [rid, r] of Object.entries((S.data.gmb || {}).routes || {})) {
    if (r[1].toLowerCase() !== q && !r[1].toLowerCase().startsWith(q)) continue;
    const d = r[3]["1"] || Object.values(r[3])[0]; if (!d) continue;
    const regionLabel = r[0] === "NT" ? "新界" : r[0] === "KLN" ? "九龍" : "港島";
    out.push({ type: "route", op: "GMB", route: rid, dir: r[3]["1"] ? "1" : Object.keys(r[3])[0],
      label: `專線小巴 ${r[1]}（${regionLabel}）${t("towards")} ${d[1]}`,
      sub: d[0] + " → " + d[1] + (r[2] && r[2] !== "正常班次" ? " · " + r[2] : "") });
    if (out.length > 40) break;
  }
  // 車站名 / 站牌編號：模糊評分（繁簡/錯別字/英文縮寫），同名站合併顯示模式
  const stopHits = new Map();
  const qNorm = L.normSearch(q);
  for (const st of allStops()) {
    if (!st._norm) st._norm = L.normSearch(st.tc) + "|" + L.normSearch(st.sc || "") + "|" + L.normSearch(st.en);
    // 快速預篩：一萬幾個站逐個做模糊編輯距離會慢；冇共同字直接跳過
    if (st.id.toLowerCase() !== q && !st._norm.includes(qNorm) &&
        ![...qNorm].some(ch => st._norm.includes(ch))) continue;
    const score = st.id.toLowerCase() === q ? 100
      : L.searchScore(q, [st.tc, st.sc, st.en]);
    if (score < 35) continue;
    const key = L.normSearch(st.tc);
    const prev = stopHits.get(key);
    if (prev) { if (!prev.modes.includes(st.mode)) prev.modes.push(st.mode); prev.score = Math.max(prev.score, score); }
    else stopHits.set(key, { type: "stop", stop: st, modes: [st.mode], score,
      label: nameOf(st), sub: st.en });
  }
  out.push(...[...stopHits.values()].sort((a, b) => b.score - a.score).slice(0, 12)
    .map(h => ({ ...h, label: h.modes.map(m => MODE_LABEL[m]).join("・") + " " + h.label })));
  // 完全相同車號排最前（搜「11」要見到嶼巴 11，唔好俾 11X 前綴淹沒），其餘按評分
  const exact = h => h.type === "route" &&
    (String(h.route).toLowerCase() === q || h.label.startsWith("嶼巴 " + q + " ") ||
     h.label.startsWith("專線小巴 " + q + "（"));
  out.sort((a, b) => (exact(b) - exact(a)) || ((b.score || 60) - (a.score || 60)));
  return out.slice(0, 30);
}
const alsCache = new Map();
function typeTag(cls) {
  if (!cls) return "";
  return S.lang === "en" ? cls.en : S.lang === "sc" ? cls.sc : cls.tc;
}
function recordRecentPlace(pt) {
  if (!pt || !pt.label || !isFinite(pt.lat)) return;
  const item = { label: pt.label, sub: pt.sub || "", lat: pt.lat, lon: pt.lon,
    type: pt.type || "address", icon: pt.icon || "📍", at: Date.now() };
  S.recentPlaces = [item, ...S.recentPlaces.filter(x =>
    !(L.normSearch(x.label) === L.normSearch(item.label) &&
      Math.abs(x.lat - item.lat) < 0.001 && Math.abs(x.lon - item.lon) < 0.001))].slice(0, 10);
  store.set("recentPlaces", S.recentPlaces);
}
// 收藏地點＋最近搜尋地點（置頂建議來源，只存裝置）
function pinnedPlaces(q) {
  const fav = S.places.map(p => ({ label: p.name, sub: tri("收藏地點", "收藏地点", "Saved place"),
    lat: p.lat, lon: p.lon, type: "fav", icon: "⭐", pinned: true,
    typeLabel: { tc: "收藏", sc: "收藏", en: "Saved" } }));
  const recent = S.recentPlaces.map(p => ({ ...p, pinned: true,
    sub: (p.sub ? p.sub + " · " : "") + tri("最近搜尋", "最近搜寻", "Recent") }));
  const all = [...fav, ...recent];
  if (!q || !q.trim()) return all.slice(0, 8);
  return all.map(p => ({ ...p, score: L.searchScore(q, [p.label, p.sub]) }))
    .filter(p => p.score >= 35).sort((a, b) => b.score - a.score).slice(0, 4);
}
async function fetchAls(q, timeout) {
  const key = S.lang + "|" + L.normSearch(q);
  const hit = alsCache.get(key);
  if (hit && Date.now() - hit.at < 5 * 60000) return hit.list;
  const d = await fetchJSON(API.als(q), { timeout: timeout || 5000,
    headers: { Accept: "application/json",
      "Accept-Language": S.lang === "en" ? "en" : S.lang === "sc" ? "zh-Hans" : "zh-Hant" },
    health: "als" });
  const list = L.parseAls(d, S.lang)
    .map(x => ({ ...x, score: Math.max(L.searchScore(q, x.names), Math.min(60, x.alsScore)) }))
    .sort((a, b) => b.score - a.score);
  alsCache.set(key, { list, at: Date.now() });
  return list;
}
let poiState = { items: null, loading: null, failed: false };
function loadPoi() {
  if (poiState.items) return Promise.resolve(poiState.items);
  if (!poiState.loading) poiState.loading = fetchJSON("data/poi.json", { timeout: 15000 })
    .then(d => { poiState.items = d.items || []; poiState.failed = false; return poiState.items; })
    .catch(() => { poiState.failed = true; poiState.loading = null; return []; });
  return poiState.loading;
}
async function suggestPlaces(q, opts = {}) {
  q = (q || "").trim();
  const pinned = pinnedPlaces(q);
  const local = searchLocal(q).filter(x => x.type === "stop").slice(0, 6)
    .map(x => ({ label: nameOf(x.stop), sub: x.modes.map(m => MODE_LABEL[m]).join("・") +
        (x.stop.en && S.lang !== "en" ? " · " + x.stop.en : ""),
      lat: x.stop.lat, lon: x.stop.lon, stopKey: x.stop.key, score: x.score || 60,
      type: "station", icon: MODE_ICON[x.stop.mode] || "🚇",
      typeLabel: { tc: "車站", sc: "车站", en: "Station" } }));
  const merge = als => {
    const seen = new Set(), out = [];
    for (const x of [...pinned, ...local, ...als]) {
      const k = L.normSearch(x.label) + "|" + (+x.lat).toFixed(3) + "|" + (+x.lon).toFixed(3);
      if (seen.has(k)) continue;
      if (out.some(y => L.normSearch(y.label) === L.normSearch(x.label) &&
          L.haversine(y, x) < 200)) continue; // POI/ALS 同一地方唔重複
      seen.add(k); out.push(x);
    }
    // 置頂（收藏/最近）保持最前，其餘按評分（完全相同>開頭>包含>模糊）
    const pin = out.filter(x => x.pinned), rest = out.filter(x => !x.pinned)
      .sort((a, b) => (b.score || 0) - (a.score || 0));
    return [...pin, ...rest].slice(0, opts.limit || 10);
  };
  if (q.length < 2) return merge([]);
  if (opts.localFirst && local.length && local[0].score >= 85) return merge([]);
  if (opts.onPartial) opts.onPartial(merge([]), true); // 本機即出，POI/ALS 到再更新
  const [alsR, poiR] = await Promise.allSettled([
    fetchAls(q, opts.timeout),
    loadPoi().then(items => L.searchPoiIndex(items, q, 8)),
  ]);
  const als = alsR.status === "fulfilled" ? alsR.value : [];
  const poi = poiR.status === "fulfilled" ? poiR.value : [];
  if (alsR.status !== "fulfilled" && poiState.failed) suggestPlaces.lastError = true;
  else suggestPlaces.lastError = false;
  return merge([...poi, ...als]);
}
function sugRowHtml(s, i) {
  const tag = typeTag(s.typeLabel);
  return `<button type="button" class="sug-row" role="option" aria-selected="false" data-sug="${i}">
    <span class="sug-ic" aria-hidden="true">${s.icon || "📍"}</span>
    <span class="sug-main"><strong>${esc(s.label)}</strong>
    ${s.sub ? `<small class="dist">${esc(s.sub)}</small>` : ""}</span>
    ${tag ? `<span class="sug-tag">${esc(tag)}</span>` : ""}</button>`;
}
const ALS_PRIVACY = () => tri(
  "地方建議：本機 POI 索引（OSM／社署／醫管局）＋地政總署 ALS；只傳你打嘅文字去 ALS，唔傳定位。",
  "地方建议：本机 POI 索引（OSM／社署／医管局）＋地政总署 ALS；只传你打的文字去 ALS，不传定位。",
  "Places: on-device POI index (OSM/SWD/HA) + Lands Dept ALS; only typed text goes to ALS, never your location.");
/* 即時建議下拉：打字即出本機＋ALS、空輸入出收藏/最近、鍵盤上下揀、揀咗記座標 */
function attachPlaceSuggest(input, box, onPick, opts = {}) {
  if (!input || !box) return;
  let items = [], active = -1, seq = 0;
  box.classList.add("sug-box"); box.setAttribute("role", "listbox");
  input.setAttribute("aria-expanded", "false"); input.setAttribute("autocomplete", "off");
  const hide = () => { box.innerHTML = ""; box.hidden = true; items = []; active = -1;
    input.setAttribute("aria-expanded", "false"); };
  const render = (list, note) => {
    items = list; active = -1;
    if (!list.length && !note) { hide(); return; }
    box.hidden = false; input.setAttribute("aria-expanded", "true");
    box.innerHTML = list.map(sugRowHtml).join("") +
      (note ? `<p class="sug-note">${esc(note)}</p>` : "") +
      `<p class="sug-note">${esc(ALS_PRIVACY())}</p>`;
    box.querySelectorAll("[data-sug]").forEach(b => {
      b.addEventListener("pointerdown", e => e.preventDefault()); // 唔好俾 blur 搶先收起
      b.onclick = () => { const pt = items[+b.dataset.sug]; hide(); if (pt) onPick(pt); };
    });
  };
  const showPinned = () => {
    const list = pinnedPlaces("");
    if (list.length) render(list, tri("收藏／最近搜尋", "收藏／最近搜寻", "Saved / recent"));
    else hide();
  };
  const run = debounce(async () => {
    const q = input.value.trim(), my = ++seq;
    if (!q) { showPinned(); return; }
    if (opts.skip && opts.skip(q)) { hide(); return; }
    const list = await suggestPlaces(q, {
      onPartial: partial => { if (my === seq && input.value.trim() === q)
        render(partial, tri("搜尋地址中…", "搜寻地址中…", "Searching addresses…")); },
    });
    if (my !== seq || input.value.trim() !== q) return; // 過時結果唔好蓋新輸入
    render(list, list.length ? "" : suggestPlaces.lastError
      ? tri("地方資料暫時取唔到（唔代表冇呢個地方），請稍後再試或打街道地址。",
            "地方资料暂时取不到（不代表没有这个地方），请稍后再试或打街道地址。",
            "Place data unavailable right now (that does not mean it does not exist). Try again or type a street address.")
      : tri("搵唔到相近地方，試下打屋苑／學校／街道名。", "找不到相近地方，试下打屋苑／学校／街道名。",
          "No nearby match. Try an estate, school or street name."));
  }, 250);
  input.addEventListener("input", run);
  input.addEventListener("focus", () => { if (!input.value.trim()) showPinned(); });
  input.addEventListener("blur", () => setTimeout(hide, 150));
  input.addEventListener("keydown", e => {
    if (box.hidden || !items.length) { if (e.key === "Escape") hide(); return; }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = e.key === "ArrowDown"
        ? Math.min(items.length - 1, active + 1) : Math.max(0, active - 1);
      box.querySelectorAll("[data-sug]").forEach((b, i) => {
        b.classList.toggle("sug-active", i === active);
        b.setAttribute("aria-selected", i === active);
        if (i === active) b.scrollIntoView({ block: "nearest" });
      });
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault(); const pt = items[active]; hide(); if (pt) onPick(pt);
    } else if (e.key === "Escape") hide();
  });
  return { hide };
}
let globalSearchSeq = 0;
function doGlobalSearch(q) {
  const box = $("#search-results");
  q = (q || "").trim();
  if (!q) {
    const pinned = pinnedPlaces("");
    if (!pinned.length && !S.recent.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = `<p class="sug-note">${tri("收藏／最近搜尋", "收藏／最近搜寻", "Saved / recent")}</p>` +
      pinned.map(sugRowHtml).join("") +
      S.recent.slice(0, 5).map(r => `<button class="result-row" data-recent-q="${esc(r)}">↺ ${esc(r)}</button>`).join("");
    box.querySelectorAll("[data-recent-q]").forEach(b => b.onclick = () => {
      $("#global-search").value = b.dataset.recentQ; doGlobalSearch(b.dataset.recentQ); });
    box.querySelectorAll("[data-sug]").forEach(b => b.onclick = () => {
      const s = pinned[+b.dataset.sug]; recordRecentPlace(s);
      setPlanPoint("to", s);
      if (S.pos) setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }, false);
      box.hidden = true; switchView("plan"); runPlan();
    });
    return;
  }
  const my = ++globalSearchSeq;
  const hits = searchLocal(q);
  const renderAll = places => {
    if (my !== globalSearchSeq) return;
    box.hidden = false;
    box.innerHTML =
      (hits.length ? hits.map((h, i) =>
        `<button class="result-row" data-hit="${i}"><span>${h.type === "route" ? "🚌" : "📍"}</span>
         <span>${esc(h.label)}<br><small class="dist">${esc(h.sub || "")}</small></span></button>`).join("") : "") +
      (places === null
        ? `<p class="sug-note">${tri("搜尋地址中…", "搜寻地址中…", "Searching addresses…")}</p>`
        : places.length
          ? `<p class="sug-note">${tri("地方／地址", "地方／地址", "Places / addresses")}</p>` +
            places.map(sugRowHtml).join("")
          : hits.length ? "" : `<p>${tri("搵唔到。試下路線號碼、車站、屋苑或學校名。",
              "找不到。试下路线号码、车站、屋苑或学校名。",
              "No match. Try a route number, station, estate or school name.")}</p>`) +
      `<p class="sug-note">${esc(ALS_PRIVACY())}</p>`;
    box.querySelectorAll("[data-hit]").forEach(b => b.onclick = () => {
      const h = hits[+b.dataset.hit];
      S.recent = [q, ...S.recent.filter(r => r !== q)].slice(0, 10); store.set("recent", S.recent);
      box.hidden = true;
      if (h.type === "route") openRouteSheet(h.op, h.route, h.dir, h.serviceType);
      else openStopSheet(h.stop);
    });
    if (places) box.querySelectorAll("[data-sug]").forEach(b => b.onclick = () => {
      const s = places[+b.dataset.sug]; recordRecentPlace(s);
      S.recent = [q, ...S.recent.filter(r => r !== q)].slice(0, 10); store.set("recent", S.recent);
      setPlanPoint("to", s);
      if (S.pos) setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }, false);
      box.hidden = true; switchView("plan"); runPlan();
    });
  };
  renderAll(q.length >= 2 ? null : []);
  if (q.length >= 2) suggestPlaces(q).then(list =>
    renderAll(list.filter(x => !x.stopKey).slice(0, 6))).catch(() => renderAll([]));
}

/* ---------- 最佳路線規劃引擎 ----------
   官方站序建圖 + 鄰近站步行轉乘（<=350 米）；步行=直線×1.3 估算；
   車程以站距/模式平均速度估算；等候以班距/2 或即時 ETA。全部標明估算。 */
const SPEED = { mtr: 620, lrt: 360, mtrbus: 310, kmb: 300, ctb: 300, nlb: 300, gmb: 260 }; // 米/分鐘（含停站約數）
let graphCache = null;
function routeSequences() {
  if (S._seqs) return S._seqs;
  const { rail, kmb, ctb, td, nlb } = S.data, seqs = [];
  for (const [line, codes] of Object.entries(rail.lines)) {
    for (const dir of ["UP", "DOWN"]) {
      const seq = dir === "DOWN" ? [...codes].reverse() : codes;
      seqs.push({ op: "MTR", mode: "mtr", route: line, dir, label: rail.lineInfo[line][0],
        stops: seq.map(c => ({ key: "mtr:" + c, id: c, tc: rail.stations[c].tc + "站", en: rail.stations[c].en,
          lat: rail.stations[c].lat, lon: rail.stations[c].lon })) });
    }
  }
  for (const [route, ids] of Object.entries(rail.lrtRoutes))
    for (const dir of ["1", "2"]) {
      const seq = dir === "2" ? [...ids].reverse() : ids;
      seqs.push({ op: "LRT", mode: "lrt", route, dir, label: "輕鐵 " + route,
        stops: seq.map(id => ({ key: "lrt:" + id, id, tc: rail.lrtStops[id].tc + "輕鐵站", en: rail.lrtStops[id].en,
          lat: rail.lrtStops[id].lat, lon: rail.lrtStops[id].lon })) });
    }
  for (const [route, r] of Object.entries(rail.busRoutes))
    for (const [dir, ids] of Object.entries(r.dirs))
      seqs.push({ op: "MTRBUS", mode: "mtrbus", route, dir, label: "港鐵巴士 " + route, fare: parseFloat(r.fare) || null,
        stops: ids.map(id => ({ key: "mtrbus:" + id, id, tc: rail.busStops[id][0], en: rail.busStops[id][1],
          lat: rail.busStops[id][2], lon: rail.busStops[id][3] })) });
  for (const [k, r] of Object.entries(kmb.routes)) {
    const [route, dir, st] = k.split("|");
    if (st !== "1" && kmb.routes[`${route}|${dir}|1`]) continue; // 規劃以常規班次為主，特別班次在路線頁查
    const hw = td.headway[`KMB|${route}|${dir === "O" ? 1 : 2}`] || td.headway[`LWB|${route}|${dir === "O" ? 1 : 2}`] ||
               td.headway[`KMB+CTB|${route}|${dir === "O" ? 1 : 2}`];
    seqs.push({ op: "KMB", mode: "kmb", route, dir, serviceType: st, label: "九巴 " + route,
      fare: parseFloat((td.busFares[`KMB|${route}`] || td.busFares[`LWB|${route}`] || td.busFares[`KMB+CTB|${route}`] || [])[0]) || null,
      headway: hw, stops: r[6].map(id => ({ key: "kmb:" + id, id, tc: kmb.stops[id]?.[0] || id,
        en: kmb.stops[id]?.[1] || id, lat: kmb.stops[id]?.[3], lon: kmb.stops[id]?.[4] })) });
  }
  for (const [k, ids] of Object.entries(ctb.routeStops)) {
    const [route, dir] = k.split("|");
    const hw = td.headway[`CTB|${route}|${dir === "O" ? 1 : 2}`] || td.headway[`KMB+CTB|${route}|${dir === "O" ? 1 : 2}`];
    seqs.push({ op: "CTB", mode: "ctb", route, dir, label: "城巴 " + route,
      fare: parseFloat((td.busFares[`CTB|${route}`] || td.busFares[`KMB+CTB|${route}`] || [])[0]) || null,
      headway: hw, stops: ids.map(id => ({ key: "ctb:" + id, id, tc: ctb.stops[id]?.[0] || id,
        en: ctb.stops[id]?.[1] || id, lat: ctb.stops[id]?.[3], lon: ctb.stops[id]?.[4] })) });
  }
  // 嶼巴入規劃圖（大嶼山/機場/口岸關鍵）；專線小巴站太多未入規劃圖，附近/搜尋/到站已入，README 標明
  for (const [rid, r] of Object.entries((nlb || {}).routes || {}))
    seqs.push({ op: "NLB", mode: "nlb", route: rid, dir: "1", label: "嶼巴 " + r[0],
      fare: r[8] || null,
      stops: r[7].map(id => ({ key: "nlb:" + id, id, tc: nlb.stops[id]?.[0] || id,
        en: nlb.stops[id]?.[1] || id, lat: nlb.stops[id]?.[3], lon: nlb.stops[id]?.[4] })) });
  return S._seqs = seqs.filter(s => s.stops.length > 1 && s.stops.every(x => x.lat));
}
function waitEstimate(seq) {
  if (seq.mode === "mtr") return 3;
  if (seq.mode === "lrt") return 4;
  if (seq.headway?.headway) return Math.min(15, Math.max(2, seq.headway.headway / 2));
  return 6;
}
function buildGraph(sort, penalize) {
  const cacheKey = sort + "|" + S.pref + "|" + (penalize ? [...penalize].sort().join(",") : "");
  if (graphCache?.key === cacheKey) return graphCache.graph;
  const graph = new Map();
  const add = (from, edge) => { if (!graph.has(from)) graph.set(from, []); graph.get(from).push(edge); };
  const W = {
    fast: e => e.min + (e.kind === "board" ? 3 : 0),
    walk: e => e.kind === "walk" ? e.min * 3 : e.min * 0.3 + (e.kind === "board" ? 3 : 0),
    transfer: e => e.min + (e.kind === "board" ? 30 : 0),
    cheap: e => e.min * 0.5 + (e.kind === "board" ? (e.fareApprox || 6) * 4 : 0),
    access: e => e.min + (e.kind === "walk" ? e.min : 0) + (e.kind === "board" ? (e.mode === "mtr" ? 8 : 16) : 0),
  }[sort] || (e => e.min);
  const allowed = mode => S.pref === "mtr" ? ["mtr", "lrt", "mtrbus"].includes(mode)
    : S.pref === "nobus" ? ["mtr", "lrt"].includes(mode) : true;
  for (const seq of routeSequences()) {
    if (!allowed(seq.mode)) continue;
    const pen = penalize && penalize.has(seq.op + seq.route) ? 25 : 0;
    seq.stops.forEach((s, i) => {
      const rNode = `R:${seq.op}:${seq.route}:${seq.dir}:${seq.serviceType || ""}:${i}`;
      const wait = waitEstimate(seq);
      const board = { to: rNode, kind: "board", min: wait, seq, idx: i, stop: s,
        fareApprox: seq.fare || (seq.mode === "mtr" ? 9 : seq.mode === "lrt" ? 6 : 7) };
      board.w = W(board) + pen;
      add("S:" + s.key, board);
      const alight = { to: "S:" + s.key, kind: "alight", min: 0, seq, idx: i, stop: s };
      alight.w = 0.01; add(rNode, alight);
      if (i < seq.stops.length - 1) {
        const n = seq.stops[i + 1];
        const rideMin = L.haversine(s, n) / SPEED[seq.mode] + 0.35;
        const ride = { to: `R:${seq.op}:${seq.route}:${seq.dir}:${seq.serviceType || ""}:${i + 1}`,
          kind: "ride", min: rideMin, seq, idx: i, from: s, stop: n };
        ride.w = W(ride); add(rNode, ride);
      }
    });
  }
  // 步行轉乘：空間格仔搵 350 米內鄰站
  const stops = allStops().filter(s => s.mode !== "gmb" && allowed(s.mode)); // 小巴未入規劃圖
  const cell = 0.004, grid = new Map();
  for (const s of stops) {
    const k = Math.floor(s.lat / cell) + "," + Math.floor(s.lon / cell);
    if (!grid.has(k)) grid.set(k, []); grid.get(k).push(s);
  }
  for (const s of stops) {
    const cx = Math.floor(s.lat / cell), cy = Math.floor(s.lon / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++)
      for (const t of grid.get((cx + dx) + "," + (cy + dy)) || []) {
        if (t.key <= s.key) continue;
        const d = L.haversine(s, t);
        if (d <= 350) {
          const min = L.walkMinutes(d);
          const e1 = { to: "S:" + t.key, kind: "walk", min, dist: d, from: s, stop: t };
          const e2 = { to: "S:" + s.key, kind: "walk", min, dist: d, from: t, stop: s };
          e1.w = W(e1); e2.w = W(e2);
          add("S:" + s.key, e1); add("S:" + t.key, e2);
        }
      }
  }
  graphCache = { key: cacheKey, graph };
  return graph;
}
async function legFare(leg) {
  try {
    if (!S.data.fares) await loadData("fares");
    const f = S.data.fares, rail = S.data.rail;
    if (leg.seq.mode === "mtr") {
      const a = rail.stations[leg.from.id]?.id, b = rail.stations[leg.to.id]?.id;
      const v = f.mtr[`${a}-${b}`] || f.ael[`${a}-${b}`];
      return v ? parseFloat(v[0]) : null;
    }
    if (leg.seq.mode === "lrt") {
      const v = f.lrt[`${leg.from.id}-${leg.to.id}`];
      return v ? parseFloat(v[0]) : null;
    }
    return leg.seq.fare || null;
  } catch { return leg.seq.fare || null; }
}
async function planOnce(from, to, sort, penalize) {
  const graph = new Map(buildGraph(sort, penalize));
  const W = e => sort === "walk" && e.kind === "walk" ? e.min * 3 : e.min;
  const nearFrom = allStops().filter(s => s.mode !== "gmb").map(s => ({ s, d: L.haversine(from, s) })).sort((a, b) => a.d - b.d)
    .filter(x => x.d < 1600).slice(0, 40);
  const nearTo = allStops().filter(s => s.mode !== "gmb").map(s => ({ s, d: L.haversine(to, s) })).sort((a, b) => a.d - b.d)
    .filter(x => x.d < 1600).slice(0, 40);
  const addTmp = (node, edge) => { graph.set(node, [...(graph.get(node) || []), edge]); };
  for (const { s, d } of nearFrom) {
    const e = { to: "S:" + s.key, kind: "walk", min: L.walkMinutes(d), dist: d,
      from: { tc: from.label, en: from.label, lat: from.lat, lon: from.lon }, stop: s };
    e.w = W(e); addTmp("ORIGIN", e);
  }
  for (const { s, d } of nearTo) {
    const e = { to: "DEST", kind: "walk", min: L.walkMinutes(d), dist: d, from: s,
      stop: { tc: to.label, en: to.label, lat: to.lat, lon: to.lon } };
    e.w = W(e); addTmp("S:" + s.key, e);
  }
  const directWalk = { to: "DEST", kind: "walk", min: L.walkMinutes(L.haversine(from, to)),
    dist: L.haversine(from, to), from: { tc: from.label, lat: from.lat, lon: from.lon },
    stop: { tc: to.label, lat: to.lat, lon: to.lon }, direct: true };
  directWalk.w = W(directWalk) + (sort === "fast" ? 0 : 0);
  addTmp("ORIGIN", directWalk);
  const res = L.dijkstra(graph, "ORIGIN", "DEST", 220000);
  if (!res) return null;
  // 砌 legs
  const legs = []; let cur = null;
  for (const e of res.edges) {
    if (e.kind === "walk") { legs.push({ kind: "walk", from: e.from, to: e.stop, min: e.min, dist: e.dist, direct: e.direct }); cur = null; }
    else if (e.kind === "board") {
      cur = { kind: "ride", seq: e.seq, from: e.stop, to: e.stop, wait: e.min, ride: 0, stops: [e.stop], fromIdx: e.idx };
      legs.push(cur);
    } else if (e.kind === "ride" && cur) { cur.ride += e.min; cur.to = e.stop; cur.stops.push(e.stop); }
    else if (e.kind === "alight" && cur) { cur.to = e.stop; cur = null; }
  }
  const clean = legs.filter(l => l.kind === "walk" ? l.dist > 30 : l.stops.length > 1);
  for (const leg of clean) if (leg.kind === "ride") leg.fare = await legFare(leg);
  const total = clean.reduce((a, l) => a + (l.kind === "walk" ? l.min : l.wait + l.ride), 0);
  const walk = clean.filter(l => l.kind === "walk").reduce((a, l) => a + l.min, 0);
  const wait = clean.filter(l => l.kind === "ride").reduce((a, l) => a + l.wait, 0);
  const rides = clean.filter(l => l.kind === "ride");
  const fareKnown = rides.every(l => l.fare !== null && l.fare !== undefined);
  return { legs: clean, total, walk, wait, transfers: Math.max(0, rides.length - 1),
    fare: rides.reduce((a, l) => a + (l.fare || 0), 0), fareKnown,
    walkOnly: rides.length === 0, routeKeys: new Set(rides.map(l => l.seq.op + l.seq.route)) };
}
async function planRoutes(from, to, sort) {
  const plans = [], penalize = new Set();
  for (let i = 0; i < 3; i++) {
    const p = await planOnce(from, to, sort, penalize);
    if (!p) break;
    const sig = p.legs.map(l => l.kind === "ride" ? l.seq.op + l.seq.route : "walk").join(">");
    if (plans.some(x => x.sig === sig)) { p.routeKeys.forEach(k => penalize.add(k)); continue; }
    p.sig = sig; plans.push(p);
    p.routeKeys.forEach(k => penalize.add(k));
  }
  // 步行直達永遠同表比較（短距離）
  const walkDist = L.haversine(from, to);
  if (walkDist < 3000 && !plans.some(p => p.walkOnly)) {
    plans.push({ legs: [{ kind: "walk", from: { tc: from.label, lat: from.lat, lon: from.lon },
      to: { tc: to.label, lat: to.lat, lon: to.lon }, min: L.walkMinutes(walkDist), dist: walkDist, direct: true }],
      total: L.walkMinutes(walkDist), walk: L.walkMinutes(walkDist), wait: 0, transfers: 0,
      fare: 0, fareKnown: true, walkOnly: true, sig: "walkonly" });
  }
  const key = { fast: p => p.total, walk: p => p.walk * 3 + p.total * 0.3,
    transfer: p => p.transfers * 30 + p.total, cheap: p => p.fare * 4 + p.total * 0.5,
    access: p => p.transfers * 15 + p.walk * 2 + p.total }[sort];
  plans.sort((a, b) => key(a) - key(b));
  // 第一程即時 ETA 校正等候：平行查＋4 秒上限，唔好逐個等拖死規劃
  await Promise.all(plans.slice(0, 3).map(async p => {
    const first = p.legs.find(l => l.kind === "ride");
    if (!first) return;
    try {
      const stop = allStops().find(s => s.key === first.from.key) || first.from;
      const { list } = await Promise.race([
        stopEtas({ ...stop, mode: first.seq.mode, id: first.from.id,
          key: first.from.key, stopIds: [first.from.id] }),
        new Promise(res => setTimeout(() => res({ list: [] }), 4000))]);
      const match = list.filter(e => String(e.route) === String(first.seq.route) ||
        (first.seq.mode === "mtr" && e.line === first.seq.route));
      const walkBefore = p.legs.slice(0, p.legs.indexOf(first)).reduce((a, l) => a + l.min, 0);
      const catchable = match.find(e => L.displayMins(e) >= walkBefore);
      if (catchable) {
        p.liveWait = Math.max(0, L.displayMins(catchable) - walkBefore);
        p.total += p.liveWait - first.wait; first.wait = p.liveWait; first.liveEta = catchable.eta;
      }
    } catch {}
  }));
  return plans;
}

/* ---------- 天氣（右上角細卡＋詳情）＋事故智能改道 ---------- */
const WEATHER_CACHE_MS = 10 * 60 * 1000;
const WX_ICON = {
  50:["☀️","晴天","晴天","Sunny"],51:["🌤️","大致天晴","大致天晴","Sunny periods"],
  52:["⛅","短暫陽光","短暂阳光","Sunny intervals"],53:["🌦️","大致天晴，幾陣驟雨","大致天晴，几阵骤雨","Sunny periods with a few showers"],
  54:["🌦️","短暫陽光，幾陣驟雨","短暂阳光，几阵骤雨","Sunny intervals with showers"],
  60:["☁️","多雲","多云","Cloudy"],61:["☁️","密雲","密云","Overcast"],
  62:["🌧️","微雨","微雨","Light rain"],63:["🌧️","雨","雨","Rain"],
  64:["🌧️","大雨","大雨","Heavy rain"],65:["⛈️","雷暴","雷暴","Thunderstorms"],
  70:["🌙","天晴","天晴","Fine"],71:["🌙","天晴","天晴","Fine"],72:["🌙","天晴","天晴","Fine"],
  73:["🌙","天晴","天晴","Fine"],74:["🌙","天晴","天晴","Fine"],75:["🌙","天晴","天晴","Fine"],
  76:["☁️","大致多雲，幾陣雨","大致多云，几阵雨","Mainly cloudy with a few rain patches"],
  77:["🌤️","大致天晴","大致天晴","Mainly fine"],80:["💨","大風","大风","Windy"],
  81:["☀️","乾燥","干燥","Dry"],82:["💧","潮濕","潮湿","Humid"],83:["🌫️","霧","雾","Fog"],
  84:["🌫️","薄霧","薄雾","Mist"],85:["🌫️","煙霞","烟霞","Haze"],
  90:["🥵","酷熱","酷热","Hot"],91:["🌡️","溫暖","温暖","Warm"],92:["🧥","清涼","清凉","Cool"],93:["🥶","寒冷","寒冷","Cold"],
};
const wxText = (tc, sc, en) => S.lang === "en" ? en : S.lang === "sc" ? sc : tc;
const wxIcon = code => WX_ICON[code] || ["🌦️","天氣","天气","Weather"];
const wxLabel = code => wxIcon(code)[S.lang === "en" ? 3 : S.lang === "sc" ? 2 : 1];
const fmtWxTime = iso => iso ? String(iso).replace("T", " ").slice(0, 16) : "";
let weatherState = { warnings: [], severe: false, rain: false, at: 0, current: null, lang: null };
let weatherDetailCache = null;
function cachedWeather() {
  const c = store.get("weatherCache", null);
  if (c && c.lang === S.lang && c.state) {
    weatherState = { ...c.state, fromCache: true };
    renderWeatherPill();
  }
  return c;
}
function renderWeatherPill() {
  const btn = $("#btn-weather"); if (!btn) return;
  const cur = weatherState.current;
  const icon = cur?.icon?.[0];
  $("#weather-icon").textContent = cur ? wxIcon(icon)[0] : "🌦️";
  $("#weather-temp").textContent = cur && Number.isFinite(cur.temp) ? `${cur.temp}°` : "--°";
  $("#weather-badge").hidden = !weatherState.warnings.length;
  btn.setAttribute("aria-label",
    `${wxText("天氣資訊（香港天文台）","天气资讯（香港天文台）","Weather (Hong Kong Observatory)")}` +
    (cur && Number.isFinite(cur.temp) ? `，${cur.place || ""} ${cur.temp}°C，${wxLabel(icon)}` : `，${t("fetchFail")}`) +
    (weatherState.warnings.length ? `，${weatherState.warnings.map(w => w.name).join("、")}` : ""));
  btn.title = cur?.updateTime ? `${wxText("天文台更新","天文台更新","HKO updated")} ${fmtWxTime(cur.updateTime)}` : "";
}
async function loadWeather(force = false) {
  const cached = store.get("weatherCache", null);
  if (!force && cached?.lang === S.lang && Date.now() - cached.at < WEATHER_CACHE_MS) {
    weatherState = { ...cached.state, fromCache: true };
    renderWeatherPill();
    return weatherState;
  }
  if (cached?.lang === S.lang && cached.state && !weatherState.current) {
    weatherState = { ...cached.state, fromCache: true, stale: true };
    renderWeatherPill();
  }
  const [rhr, warn] = await Promise.allSettled([
    fetchJSON(API.hko("rhrread"), { health: "hko" }),
    fetchJSON(API.hko("warnsum"), { health: "hko" }),
  ]);
  const prev = weatherState;
  let current = prev.lang === S.lang ? prev.current : null;
  if (rhr.status === "fulfilled") {
    const d = rhr.value;
    const temps = d.temperature?.data || [];
    const station = temps.find(x => /香港天文台|Hong Kong Observatory/.test(x.place || "")) || temps[0] || {};
    const humidity = d.humidity?.data?.[0] || {};
    const rainData = d.rainfall?.data || [];
    current = {
      temp: Number.isFinite(station.value) ? station.value : null,
      place: station.place || "", tempRecordTime: d.temperature?.recordTime || "",
      humidity: Number.isFinite(humidity.value) ? humidity.value : null,
      humidityPlace: humidity.place || "", humidityRecordTime: d.humidity?.recordTime || "",
      rainfall: rainData, rainfallStart: d.rainfall?.startTime || "", rainfallEnd: d.rainfall?.endTime || "",
      icon: d.icon || [], iconUpdateTime: d.iconUpdateTime || "",
      uv: d.uvindex?.data?.[0] || null, updateTime: d.updateTime || "",
    };
  }
  let warnings = prev.lang === S.lang ? prev.warnings : [];
  if (warn.status === "fulfilled") {
    warnings = Object.entries(warn.value || {})
      .filter(([, w]) => w && w.actionCode !== "CANCEL" && w.code !== "CANCEL")
      .map(([key, w]) => ({ key, code: w.code || key, name: w.name || key, type: w.type || "",
        actionCode: w.actionCode || "", issueTime: w.issueTime || "",
        expireTime: w.expireTime || "", updateTime: w.updateTime || "" }));
  }
  const severe = warnings.some(w => /WRAINB|WRAINR|TC8|TC9|TC10|WTS|WFLOOD/.test(w.code) ||
    /黑|八號|九號|十號|八号|九号|十号|雷暴|水浸/.test(w.name || ""));
  const rain = warnings.some(w => /RAIN|雷暴|暴雨/.test(w.code + w.name)) ||
    [53, 54, 62, 63, 64, 65, 76].includes(current?.icon?.[0]);
  weatherState = { warnings, severe, rain, at: Date.now(), current, lang: S.lang,
    error: rhr.status !== "fulfilled" && warn.status !== "fulfilled",
    partialError: rhr.status !== "fulfilled" || warn.status !== "fulfilled",
    stale: (rhr.status !== "fulfilled" || warn.status !== "fulfilled") && !!current };
  if (!weatherState.error)
    store.set("weatherCache", { lang: S.lang, at: weatherState.at, state: weatherState });
  renderWeatherPill();
  return weatherState;
}
async function loadWeatherDetails() {
  if (weatherDetailCache?.lang === S.lang && Date.now() - weatherDetailCache.at < WEATHER_CACHE_MS)
    return weatherDetailCache;
  const [flw, fnd, info] = await Promise.allSettled([
    fetchJSON(API.hko("flw"), { health: "hko" }),
    fetchJSON(API.hko("fnd"), { health: "hko" }),
    fetchJSON(API.hko("warningInfo"), { health: "hko" }),
  ]);
  weatherDetailCache = { lang: S.lang, at: Date.now(),
    flw: flw.status === "fulfilled" ? flw.value : null,
    fnd: fnd.status === "fulfilled" ? fnd.value : null,
    info: info.status === "fulfilled" ? info.value : null,
    errors: { flw: flw.status !== "fulfilled", fnd: fnd.status !== "fulfilled", info: info.status !== "fulfilled" } };
  return weatherDetailCache;
}
async function openWeatherSheet() {
  openSheet("🌦 " + wxText("天氣資訊","天气资讯","Weather"),
    `<p class="fineprint">${wxText("載入天文台資料…","载入天文台资料…","Loading Observatory data…")}</p>`);
  const [, detail] = await Promise.all([loadWeather(), loadWeatherDetails()]);
  const cur = weatherState.current;
  const rainRows = [...(cur?.rainfall || [])].sort((a, b) => (b.max || 0) - (a.max || 0));
  const rainMax = rainRows[0]?.max;
  const rainText = !cur ? t("fetchFail")
    : rainMax > 0 ? rainRows.filter(x => x.max > 0).slice(0, 4)
        .map(x => `${esc(x.place)} ${esc(x.max)} ${esc(x.unit || "mm")}`).join("、")
    : wxText("各區過去一小時錄得 0 mm","各区过去一小时录得 0 mm","0 mm recorded in all districts in the past hour");
  const infoByCode = {};
  for (const d of detail.info?.details || [])
    infoByCode[d.warningStatementCode] = d;
  const warningHtml = weatherState.warnings.length ? weatherState.warnings.map(w => {
    const info = infoByCode[w.key] || Object.values(infoByCode)
      .find(x => x.subtype === w.code || x.warningStatementCode === w.code);
    const contents = info?.contents;
    const text = Array.isArray(contents) ? contents.join("\n") : contents || "";
    return `<div class="step"><span class="ic">⚠️</span><div><strong>${esc(w.name)}</strong>
      ${text ? `<div style="white-space:pre-line">${esc(text)}</div>`
        : `<div class="fineprint">${detail.errors.info ? t("fetchFail") :
            wxText("天文台未提供警告全文","天文台未提供警告全文","No full warning text provided")}</div>`}
      <div class="fineprint">${w.issueTime ? `${wxText("發出","发出","Issued")} ${esc(fmtWxTime(w.issueTime))}` : ""}
      ${w.expireTime ? ` · ${wxText("有效至","有效至","Valid until")} ${esc(fmtWxTime(w.expireTime))}` : ""}
      ${(info?.updateTime || w.updateTime) ? ` · ${t("updated")} ${esc(fmtWxTime(info?.updateTime || w.updateTime))}` : ""}</div>
      </div></div>`;
  }).join("") : `<p>✅ ${t("noWarn")}</p>`;
  const flw = detail.flw;
  const fndRows = (detail.fnd?.weatherForecast || []).map(d => {
    const date = String(d.forecastDate || "");
    const label = date.length === 8 ? `${date.slice(4, 6)}/${date.slice(6, 8)}` : date;
    return `<div class="fnd-row"><div class="fnd-date">${esc(label)}<br><small>${esc(d.week || "")}</small></div>
      <div class="fnd-main">${wxIcon(d.ForecastIcon)[0]} ${esc(wxLabel(d.ForecastIcon))}
        <div>${esc(d.forecastWeather || "")}</div>
        <small class="fineprint">${esc(d.forecastWind || "")}${d.PSR ? ` · ${wxText("降雨概率","降雨概率","Rain chance")} ${esc(d.PSR)}` : ""}</small></div>
      <div class="fnd-temp">${esc(d.forecastMintemp?.value ?? "--")}–${esc(d.forecastMaxtemp?.value ?? "--")}°C</div></div>`;
  }).join("");
  openSheet("🌦 " + wxText("天氣資訊","天气资讯","Weather"), `
    ${cur ? `<div class="weather-hero"><div class="wx-icon" aria-hidden="true">${wxIcon(cur.icon?.[0])[0]}</div>
      <div><div class="wx-temp">${Number.isFinite(cur.temp) ? cur.temp + "°C" : "--°C"}</div>
      <strong>${esc(wxLabel(cur.icon?.[0]))}</strong>
      <div class="fineprint">${esc(cur.place)} · ${t("updated")} ${esc(fmtWxTime(cur.updateTime))}${weatherState.stale ? " · " + wxText("上次結果","上次结果","Last result") : ""}</div></div></div>`
      : `<p class="warn-text">${t("fetchFail")}</p>`}
    <div class="weather-grid">
      <div class="card"><span class="fineprint">💧 ${wxText("相對濕度","相对湿度","Humidity")}</span>
        <strong>${Number.isFinite(cur?.humidity) ? cur.humidity + "%" : "--"}</strong>
        <small class="fineprint">${esc(cur?.humidityPlace || "")} ${esc(fmtWxTime(cur?.humidityRecordTime))}</small></div>
      <div class="card"><span class="fineprint">🌧 ${wxText("雨量","雨量","Rainfall")}</span>
        <strong style="font-size:1rem">${rainText}</strong>
        <small class="fineprint">${esc(fmtWxTime(cur?.rainfallStart))}–${esc(fmtWxTime(cur?.rainfallEnd).slice(11))}</small></div>
    </div>
    ${cur?.uv ? `<p>☀️ ${wxText("紫外線指數","紫外线指数","UV index")}：<strong>${esc(cur.uv.value)}</strong> ${esc(cur.uv.desc || "")}（${esc(cur.uv.place || "")}）</p>` : ""}
    <h3>⚠️ ${t("weatherWarn")}</h3>${warningHtml}
    <h3>📍 ${wxText("本地天氣預報","本地天气预报","Local forecast")}</h3>
    ${flw ? `<p><strong>${esc(flw.forecastPeriod || "")}</strong></p><p>${esc(flw.forecastDesc || "")}</p>
      ${flw.outlook ? `<p>${esc(flw.outlook)}</p>` : ""}
      ${flw.generalSituation ? `<p class="fineprint">${esc(flw.generalSituation)}</p>` : ""}
      <p class="fineprint">${t("updated")} ${esc(fmtWxTime(flw.updateTime))}</p>`
      : `<p class="warn-text">${t("fetchFail")}</p>`}
    <h3>🗓 ${wxText("九天天氣預報","九天天气预报","9-day forecast")}</h3>
    ${fndRows || `<p class="warn-text">${t("fetchFail")}</p>`}
    ${detail.fnd?.updateTime ? `<p class="fineprint">${t("updated")} ${esc(fmtWxTime(detail.fnd.updateTime))}</p>` : ""}
    <p class="fineprint">${t("source")}：${wxText("香港天文台開放數據 API（rhrread／flw／fnd／warnsum／warningInfo）",
      "香港天文台开放数据 API（rhrread／flw／fnd／warnsum／warningInfo）",
      "Hong Kong Observatory Open Data API (rhrread / flw / fnd / warnsum / warningInfo)")} ·
      ${wxText("約每 10 分鐘快取","约每 10 分钟缓存","Cached for about 10 minutes")}</p>`);
}
function planAdvice(plans, from, to) {
  if (!plans.length) return "";
  const best = plans[0], walkPlan = plans.find(p => p.walkOnly);
  const w = weatherState;
  if (w.severe)
    return `⚠ ${w.warnings.map(x => x.name).join("、")}：唔建議步行長距離，優先乘車／叫車後備，跟天文台官方安全提示。`;
  if (walkPlan && best === walkPlan && walkPlan.walk <= 15 && !w.rain)
    return `🚶 步行直達約 ${Math.round(walkPlan.total)} 分鐘，好天短距離，行路最直接，唔使等車。`;
  if (walkPlan && w.rain && walkPlan.walk >= 8)
    return `🌧 有雨，步行 ${Math.round(walkPlan.walk)} 分鐘會濕身；乘車方案總時間約 ${Math.round(best.total)} 分鐘，建議乘車。`;
  const incident = trafficNews.find(x => x.status === "2");
  if (incident && best.legs.some(l => l.kind === "ride" && ["kmb", "ctb", "mtrbus"].includes(l.seq.mode)))
    return `🚧 路面有事故（${(incident.tc || "").slice(0, 36)}…），巴士可能延誤（估算），可考慮港鐵方案或一掣改道。`;
  return `✅ 推薦最快方案約 ${Math.round(best.total)} 分鐘，步行 ${Math.round(best.walk)} 分鐘，轉車 ${best.transfers} 次。`;
}

/* ---------- 出行交接目錄（官方連結，中立排序，冇佣金） ---------- */
const HANDOFF = [
  { group: "① 官方 App", items: [
    { name: "MTR Mobile（港鐵）", desc: "車票、MTR 分、車廂載客量等開放數據冇嘅功能", url: "https://www.mtr.com.hk/" },
    { name: "九巴 APP1933", desc: "九巴會員、實時載客量", url: "https://www.kmb.hk/" },
    { name: "城巴 App", desc: "城巴官方查詢", url: "https://www.citybus.com.hk/" },
    { name: "香港出行易 HKeMobility", desc: "運輸署官方出行資訊", url: "https://www.hkemobility.gov.hk/" },
  ]},
  { group: "② 的士叫車", items: [
    { name: "閃的 Sim Taxi", desc: "本地的士叫車（紅的／綠的、輪椅專車）", url: "https://sim-taxi.com/" },
    { name: "滴滴 DiDi 香港", desc: "的士叫車", url: "https://hk.didiglobal.com/" },
    { name: "Uber Taxi 香港", desc: "Uber App 叫持牌的士；飛的已合併入 Uber（Uber 2026 年收購飛的）", url: "https://www.uber.com/hk/zh-hk/" },
    { name: "高德打車", desc: "高德地圖 App 內叫車，香港及內地可用，服務以 App 顯示為準", url: "https://www.amap.com/" },
  ]},
  { group: "③ 持牌的士車隊（運輸署牌照）", items: [
    { name: "Amigo 車隊", desc: "持牌車隊 003，市區型，網約預約", url: "https://www.amigo.taxi/" },
    { name: "大黃蜂愛心車隊", desc: "持牌車隊 004，混合型，網約預約", url: "https://h5.taxi.bigbee-hk.com" },
    { name: "大老闆的士 Big Boss", desc: "持牌車隊 002，市區型，網約預約", url: "https://bigbosstaxi.hk/" },
    { name: "樂行車隊 Joie", desc: "持牌車隊 005（泰和），市區型，網約預約", url: "https://booking.joie.io/" },
    { name: "星群的士 SynCab", desc: "持牌車隊 001（忠誠車行），混合型，網約預約", url: "https://syncab.com.hk" },
    { name: "運輸署的士車隊專頁", desc: "五支持牌車隊官方名單、熱線同收費說明", url: "https://www.td.gov.hk/tc/transport_in_hong_kong/public_transport/taxi/tfli2024/index.html" },
  ]},
  { group: "④ 貨運速遞（唔載客）", items: [
    { name: "GoGoX", desc: "貨運／速遞／搬運，唔係載客的士", url: "https://www.gogox.com/hk/" },
    { name: "Lalamove", desc: "貨運／速遞／搬運，唔係載客的士", url: "https://www.lalamove.com/zh-hk/personal" },
  ]},
  { group: "⑤ 其他交通", items: [
    { name: "天星小輪", desc: "渡輪官方", url: "https://www.starferry.com.hk/" },
    { name: "香港電車", desc: "電車官方", url: "https://hktramways.com/" },
    { name: "機場（機管局航班）", desc: "航班資料", url: "https://www.hongkongairport.com/" },
    { name: "高鐵西九龍站", desc: "高速鐵路官方", url: "https://www.highspeed.mtr.com.hk/" },
    { name: "12306", desc: "中國鐵路官方售票", url: "https://www.12306.cn/" },
    { name: "運輸署", desc: "專線小巴／跨境巴士等官方查詢入口", url: "https://www.td.gov.hk/" },
  ]},
];
function handoffHtml(contextLabel) {
  const hidden = store.get("handoffHidden", []);
  return `<div class="card"><div class="card-head"><strong>↗ 出行交接</strong>
    <span class="fineprint">${esc(contextLabel || "")}</span></div>
    <p class="fineprint">以下係第三方／官方平台，叫車、付款、配對喺對方完成，價格服務以對方為準；我哋唔處理訂單、冇佣金、唔自動傳你定位。撳掣先會離開。</p>
    ${HANDOFF.map(g => `<details class="handoff-group" ${g.group.startsWith("②") ? "open" : ""}><summary><strong>${g.group}</strong> <small class="dist">${g.items.length} 個</small></summary>
      <div class="tile-grid handoff-grid">${g.items.filter(i => !hidden.includes(i.name)).map(i =>
        `<button class="tile handoff-tile" data-handoff="${esc(i.url)}" data-hname="${esc(i.name)}">
          <strong>${esc(i.name)} ↗</strong><small class="dist">${esc(i.desc)}</small></button>`).join("")}</div>
      </details>`).join("")}
    <div class="chips"><button id="copy-trip">📋 複製行程資料（貼去叫車 App）</button></div></div>`;
}
function bindHandoff(root, tripText) {
  root.querySelectorAll("[data-handoff]").forEach(b => b.onclick = () => {
    if (confirm(`即將離開去「${b.dataset.hname}」官方網站。\n我哋唔會自動傳你嘅定位或行程過去。繼續？`))
      window.open(b.dataset.handoff, "_blank", "noopener");
  });
  const c = root.querySelector("#copy-trip");
  if (c) c.onclick = async () => {
    try { await navigator.clipboard.writeText(tripText || ""); toast("已複製行程資料"); }
    catch { toast(tripText || ""); }
  };
}
function contextHandoffLabel(toLabel) {
  const s = toLabel || "";
  if (/機場|Airport/i.test(s)) return "去機場：航班同叫車後備";
  if (/羅湖|落馬洲|西九|高鐵|深圳|口岸/.test(s)) return "跨境／高鐵入口";
  if (weatherState.severe || weatherState.rain) return "惡劣天氣：叫車後備";
  return "";
}

/* ---------- 規劃 UI ---------- */
function setPlanPoint(which, point, updateInput = true) {
  if (which === "from") S.planFrom = point; else if (which === "to") S.planTo = point; else S.planVia = point;
  if (updateInput) {
    const input = which === "from" ? $("#plan-from") : which === "to" ? $("#plan-to") : $("#plan-via");
    if (input) input.value = point.label;
  }
  syncPosButtons();
}
function nearestStopName() {
  if (!S.pos || !S.data.rail) return "";
  const near = nearbyStops(S.pos, 50)[0];
  return near ? nameOf(near) : "";
}
function syncPosButtons() {
  $$("[data-pos-btn]").forEach(b => {
    const which = b.dataset.posBtn;
    const pt = which === "from" ? S.planFrom : which === "to" ? S.planTo : S.planVia;
    const active = !!(pt && pt.isPos);
    b.setAttribute("aria-pressed", active);
    b.classList.toggle("pos-active", active);
    b.textContent = active ? "📍 目前位置 ✓" : "📍 目前位置";
  });
}
function useCurrentPos(which) {
  const apply = () => {
    const near = nearestStopName();
    const label = "目前位置" + (near ? "（近" + near + "）" : "");
    setPlanPoint(which, { label, lat: S.pos.lat, lon: S.pos.lon, isPos: true });
    const sug = which === "from" ? $("#plan-from-sug") : which === "to" ? $("#plan-to-sug") : $("#plan-via-sug");
    if (sug) sug.innerHTML = "";
    toast("📍 已填目前位置" + (near ? "（近" + near + "）" : "") + "，可清除改打字");
  };
  if (S.pos) { apply(); return; }
  if (!navigator.geolocation) { toast("⚠ 呢個瀏覽器唔支援定位，請打字揀地點"); return; }
  toast("📍 定位中…");
  navigator.geolocation.getCurrentPosition(
    p => { S.pos = { lat: p.coords.latitude, lon: p.coords.longitude }; S.posAccuracy = p.coords.accuracy; S.posState = "ok"; onLocated(); startWatch(); apply(); },
    e => toast(e.code === 1 ? "⚠ 定位被拒絕，請喺瀏覽器設定允許定位，或打字揀地點" : "⚠ 定位失敗，請再試或打字揀地點"),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 });
}
function planPointInput(inputId, sugId, which) {
  const input = $(inputId), sug = $(sugId);
  input.addEventListener("input", () => {
    const pt = which === "from" ? S.planFrom : which === "to" ? S.planTo : S.planVia;
    if (pt && input.value !== pt.label) { // 改咗字就唔再用舊座標，重新揀建議
      if (which === "from") S.planFrom = null; else if (which === "to") S.planTo = null; else S.planVia = null;
      syncPosButtons();
    }
  });
  attachPlaceSuggest(input, sug, pt => {
    setPlanPoint(which, pt); recordRecentPlace(pt);
    toast((pt.icon || "📍") + " " + pt.label + (pt.sub ? "（" + pt.sub + "）" : ""));
  }, { skip: q => which === "from" && /目前定位|目前位置|Current/.test(q) && !!S.pos });
}
let lastResolveSug = [];
async function resolvePoint(which) {
  const point = which === "from" ? S.planFrom : S.planTo;
  const input = which === "from" ? $("#plan-from") : $("#plan-to");
  const val = input.value.trim();
  if (point && point.label === val) return point;
  if (which === "from" && (!val || /目前定位|目前位置|Current/.test(val)) && S.pos)
    return { label: "目前定位", ...S.pos, isPos: true };
  if (!val) return null;
  const sug = await suggestPlaces(val, { localFirst: true, timeout: 5000 });
  lastResolveSug = sug;
  if (sug.length) {
    const top = sug[0];
    // 同名唔同地區（相距遠）唔靜默揀錯：列建議俾用戶揀
    if (L.ambiguousPlace(sug, val)) return null;
    if (top.source === "als") {
      const overlap = L.searchScore(val, top.names || [top.label]) >= 35;
      if (!overlap) return null; // ALS 模糊配到唔相干地點：唔自動用，列做建議俾用戶確認
    }
    setPlanPoint(which, top); recordRecentPlace(top); return top;
  }
  return null;
}
function planErrorHtml(msg, sugWhich) {
  const sug = lastResolveSug || [];
  return `<div class="card"><p class="warn-text">${esc(msg)}</p>` +
    (sug.length ? `<p class="fineprint">${tri("係咪想去／由呢啲地點？撳一個：","是不是想去／由这些地点？按一个：","Did you mean one of these? Tap one:")}</p>
      <div class="chips">${sug.slice(0, 6).map((x, i) =>
        `<button data-plan-sug="${sugWhich}:${i}">${x.icon || "📍"} ${esc(x.label)} <small class="dist">${esc(x.sub || "")}</small></button>`).join("")}</div>` : "") +
    `<div class="chips"><button class="primary" id="plan-retry">${tri("重試","重试","Retry")}</button></div></div>`;
}
function bindPlanError(box) {
  const r = box.querySelector("#plan-retry");
  if (r) r.onclick = () => runPlan();
  box.querySelectorAll("[data-plan-sug]").forEach(b => b.onclick = () => {
    const [which, i] = b.dataset.planSug.split(":");
    const pt = (lastResolveSug || [])[+i];
    if (pt) { setPlanPoint(which, pt); runPlan(); }
  });
}
let planRunning = false;
async function runPlan() {
  if (planRunning) return;
  planRunning = true;
  const box = $("#plan-results"), goBtn = $("#plan-go");
  if (goBtn) goBtn.disabled = true;
  const progress = msg => { box.innerHTML =
    `<div class="card" role="status"><p>🧭 ${esc(msg)}</p>
     <p class="fineprint">${tri("計算緊，唔使重複撳；超過 30 秒會自動停低講原因。","计算中，不用重复按；超过 30 秒会自动停下说明原因。","Working — no need to tap again; it stops with a reason after 30s.")}</p></div>`; };
  const watchdog = new Promise((_, rej) =>
    setTimeout(() => rej(new Error(tri("規劃逾時（網絡或數據太慢）","规划超时（网络或数据太慢）","Planning timed out (slow network/data)"))), 30000));
  try {
    await Promise.race([(async () => {
      progress(tri("解析起點同終點…","解析起点和终点…","Resolving start and destination…"));
      // 天氣/車費唔阻塞規劃：背景載入，1.5 秒未到就先算路線
      loadWeather().catch(() => {});
      const fromVal = $("#plan-from").value.trim(), toVal = $("#plan-to").value.trim();
      if (!toVal) {
        lastResolveSug = [];
        box.innerHTML = planErrorHtml(tri("請先填終點（車站／地址／地點），或者撳「📍 目前位置」。","请先填终点（车站／地址／地点），或者按「📍 目前位置」。","Please enter a destination, or tap Current location."), "to") + handoffHtml("");
        bindPlanError(box); bindHandoff(box, ""); $("#plan-to").focus(); return;
      }
      if (!fromVal && !S.pos && !S.planFrom) {
        lastResolveSug = [];
        box.innerHTML = planErrorHtml(tri("請先填起點，或者撳起點旁邊「📍 目前位置」允許定位。","请先填起点，或者按起点旁「📍 目前位置」允许定位。","Please enter a start, or tap Current location next to From."), "from") + handoffHtml("");
        bindPlanError(box); bindHandoff(box, ""); $("#plan-from").focus(); return;
      }
      await Promise.race([loadData("fares").catch(() => {}),
        new Promise(res => setTimeout(res, 2500))]);
      const [from, to] = await Promise.all([resolvePoint("from"), resolvePoint("to")]);
      if (!from || !to) {
        const which = !from ? "from" : "to";
        const bad = which === "from" ? fromVal : toVal;
        box.innerHTML = planErrorHtml(tri(
          `解析唔到${which === "from" ? "起點" : "終點"}「${bad}」，請喺建議清單揀一個，唔好估錯路線。`,
          `解析不到${which === "from" ? "起点" : "终点"}「${bad}」，请在建议清单选一个，不要估错路线。`,
          `Could not resolve the ${which === "from" ? "start" : "destination"} “${bad}”. Pick from suggestions so we do not guess wrong.`), which) +
          handoffHtml("");
        bindPlanError(box); bindHandoff(box, ""); return;
      }
      progress(tri(`計算緊 ${from.label} → ${to.label} 嘅路線…`,`计算 ${from.label} → ${to.label} 的路线…`,`Finding routes ${from.label} → ${to.label}…`));
      await new Promise(res => setTimeout(res, 30)); // 俾進度文字畫出嚟先做重計算
      const viaInput = $("#plan-via")?.value?.trim();
      let plans;
      const t0 = performance.now();
      if (viaInput) {
        const viaSug = (S.planVia && S.planVia.label === viaInput) ? [S.planVia]
          : await suggestPlaces(viaInput, { localFirst: true, timeout: 5000 });
        if (viaSug.length && !L.ambiguousPlace(viaSug, viaInput)) {
          const via = viaSug[0]; recordRecentPlace(via);
          const [p1, p2] = await Promise.all([planRoutes(from, via, S.planSort), planRoutes(via, to, S.planSort)]);
          plans = p1.slice(0, 2).flatMap(a => p2.slice(0, 2).map(b => ({
            legs: [...a.legs, ...b.legs], total: a.total + b.total, walk: a.walk + b.walk,
            wait: a.wait + b.wait, transfers: a.transfers + b.transfers + 1,
            fare: a.fare + b.fare, fareKnown: a.fareKnown && b.fareKnown, walkOnly: a.walkOnly && b.walkOnly,
            via: via.label, sig: a.sig + "|" + b.sig })));
          plans.sort((a, b) => a.total - b.total); plans = plans.slice(0, 3);
        } else {
          lastResolveSug = viaSug;
          box.innerHTML = planErrorHtml(tri(`解析唔到中途點「${viaInput}」，請改中途點或者清空佢。`,`解析不到中途点「${viaInput}」，请改中途点或清空。`,`Could not resolve via point “${viaInput}”. Change or clear it.`), "via") + handoffHtml("");
          bindPlanError(box); bindHandoff(box, ""); return;
        }
      }
      if (!plans) plans = await planRoutes(from, to, S.planSort);
      const ms = Math.round(performance.now() - t0);
      S.lastPlans = { plans, from, to, at: Date.now() };
      S.trips = [{ from: from.label, to: to.label, at: Date.now() },
        ...S.trips.filter(x => !(x.from === from.label && x.to === to.label))].slice(0, 10);
      store.set("trips", S.trips);
      renderPlans(plans, from, to, ms);
      box.scrollIntoView({ behavior: "smooth", block: "start" });
    })(), watchdog]);
  } catch (e) {
    // 唔准靜默失敗：任何例外都講原因＋重試
    lastResolveSug = [];
    box.innerHTML = planErrorHtml(tri(
      `規劃失敗：${e.message || e}。請檢查網絡再重試，或者用下面官方／叫車後備。`,
      `规划失败：${e.message || e}。请检查网络再重试，或者用下面官方／叫车后备。`,
      `Planning failed: ${e.message || e}. Check your connection and retry, or use the official/taxi handoffs below.`), "to") +
      handoffHtml("");
    bindPlanError(box); bindHandoff(box, "");
  } finally {
    planRunning = false;
    if (goBtn) goBtn.disabled = false;
  }
}
function renderPlans(plans, from, to, ms) {
  const box = $("#plan-results");
  if (!plans.length) {
    box.innerHTML = `<div class="card"><p class="warn-text">${S.lang === "en" ? "No route found in current data." : "現有數據搵唔到路線。"}</p></div>` +
      handoffHtml(contextHandoffLabel(to.label));
    bindHandoff(box, `${from.label} → ${to.label}`); return;
  }
  const departMode = $("#plan-time-mode")?.value || "now";
  const timeVal = $("#plan-time")?.value;
  const advice = planAdvice(plans, from, to);
  box.innerHTML = `<div class="card hero"><div class="leave">${esc(advice)}</div>
      <p class="fineprint">${t("source")} 官方站序＋即時 ETA · 規劃 ${ms}ms · ${t("updated")} ${L.clockOf(new Date().toISOString())}</p></div>` +
    plans.map((p, i) => planCardHtml(p, i, departMode, timeVal)).join("") +
    handoffHtml(contextHandoffLabel(to.label));
  bindHandoff(box, `${from.label} → ${to.label}（${Math.round(plans[0].total)} 分鐘）`);
  box.querySelectorAll("[data-plan-map]").forEach(b => b.onclick = () => showPlanOnMap(plans[+b.dataset.planMap], from, to));
  box.querySelectorAll("[data-plan-start]").forEach(b => b.onclick = () => startTrip(plans[+b.dataset.planStart], from, to));
  box.querySelectorAll("[data-plan-share]").forEach(b => b.onclick = () => {
    const p = plans[+b.dataset.planShare];
    shareText(`${from.label} → ${to.label}`,
      `${from.label} → ${to.label}：約 ${Math.round(p.total)} 分鐘，${p.legs.filter(l => l.kind === "ride").map(l => l.seq.label).join(" → ") || "步行"}`,
      location.origin + location.pathname + L.encodePlanLink(from, to));
  });
  showPlanOnMap(plans[0], from, to);
}
function planCardHtml(p, i, departMode, timeVal) {
  let timeNote = "";
  if (timeVal && departMode !== "now") {
    const [h, m] = timeVal.split(":").map(Number);
    const target = h * 60 + m;
    if (departMode === "arrive") {
      const leave = target - Math.round(p.total);
      timeNote = `⏰ 最遲 ${String(Math.floor(leave / 60) % 24).padStart(2, "0")}:${String(leave % 60).padStart(2, "0")} 出門`;
    } else {
      const arr = target + Math.round(p.total);
      timeNote = `⏰ 約 ${String(Math.floor(arr / 60) % 24).padStart(2, "0")}:${String(arr % 60).padStart(2, "0")} 到達`;
    }
  }
  const tight = p.legs.some((l, j) => l.kind === "ride" && j > 0 && l.wait < 3 && !l.liveEta);
  const lastWarn = p.legs.some(l => l.kind === "ride" && l.seq.headway && isAfterLast(l.seq.headway));
  return `<article class="card plan-card ${i === 0 ? "best" : ""}">
    <div class="plan-head"><span class="total">${Math.round(p.total)} ${t("minutes")}</span>
      ${i === 0 ? `<span class="mode-badge" style="background:var(--accent)">推薦</span>` : ""}
      ${p.walkOnly ? `<span class="mode-badge" style="background:var(--ok)">🚶 步行直達</span>` : ""}
      <span class="dist">🕐 ${tri("約", "约", "arrive ~")}${L.clockOf(new Date(Date.now() + p.total * 60000).toISOString())} ${tri("到達", "到达", "")} · ${t("walkTotal")} ${Math.round(p.walk)} · ${t("waitTotal")} ${Math.round(p.wait)} ·
      ${t("transfers")} ${p.transfers} · ${t("fareTotal")} ${p.fareKnown ? "$" + p.fare.toFixed(1) : "$" + p.fare.toFixed(1) + "＋" + t("fareNA")}</span></div>
    ${timeNote ? `<p class="leave" style="font-weight:700;color:var(--accent2)">${timeNote}</p>` : ""}
    ${tight ? `<p class="warn-text">⚠ ${t("tightTransfer")}（少於 3 分鐘），已備後備方案</p>` : ""}
    ${lastWarn ? `<p class="warn-text">🌙 ${t("lastTrainPassed")}</p>` : ""}
    <details ${i === 0 ? "open" : ""}><summary><strong>${t("steps")}</strong></summary>
    ${p.legs.map(l => l.kind === "walk"
      ? `<div class="step"><span class="ic">🚶</span><div>${t("walk")} ${L.fmtDist(l.dist)}（約 ${Math.round(l.min)} ${t("minutes")}，估算）
          ${esc(l.from.tc || "")} → ${esc(l.to.tc || "")}
          <div class="chips adv-only">
            <button data-nav="google" data-lat="${l.to.lat}" data-lon="${l.to.lon}">Google Maps</button>
            <button data-nav="apple" data-lat="${l.to.lat}" data-lon="${l.to.lon}">Apple Maps</button>
            <button data-nav="amap" data-lat="${l.to.lat}" data-lon="${l.to.lon}">高德</button></div></div></div>`
      : `<div class="step"><span class="ic">${MODE_ICON[l.seq.mode]}</span><div>
          <strong>${esc(l.seq.label)}</strong> ${t("towards")} ${esc(l.seq.stops[l.seq.stops.length - 1].tc)}
          <br>${esc(l.from.tc)} 上車 → ${esc(l.to.tc)} 落車（${l.stops.length - 1} 站，約 ${Math.round(l.ride)} ${t("minutes")}）
          <br><small class="dist">${t("waitTotal")}約 ${Math.round(l.wait)} ${t("minutes")}${l.liveEta ? "（即時 ETA " + L.clockOf(l.liveEta) + "）" : "（班距估算）"}
          · ${t("fare")} ${l.fare !== null && l.fare !== undefined ? "$" + Number(l.fare).toFixed(1) : t("fareNA")}</small></div></div>`).join("")}
    ${(() => { let cum = 0; const nowM = new Date().getHours() * 60 + new Date().getMinutes();
      return p.legs.map(l => { const before = cum; cum += l.kind === "walk" ? l.min : l.wait + l.ride;
        if (l.kind !== "ride") return "";
        const slack = l.wait;
        const last = l.seq.headway?.last;
        const broken = last && nowM + before > parseInt(last.slice(0,2)) * 60 + parseInt(last.slice(3,5)) && nowM > 600;
        return `<p class="fineprint">${esc(l.seq.label)} 接駁餘裕約 ${Math.round(slack)} 分鐘${slack < 3 ? ' <span class="warn-text">⚠ 太緊</span>' : ""}${broken ? ' <span class="warn-text">🌙 呢段可能已過尾班（時間表），接駁斷鏈，請睇後備方案／叫車</span>' : ""}</p>`;
      }).join(""); })()}
    ${p.walk > 0 ? `<p class="fineprint">🚶 步行約 ${Math.round(p.walk * 80 * 1.3 / 0.75).toLocaleString()} 步 · 約 ${Math.round(p.walk * 80 * 1.3 / 1000 * 60)} kcal · 較駕車少約 ${(p.walk * 80 * 1.3 / 1000 * 0.12).toFixed(2)} kg CO₂（全部估算）</p>` : ""}
    <p class="fineprint">⏱ 準時緩衝建議：趕時間預多 ${p.transfers >= 2 ? 10 : p.transfers === 1 ? 7 : 5} 分鐘出門（估算）。
    ${p.fare >= 25 ? "💰 車費較高：如每日來回，可粗算月票／日票係咪回本（估算，唔保證最平），詳情睇港鐵官方。" : ""}
    巴士分段收費可能較全程平，以上車時八達通為準。</p>
    <p class="fineprint">${t("fareDetail")}：${p.legs.filter(l => l.kind === "ride").map(l =>
      `${esc(l.seq.label)} ${l.fare !== null && l.fare !== undefined ? "$" + Number(l.fare).toFixed(1) : t("fareNA")}`).join(" ＋ ") || "步行 $0"}
      ＝ ${p.fareKnown ? "$" + p.fare.toFixed(1) : "部分" + t("fareNA")}</p>
    </details>
    <div class="chips">
      <button data-plan-map="${i}">🗺 地圖</button>
      <button class="primary" data-plan-start="${i}">▶ ${t("startTrip")}</button>
      <button data-plan-share="${i}">${t("share")}</button>
    </div></article>`;
}
function showPlanOnMap(p, from, to) {
  const el = $("#plan-map"); el.hidden = false;
  if (!planMap) planMap = new MiniMap(el, { center: from, zoom: 13,
    onTap: pt => { setPlanPoint("to", { label: `${pt.lat.toFixed(4)}, ${pt.lon.toFixed(4)}`, ...pt }); toast("已設終點（地圖點選）"); } });
  const pts = [{ lat: from.lat, lon: from.lon }];
  for (const l of p.legs) {
    if (l.kind === "ride") pts.push(...l.stops.map(s => ({ lat: s.lat, lon: s.lon })));
    else pts.push({ lat: l.to.lat, lon: l.to.lon });
  }
  pts.push({ lat: to.lat, lon: to.lon });
  planMap.line = pts;
  planMap.markers = [
    { lat: from.lat, lon: from.lon, color: "#15803d", icon: "起", label: from.label },
    { lat: to.lat, lon: to.lon, color: "#b91c1c", icon: "終", label: to.label },
    ...p.legs.filter(l => l.kind === "ride").map(l => ({ lat: l.from.lat, lon: l.from.lon,
      color: MODE_COLOR[l.seq.mode], icon: MODE_ICON[l.seq.mode], label: l.from.tc,
      onClick: () => { const s = allStops().find(x => x.key === l.from.key); if (s) openStopSheet(s); } })),
  ];
  planMap.me = S.pos;
  planMap.fit(pts);
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-nav]");
  if (!b) return;
  const { lat, lon } = b.dataset;
  const urls = {
    google: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}&travelmode=walking`,
    apple: `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=w`,
    amap: `https://uri.amap.com/navigation?to=${lon},${lat}&mode=walk&src=transitpulse-hk`,
  };
  if (confirm("步行導航將交俾第三方地圖 App，目的地座標會傳過去。繼續？"))
    window.open(urls[b.dataset.nav], "_blank", "noopener");
});
/* 行程進行中：前景監察＋持續提示卡（唔係鎖屏實況活動） */
function startTrip(p, from, to) {
  S.trip = { plan: p, from, to, startedAt: Date.now() };
  toast("▶ " + t("inTrip"));
  const update = async () => {
    if (!S.trip) return;
    const remain = Math.max(0, Math.round(p.total - (Date.now() - S.trip.startedAt) / 60000));
    const nextRide = p.legs.find(l => l.kind === "ride");
    alertCard("trip-live", "🧭 " + t("inTrip"),
      `${esc(from.label)} → ${esc(to.label)}<br>${t("etaDest")}約 ${remain} ${t("minutes")}` +
      (nextRide ? `<br>${esc(nextRide.seq.label)} ${t("towards")} ${esc(nextRide.to.tc)}` : "") +
      `<br><small>PWA 冇原生鎖屏實況活動，呢張係 App 內持續提示卡。</small>`,
      [{ label: "😖 我趕唔切／搭錯車，重算", fn: async () => {
          await maybeAutoLocate();
          if (S.pos) { setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }); }
          setPlanPoint("to", to); switchView("plan"); runPlan();
        } },
       { label: "🔊 語音陪行", fn: () => speak(p.legs.map(l => l.kind === "walk"
          ? `步行約${Math.round(l.min)}分鐘去${l.to.tc || ""}`
          : `搭${l.seq.label}，${l.from.tc}上車，${l.to.tc}落車`).join("。")) },
       { label: "完成行程", fn: () => { S.trip = null; } },
       { label: "查改道", fn: async () => { await loadWeather(); await loadStatus(); runPlan(); } }]);
    // 前景監察天氣/事故重大變化
    await loadWeather();
    if (weatherState.severe)
      notifyOnce("trip-weather-" + Date.now(), "⚠ 天氣警告", weatherState.warnings.map(w => w.name).join("、"));
  };
  update();
  S.trip.timer = setInterval(update, S.powerSave ? 180000 : 60000);
}

/* ---------- AI 問路助手（BYOK，輔助解釋，唔作數據） ---------- */
const AI_PROVIDERS = {
  agnes: { name: "Agnes AI", url: "https://apihub.agnes-ai.com/v1/chat/completions",
    model: "agnes-3.0-flash", apply: "https://agnes-ai.com/",
    note: "免費試用有期限（2026-12-27 核實），唔再免費就停用；CORS 已實測可直連" },
  gemini: { name: "Google Gemini", url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    model: "gemini-2.5-flash", apply: "https://aistudio.google.com/apikey",
    note: "免費額度以 Google 官方為準；CORS 已實測可直連" },
  openrouter: { name: "OpenRouter", url: "https://openrouter.ai/api/v1/chat/completions",
    model: "openrouter/free", apply: "https://openrouter.ai/keys",
    note: "免費模型以官方為準；CORS 已實測可直連" },
  groq: { name: "Groq", url: "https://api.groq.com/openai/v1/chat/completions",
    model: "llama-3.3-70b-versatile", apply: "https://console.groq.com/keys",
    note: "瀏覽器直連 CORS 預檢實測唔通，暫未支援直連" },
};
function localExplain(plans, from, to) {
  if (!plans?.length) return "本機模式：現有數據搵唔到方案，可以睇叫車後備或官方 App。";
  const p = plans[0];
  const rides = p.legs.filter(l => l.kind === "ride");
  return `本機模式（冇用 AI）：由「${from.label}」去「${to.label}」，最快約 ${Math.round(p.total)} 分鐘。` +
    (rides.length ? `搭 ${rides.map(l => l.seq.label).join("，再轉 ")}，步行約 ${Math.round(p.walk)} 分鐘，` +
      `等車約 ${Math.round(p.wait)} 分鐘，轉車 ${p.transfers} 次，車費約 $${p.fare.toFixed(1)}${p.fareKnown ? "" : "（部分未提供）"}。`
      : `步行直達約 ${Math.round(p.walk)} 分鐘，唔使等車。`) +
    planAdvice(plans, from, to);
}
async function aiExplain(question, plans, from, to) {
  const slot = S.aiSlots.find(s => s.key && s.provider !== "groq");
  const summary = plans.slice(0, 3).map((p, i) =>
    `方案${i + 1}: 總${Math.round(p.total)}分鐘 步行${Math.round(p.walk)} 等候${Math.round(p.wait)} 轉車${p.transfers} 車費$${p.fare.toFixed(1)} ` +
    p.legs.map(l => l.kind === "walk" ? `步行${Math.round(l.min)}分鐘` :
      `${l.seq.label} ${l.from.tc}->${l.to.tc} 車程${Math.round(l.ride)}分鐘`).join(" | ")).join("\n");
  if (!slot) return { text: localExplain(plans, from, to), ai: false };
  const prov = AI_PROVIDERS[slot.provider];
  const prompt = `你係香港出行助手。用繁體中文（香港用字）白話解釋以下本機已算好嘅方案，幫用戶揀。` +
    `嚴禁作任何新嘅到站時間、車費或路線，只可引用下面數據；唔肯定就講唔肯定。\n用戶問題：${question}\n` +
    `起點：${from.label} 終點：${to.label}\n${summary}\n天氣警告：${weatherState.warnings.map(w => w.name).join("、") || "無"}`;
  try {
    const d = await fetchJSON(prov.url, { method: "POST", timeout: 30000,
      headers: { Authorization: "Bearer " + slot.key },
      body: JSON.stringify({ model: slot.model || prov.model,
        messages: [{ role: "user", content: prompt }], max_tokens: 600 }) });
    const text = d.choices?.[0]?.message?.content;
    if (!text) throw new Error("empty");
    return { text, ai: true, provider: prov.name };
  } catch (e) {
    return { text: localExplain(plans, from, to) + `\n（AI 連接失敗：${e.message}，已降級本機模式，唔會彈付費升級）`, ai: false };
  }
}
function openAiAssistant(prefill = "") {
  openSheet("✦ " + t("aiTitle"), `
    <p class="fineprint">${t("aiNote")} 傳俾 AI 嘅只限你輸入文字＋方案摘要，唔傳精確定位／收藏／個人資料。
    ${S.aiSlots.some(s => s.key) ? "將傳去：" + esc(AI_PROVIDERS[S.aiSlots.find(s => s.key).provider].name) : "未設定 Key，將用本機模式。"}</p>
    <div class="plan-form">
      <label>${S.lang === "en" ? "Ask in Cantonese / Chinese" : "用廣東話／繁中問"}
      <input id="ai-q" type="text" value="${esc(prefill)}" placeholder="例如：而家去機場點搭最快"></label>
      <button class="primary big" id="ai-go">✦ ${t("aiExplain")}</button>
    </div>
    <div id="ai-out"></div>`, body => {
    body.querySelector("#ai-go").onclick = async () => {
      const q = body.querySelector("#ai-q").value.trim();
      const out = body.querySelector("#ai-out");
      out.innerHTML = `<p class="fineprint">${tri("本機規劃緊…","本机规划中…","Planning on-device…")}</p>`;
      try {
      // 本機先解析目的地＋規劃，AI 只解釋
      const destText = q.replace(/而家|現在|點搭|點去|點樣去|最快|邊班車|趕得切|去|到|搭/g, "").trim();
      let plans = S.lastPlans?.plans, from = S.lastPlans?.from, to = S.lastPlans?.to;
      if (destText.length >= 2) {
        const sug = await suggestPlaces(destText);
        if (sug.length && S.pos && !L.ambiguousPlace(sug, destText) &&
            (sug[0].source !== "als" || L.searchScore(destText, sug[0].names || [sug[0].label]) >= 35)) {
          from = { label: "目前定位", ...S.pos, isPos: true }; to = sug[0];
          plans = await planRoutes(from, to, "fast");
        }
      }
      if (!plans) {
        out.innerHTML = `<div class="card"><p>本機模式：請先講目的地（例如「去機場」），或者先喺規劃頁算一次方案。</p></div>`;
        return;
      }
      const res = await aiExplain(q, plans, from, to);
      out.innerHTML = `<div class="card"><p class="fineprint">${res.ai
        ? `AI 解釋（${esc(res.provider)}），以即時數據為準` : t("aiLocal")}</p>
        <p style="white-space:pre-wrap">${esc(res.text)}</p></div>` +
        plans.slice(0, 2).map((p, i) => planCardHtml(p, i, "now", "")).join("");
      } catch (e) {
        out.innerHTML = `<div class="card"><p class="warn-text">${tri("規劃失敗：","规划失败：","Planning failed: ")}${esc(e.message || e)}${tri("，請再試或去規劃頁。","，请再试或去规划页。",". Retry or use the Plan tab.")}</p></div>`;
      }
    };
  });
}

/* ---------- 港鐵 / 巴士分頁 ---------- */

function locCtaHtml(idPrefix) {
  return `<div class="loc-cta card"><p>📍 ${t("locDenied")}</p>
    <button class="primary big" data-loc-cta="${idPrefix}">允許定位</button>
    <button class="ghost big" data-manual-cta="${idPrefix}">${t("locManual")}</button>
    <p class="fineprint">或者手動揀地區（以該區車站為中心）：</p>
    <div class="chips" style="justify-content:center">${["天水圍","元朗","屯門","荃灣","旺角","中環","沙田","將軍澳"].map(a=>`<button data-area="${a}">${a}</button>`).join("")}</div></div>`;
}
function setManualArea(name) {
  const s = allStops().find(x => x.mode === "mtr" && x.tc === name + "站") || allStops().find(x => x.tc.includes(name));
  if (!s) { toast("搵唔到呢區車站"); return; }
  S.pos = { lat: s.lat, lon: s.lon }; S.posAccuracy = null; S.posState = "manual";
  toast("已用「" + name + "」做中心（手動地區，唔係定位）");
  onLocated(); renderAll();
  if (S.view === "mtr") renderMtrTab();
  if (S.view === "bus") { renderBusNearest(); renderNearbyTiles($("#bus-nearby"), ["kmb","ctb","mtrbus"]); }
}
function bindLocCta(root) {
  root.querySelectorAll("[data-area]").forEach(b => b.onclick = () => setManualArea(b.dataset.area));
  root.querySelectorAll("[data-loc-cta]").forEach(b => b.onclick = requestLocation);
  root.querySelectorAll("[data-manual-cta]").forEach(b => b.onclick = () => { switchView("home"); $("#global-search").focus(); });
}
async function renderNearbyTiles(el, modes, maxDist = 2000, maxTiles = 9) {
  if (!el) return;
  if (!S.pos) { el.innerHTML = locCtaHtml(el.id); bindLocCta(el); return; }
  const stops = nearbyStops(S.pos, 300).filter(s => modes.includes(s.mode) && s.dist <= maxDist);
  const cards = L.mergeNearbyStops(stops).slice(0, maxTiles);
  if (!cards.length) { el.innerHTML = `<p class="fineprint">附近 ${maxDist} 米內未有呢類車站。</p>`; return; }
  el.innerHTML = cards.map((c, i) => {
    const lineColors = [...new Set(c.stops.flatMap(s => (s.lines || []).map(l => S.data.rail.lineInfo[l]?.[2]).filter(Boolean)))];
    return `<button class="tile" data-tile="${i}">
      <span class="tile-bars">${(lineColors.length ? lineColors : ["#d97706"]).map(col => `<i style="background:${col}"></i>`).join("")}</span>
      <strong class="tile-name">${esc(S.lang === "en" ? c.en : c.tc)}</strong>
      <span class="dist">${uniqModes(c.stops).map(m => MODE_LABEL[m]).join("・")} · ${Math.round(c.dist)} 米 · 行約 ${Math.max(1, Math.round(L.walkMinutes(c.dist)))} 分鐘</span>
      <span class="tile-eta" data-tile-eta>載入中…</span></button>`;
  }).join("");
  el.querySelectorAll("[data-tile]").forEach(b => b.onclick = () => {
    const c = cards[+b.dataset.tile]; openStopSheet(c.stops[0], c);
  });
  await Promise.all(cards.map(async (c, i) => {
    const parts = await Promise.all(c.stops.map(s => stopEtas(s)));
    const list = L.mergeJointEtas(parts.flatMap(x => x.list)).sort((a, b) => new Date(a.eta) - new Date(b.eta));
    const groups = groupEtas(list, 3).slice(0, 3);
    const node = el.querySelector(`[data-tile="${i}"] [data-tile-eta]`);
    if (!node) return;
    node.classList.toggle("stale", !!etaStaleInfo(parts));
    node.innerHTML = (etaStaleInfo(parts) ? `<span class="dist">⚠ ${t("lastResult")} ${L.clockOf(new Date(etaStaleInfo(parts).at).toISOString())}</span>` : "") +
      (groups.length ? groups.map(g => {
      const e = g[0], m = L.displayMins(e);
      return `<span class="tile-route"><b>${esc(e.route)}</b> <span class="tile-dest">${esc(S.lang === "en" ? e.destEn : e.destTc)}${e.scheduled ? " · " + t("scheduled") : ""}</span> <strong class="tile-mins ${m <= 3 ? "soon-min" : ""}" data-eta-epoch="${e.eta ? new Date(e.eta).getTime() : ""}" data-mins-at-fetch="${e.minsAtFetch ?? ""}" data-fetched-at="${e.fetchedAt ?? ""}" data-flip-phase="${e.flipPhaseMs ?? ""}">${esc(L.fmtEta(m, S.lang))}</strong></span>`;
    }).join("") : (parts.every(x => x.error) ? t("fetchFail") : t("noService")));
  }));
}

function renderMtrTab() {
  const { rail } = S.data;
  renderNearbyTiles($("#mtr-nearby"), ["mtr", "lrt", "mtrbus"]);
  $("#mtr-lines").innerHTML = Object.entries(rail.lineInfo).map(([code, info]) => {
    let near = null;
    if (S.pos) for (const c of rail.lines[code] || []) {
      const st = rail.stations[c]; if (!st?.lat) continue;
      const d = L.haversine(S.pos, st); if (!near || d < near.d) near = { d, name: st.tc };
    }
    return `<button class="tile line-tile" data-line="${code}">
      <span class="tile-bars"><i style="background:${info[2]}"></i></span>
      <strong class="tile-name">${esc(S.lang === "en" ? info[1] : info[0])}</strong>
      <span class="dist">${(rail.lines[code] || []).length} 站${near ? ` · 最近 ${esc(near.name)}站 ${L.fmtDist(near.d)}` : ""}</span></button>`;
  }).join("");
  $$("#mtr-lines [data-line]").forEach(b => b.onclick = () => {
    const line = b.dataset.line, codes = rail.lines[line] || [];
    openSheet(rail.lineInfo[line][0], codes.map(c =>
      `<button class="result-row" data-sta="${c}">🚇 ${esc(rail.stations[c].tc)}站
       <small class="dist">${esc(rail.stations[c].en)}${S.pos && rail.stations[c].lat ? " · " + L.fmtDist(L.haversine(S.pos, rail.stations[c])) : ""}</small></button>`).join(""), body => {
      body.querySelectorAll("[data-sta]").forEach(x => x.onclick = () =>
        openRouteSheet("MTR", line, "UP", 1, x.dataset.sta));
    });
  });
  $("#lrt-routes").innerHTML = Object.keys(rail.lrtRoutes).map(r =>
    `<button class="tile small-tile" data-lrt="${r}"><strong>${r}</strong><span class="dist">輕鐵</span></button>`).join("");
  $$("#lrt-routes [data-lrt]").forEach(b => b.onclick = () => openRouteSheet("LRT", b.dataset.lrt, "1"));
  $("#mtrbus-routes").innerHTML = Object.keys(rail.busRoutes).map(r =>
    `<button class="tile small-tile" data-mb="${r}"><strong>${r}</strong><span class="dist">港鐵巴士</span></button>`).join("");
  $$("#mtrbus-routes [data-mb]").forEach(b => b.onclick = () => openRouteSheet("MTRBUS", b.dataset.mb, "O"));
}

let busNearestView = store.get("busNearestView", "list");
let busNearestCache = null;
async function renderBusNearest() {
  const el = $("#bus-nearest"); if (!el) return;
  $$("#bus-nearest-toggle button").forEach(b => {
    b.setAttribute("aria-pressed", b.dataset.bnView === busNearestView);
    b.onclick = () => { busNearestView = b.dataset.bnView; store.set("busNearestView", busNearestView); renderBusNearest(); };
  });
  if (!S.pos) { el.innerHTML = locCtaHtml("bus-nearest"); bindLocCta(el); return; }
  if (busNearestCache && Date.now() - busNearestCache.at < 45000) {
    renderBusNearestRows(el, busNearestCache.sorted, busNearestCache.parts); return;
  }
  el.innerHTML = `<p class="fineprint">${tri("到站時間載入中…","到站时间载入中…","Loading departures…")}</p>`;
  const stops = nearbyStops(S.pos, 300).filter(s => ["kmb","ctb","mtrbus","nlb","gmb"].includes(s.mode) && s.dist <= 800).slice(0, 16);
  const all = [], bnParts = [];
  for (let b = 0; b < stops.length; b += 5) {
    const parts = await Promise.all(stops.slice(b, b + 5).map(async s => ({ s, r: await stopEtas(s) })));
    bnParts.push(...parts.map(x => x.r));
    for (const { s, r } of parts) for (const e of r.list.slice(0, 8))
      all.push({ ...e, stop: s, dist: s.dist, mins: L.displayMins(e) });
    if (b === 0 && all.length) { // 第一批先顯示，背景繼續查埋其餘
      const early = all.filter(e => e.mins !== null && e.mins !== undefined)
        .sort((a, x) => a.mins - x.mins).slice(0, 18);
      if (early.length) renderBusNearestRows(el, early, bnParts);
    }
  }
  const seen = new Set();
  const sorted = L.pinWatched(all.filter(e => e.mins !== null && e.mins !== undefined)
    .sort((a, b) => a.mins - b.mins)
    .filter(e => { const k = e.mode + "|" + e.route + "|" + e.dir + "|" + e.stop.key + "|" + e.mins; if (seen.has(k)) return false; seen.add(k); return true; }),
    e => isWatchedEta(e, e.stop.key)).slice(0, 18);
  if (!sorted.length) { el.innerHTML = `<p>${t("noService")}（附近 800 米）</p>`; return; }
  busNearestCache = { at: Date.now(), sorted, parts: bnParts };
  renderBusNearestRows(el, sorted, bnParts);
}
function renderBusNearestRows(el, sortedIn, parts) {
  const sorted = sortedIn.map(e => ({ ...e, mins: L.displayMins(e) })).filter(e => e.mins !== null)
    .sort((a, b) => ((a.mins < L.walkMinutes(a.dist) - 1) - (b.mins < L.walkMinutes(b.dist) - 1)) || a.mins - b.mins);
  const row = (e, i) => {
    const walk = L.walkMinutes(e.dist);
    const dest = S.lang === "en" ? e.destEn : e.destTc;
    return `<button class="${busNearestView === "grid" ? "tile bn-tile" : "bn-row"}" data-bn="${i}">
      <span class="route-no">${esc(e.route)}</span>
      <span class="eta-dest">${esc(t("towards"))} ${esc(dest || "")}</span>
      <small class="dist bn-dist">${isWatchedEta(e, e.stop.key) && e.dist <= 1000 ? WATCH_LABEL() + " · " : ""}${esc(nameOf(e.stop))} · ${Math.round(e.dist)} 米 · 行約 ${Math.max(1, Math.round(walk))} 分鐘 · ${esc(MODE_LABEL[e.mode] || e.op)}</small>
      <span class="bn-mins"><strong class="${e.mins <= 3 ? "soon-min" : ""}" data-eta-epoch="${e.eta ? new Date(e.eta).getTime() : ""}" data-mins-at-fetch="${e.minsAtFetch ?? ""}" data-fetched-at="${e.fetchedAt ?? ""}" data-flip-phase="${e.flipPhaseMs ?? ""}">${esc(L.fmtEta(e.mins, S.lang))}</strong>${catchLabel(e.mins, walk)}</span></button>`;
  };
  el.innerHTML = etaStaleHtml(parts || []) + (busNearestView === "grid"
    ? `<div class="tile-grid">${sorted.map(row).join("")}</div>`
    : sorted.map(row).join(""));
  el.querySelectorAll("[data-bn]").forEach(b => b.onclick = () => openStopSheet(sorted[+b.dataset.bn].stop));
}

function renderBusSearch(q) {
  const box = $("#bus-results");
  if (!q.trim()) {
    const pop = ["968", "A21", "1", "102", "E21", "B1", "276P", "101"];
    box.innerHTML = `<h3>${S.lang === "en" ? "Popular" : "常用路線"}</h3><div class="tile-grid small">` + pop.map(r =>
      `<button class="tile small-tile" data-pop="${r}"><strong>${r}</strong><span class="dist" data-pop-eta>附近下班：載入中…</span></button>`).join("") + `</div>`;
    box.querySelectorAll("[data-pop]").forEach(b => b.onclick = () => {
      $("#bus-search").value = b.dataset.pop; renderBusSearch(b.dataset.pop); });
    (async () => {
      if (!S.pos) { box.querySelectorAll("[data-pop-eta]").forEach(x => x.textContent = "附近下班：未定位"); return; }
      const stops = nearbyStops(S.pos, 300).filter(s => ["kmb","ctb","nlb","gmb"].includes(s.mode) && s.dist <= 1000).slice(0, 12);
      const byRoute = {};
      for (let b = 0; b < stops.length; b += 5) {
        const parts = await Promise.all(stops.slice(b, b + 5).map(async s => ({ s, r: await stopEtas(s) })));
        for (const { s, r } of parts) for (const e of r.list) {
          const m = L.displayMins(e);
          if (m === null || m === undefined) continue;
          if (!byRoute[e.route] || m < byRoute[e.route].m) byRoute[e.route] = { m, stop: s };
        }
      }
      box.querySelectorAll("[data-pop]").forEach(b => {
        const hit = byRoute[b.dataset.pop];
        b.querySelector("[data-pop-eta]").textContent = hit
          ? `附近下班 ${L.fmtEta(hit.m, S.lang)} · ${nameOf(hit.stop)} ${Math.round(hit.stop.dist)}米`
          : "附近 1 公里未有呢條線";
      });
    })();
    return;
  }
  const hits = searchLocal(q).filter(h => h.type === "route" && ["KMB", "CTB", "NLB", "GMB"].includes(h.op));
  box.innerHTML = hits.map((h, i) => `<button class="result-row" data-hit="${i}">🚌 ${esc(h.label)}
    <br><small class="dist">${esc(h.sub || "")}</small></button>`).join("") ||
    `<p>${S.lang === "en" ? "No route found" : "搵唔到路線"}</p>`;
  box.querySelectorAll("[data-hit]").forEach(b => b.onclick = () => {
    const h = hits[+b.dataset.hit];
    openRouteSheet(h.op, h.route, h.dir, h.serviceType);
  });
}

/* ---------- 我的 / 設定 ---------- */
function switchRow(key, label, desc) {
  return `<div class="set-row"><div class="grow"><strong>${label}</strong>
    ${desc ? `<div class="fineprint">${desc}</div>` : ""}</div>
    <button class="switch" role="switch" aria-checked="${!!S[key]}" data-switch="${key}" aria-label="${label}"></button></div>`;
}
function renderMe() {
  const el = $("#me-content");
  const healthRows = ["mtr", "lrt", "mtrbus", "kmb", "ctb", "nlb", "gmb", "ferry", "jti", "traffic", "hko", "als"].map(k => {
    const h = S.health[k];
    return `<div class="set-row"><span class="dot ${h ? (h.ok ? "ok" : "bad") : "warn"}"></span>
      <div class="grow">${{ mtr: "港鐵重鐵", lrt: "輕鐵", mtrbus: "港鐵巴士", kmb: "九巴", ctb: "城巴", nlb: "嶼巴", gmb: "專線小巴",
        traffic: "特別交通消息", hko: "天文台天氣", als: "地址搜尋 ALS", ferry: "渡輪 ETA", jti: "行車時間指標" }[k]}</div>
      <span class="dist">${h ? (h.ok ? "正常 " + L.clockOf(new Date(h.at).toISOString()) + (h.ms ? " · " + h.ms + "ms" : "")
        : "失敗 " + esc(h.err || "")) : "未查詢"}</span></div>`;
  }).join("");
  el.innerHTML = `
    <div class="card"><h3>★ ${t("bookmarks")}</h3><div id="me-favs"></div></div>
    <div class="card"><h3>⌂ ${S.lang === "en" ? "Places" : "常用地點"}</h3>
      ${S.places.map((p, i) => `<div class="result-row"><span class="grow" style="flex:1">${esc(p.name)}</span>
        <button data-place-del="${i}">✕</button></div>`).join("") || `<p class="fineprint">未有</p>`}
      <button class="mini-btn" id="me-add-place">＋ ${t("addPlace")}</button>
      ${S.recentPlaces.length ? `<h3>↺ ${tri("最近搜尋地點", "最近搜寻地点", "Recent places")}</h3>` +
        S.recentPlaces.slice(0, 6).map((p, i) => `<div class="result-row"><span>${p.icon || "📍"}</span>
          <button class="grow" style="flex:1;text-align:left" data-recent-place="${i}">${esc(p.label)}
          ${p.sub ? `<br><small class="dist">${esc(p.sub)}</small>` : ""}</button></div>`).join("") +
        `<button class="mini-btn" id="me-clear-recent-places">${t("clear")}</button>` : ""}</div>
    <div class="card"><h3>↺ ${t("tripHistory")}</h3>
      ${S.trips.map((x, i) => `<div class="result-row"><span style="flex:1">${esc(x.from)} → ${esc(x.to)}</span>
        <button data-retrip="${i}">${t("retrip")}</button></div>`).join("") || `<p class="fineprint">未有</p>`}
      ${S.trips.length ? `<button class="mini-btn" id="me-clear-trips">${t("clear")}</button>` : ""}</div>
    <div class="card"><h3>⚙ ${t("settings")}</h3>
      <div class="set-row"><div class="grow"><strong>${t("language")}</strong></div>
        <div class="chips">${[["tc", "繁體"], ["sc", "简体"], ["en", "English"]].map(([v, l]) =>
          `<button data-lang="${v}" aria-pressed="${S.lang === v}">${l}</button>`).join("")}</div></div>
      <div class="set-row"><div class="grow"><strong>${S.lang === "en" ? "Mode" : "模式"}</strong></div>
        <div class="chips"><button data-mode-set="simple" aria-pressed="${S.mode === "simple"}">${t("simpleMode")}</button>
        <button data-mode-set="advanced" aria-pressed="${S.mode === "advanced"}">${t("advMode")}</button></div></div>
      <div class="set-row"><div class="grow"><strong>${t("fontSize")}</strong></div>
        <div class="chips">${[["normal", "標準"], ["large", "大"], ["xlarge", "特大"]].map(([v, l]) =>
          `<button data-font-set="${v}" aria-pressed="${S.font === v}">${l}</button>`).join("")}</div></div>
      <div class="set-row"><div class="grow"><strong>${t("prefModes")}</strong></div>
        <div class="chips">${[["all", t("allModes")], ["mtr", t("onlyMtr")], ["nobus", t("noBus")]].map(([v, l]) =>
          `<button data-pref="${v}" aria-pressed="${S.pref === v}">${l}</button>`).join("")}</div></div>
      ${switchRow("contrast", t("contrast"))}
      ${switchRow("motion", t("motion"))}
      ${switchRow("powerSave", t("powerSave"))}
      ${switchRow("notify", t("notify"), "即將到站／落車／尾班；只限 App 開住或已安裝 PWA 本機通知，唔係背景推送")}
      ${switchRow("vibrate", t("vibrate"))}
      ${switchRow("smart", t("smartFav"), "按時段喺裝置推常用，可關閉清除")}
      ${switchRow("morning", t("morning"))}
      ${switchRow("elder", "👵 長者一掣模式", "特大字＋一般模式＋收起次要內容，只留附近到站同大掣")}
      <div class="set-row"><div class="grow"><strong>⭐ 收藏路線出門提醒（前景）</strong>
        <div class="fineprint">App 開住時，收藏路線下一班入提醒窗彈通知；唔係背景推送</div></div>
        <div class="chips">${[[0,"關"],[10,"10分鐘"],[20,"20分鐘"]].map(([v,l]) =>
          `<button data-fav-remind="${v}" aria-pressed="${store.get("favRemindMins",0)===v}">${l}</button>`).join("")}</div></div>
      <div class="chips"><button id="me-clear-smart">${t("clear")}智能常用</button>
      <button id="me-install">${t("install")}</button></div>
    </div>
    <div class="card"><h3>🔔 訂閱通知（本機）</h3>
      <p class="fineprint">訂閱路線／車站／地區（只存裝置），App 開住或已安裝 PWA 時監察運輸署特別交通消息、港鐵延誤欄位、天文台警告，影響你訂閱先彈；合併去重、每日上限 10、靜音時段 23:00–07:00。
      車站進出安排等官方開放數據冇嘅細節唔會作，會連官方後備。
      真背景鎖屏推送（似 MTR Mobile）要後端＋Web Push，iOS 要加入主畫面，列下一批等批准，今版未做到。</p>
      <div id="notify-cats"></div>
      <div class="plan-form"><label>加訂閱（路線號碼／車站／地區）
        <input id="sub-input" type="text" placeholder="例如：968、九龍塘、屯門"></label>
        <button class="mini-btn" id="sub-add">＋ 訂閱</button></div>
      <div id="sub-list"></div></div>
    <div class="card"><h3>📱 捷徑／桌面小工具說明</h3>
      <p class="fineprint">iPhone／iPad：Safari 分享掣 → 加入主畫面，即可全屏開；「捷徑」App 新建捷徑 → 加入「開啟 URL」→ 貼上本站連結（可加 #planx 分享連結直達規劃），再加到主畫面或用 Siri 講捷徑名開啟。
      Android／桌面：瀏覽器選單 → 安裝應用程式／加到主畫面；桌面可將分享連結存做書籤。
      PWA 冇原生桌面小工具同鎖屏實況活動，唔扮做到；通知只限前景／已安裝 PWA 本機通知。</p>
      <div class="chips"><button id="me-copy-home">複製主頁連結</button></div></div>
    <div class="card"><h3>✦ AI Key（BYOK，最多 5 個）</h3>
      <p class="fineprint">Key 只存呢部裝置，絕不上傳後端，匯出唔包 Key，費用自付。先揀免費唔綁卡供應商。</p>
      <div id="ai-slots"></div>
      <button class="mini-btn" id="ai-add">＋ 加 Key</button></div>
    <div class="card"><h3>⇅ ${tri("收藏同步（匯出／匯入）", "收藏同步（汇出／汇入）", "Sync saves (export / import)")}</h3>
      <p class="fineprint">${tri("匯出收藏、常用地點同設定做檔案，喺另一部裝置匯入；唔包 AI Key，唔上傳雲端。", "汇出收藏、常用地点和设置做档案，在另一部装置汇入；不包 AI Key，不上传云端。", "Export saves, places and settings to a file and import on another device. No AI keys, no cloud upload.")}</p>
      <div class="chips"><button id="me-export">${tri("匯出", "汇出", "Export")}</button>
      <button id="me-import">${tri("匯入", "汇入", "Import")}</button>
      <input type="file" id="me-import-file" accept="application/json" hidden></div></div>
    <div class="card"><h3>💚 ${t("dataHealth")}</h3>${healthRows}</div>
    <div class="card"><h3>↗ 出行交接設定</h3><div id="handoff-settings"></div></div>
    <div class="card"><h3>ℹ ${t("dataSources")}</h3><div id="me-sources" class="fineprint"></div>
      <h3>${t("about")}</h3><p class="fineprint">
      《港行到站 TransitPulse HK》工作名，商標未查冊。冇廣告、免登入、MIT 開源。
      ${tri("私隱分層：定位只喺裝置即時計算，唔儲存唔上傳；地址搜尋只傳你打嘅文字去地政總署 ALS；AI 只傳文字同方案摘要，唔傳座標；收藏／設定／Key 只存裝置；交接平台唔自動傳定位。",
        "隐私分层：定位只在装置即时计算，不储存不上传；地址搜寻只传你打的文字去地政总署 ALS；AI 只传文字和方案摘要，不传坐标；收藏／设置／Key 只存装置；交接平台不自动传定位。",
        "Privacy in layers: location is calculated on-device only, never stored or uploaded; address search sends only typed text to Lands Dept ALS; AI gets text + plan summary, never coordinates; saves/settings/keys stay on-device; handoffs never send location automatically.")}
      限制：iOS 真背景推送要加入主畫面＋後端伺服器，靜態版做唔到，只做本機通知；
      車廂載客量、MTR 分、車票等開放數據冇，連官方 App；
      步行／車程／等候屬估算，以即時數據同現場為準。</p>
      ${S.reports.length ? `<p class="fineprint">錯誤回報（只存裝置）${S.reports.length} 條</p>` : ""}
    </div>`;
  el.querySelector("#me-export").onclick = () => {
    const data = { app: "TransitPulseHK", v: 1, favs: S.favs, places: S.places, recentPlaces: S.recentPlaces,
      settings: { lang: S.lang, mode: S.mode, font: S.font, theme: S.theme, radius: S.radius, pref: S.pref } };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "transitpulse-saves.json"; a.click(); URL.revokeObjectURL(a.href);
  };
  const importFile = el.querySelector("#me-import-file");
  el.querySelector("#me-import").onclick = () => importFile.click();
  importFile.onchange = async () => {
    try {
      const data = JSON.parse(await importFile.files[0].text());
      if (data.app !== "TransitPulseHK") throw new Error("bad file");
      if (Array.isArray(data.favs)) { S.favs = data.favs; store.set("favs", S.favs); }
      if (Array.isArray(data.places)) { S.places = data.places; store.set("places", S.places); }
      if (Array.isArray(data.recentPlaces)) { S.recentPlaces = data.recentPlaces; store.set("recentPlaces", S.recentPlaces); }
      const st = data.settings || {};
      for (const k of ["lang", "mode", "font", "theme", "radius", "pref"])
        if (st[k] !== undefined) { S[k] = st[k]; store.set(k, st[k]); }
      applyPrefs(); renderAll(); renderMe();
      toast(tri("已匯入收藏同設定", "已汇入收藏和设置", "Saves and settings imported"));
    } catch { toast(tri("匯入失敗：檔案唔啱", "汇入失败：档案不对", "Import failed: wrong file")); }
  };
  const favBox = el.querySelector("#me-favs");
  favBox.innerHTML = S.favs.length ? S.favs.map((f, i) =>
    `<button class="result-row" data-me-fav="${i}">★ ${esc(f.label)}</button>`).join("")
    : `<p class="fineprint">未有書籤</p>`;
  favBox.querySelectorAll("[data-me-fav]").forEach(b => b.onclick = () => openFav(S.favs[+b.dataset.meFav]));
  el.querySelectorAll("[data-place-del]").forEach(b => b.onclick = () => {
    S.places.splice(+b.dataset.placeDel, 1); store.set("places", S.places); renderMe(); renderPlaces(); });
  el.querySelector("#me-add-place").onclick = openPlaceEditor;
  el.querySelectorAll("[data-recent-place]").forEach(b => b.onclick = () => {
    const p = S.recentPlaces[+b.dataset.recentPlace]; if (!p) return;
    setPlanPoint("to", p);
    if (S.pos) setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }, false);
    switchView("plan"); runPlan();
  });
  const crp = el.querySelector("#me-clear-recent-places");
  if (crp) crp.onclick = () => { S.recentPlaces = []; store.set("recentPlaces", []); renderMe(); };
  el.querySelectorAll("[data-retrip]").forEach(b => b.onclick = async () => {
    const x = S.trips[+b.dataset.retrip];
    $("#plan-from").value = x.from; $("#plan-to").value = x.to;
    S.planFrom = null; S.planTo = null; switchView("plan"); runPlan();
  });
  const ct = el.querySelector("#me-clear-trips");
  if (ct) ct.onclick = () => { S.trips = []; store.set("trips", []); renderMe(); };
  el.querySelectorAll("[data-lang]").forEach(b => b.onclick = () => {
    S.lang = b.dataset.lang; store.set("lang", S.lang); applyPrefs(); renderAll(); });
  el.querySelectorAll("[data-mode-set]").forEach(b => b.onclick = () => {
    S.mode = b.dataset.modeSet; store.set("mode", S.mode); applyPrefs(); renderAll(); });
  el.querySelectorAll("[data-font-set]").forEach(b => b.onclick = () => {
    S.font = b.dataset.fontSet; store.set("font", S.font); applyPrefs(); renderMe(); });
  el.querySelectorAll("[data-pref]").forEach(b => b.onclick = () => {
    S.pref = b.dataset.pref; store.set("pref", S.pref); graphCache = null; renderMe(); });
  el.querySelectorAll("[data-switch]").forEach(b => b.onclick = async () => {
    const k = b.dataset.switch;
    if (k === "notify" && !S.notify) { if (!await requestNotify()) return; }
    S[k] = !S[k]; store.set(k, S[k]);
    if (k === "elder" && S.elder) { S.font = "xlarge"; S.mode = "simple";
      store.set("font", S.font); store.set("mode", S.mode); }
    applyPrefs(); renderMe(); renderMorning(); renderBigBtns();
  });
  el.querySelectorAll("[data-fav-remind]").forEach(b => b.onclick = () => {
    store.set("favRemindMins", +b.dataset.favRemind); renderMe();
    toast(+b.dataset.favRemind ? "收藏提醒已開（前景）" : "收藏提醒已關"); });
  const copyHome = el.querySelector("#me-copy-home");
  if (copyHome) copyHome.onclick = () => shareText("港行到站", "港行到站 TransitPulse HK", location.origin + location.pathname);
  el.querySelector("#me-clear-smart").onclick = () => { S.usage = {}; store.set("usage", {}); toast("已清除"); renderFavList(); };
  el.querySelector("#me-install").onclick = () => toast(S.lang === "en"
    ? "Browser menu → Add to Home Screen" : "瀏覽器分享掣 → 加入主畫面");
  const cats = store.get("notifyCats", { incident: true, station: true, weather: true, reminder: true });
  el.querySelector("#notify-cats").innerHTML =
    [["incident","車務事故"],["station","車站安排"],["weather","天氣警告"],["reminder","尾班／出門提醒"]]
    .map(([k,l]) => `<div class="set-row"><div class="grow"><strong>${l}</strong></div>
      <button class="switch" role="switch" aria-checked="${!!cats[k]}" data-cat="${k}" aria-label="${l}"></button></div>`).join("") +
    `<div class="set-row"><div class="grow"><strong>靜音時段 23:00–07:00</strong></div>
      <button class="switch" role="switch" aria-checked="${store.get("quietHours", true)}" data-quiet aria-label="靜音時段"></button></div>`;
  el.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
    cats[b.dataset.cat] = !cats[b.dataset.cat]; store.set("notifyCats", cats); renderMe(); });
  el.querySelector("[data-quiet]").onclick = () => {
    store.set("quietHours", !store.get("quietHours", true)); renderMe(); };
  const renderSubs = () => {
    const subs = store.get("subs", []);
    el.querySelector("#sub-list").innerHTML = subs.map((x, i) =>
      `<div class="result-row"><span style="flex:1">🔔 ${esc(x.keyword)}</span>
       <button data-sub-del="${i}">✕</button></div>`).join("") || `<p class="fineprint">未有訂閱</p>`;
    el.querySelectorAll("[data-sub-del]").forEach(b => b.onclick = () => {
      const a = store.get("subs", []); a.splice(+b.dataset.subDel, 1);
      store.set("subs", a); renderSubs(); });
  };
  renderSubs();
  el.querySelector("#sub-add").onclick = () => {
    const v = el.querySelector("#sub-input").value.trim();
    if (!v) return;
    const a = store.get("subs", []);
    if (!a.some(x => x.keyword === v)) a.push({ keyword: v });
    store.set("subs", a); el.querySelector("#sub-input").value = ""; renderSubs();
    toast("已訂閱 " + v);
  };
  renderAiSlots(el.querySelector("#ai-slots"));
  el.querySelector("#ai-add").onclick = () => {
    if (S.aiSlots.length >= 5) { toast("最多 5 個 Key"); return; }
    S.aiSlots.push({ provider: "agnes", model: "", key: "" });
    store.set("aiSlots", S.aiSlots); renderAiSlots(el.querySelector("#ai-slots"));
  };
  const hidden = store.get("handoffHidden", []);
  el.querySelector("#handoff-settings").innerHTML = HANDOFF.flatMap(g => g.items).map(i =>
    `<div class="set-row"><div class="grow">${esc(i.name)}</div>
     <button class="switch" role="switch" aria-checked="${!hidden.includes(i.name)}" data-handoff-toggle="${esc(i.name)}" aria-label="${esc(i.name)}"></button></div>`).join("");
  el.querySelectorAll("[data-handoff-toggle]").forEach(b => b.onclick = () => {
    let h = store.get("handoffHidden", []);
    const name = b.dataset.handoffToggle;
    h = h.includes(name) ? h.filter(x => x !== name) : [...h, name];
    store.set("handoffHidden", h); renderMe();
  });
  const meta = S.data.meta;
  el.querySelector("#me-sources").innerHTML = meta
    ? `索引建置：${esc(meta.builtAt)}<br>` + meta.sources.map(s =>
      `${esc(s.name)}${s.lastModified ? "（" + esc(s.lastModified) + "）" : ""}`).join("<br>") +
      `<br>${esc(meta.note || "")}`
    : tri("索引未載入，請重新整理","索引未载入，请刷新","Index not loaded yet — please refresh");
}
function renderAiSlots(box) {
  if (!box) return;
  box.innerHTML = S.aiSlots.map((s, i) => `<div class="plan-form" style="border-top:1px dashed var(--border);padding-top:8px">
    <label>供應商 <select data-ai-prov="${i}" style="font:inherit;padding:10px;border-radius:10px;width:100%">
      ${Object.entries(AI_PROVIDERS).map(([k, v]) =>
        `<option value="${k}" ${s.provider === k ? "selected" : ""}>${v.name}</option>`).join("")}</select></label>
    <p class="fineprint">${esc(AI_PROVIDERS[s.provider].note)}
      <a href="${AI_PROVIDERS[s.provider].apply}" target="_blank" rel="noopener">申請 Key（官方）</a></p>
    <label>模型（留空用預設 ${esc(AI_PROVIDERS[s.provider].model)}）
      <input type="text" data-ai-model="${i}" value="${esc(s.model || "")}"></label>
    <label>API Key（只存裝置）<input type="password" data-ai-key="${i}" value="${esc(s.key || "")}" autocomplete="off"></label>
    <div class="chips"><button data-ai-test="${i}">測試連線</button><button data-ai-del="${i}">刪除</button></div>
    </div>`).join("") || `<p class="fineprint">未設定 Key，AI 助手用本機模式照答。</p>`;
  box.querySelectorAll("[data-ai-prov]").forEach(sel => sel.onchange = () => {
    S.aiSlots[+sel.dataset.aiProv].provider = sel.value; store.set("aiSlots", S.aiSlots); renderAiSlots(box); });
  box.querySelectorAll("[data-ai-model]").forEach(inp => inp.onchange = () => {
    S.aiSlots[+inp.dataset.aiModel].model = inp.value.trim(); store.set("aiSlots", S.aiSlots); });
  box.querySelectorAll("[data-ai-key]").forEach(inp => inp.onchange = () => {
    S.aiSlots[+inp.dataset.aiKey].key = inp.value.trim(); store.set("aiSlots", S.aiSlots); toast("Key 已存裝置"); });
  box.querySelectorAll("[data-ai-del]").forEach(b => b.onclick = () => {
    S.aiSlots.splice(+b.dataset.aiDel, 1); store.set("aiSlots", S.aiSlots); renderAiSlots(box); });
  box.querySelectorAll("[data-ai-test]").forEach(b => b.onclick = async () => {
    const s = S.aiSlots[+b.dataset.aiTest], prov = AI_PROVIDERS[s.provider];
    if (!s.key) { toast("未入 Key"); return; }
    try {
      const d = await fetchJSON(prov.url, { method: "POST", timeout: 20000,
        headers: { Authorization: "Bearer " + s.key },
        body: JSON.stringify({ model: s.model || prov.model,
          messages: [{ role: "user", content: "Say OK" }], max_tokens: 10 }) });
      toast(d.choices?.[0]?.message?.content ? "✅ 連線成功" : "回應異常");
    } catch (e) { toast("連線失敗：" + e.message); }
  });
}

/* ---------- 分頁 / 初始化 ---------- */
function switchView(view) {
  S.view = view;
  $$(".view").forEach(v => v.hidden = v.id !== "view-" + view);
  $$("#bottomnav button").forEach(b => {
    b.setAttribute("aria-selected", b.dataset.view === view);
    if (b.dataset.view === view) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  if (view === "mtr") renderMtrTab();
  if (view === "bus") { renderBusNearest(); renderNearbyTiles($("#bus-nearby"), ["kmb", "ctb", "mtrbus", "nlb", "gmb"]); if (!$("#bus-results").innerHTML) renderBusSearch(""); }
  if (view === "me") renderMe();
  if (view === "home" && homeMap) setTimeout(() => homeMap.render(), 50);
  if (view === "plan" && planMap) setTimeout(() => planMap.render(), 50);
  window.scrollTo({ top: 0 });
}
function renderAll() {
  renderPlaces(); renderFavList(); renderMorning(); renderBigBtns();
  renderHero(); renderNearby();
  if (trafficState.ok !== null) loadStatus();
  if (S.view === "mtr") renderMtrTab();
  if (S.view === "me") renderMe();
}
async function refreshHome() {
  if (document.hidden || S.view !== "home") return;
  loadWeather().then(renderMorning);
  await loadStatus();
  if (S.pos) { S.nearby = nearbyStops(S.pos); renderHero(); renderNearby(); }
  renderMorning();
}
function setupVoice() {
  const btn = $("#btn-voice");
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { btn.title = "瀏覽器唔支援語音，請打字或用鍵盤聽寫"; return; }
  btn.onclick = () => {
    const rec = new SR();
    rec.lang = S.lang === "en" ? "en-HK" : "yue-Hant-HK";
    rec.interimResults = false;
    toast("🎙 講出目的地（唔儲存錄音）");
    rec.onresult = e => {
      const text = e.results[0][0].transcript;
      $("#global-search").value = text;
      doGlobalSearch(text);
    };
    rec.onerror = () => toast("語音辨識失敗，請打字");
    try { rec.start(); } catch { toast("語音辨識失敗，請打字"); }
  };
}
async function handleDeepLink() {
  const h = location.hash.replace(/^#\/?/, "");
  const shared = L.decodePlanLink(location.hash);
  if (shared) { setPlanPoint("from", shared.from); setPlanPoint("to", shared.to);
    switchView("plan"); runPlan(); return; }
  const [kind, a, b, c, d] = h.split("/").map(decodeURIComponent);
  if (kind === "route" && a && b) openRouteSheet(a, b, c || "O", d ? +d : 1);
  else if (kind === "plan" && a && b) {
    switchView("plan"); $("#plan-from").value = a; $("#plan-to").value = b; runPlan();
  } else if (kind === "stop" && a) {
    const s = allStops().find(x => x.key === a);
    if (s) openStopSheet(s);
  }
}

/* ---------- 下一批改進：渡輪/行車指標/機場/口岸/活動/緊急/分享/長者/收藏提醒 ---------- */
const SUN_FERRY = ["CECC","CCCE","CEMW","MWCE","NPHH","HHNP","NPKC","KCNP",
  "IIPECMUW","IIMUWPEC","IIMUWCMW","IICMWMUW","IICMWCHC","IICHCCMW","IICHCMUW","IIMUWCHC"];
const HKKF_ROUTES = { 1: "中環往來索罟灣", 2: "中環往來榕樹灣", 3: "中環往來坪洲", 4: "坪洲往來喜靈洲" };
let ferryCache = null;
async function loadFerry() {
  const el = $("#ferry-line"); if (!el) return;
  if (ferryCache && Date.now() - ferryCache.at < 60000) { el.innerHTML = ferryCache.html; return; }
  const rows = [];
  const sun = await Promise.allSettled(SUN_FERRY.map(c =>
    fetchJSON("https://www.sunferry.com.hk/eta/?route=" + c, { timeout: 8000, health: "ferry" })));
  for (const r of sun) if (r.status === "fulfilled")
    for (const d of r.value.data || []) if (d.eta) rows.push({ op: "新渡輪", route: d.route_tc || d.routecode,
      etaClock: d.eta, depart: d.depart_time, at: d.date_timestamp });
  const hk = await Promise.allSettled(Object.keys(HKKF_ROUTES).flatMap(id =>
    ["inbound", "outbound"].map(dir =>
      fetchJSON(`https://www.hkkfeta.com/opendata/eta/${id}/${dir}`, { timeout: 8000, health: "ferry" })
        .then(d => ({ id, dir, d })))));
  for (const r of hk) if (r.status === "fulfilled")
    for (const d of r.value.d.data || []) if (d.ETA) rows.push({ op: "港九小輪",
      route: HKKF_ROUTES[r.value.id] + (r.value.dir === "outbound" ? "（去程）" : "（回程）"),
      etaClock: String(d.ETA).slice(11, 16), depart: (d.session_time || "").slice(0, 5), at: r.value.d.generated_timestamp });
  rows.sort((a, b) => a.etaClock.localeCompare(b.etaClock));
  const html = rows.length ? rows.slice(0, 12).map(r =>
    `<div class="eta-row"><span class="route-no">⛴</span><span class="eta-dest">${esc(r.route)}
      <small class="dist">${esc(r.op)}${r.depart ? " · " + esc(r.depart) + " 開出" : ""}</small></span>
      <span class="eta-times"><b>${esc(r.etaClock)}</b><small>預計抵達</small></span></div>`).join("") +
    `<div class="muted small">官方即時 ETA · 更新 ${L.clockOf(new Date().toISOString())} · 以碼頭公布為準</div>`
    : "渡輪即時 ETA 暫時取唔到（唔代表冇船），請睇營運商官方";
  ferryCache = { at: Date.now(), html }; el.innerHTML = html;
}
const JTI_LOC = { H1:"告士打道東行近稅務大樓", H2:"堅拿道天橋北行近香港仔隧道出口", H3:"東區走廊西行近城市花園",
  H11:"東區走廊西行近鯉景灣", K01:"渡船街南行近富榮花園", K02:"加士居道東行近理工大學", K03:"窩打老道南行近九龍醫院",
  K04:"公主道南行近愛民邨", K05:"啟福道北行近油站", K06:"漆咸道北南行近佛光街",
  SJ1:"大埔道沙田段近馬場", SJ2:"大老山公路近石門", SJ3:"吐露港公路近科學園", SJ4:"新田公路近博愛交匯處", SJ5:"屯門公路近屯門鄉事會路" };
const JTI_DEST = { CH:"紅磡海底隧道", EH:"東區海底隧道", WH:"西區海底隧道", LRT:"獅子山隧道", SMT:"城門隧道",
  TCT:"大老山隧道", TKTL:"汀九經大欖隧道", TKTM:"汀九經屯門公路", TSCA:"青沙管制區", TWCP:"荃灣經青山公路", TWTM:"荃灣經屯門公路" };
async function loadJti() {
  const el = $("#jti-line"); if (!el) return;
  try {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch("https://resource.data.one.gov.hk/td/jss/Journeytimev2.xml", { signal: ctrl.signal });
    clearTimeout(timer); if (!r.ok) throw new Error("HTTP " + r.status);
    const rows = L.parseJti(await r.text());
    S.health.jti = { ok: true, at: Date.now() };
    const rank = c => c === 1 ? 0 : c === 2 ? 1 : 2;
    const sorted = rows.slice().sort((a, b) => rank(a.colour) - rank(b.colour) || b.mins - a.mins);
    const dot = c => c === 1 ? "🔴" : c === 2 ? "🟠" : "🟢";
    const cap = rows[0] ? rows[0].capture.slice(11, 16) : "";
    el.innerHTML = sorted.slice(0, 8).map(x =>
      `<div class="eta-row"><span class="eta-dest">${dot(x.colour)} ${esc(JTI_LOC[x.loc] || x.loc)} → ${esc(JTI_DEST[x.dest] || x.dest)}</span>
       <span class="eta-times"><b>${Math.round(x.mins)} 分鐘</b></span></div>`).join("") +
      `<div class="muted small">運輸署行車時間指標（約每 2 分鐘更新）· 數據時間 ${esc(cap)} · 紅=擠塞 橙=緩慢 綠=暢順；駕車／巴士路面參考，唔係公共交通到站時間</div>`;
  } catch (e) { S.health.jti = { ok: false, at: Date.now(), err: String(e.message || e) };
    el.textContent = "行車時間指標暫時取唔到（運輸署開放數據），唔代表路面暢順"; }
}
const AIRPORT_PT = { label: "香港國際機場", lat: 22.3080, lon: 113.9185 };
const BORDER_PTS = [
  { label: "羅湖管制站", lat: 22.5280, lon: 114.1130, note: "東鐵綫羅湖站" },
  { label: "落馬洲管制站", lat: 22.5090, lon: 114.0650, note: "東鐵綫落馬洲站" },
  { label: "深圳灣口岸", lat: 22.5030, lon: 113.9450, note: "巴士／小巴接駁" },
  { label: "港珠澳大橋香港口岸", lat: 22.3090, lon: 113.9510, note: "穿梭巴士／機場巴士" },
  { label: "高鐵西九龍站", lat: 22.3040, lon: 114.1640, note: "柯士甸／九龍站步行" },
];
const EVENT_VENUES = [
  { label: "啟德體育園", lat: 22.3220, lon: 114.2020 },
  { label: "香港體育館（紅館）", lat: 22.3010, lon: 114.1820 },
  { label: "亞洲國際博覽館", lat: 22.3210, lon: 113.9430 },
];
function planBetween(from, to) {
  if (from) setPlanPoint("from", from); else if (S.pos) setPlanPoint("from", { label: "目前定位", ...S.pos, isPos: true }, false);
  setPlanPoint("to", to); switchView("plan"); runPlan();
}
function renderBorderEvent() {
  const bg = $("#border-grid");
  if (bg) bg.innerHTML = BORDER_PTS.map((p, i) =>
    `<button class="bn-tile" data-border="${i}"><b>${esc(p.label)}</b><span>${esc(p.note)}・撳即規劃</span></button>`).join("");
  const eg = $("#event-grid");
  if (eg) eg.innerHTML = EVENT_VENUES.map((v, i) => {
    const near = S.data.rail ? nearbyStops(v, 200).filter(s => ["mtr", "lrt"].includes(s.mode))
      .filter((s, j, a) => a.findIndex(x => x.tc === s.tc) === j).slice(0, 3) : [];
    return `<div class="card" style="margin:8px 0"><b>${esc(v.label)}</b>
      <div class="muted small">附近站：${near.length ? near.map(s => `${esc(s.tc)}（${L.fmtDist(s.dist)}）`).join("・") : "載入索引後顯示"}</div>
      <div class="chips"><button data-event-go="${i}">去場館</button>
      <button data-event-home="${i}">散場返屋企／目前位置</button></div></div>`;
  }).join("");
}
async function renderEmergency() {
  const el = $("#emergency-line"); if (!el) return;
  if (!S.pos) { el.innerHTML = "未有定位——允許定位後顯示最近醫院／警署；緊急請打 999。"; return; }
  const items = await loadPoi();
  const hosp = L.nearestPoi(items, S.pos, ["hospital"], 3);
  const pol = L.nearestPoi(items, S.pos, ["police"], 2);
  const row = (p, ic) => `<div class="eta-row"><span class="route-no">${ic}</span>
    <span class="eta-dest">${esc(p.label)}<small class="dist">${esc(p.sub || "")} · ${L.fmtDist(p.dist)}</small></span>
    <span class="eta-times"><button class="chip" data-emg="${esc(p.label)}|${p.lat}|${p.lon}">最快路線</button></span></div>`;
  el.innerHTML = (hosp.map(p => row(p, "🏥")).join("") + pol.map(p => row(p, "👮")).join("")) ||
    "附近設施資料暫時取唔到；緊急請打 999。";
}
function loadExtras() { loadFerry(); loadJti(); renderBorderEvent(); renderEmergency(); }
/* ETA 穩定性：記住同一班車首次預計時刻，漂移大標波動（本機觀察，唔係官方評分） */
const etaSeen = new Map();
function stabilityBadge(e) {
  if (!e || !e.eta) return "";
  const epoch = new Date(e.eta).getTime();
  const key = e.mode + "|" + e.route + "|" + (e.destTc || "") + "|" + Math.round(epoch / 600000);
  const prev = etaSeen.get(key);
  if (!prev) { etaSeen.set(key, epoch); return ""; }
  const drift = L.etaDriftSec(prev, epoch);
  if (Math.abs(drift) > 60) etaSeen.set(key, epoch);
  const lv = L.etaStabilityLabel(drift);
  if (lv === "volatile") return ` <span class="mode-badge" title="本機觀察：預計時刻漂移 ${drift} 秒">⚠ 班次波動</span>`;
  if (lv === "slight") return ` <span class="mode-badge" title="本機觀察：預計時刻漂移 ${drift} 秒">班次微調</span>`;
  return "";
}
/* 收藏路線出門提醒（前景）：收藏路線下一班入提醒窗就彈一次 */
async function checkFavReminders() {
  if (!S.notify || document.hidden) return;
  const mins = store.get("favRemindMins", 0); if (!mins) return;
  for (const f of (S.favs || []).filter(x => x.type === "route").slice(0, 6)) {
    try {
      const info = routeInfo(f.op, f.route, f.dir || "O", f.serviceType || 1);
      if (!info || !info.stops.length) continue;
      const list = await routeStopEta(f.op, f.route, f.dir || "O", f.serviceType || 1, info.stops[0]);
      const next = list.find(e => L.displayMins(e) !== null && L.displayMins(e) <= mins);
      if (next) notifyOnce("fav-" + f.op + f.route + next.eta, "⭐ 收藏路線提醒",
        `${f.route} 下一班 ${L.fmtEta(L.displayMins(next), S.lang)}（由${info.stops[0].tc}開出，前景提醒）`, "#home");
    } catch {}
  }
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-border]"); if (b) { planBetween(null, BORDER_PTS[+b.dataset.border]); return; }
  const g = e.target.closest("[data-event-go]"); if (g) { planBetween(null, EVENT_VENUES[+g.dataset.eventGo]); return; }
  const h = e.target.closest("[data-event-home]");
  if (h) { const hp = homePlace();
    planBetween(EVENT_VENUES[+h.dataset.eventHome],
      hp ? { label: hp.name, lat: hp.lat, lon: hp.lon } : (S.pos ? { label: "目前定位", ...S.pos } : EVENT_VENUES[+h.dataset.eventHome]));
    if (!hp && !S.pos) toast("未設定屋企／未有定位，請喺規劃改終點"); return; }
  const em = e.target.closest("[data-emg]");
  if (em) { const [label, lat, lon] = em.dataset.emg.split("|");
    planBetween(null, { label, lat: +lat, lon: +lon }); return; }
  if (e.target.closest("#flight-go")) {
    const ft = $("#flight-time").value, buf = +$("#flight-buffer").value;
    const arriveBy = L.airportArriveBy(ft, buf);
    if (!arriveBy) { toast("請先揀航班起飛時間"); return; }
    $("#plan-time-mode").value = "arrive"; $("#plan-time").value = arriveBy;
    toast(`航班 ${ft}・預留 ${buf} 分鐘・最遲 ${arriveBy} 到機場，計緊幾時出門`);
    planBetween(null, AIRPORT_PT);
  }
});

/* ---------- 附近生活（停車場/AQHI/EV/口岸/小巴/尾班）摺疊，首屏唔加長 ---------- */
const AQHI_STATIONS=[["Central/Western","中西區",22.285,114.144],["Eastern","東區",22.282,114.219],["Kwun Tong","觀塘",22.313,114.226],["Sham Shui Po","深水埗",22.330,114.159],["Kwai Chung","葵涌",22.357,114.130],["Tsuen Wan","荃灣",22.371,114.114],["Yuen Long","元朗",22.445,114.022],["Tuen Mun","屯門",22.391,113.977],["Tung Chung","東涌",22.289,113.944],["Tai Po","大埔",22.451,114.164],["Sha Tin","沙田",22.376,114.184],["Tap Mun","塔門",22.471,114.361],["Causeway Bay","銅鑼灣",22.280,114.185],["Central","中環",22.282,114.158],["Mong Kok","旺角",22.322,114.168],["Tseung Kwan O","將軍澳",22.318,114.260],["Southern","南區",22.247,114.160],["North","北區",22.496,114.128]];
let nearbyLifeLoaded=false;
async function loadNearbyLife(){
  if(nearbyLifeLoaded)return; nearbyLifeLoaded=true;
  const pos=S.pos;
  try{
    const aq=await fetchJSON("https://dashboard.data.gov.hk/api/aqhi-individual?format=json");
    let rows=(Array.isArray(aq)?aq:[]).map(r=>{const m=AQHI_STATIONS.find(x=>x[0]===r.station);return{...r,tc:m?m[1]:r.station,dist:(pos&&m)?L.haversine(pos,{lat:m[2],lon:m[3]}):null};});
    rows.sort((a,b)=>(a.dist??1e9)-(b.dist??1e9));
    const near=rows[0], worst=rows.slice().sort((a,b)=>b.aqhi-a.aqhi)[0];
    const pub=near&&near.publish_date?near.publish_date.slice(0,16).replace("T"," "):"";
    $("#aqhi-line").innerHTML=near?`${pos?"最近監測站":"監測站"} <b>${esc(near.tc)}</b> AQHI <b>${near.aqhi}</b>（${esc(near.health_risk||"")}）${pos&&near.dist!=null?"・約"+L.fmtDist(near.dist):""}；全港最高 ${esc(worst.tc)} ${worst.aqhi}<div class="muted small">環保署開放數據・發布 ${esc(pub)}・站位置為大約</div>`:"暫時取唔到 AQHI";
  }catch(e){$("#aqhi-line").textContent="AQHI 暫時取唔到（環保署開放數據）";}
  try{
    const [info,vac]=await Promise.all([
      fetchJSON("https://api.data.gov.hk/v1/carpark-info-vacancy?data=info&vehicleTypes=privateCar&lang=zh_TW"),
      fetchJSON("https://api.data.gov.hk/v1/carpark-info-vacancy?data=vacancy&vehicleTypes=privateCar&lang=zh_TW")]);
    const vmap={}; (vac.results||vac.car_park||[]).forEach(v=>{const pc=(v.privateCar||[])[0]; if(pc)vmap[v.park_Id]={vacancy:pc.vacancy,last:pc.lastupdate};});
    let parks=(info.results||info.car_park||[]).filter(x=>x.latitude&&x.longitude).map(x=>({...x,dist:pos?L.haversine(pos,{lat:+x.latitude,lon:+x.longitude}):null,v:vmap[x.park_Id]}));
    parks.sort((a,b)=>(a.dist??1e9)-(b.dist??1e9));
    const tile=x=>`<div class="bn-tile"><b>${esc(x.name)}</b><span>${esc(x.displayAddress||x.address||"")}</span><span>${x.dist!=null?L.fmtDist(x.dist)+"・":""}${x.v?(x.v.vacancy>=0?("空位 "+x.v.vacancy):"空位未提供"):"空位未提供"}${(x.facilities||[]).includes("evCharger")?"・⚡充電":""}</span></div>`;
    $("#carpark-grid").innerHTML=parks.slice(0,6).map(tile).join("")||"附近暫無停車場資料";
    const ev=parks.filter(x=>(x.facilities||[]).includes("evCharger")).slice(0,6);
    $("#ev-grid").innerHTML=ev.map(tile).join("")||"附近暫無充電設施停車場資料";
    const lu=parks.find(x=>x.v&&x.v.last);
    $("#carpark-src").textContent="運輸署停車場空位開放數據"+(lu?"・更新 "+String(lu.v.last).slice(0,16).replace("T"," "):"")+"・充電只表示設有設施，唔係即時充電空位";
  }catch(e){$("#carpark-grid").textContent="停車場空位暫時取唔到（運輸署開放數據）";}
  renderLastTrain(); loadExtras();
}
function renderLastTrain(){
  const el=$("#lasttrain-line"); if(!el)return;
  const favs=(S.favs||[]).filter(f=>f.type==="route");
  if(!favs.length){el.innerHTML="未有收藏路線——收藏後呢度集中顯示尾班倒數（按即時 ETA 最後一班）。";return;}
  el.innerHTML=favs.slice(0,6).map(f=>`<div class="eta-row"><span class="route-no">${esc(f.route)}</span><span class="eta-dest">${esc(f.label||"")}</span><span class="eta-mins"><button class="chip" data-lasttrain="${esc(f.op)}|${esc(f.route)}|${esc(f.dir||"O")}|${esc(f.serviceType||1)}">查尾班</button></span></div>`).join("")+'<div class="muted small">按即時 ETA 顯示最後一班；時間表首尾班以營運商官方為準</div>';
}
async function checkLastTrain(op,route,dir,serviceType,btn){
  btn.disabled=true; btn.textContent="查緊…";
  try{
    const info=routeInfo(op,route,dir,serviceType);
    if(!info||!info.stops.length)throw new Error("no stops");
    const list=await routeStopEta(op,route,dir,serviceType,info.stops[0]);
    const last=list[list.length-1];
    btn.textContent=last?("尾班約 "+(L.displayMins(last)<=0?"即將抵達":L.displayMins(last)+" 分鐘後")+"（由"+info.stops[0].tc+"開出）"):"暫無班次（可能尾班已過）";
  }catch(e){btn.textContent="取唔到，稍後再試";}
  btn.disabled=false;
}
async function gmbSearch(){
  const q=($("#gmb-q").value||"").trim().toUpperCase(); const out=$("#gmb-out");
  if(!q){out.textContent="請輸入小巴路線號碼，例如 44";return;}
  out.textContent="搜尋緊（運輸署專線小巴官方數據）…";
  const found=(await Promise.all(["NT","KLN","HKI"].map(async region=>{
    try{const d=await fetchJSON("https://data.etagmb.gov.hk/route/"+region+"/"+encodeURIComponent(q),{timeout:6000});
      return (d.data||[]).map(r=>({region,...r}));}catch(e){return [];}
  }))).flat();
  if(!found.length){out.textContent="搵唔到呢條專線小巴路線（新界／九龍／港島都查過）";return;}
  out.innerHTML=found.map(r=>`<div class="card" style="margin:8px 0"><b>${esc(r.route_code)}（${r.region==="NT"?"新界":r.region==="KLN"?"九龍":"港島"}）</b>`+
    (r.directions||[]).map(dr=>`<div class="eta-row"><span class="eta-dest">往 ${esc(dr.dest_tc)}</span><span class="eta-mins"><button class="chip" data-gmb-stops="${r.route_id}|${dr.route_seq}">睇站＋到站</button></span></div>`).join("")+"</div>").join("");
}
async function gmbStops(routeId,seq,btn){
  const out=$("#gmb-out"); btn.disabled=true; btn.textContent="載入緊…";
  try{
    const d=await fetchJSON(`https://data.etagmb.gov.hk/route-stop/${routeId}/${seq}`);
    const stops=d.data.route_stops||[];
    out.innerHTML=stops.map(st=>`<div class="eta-row"><span class="route-no">${st.stop_seq}</span><span class="eta-dest">${esc(st.name_tc)}</span><span class="eta-mins"><button class="chip" data-gmb-eta="${st.stop_id}|${routeId}|${seq}">到站</button></span></div>`).join("")+'<div class="muted small">運輸署專線小巴官方 ETA</div>';
  }catch(e){out.textContent="小巴站資料暫時取唔到";}
}
async function gmbEta(stopId,routeId,seq,btn){
  btn.disabled=true; btn.textContent="查緊…";
  try{
    const d=await fetchJSON("https://data.etagmb.gov.hk/eta/stop/"+stopId);
    const row=(d.data||[]).find(x=>String(x.route_id)===String(routeId)&&String(x.route_seq)===String(seq));
    const etas=(row&&row.eta)||[];
    btn.textContent=etas.length?etas.map(e=>{const m=L.etaMinutes(e.timestamp);return (m<=0?"即將抵達":m+"分鐘")+(e.remarks_tc?"（"+e.remarks_tc+"）":"");}).join("・"):"暫無班次";
  }catch(e){btn.textContent="取唔到";}
  btn.disabled=false;
}
function homePlace(){return (S.places||[]).find(p=>/屋企|home/i.test(p.name))||null;}
function renderBigBtns(){
  const el=$("#home-bigbtns"); if(!el)return;
  const hp=homePlace();
  el.innerHTML=`<button class="bigbtn" id="bb-home">🏠 ${hp?tri("返屋企","回家","Go home"):tri("設定屋企","设定家里","Set home")}</button><button class="bigbtn" id="bb-fav">⭐ ${t("frequent")}</button><button class="bigbtn" id="bb-speak">🔊 ${tri("讀出到站","读出到站","Read aloud")}</button>`;
  $("#bb-home").onclick=()=>{
    const p=homePlace();
    if(p){setPlanPoint("to",{label:p.name,lat:p.lat,lon:p.lon}); if(S.pos)setPlanPoint("from",{label:"目前定位",...S.pos,isPos:true},false); switchView("plan"); runPlan();}
    else{switchView("me"); toast(tri("喺收藏加一個叫「屋企」嘅地點，之後一撳返屋企","在收藏加一个叫「家里」的地点，之后一按回家","Save a place called Home, then one tap to go home"));}
  };
  $("#bb-fav").onclick=()=>switchView("me");
  $("#bb-speak").onclick=()=>{
    const rows=[...document.querySelectorAll("#glance-list .glance-dep")].slice(0,5).map(r=>r.textContent.replace(/\s+/g," ").trim());
    speak(rows.length?(tri("附近到站：","附近到站：","Nearby departures: ")+rows.join("。")):tri("暫時未有附近到站資料，請先定位","暂时未有附近到站资料，请先定位","No nearby departures yet — allow location first"));
  };
}
async function init() {
  const t0 = performance.now();
  applyPrefs(); renderBigBtns();
  const nl=$("#nearby-life"); if(nl)nl.addEventListener("toggle",()=>{if(nl.open)loadNearbyLife();});
  const gb=$("#gmb-go"); if(gb)gb.onclick=gmbSearch;
  document.addEventListener("click",e=>{
    const lt=e.target.closest("[data-lasttrain]"); if(lt){const[a,b,c,d]=lt.dataset.lasttrain.split("|");checkLastTrain(a,b,c,d,lt);return;}
    const gs=e.target.closest("[data-gmb-stops]"); if(gs){const[a,b]=gs.dataset.gmbStops.split("|");gmbStops(a,b,gs);return;}
    const ge=e.target.closest("[data-gmb-eta]"); if(ge){const[a,b,c]=ge.dataset.gmbEta.split("|");gmbEta(a,b,c,ge);}
  });
  $$("#bottomnav button").forEach(b => b.onclick = () => switchView(b.dataset.view));
  const btnLang = $("#btn-lang"); if (btnLang) btnLang.onclick = () => {
    S.lang = S.lang === "tc" ? "sc" : S.lang === "sc" ? "en" : "tc";
    store.set("lang", S.lang); applyPrefs(); renderAll();
    weatherDetailCache = null; loadWeather().then(renderMorning);
  };
  const btnMode = $("#btn-mode"); if (btnMode) btnMode.onclick = () => {
    S.mode = S.mode === "simple" ? "advanced" : "simple";
    store.set("mode", S.mode); applyPrefs(); renderAll();
  };
  $("#btn-ai").onclick = () => openAiAssistant();
  $("#btn-weather").onclick = openWeatherSheet;
  cachedWeather();
  $("#seg-nearby").onclick = () => { $("#seg-nearby").setAttribute("aria-selected", "true");
    $("#seg-fav").setAttribute("aria-selected", "false");
    $("#nearby-list").hidden = false; $("#fav-list").hidden = true; };
  $("#seg-fav").onclick = () => { $("#seg-fav").setAttribute("aria-selected", "true");
    $("#seg-nearby").setAttribute("aria-selected", "false");
    $("#nearby-list").hidden = true; $("#fav-list").hidden = false; renderFavList(); };
  $$("[data-nsort]").forEach(b => b.onclick = () => { S.nearbySort = b.dataset.nsort; renderNearby(); });
  $$("#radius-chips button").forEach(b => {
    b.setAttribute("aria-pressed", +b.dataset.radius === (S.radius || 500));
    b.onclick = () => {
    S.radius = +b.dataset.radius; store.set("radius", S.radius);
    $$("#radius-chips button").forEach(x => x.setAttribute("aria-pressed", x === b));
    renderNearby();
    };
  });
  $$("[data-tool]").forEach(b => b.onclick = () => {
    const tool = b.dataset.tool;
    if (tool === "train") {
      const s = S.nearby.find(x => x.mode === "mtr" || x.mode === "lrt");
      if (s) openStopSheet(s); else switchView("mtr");
    } else if (tool === "bus") {
      const s = S.nearby.find(x => ["kmb", "ctb", "mtrbus", "nlb", "gmb"].includes(x.mode));
      if (s) openStopSheet(s); else switchView("bus");
    } else if (tool === "plan") switchView("plan");
    else { $("#seg-fav").click(); $("#fav-list").scrollIntoView({ behavior: "smooth" }); }
  });
  $("#map-toggle").onclick = () => {
    const card = document.querySelector(".map-card");
    card.classList.toggle("collapsed");
    $("#map-toggle").textContent = card.classList.contains("collapsed") ? t("showMap") : t("collapse");
    if (!card.classList.contains("collapsed") && homeMap) homeMap.render();
  };
  $("#map-full").onclick = () => {
    const card = document.querySelector(".map-card");
    card.classList.toggle("fullscreen");
    $("#map-full").textContent = card.classList.contains("fullscreen") ? tri("退出全屏","退出全屏","Exit fullscreen") : t("fullscreen");
    if (homeMap) setTimeout(() => homeMap.render(), 60);
  };
  const searchInput = $("#global-search");
  searchInput.addEventListener("input", debounce(() => doGlobalSearch(searchInput.value), 250));
  searchInput.addEventListener("focus", () => { if (!searchInput.value.trim()) doGlobalSearch(""); });
  searchInput.addEventListener("keydown", e => { if (e.key === "Enter") doGlobalSearch(searchInput.value);
    if (e.key === "Escape") $("#search-results").hidden = true; });
  $("#bus-search").addEventListener("input", debounce(e => renderBusSearch(e.target.value), 300));
  planPointInput("#plan-from", "#plan-from-sug", "from");
  planPointInput("#plan-to", "#plan-to-sug", "to");
  $("#plan-swap").onclick = () => {
    [S.planFrom, S.planTo] = [S.planTo, S.planFrom];
    const a = $("#plan-from").value; $("#plan-from").value = $("#plan-to").value; $("#plan-to").value = a;
    syncPosButtons();
  };
  $$("[data-pos-btn]").forEach(b => b.onclick = () => useCurrentPos(b.dataset.posBtn));
  planPointInput("#plan-via", "#plan-via-sug", "via");
  $$("#plan-sort button").forEach(b => b.onclick = () => {
    S.planSort = b.dataset.sort;
    $$("#plan-sort button").forEach(x => x.setAttribute("aria-pressed", x === b));
    if (S.lastPlans) runPlan();
  });
  $("#plan-go").onclick = runPlan;
  $("#plan-ai").onclick = async () => {
    if (!S.lastPlans) await runPlan();
    openAiAssistant(S.lastPlans ? `由${S.lastPlans.from.label}去${S.lastPlans.to.label}點揀最好` : "");
  };
  homeMap = new MiniMap($("#home-map"), { center: S.pos || { lat: 22.35, lon: 114.15 }, zoom: S.pos ? 16 : 11 });
  $("#map-filters").innerHTML = ["mtr","lrt","mtrbus","kmb","ctb","nlb","gmb"].map(m =>
    `<button data-mode="${m}" aria-pressed="true">${MODE_ICON[m]} ${MODE_LABEL[m]}</button>`).join("");
  $$("#map-filters button").forEach(b => b.onclick = () => {
    const m = b.dataset.mode;
    if (S.mapFilter.has(m)) S.mapFilter.delete(m); else S.mapFilter.add(m);
    b.setAttribute("aria-pressed", S.mapFilter.has(m));
    if (homeMap) { homeMap.markers = mapMarkers(); homeMap.render(); }
  });
  document.addEventListener("click", e => {
    const tg = e.target.closest("[data-compact-toggle]");
    if (tg) {
      const detail = tg.parentElement.querySelector(".compact-detail");
      if (detail) { detail.hidden = !detail.hidden; tg.setAttribute("aria-expanded", !detail.hidden); }
    }
  });
  setupVoice();
  const syncOnline = () => { const b = $("#offline-banner"); if (!b) return;
    b.hidden = navigator.onLine;
    if (!navigator.onLine) b.textContent = "📴 " + tri(
      `離線中：顯示上次結果（${L.clockOf(new Date().toISOString())} 前更新），恢復網絡自動更新`,
      `离线中：显示上次结果（${L.clockOf(new Date().toISOString())} 前更新），恢复网络自动更新`,
      `Offline: showing last results (updated before ${L.clockOf(new Date().toISOString())})`); };
  window.addEventListener("online", syncOnline);
  window.addEventListener("offline", syncOnline);
  syncOnline();
  $$("[data-airport]").forEach(b => b.onclick = () => {
    if (b.dataset.airport === "ael") openRouteSheet("MTR", "AEL", "UP", 1);
    else { switchView("bus"); $("#bus-search").value = b.dataset.airport; renderBusSearch(b.dataset.airport); }
  });
  loadStatus().then(renderMorning); // 車務/天氣同索引平行載入，唔阻塞首屏
  loadWeather().then(renderMorning);
  try {
    await loadAll();
  } catch (e) {
    $("#hero").innerHTML = `<div class="hero-title">數據載入失敗</div>
      <p>${esc(e.message)}</p><p class="fineprint">請檢查網絡後重新整理；離線時會顯示上次結果並標時間。</p>`;
  }
  renderPlaces(); renderFavList();
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => { loadData("fares").catch(() => {}); loadPoi(); }); // 車費＋POI 索引閒置預載，搜尋/規劃唔使等
  setInterval(checkFavReminders, 60000);
  await requestLocation();
  renderMorning();
  console.info("TransitPulse cold start ms", Math.round(performance.now() - t0));
  S.coldStartMs = Math.round(performance.now() - t0);
  await handleDeepLink();
  setInterval(refreshHome, S.powerSave ? 120000 : 30000);
  // 每 15 秒就地倒數分鐘標籤（唔重新抓取），唔好俾「即將抵達」凍結變 2 分鐘
  setInterval(() => {
    if (document.hidden) return;
    $$("[data-eta-epoch]").forEach(el => {
      const epoch = +el.dataset.etaEpoch;
      const maf = el.dataset.minsAtFetch === "" ? null : +el.dataset.minsAtFetch;
      const fat = el.dataset.fetchedAt === "" ? null : +el.dataset.fetchedAt;
      const m = L.displayMins({ eta: epoch ? new Date(epoch).toISOString() : null, minsAtFetch: maf, fetchedAt: fat,
        flipPhaseMs: el.dataset.flipPhase ? +el.dataset.flipPhase : 0 });
      if (m === null) return;
      const soon = el.textContent.includes("⚡") && m <= 3;
      el.textContent = (soon ? "⚡" : "") + L.fmtEta(m, S.lang);
      el.classList.toggle("soon-min", m <= 3);
    });
  }, 15000);
  // 港鐵/巴士分頁停留時定期刷新（舊版只刷新主頁，分頁分鐘會凍結）
  setInterval(() => {
    if (document.hidden || S.powerSave) return;
    if (S.view === "bus") { busNearestCache = null; renderBusNearest(); }
    if (S.view === "mtr") renderNearbyTiles($("#mtr-nearby"), ["mtr", "lrt", "mtrbus"]);
  }, 45000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshHome(); });
  if ("serviceWorker" in navigator) {
    try {
      const hadController = !!navigator.serviceWorker.controller;
      const reg = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      reg.update().catch(() => {});
      let reloaded = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (hadController && !reloaded) { reloaded = true; toast("已更新到最新版"); setTimeout(() => location.reload(), 600); }
      });
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        nw?.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller)
            toast("有新版本，重新整理即可更新");
        });
      });
      navigator.serviceWorker.addEventListener("message", e => {
        if (e.data?.hash) { location.hash = e.data.hash; handleDeepLink(); }
      });
    } catch {}
  }
  window.addEventListener("hashchange", handleDeepLink);
}
document.addEventListener("DOMContentLoaded", init);

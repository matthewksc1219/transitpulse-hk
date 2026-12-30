/* TransitPulse HK 純邏輯庫（可單元測試，瀏覽器與 Node 共用） */
(function (root) {
  "use strict";
  const R = 6371000;
  function haversine(a, b) {
    const dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  // 步行估算：直線距離 × 路網係數 1.3，速度 4.8 km/h（80 米/分鐘）
  function walkMinutes(metres) { return metres * 1.3 / 80; }
  function fmtDist(m) { return m < 1000 ? Math.round(m / 10) * 10 + " 米" : (m / 1000).toFixed(1) + " 公里"; }
  // 絕對時間戳（九巴/城巴 eta）：向下取整，同官方「剩餘分鐘」一致，唔好 round 系統性 +1
  function etaMinutes(iso, now) {
    if (!iso) return null;
    const t = new Date(iso).getTime();
    if (isNaN(t)) return null;
    return Math.floor((t - (now || Date.now())) / 60000);
  }
  // 顯示分鐘：整數分鐘來源（港鐵 ttnt/輕鐵 time/港鐵巴士秒數換算）用抓取時分鐘倒數，
  // 唔好凍結喺抓取一刻（舊版 e.mins 永遠唔變，隔 1-2 分鐘就系統性多 1 分鐘、
  // 「即將抵達」變 2 分鐘）。絕對時間戳就即時重算。
  function displayMins(e, now) {
    if (!e) return null;
    const n = now || Date.now();
    if (e.minsAtFetch !== null && e.minsAtFetch !== undefined && e.fetchedAt)
      return Math.max(0, e.minsAtFetch - Math.floor((n - e.fetchedAt) / 60000));
    return etaMinutes(e.eta, n);
  }
  // 輕鐵 time_en/time_ch：Arriving/Departing/即將抵達 -> 0；"3 mins" -> 3；"-" -> null（已離站/無資料，唔顯示）
  function parseLrtMins(timeEn, timeCh) {
    const en = String(timeEn || ""), ch = String(timeCh || "");
    if (/arriv|depart/i.test(en) || /即將|即将/.test(ch)) return 0;
    const m = /(\d+)/.exec(en) || /(\d+)/.exec(ch);
    return m ? +m[1] : null;
  }
  // 港鐵巴士：官方文字係 floor(秒/60)（700秒=11分鐘），舊版 round 會 +1；
  // arrival 0 秒 = 即將到站/已離開 -> 0，唔好改用 departure；108000 係總站 sentinel，改用 departure
  function mtrBusMins(arrSec, depSec) {
    const sec = parseInt(arrSec, 10), dep = parseInt(depSec, 10);
    if (sec === 0) return 0;
    if (sec > 0 && sec < 7200) return Math.floor(sec / 60);
    if (dep === 0) return 0;
    if (dep > 0 && dep < 7200) return Math.floor(dep / 60);
    return null;
  }
  function normDest(s) { return String(s || "").replace(/[\s()（）\-]/g, "").toUpperCase(); }
  function fmtEta(min, lang) {
    if (min === null || min === undefined) return "—";
    if (min <= 0) return lang === "en" ? "Arriving" : lang === "sc" ? "即将抵达" : "即將抵達";
    return lang === "en" ? min + " min" : min + " 分鐘";
  }
  function clockOf(iso) {
    const d = new Date(iso);
    return isNaN(d) ? "" : String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  }
  // 聯營合併去重：同路線同方向，ETA 相差 <=60 秒視為同一班，保留先到來源並合併營運商標示
  function mergeJointEtas(list) {
    const sorted = [...list].filter(x => x && x.eta).sort((a, b) => new Date(a.eta) - new Date(b.eta));
    const out = [];
    for (const x of sorted) {
      // 聯營綫兩間公司 O/I 定義可以相反（例 101：九巴 O 往堅尼地城、城巴 O 往觀塘），
      // 去重必須以目的地為準，唔可以用 dir，否則反方向班次會被誤合併/同方向唔合併
      const dup = out.find(y => y.route === x.route &&
        ((["kmb", "ctb"].includes(y.mode) && ["kmb", "ctb"].includes(x.mode)) || y.mode === x.mode) &&
        normDest(y.destTc || y.destEn) === normDest(x.destTc || x.destEn) &&
        Math.abs(new Date(y.eta) - new Date(x.eta)) <= 60000);
      if (dup) {
        if (!dup.ops.includes(x.op)) dup.ops.push(x.op);
      } else out.push({ ...x, ops: [x.op] });
    }
    return out;
  }
  // 鄰近跨公司站合併：距離 <=60 米且名稱相近（互為子串或相同）合併成一卡
  function mergeNearbyStops(stops, radius) {
    const RADIUS = radius || 60, used = new Set(), cards = [];
    const norm = s => (s || "").replace(/[\s()（）\-]/g, "").toUpperCase();
    for (const s of stops) {
      if (used.has(s.key)) continue;
      const group = [s]; used.add(s.key);
      for (const t of stops) {
        if (used.has(t.key) || t.mode === s.mode) continue;
        if (haversine(s, t) <= RADIUS) {
          const a = norm(s.tc), b = norm(t.tc);
          if (a === b || a.includes(b) || b.includes(a)) { group.push(t); used.add(t.key); }
        }
      }
      cards.push({ key: group.map(g => g.key).join("+"), stops: group, dist: Math.min(...group.map(g => g.dist)),
                   tc: s.tc, en: s.en, lat: s.lat, lon: s.lon });
    }
    return cards.sort((a, b) => a.dist - b.dist);
  }
  // 幾時出門：etaIso 下班車、walkMin 步行、bufferMin 緩衝
  function leaveNow(etaIso, walkMin, bufferMin, now) {
    const eta = new Date(etaIso).getTime(), n = now || Date.now();
    const leaveAt = eta - (walkMin + bufferMin) * 60000;
    const inMin = Math.floor((leaveAt - n) / 60000);
    return { leaveAt, inMin, missed: inMin < 0, urgent: inMin >= 0 && inMin <= 2 };
  }
  // Dijkstra（graph: Map node -> [{to, w, ...}]），回傳路徑邊陣列
  function dijkstra(graph, start, goal, maxNodes) {
    const dist = new Map([[start, 0]]), prev = new Map(), pq = [[0, start]];
    const push = item => { pq.push(item); let i = pq.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; if (pq[p][0] <= pq[i][0]) break; [pq[p], pq[i]] = [pq[i], pq[p]]; i = p; } };
    const pop = () => { const top = pq[0], last = pq.pop();
      if (pq.length) { pq[0] = last; let i = 0;
        for (;;) { const l = 2 * i + 1, r = l + 1; let m = i;
          if (l < pq.length && pq[l][0] < pq[m][0]) m = l;
          if (r < pq.length && pq[r][0] < pq[m][0]) m = r;
          if (m === i) break; [pq[m], pq[i]] = [pq[i], pq[m]]; i = m; } }
      return top; };
    let visited = 0;
    while (pq.length) {
      const [d, u] = pop();
      if (d > (dist.get(u) ?? Infinity)) continue;
      if (u === goal) break;
      if (++visited > (maxNodes || 60000)) break;
      for (const e of graph.get(u) || []) {
        const nd = d + e.w;
        if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, { from: u, edge: e }); push([nd, e.to]); }
      }
    }
    if (!dist.has(goal)) return null;
    const edges = []; let cur = goal;
    while (cur !== start) { const p = prev.get(cur); if (!p) return null; edges.unshift(p.edge); cur = p.from; }
    return { cost: dist.get(goal), edges };
  }
  function staleLevel(fetchedAt, now) {
    const age = ((now || Date.now()) - fetchedAt) / 1000;
    return age <= 75 ? "fresh" : age <= 180 ? "aging" : "stale";
  }
  // 關注置頂：1 公里內已關注項目排最前（保持原有相對次序），其餘照舊
  function pinWatched(items, isWatched, maxDist) {
    const limit = maxDist === undefined ? 1000 : maxDist;
    const pinned = [], rest = [];
    for (const it of items) (isWatched(it) && (it.dist === undefined || it.dist <= limit) ? pinned : rest).push(it);
    return [...pinned, ...rest];
  }
  const api = { haversine, walkMinutes, fmtDist, etaMinutes, displayMins, parseLrtMins, mtrBusMins, normDest, fmtEta, clockOf, mergeJointEtas, mergeNearbyStops, leaveNow, dijkstra, staleLevel, pinWatched };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TPLib = api;
})(typeof window !== "undefined" ? window : globalThis);

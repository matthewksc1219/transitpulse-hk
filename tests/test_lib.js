const assert = require("assert");
const L = require("../lib.js");
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok", name); };
const tsw = { lat: 22.4467, lon: 114.0033 }, yuenLong = { lat: 22.4458, lon: 114.0345 };
t("haversine TSW-YuenLong ~3.2km", () => { const d = L.haversine(tsw, yuenLong); assert(d > 2900 && d < 3500, d); });
t("walkMinutes", () => assert(Math.abs(L.walkMinutes(800) - 13) < 0.01));
t("fmtDist", () => { assert.strictEqual(L.fmtDist(432), "430 米"); assert.strictEqual(L.fmtDist(1500), "1.5 公里"); });
t("etaMinutes/fmtEta", () => {
  const now = Date.now();
  assert.strictEqual(L.etaMinutes(new Date(now + 5 * 60000).toISOString(), now), 5);
  assert.strictEqual(L.fmtEta(0), "即將抵達"); assert.strictEqual(L.fmtEta(3, "en"), "3 min");
  assert.strictEqual(L.etaMinutes(null), null);
});
t("mergeJointEtas dedupe joint", () => {
  const base = Date.now();
  const out = L.mergeJointEtas([
    { route: "968", dir: "O", op: "KMB", destTc: "銅鑼灣(天后)", eta: new Date(base + 300000).toISOString() },
    { route: "968", dir: "I", op: "CTB", destTc: "銅鑼灣 (天后)", eta: new Date(base + 330000).toISOString() },
    { route: "968", dir: "I", op: "CTB", destTc: "銅鑼灣(天后)", eta: new Date(base + 900000).toISOString() },
    { route: "968", dir: "I", op: "KMB", destTc: "元朗(西)", eta: new Date(base + 310000).toISOString() },
  ]);
  assert.strictEqual(out.length, 3);
  assert.deepStrictEqual(out[0].ops.sort(), ["CTB", "KMB"]);
});
t("mergeNearbyStops cross-operator", () => {
  const cards = L.mergeNearbyStops([
    { key: "kmb:1", mode: "kmb", tc: "天水圍站", en: "Tin Shui Wai Station", lat: 22.4467, lon: 114.0033, dist: 100 },
    { key: "ctb:2", mode: "ctb", tc: "天水圍站", en: "Tin Shui Wai Station", lat: 22.44675, lon: 114.00335, dist: 110 },
    { key: "kmb:3", mode: "kmb", tc: "天慈邨", en: "Tin Tsz", lat: 22.4535, lon: 114.007, dist: 900 },
  ]);
  assert.strictEqual(cards.length, 2); assert.strictEqual(cards[0].stops.length, 2);
});
t("leaveNow missed/urgent", () => {
  const now = Date.now();
  assert(L.leaveNow(new Date(now + 4 * 60000).toISOString(), 6, 2, now).missed);
  assert(L.leaveNow(new Date(now + 9 * 60000).toISOString(), 6, 2, now).urgent);
  assert.strictEqual(L.leaveNow(new Date(now + 20 * 60000).toISOString(), 6, 2, now).inMin, 12);
});
t("dijkstra", () => {
  const g = new Map([["a", [{ to: "b", w: 5 }, { to: "c", w: 1 }]], ["c", [{ to: "b", w: 1 }]], ["b", []]]);
  const r = L.dijkstra(g, "a", "b");
  assert.strictEqual(r.cost, 2); assert.strictEqual(r.edges.length, 2);
  assert.strictEqual(L.dijkstra(g, "b", "a"), null);
});
t("staleLevel", () => {
  const now = Date.now();
  assert.strictEqual(L.staleLevel(now - 30000, now), "fresh");
  assert.strictEqual(L.staleLevel(now - 300000, now), "stale");
});
console.log(`\n${n} tests passed`);

// --- ETA 準確度 fixture（2026-12-30 Kenny 洪水橋輕鐵對照 + 官方原始欄位實測）---
t("LRT parse: Arriving/即將抵達=0, -=null", () => {
  assert.strictEqual(L.parseLrtMins("Arriving", "即將抵達"), 0);
  assert.strictEqual(L.parseLrtMins("Departing", ""), 0);
  assert.strictEqual(L.parseLrtMins("2 mins", "2 分鐘"), 2);
  assert.strictEqual(L.parseLrtMins("-", "-"), null);
});
t("Kenny HSK fixture: display counts down, arriving stays arriving", () => {
  const t0 = Date.parse("2026-12-30T16:42:45+08:00");
  // 官方 16:42:45：614屯門碼頭即將抵達、610屯門碼頭3、615元朗11、615屯門碼頭14
  const mk = m => ({ minsAtFetch: m, fetchedAt: t0, eta: new Date(t0 + m * 60000).toISOString() });
  assert.strictEqual(L.fmtEta(L.displayMins(mk(0), t0)), "即將抵達");
  assert.strictEqual(L.displayMins(mk(3), t0), 3);
  assert.strictEqual(L.displayMins(mk(11), t0), 11);
  assert.strictEqual(L.displayMins(mk(14), t0), 14);
  // 隔 70 秒未刷新：要倒數，唔好凍結 +1（舊 bug：即將抵達顯示 2 分鐘）
  assert.strictEqual(L.displayMins(mk(2), t0 + 130000), 0);
  assert.strictEqual(L.displayMins(mk(11), t0 + 70000), 10);
});
t("MTR bus floor like official text", () => {
  assert.strictEqual(L.mtrBusMins("700", "744"), 11); // 官方文字 11 分鐘，舊 round=12
  assert.strictEqual(L.mtrBusMins("655", "700"), 10);
  assert.strictEqual(L.mtrBusMins("0", "80"), 0); // 即將到站，唔用 departure
  assert.strictEqual(L.mtrBusMins("108000", "233"), 3); // 總站 sentinel 用 departure，floor
});
t("absolute eta floor not round", () => {
  const now = Date.parse("2026-12-30T16:45:20+08:00");
  assert.strictEqual(L.etaMinutes("2026-12-30T16:49:07+08:00", now), 3); // 3m47s，舊 round=4
  assert.strictEqual(L.etaMinutes("2026-12-30T16:45:50+08:00", now), 0);
});
t("joint merge by destination not dir (101 opposite O/I)", () => {
  const base = Date.now();
  const out = L.mergeJointEtas([
    { route: "101", dir: "O", op: "KMB", destTc: "堅尼地城", eta: new Date(base + 300000).toISOString() },
    { route: "101", dir: "I", op: "CTB", destTc: "堅尼地城", eta: new Date(base + 330000).toISOString() },
    { route: "101", dir: "O", op: "CTB", destTc: "觀塘 (裕民坊)", eta: new Date(base + 310000).toISOString() },
  ]);
  assert.strictEqual(out.length, 2);
  assert.deepStrictEqual(out[0].ops.sort(), ["CTB", "KMB"]);
});

t("pinWatched: watched within 1km first, stable order", () => {
  const items = [{ id: "a", dist: 200 }, { id: "w1", dist: 900 }, { id: "b", dist: 300 },
                 { id: "w2", dist: 1500 }, { id: "w3", dist: 500 }];
  const out = L.pinWatched(items, x => x.id.startsWith("w"));
  assert.deepStrictEqual(out.map(x => x.id), ["w1", "w3", "a", "b", "w2"]); // w2 超 1 公里唔置頂
});
t("joint merge does not eat NLB/GMB same-number routes", () => {
  const base = Date.now();
  const out = L.mergeJointEtas([
    { mode: "kmb", route: "11", op: "KMB", destTc: "大澳", eta: new Date(base + 300000).toISOString() },
    { mode: "nlb", route: "11", op: "NLB", destTc: "大澳", eta: new Date(base + 320000).toISOString() },
    { mode: "gmb", route: "11", op: "GMB", destTc: "大澳", eta: new Date(base + 340000).toISOString() },
  ]);
  assert.strictEqual(out.length, 3);
});

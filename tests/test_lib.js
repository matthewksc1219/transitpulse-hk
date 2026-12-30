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
    { route: "968", dir: "O", op: "KMB", eta: new Date(base + 300000).toISOString() },
    { route: "968", dir: "O", op: "CTB", eta: new Date(base + 330000).toISOString() },
    { route: "968", dir: "O", op: "CTB", eta: new Date(base + 900000).toISOString() },
    { route: "968", dir: "I", op: "KMB", eta: new Date(base + 310000).toISOString() },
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

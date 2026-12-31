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

t("searchScore ranking exact>prefix>contains>fuzzy", () => {
  assert(L.searchScore("何福堂書院", ["何福堂書院"]) === 100);
  assert(L.searchScore("何福堂", ["何福堂書院"]) > L.searchScore("福堂", ["何福堂書院"]));
  assert(L.searchScore("福堂", ["中華基督教會何福堂書院"]) >= 60);
  assert(L.searchScore("何福堂書完", ["何福堂書院"]) >= 50); // 錯別字相近
  assert.strictEqual(L.searchScore("qqqqq", ["何福堂書院"]), 0);
});
t("searchScore trad/simp + english initials", () => {
  assert(L.searchScore("天水围", ["天水圍站"]) >= 80); // 簡體打繁體名
  assert(L.searchScore("天水圍", ["天水围站"]) >= 80);
  assert(L.searchScore("tsw", ["Tin Shui Wai Station"]) >= 50);
  assert(L.searchScore("tin shui", ["Tin Shui Wai Station"]) >= 60);
});
t("classifyPlace school/estate/mall/station", () => {
  assert.strictEqual(L.classifyPlace("中華基督教會何福堂書院").type, "school");
  assert.strictEqual(L.classifyPlace("天瑞邨").type, "estate");
  assert.strictEqual(L.classifyPlace("屯門市廣場").type, "mall");
  assert.strictEqual(L.classifyPlace("何福堂中心").type, "centre");
});
t("parseAls 何福堂 fixture: school with district+street, dedupe", () => {
  const mk = (name, street, no, lat, lon, score) => ({ Address: { PremisesAddress: {
    ChiPremisesAddress: { ChiDistrict: { DcDistrict: "屯門區" },
      ChiStreet: { StreetName: street, BuildingNoFrom: no }, BuildingName: name },
    EngPremisesAddress: { BuildingName: "X", EngDistrict: { DcDistrict: "TUEN MUN DISTRICT" },
      EngStreet: { StreetName: "CASTLE PEAK ROAD", BuildingNoFrom: no } },
    GeospatialInformation: { Latitude: String(lat), Longitude: String(lon) } } },
    ValidationInformation: { Score: score } });
  const d = { SuggestedAddress: [
    mk("何福堂中心", "青山公路新墟段", "28", 22.3972, 113.97841, 62),
    mk("中華基督教會何福堂書院", "青山公路新墟段", "28", 22.39581, 113.97808, 55.46),
    mk("中華基督教會何福堂書院", "青山公路新墟段", "28", 22.39581, 113.97808, 55.46),
  ]};
  const out = L.parseAls(d, "tc");
  assert.strictEqual(out.length, 2); // 完全重複去重
  const school = out.find(x => x.type === "school");
  assert(school && school.label.includes("何福堂書院"));
  assert(school.sub.includes("屯門區") && school.sub.includes("青山公路新墟段"));
  assert(Math.abs(school.lat - 22.39581) < 1e-9);
});
t("ambiguousPlace same name far apart", () => {
  const a = { label: "何福堂書院", lat: 22.3958, lon: 113.9781 };
  const b = { label: "何福堂書院", lat: 22.30, lon: 114.17 };
  const c = { label: "何福堂中心", lat: 22.3972, lon: 113.9784 };
  assert(L.ambiguousPlace([a, b], "何福堂書院"));
  assert(!L.ambiguousPlace([a, c], "何福堂書院"));
});
t("mergeNearbyStops same-mode same-name opposite stops merge", () => {
  const cards = L.mergeNearbyStops([
    { key: "mtrbus:a", mode: "mtrbus", tc: "港鐵兆康站 (北)", en: "MTR Siu Hong Station (North)", lat: 22.4134, lon: 113.97902, dist: 264 },
    { key: "mtrbus:b", mode: "mtrbus", tc: "港鐵兆康站 (北)", en: "MTR Siu Hong Station (North)", lat: 22.41357, lon: 113.9791, dist: 284 },
    { key: "mtrbus:c", mode: "mtrbus", tc: "欣田邨", en: "Yan Tin Estate", lat: 22.41435, lon: 113.97701, dist: 340 },
    { key: "mtrbus:d", mode: "mtrbus", tc: "欣田邨", en: "Yan Tin Estate", lat: 22.414291, lon: 113.977143, dist: 349 },
  ]);
  assert.strictEqual(cards.length, 2);
  assert.strictEqual(cards[0].stops.length, 2);
});
t("LRT flip phase: official minute flips ~:15, not fetch+60s (2026-12-31 poll fixture)", () => {
  // 實測：13:38:40 官方 705=8分鐘；13:39:25 官方已 7；13:40:31 官方 6；13:41:38 官方 5
  const t0 = Date.parse("2026-12-31T13:38:40+08:00");
  const e = { minsAtFetch: 8, fetchedAt: t0, flipPhaseMs: L.lrtFlipPhaseMs("2026-12-31 13:38:40") };
  assert.strictEqual(e.flipPhaseMs, 25000);
  assert.strictEqual(L.displayMins(e, Date.parse("2026-12-31T13:39:25+08:00")), 7);
  assert.strictEqual(L.displayMins(e, Date.parse("2026-12-31T13:40:31+08:00")), 6);
  assert.strictEqual(L.displayMins(e, Date.parse("2026-12-31T13:41:38+08:00")), 5);
  // 舊模型（無相位）喺 13:39:25 仍顯示 8，多官方 1 分鐘
  assert.strictEqual(L.displayMins({ minsAtFetch: 8, fetchedAt: t0 },
    Date.parse("2026-12-31T13:39:25+08:00")), 8);
});
t("searchPoiIndex: elderly/youth/hotel/school types + icons", () => {
  const items = [
    ["永生護老院有限公司", "屯門區 · 良田村101號", 22.398, 113.974, "elderly", "ETERNAL LIFE"],
    ["香港小童群益會賽馬會上環青少年綜合服務中心", "中西區", 22.286, 114.15, "youth", "BGCA"],
    ["港島香格里拉大酒店", "金鐘", 22.277, 114.164, "hotel", "Island Shangri-La"],
    ["何福堂書院", "屯門", 22.3958, 113.9781, "school", "Hoh Fuk Tong College"],
  ];
  assert.strictEqual(L.searchPoiIndex(items, "永生護老院")[0].icon, "🧓");
  assert.strictEqual(L.searchPoiIndex(items, "上環青少年")[0].type, "youth");
  assert.strictEqual(L.searchPoiIndex(items, "香格里拉酒店")[0].type, "hotel");
  assert.strictEqual(L.searchPoiIndex(items, "何福堂書院")[0].type, "school");
  assert.strictEqual(L.classifyPlace("永生護老院").type, "elderly");
  assert.strictEqual(L.classifyPlace("某某青少年中心").type, "youth");
  assert.strictEqual(L.classifyPlace("某某大酒店").type, "hotel");
});
t("eta stability drift labels", () => {
  assert.strictEqual(L.etaDriftSec(1000000, 1120000), 120);
  assert.strictEqual(L.etaStabilityLabel(30), "stable");
  assert.strictEqual(L.etaStabilityLabel(90), "slight");
  assert.strictEqual(L.etaStabilityLabel(300), "volatile");
  assert.strictEqual(L.etaStabilityLabel(null), null);
});
t("parseJti journey time indicators xml", () => {
  const xml = `<jtis_journey_list><jtis_journey_time><LOCATION_ID>H1</LOCATION_ID><DESTINATION_ID>CH</DESTINATION_ID><CAPTURE_DATE>2026-12-31T17:36:00</CAPTURE_DATE><JOURNEY_TYPE>1</JOURNEY_TYPE><JOURNEY_DATA>13</JOURNEY_DATA><COLOUR_ID>2</COLOUR_ID><JOURNEY_DESC/></jtis_journey_time><jtis_journey_time><LOCATION_ID>H2</LOCATION_ID><DESTINATION_ID>WH</DESTINATION_ID><CAPTURE_DATE>2026-12-31T17:36:00</CAPTURE_DATE><JOURNEY_TYPE>2</JOURNEY_TYPE><JOURNEY_DATA>0</JOURNEY_DATA><COLOUR_ID>-1</COLOUR_ID></jtis_journey_time></jtis_journey_list>`;
  const rows = L.parseJti(xml);
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].loc, "H1"); assert.strictEqual(rows[0].mins, 13); assert.strictEqual(rows[0].colour, 2);
});
t("airportArriveBy flight minus buffer", () => {
  assert.strictEqual(L.airportArriveBy("23:30", 180), "20:30");
  assert.strictEqual(L.airportArriveBy("01:00", 120), "23:00");
  assert.strictEqual(L.airportArriveBy("", 120), null);
});
t("plan share link encode/decode roundtrip", () => {
  const link = L.encodePlanLink({ label: "天水圍站", lat: 22.4445, lon: 114.0019 },
    { label: "香港國際機場", lat: 22.308, lon: 113.9185 });
  const back = L.decodePlanLink(link);
  assert.strictEqual(back.from.label, "天水圍站");
  assert(Math.abs(back.to.lat - 22.308) < 1e-9);
  assert.strictEqual(L.decodePlanLink("#home"), null);
});
t("nearestPoi emergency hospital/police", () => {
  const items = [["屯門醫院","屯門",22.407,113.976,"hospital","TMH"],
    ["遠醫院","遠",22.30,114.17,"hospital","Far"],
    ["屯門警署","屯門",22.395,113.975,"police","TMPS"]];
  const out = L.nearestPoi(items, { lat: 22.40, lon: 113.975 }, ["hospital"], 1);
  assert.strictEqual(out[0].label, "屯門醫院");
  assert.strictEqual(L.nearestPoi(items, null, ["hospital"]).length, 0);
});

#!/usr/bin/env python3
"""TransitPulse HK 資料索引建置：只用官方開放數據，輸出精簡 JSON。
用法: python3 scripts/build_data.py [--refresh]
快取在 .cache/（不入 git）。資料來源與日期寫入 data/meta.json。
"""
import csv, io, json, os, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".cache"); DATA = os.path.join(ROOT, "data")
os.makedirs(CACHE, exist_ok=True); os.makedirs(DATA, exist_ok=True)
REFRESH = "--refresh" in sys.argv
HKT = timezone(timedelta(hours=8))
meta_sources = []

def fetch(name, url, binary=False, headers=None):
    path = os.path.join(CACHE, name)
    if os.path.exists(path) and not REFRESH:
        return open(path, "rb").read(), None
    req = urllib.request.Request(url, headers={"User-Agent": "TransitPulseHK-build/0.1 (open data index)", **(headers or {})})
    last = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                body = r.read(); lm = r.headers.get("Last-Modified")
            open(path, "wb").write(body)
            return body, lm
        except Exception as e:
            last = e; time.sleep(1.5 * (attempt + 1))
    # 部分官方端點（如嶼巴 stop.php）會斷 urllib 連線，curl 實測通，做後備
    try:
        import subprocess
        body = subprocess.run(["curl", "-sS", "-m", "60", url], capture_output=True, check=True).stdout
        if body:
            open(path, "wb").write(body)
            return body, None
    except Exception:
        pass
    raise RuntimeError(f"{url}: {last}")

def fetch_json(name, url):
    body, lm = fetch(name, url)
    return json.loads(body.decode("utf-8-sig")), lm

def fetch_csv(name, url):
    body, lm = fetch(name, url)
    text = body.decode("utf-8-sig", "replace")
    return list(csv.DictReader(io.StringIO(text))), lm

def note(name, url, lm, extra=""):
    meta_sources.append({"name": name, "url": url, "lastModified": lm, "note": extra})

def dump(name, obj):
    p = os.path.join(DATA, name)
    with open(p, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print(name, os.path.getsize(p))

# ---------- ALS 座標（港鐵/輕鐵站，官方 CSV 無座標） ----------
def als_coord(query):
    url = "https://www.als.gov.hk/lookup?q=" + urllib.parse.quote(query) + "&n=5"
    body, _ = fetch("als_" + re.sub(r"\W", "_", query) + ".json", url,
                     headers={"Accept": "application/json", "Accept-Language": "zh-Hant"})
    d = json.loads(body.decode("utf-8"))
    best = None
    for s in d.get("SuggestedAddress", []):
        pa = s["Address"]["PremisesAddress"]
        geo = pa.get("GeospatialInformation", {})
        try:
            lat, lon = float(geo["Latitude"]), float(geo["Longitude"])
        except Exception:
            continue
        if not (22.1 < lat < 22.6 and 113.8 < lon < 114.5):
            continue
        chi = pa.get("ChiPremisesAddress", {})
        label = chi.get("BuildingName") or (chi.get("ChiStreet", {}).get("StreetName", ""))
        score = float(s.get("ValidationInformation", {}).get("Score", 0))
        cand = (score, lat, lon, label)
        if best is None or cand[0] > best[0]:
            best = cand
    return best

def coords_for(items, suffix):
    """items: [(key, tc_name)] -> {key:[lat,lon,score,label]}"""
    def one(it):
        key, tc = it
        for q in (tc + suffix, tc + "站", tc):
            try:
                b = als_coord(q)
            except Exception as e:
                print("ALS fail", q, e); b = None
            if b and b[0] >= 55:
                return key, [round(b[1], 6), round(b[2], 6), round(b[0]), b[3]]
        return key, None
    out = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for key, v in ex.map(one, items):
            out[key] = v
    return out


# ---------- OSM 站座標（官方 CSV 無座標；ALS 配對實測會配錯站，改用 OSM ref 對照） ----------
def osm_station_coords():
    """回傳 (heavy_by_ref, light_by_ref, by_name_zh)。OSM 資料 ODbL，須標示。"""
    q = """[out:json][timeout:90];
    (node["railway"~"station|halt"](22.15,113.83,22.56,114.45);
     way["railway"~"station|halt"](22.15,113.83,22.56,114.45);
     relation["railway"~"station|halt"](22.15,113.83,22.56,114.45););
    out center tags;"""
    path = os.path.join(CACHE, "osm_stations.json")
    if os.path.exists(path) and not REFRESH:
        d = json.loads(open(path, "rb").read().decode("utf-8"))
    else:
        req = urllib.request.Request("https://overpass-api.de/api/interpreter",
            data=urllib.parse.urlencode({"data": q}).encode(),
            headers={"User-Agent": "TransitPulseHK-build/0.1 (open data index)"})
        with urllib.request.urlopen(req, timeout=120) as r:
            body = r.read()
        open(path, "wb").write(body)
        d = json.loads(body.decode("utf-8"))
    note("OpenStreetMap 車站座標（ODbL，© OpenStreetMap contributors）",
         "https://www.openstreetmap.org/copyright", None,
         "港鐵/輕鐵官方 CSV 無座標；以 OSM ref 對照站碼/站號")
    heavy, light, byname = {}, {}, {}
    for e in d.get("elements", []):
        t = e.get("tags", {})
        lat = e.get("lat") or (e.get("center") or {}).get("lat")
        lon = e.get("lon") or (e.get("center") or {}).get("lon")
        if not lat:
            continue
        ref = (t.get("ref") or "").strip()
        if t.get("station") == "light_rail":
            if ref: light.setdefault(ref, (round(lat, 6), round(lon, 6)))
        elif ref and ref.isalpha():
            heavy.setdefault(ref, (round(lat, 6), round(lon, 6)))
        zh = (t.get("name:zh") or "").strip().replace("荔", "茘").replace("荃湾", "荃灣")
        if zh:
            byname.setdefault((t.get("station") == "light_rail", zh), (round(lat, 6), round(lon, 6)))
        en = (t.get("name:en") or "").strip()
        if en:
            byname.setdefault((t.get("station") == "light_rail", "en:" + en), (round(lat, 6), round(lon, 6)))
    return heavy, light, byname

# ---------- 港鐵重鐵 / 輕鐵 / 港鐵巴士 ----------
LINE_INFO = {  # 綫名與顏色（公開常識標示，非品牌圖示）
    "AEL": ["機場快綫", "Airport Express", "#00888a"], "TCL": ["東涌綫", "Tung Chung Line", "#f7943e"],
    "TML": ["屯馬綫", "Tuen Ma Line", "#923011"], "TKL": ["將軍澳綫", "Tseung Kwan O Line", "#7d499d"],
    "EAL": ["東鐵綫", "East Rail Line", "#53b7e8"], "SIL": ["南港島綫", "South Island Line", "#bac429"],
    "TWL": ["荃灣綫", "Tsuen Wan Line", "#e2231a"], "ISL": ["港島綫", "Island Line", "#007dc5"],
    "KTL": ["觀塘綫", "Kwun Tong Line", "#00a040"], "DRL": ["迪士尼綫", "Disneyland Resort Line", "#eb6ea5"],
}

def build_rail():
    rows, lm = fetch_csv("mtr_lines_stations.csv", "https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv")
    note("港鐵綫及車站 CSV", "https://opendata.mtr.com.hk/data/mtr_lines_and_stations.csv", lm)
    stations, lines = {}, {}
    for r in rows:
        code, line = r["Station Code"].strip(), r["Line Code"].strip()
        if not code or not line:
            continue
        st = stations.setdefault(code, {"id": r["Station ID"].strip(), "tc": r["Chinese Name"].strip(),
                                        "en": r["English Name"].strip(), "lines": []})
        if line not in st["lines"]:
            st["lines"].append(line)
        if r["Direction"].strip() == "UT":
            lines.setdefault(line, []).append((float(r["Sequence"]), code))
    lines = {k: [c for _, c in sorted(v)] for k, v in lines.items()}
    # 馬場站不在綫表（AccessMate 已知缺口）：東鐵綫分支，座標經 ALS，ETA 以 RAC 試
    stations.setdefault("RAC", {"id": "71", "tc": "馬場", "en": "Racecourse", "lines": ["EAL"]})
    heavy, light, byname = osm_station_coords()
    missing = []
    for code, st in stations.items():
        c = heavy.get(code) or byname.get((False, st["tc"])) or byname.get((False, "en:" + st["en"]))
        if c:
            st["lat"], st["lon"] = c
        else:
            missing.append([code, st["tc"]])
    print("MTR stations", len(stations), "OSM coords missing", missing)

    lrows, lm = fetch_csv("lrt_routes_stops.csv", "https://opendata.mtr.com.hk/data/light_rail_routes_and_stops.csv")
    note("輕鐵路綫及車站 CSV", "https://opendata.mtr.com.hk/data/light_rail_routes_and_stops.csv", lm)
    lstops, lroutes = {}, {}
    for r in lrows:
        sid = r["Stop ID"].strip()
        lstops.setdefault(sid, {"code": r["Stop Code"].strip(), "tc": r["Chinese Name"].strip(), "en": r["English Name"].strip()})
        if r["Direction"].strip() == "1":
            lroutes.setdefault(r["Line Code"].strip(), []).append((int(r["Sequence"]), sid))
    lroutes = {k: [s for _, s in sorted(v)] for k, v in lroutes.items()}
    lmissing = []
    for sid, st in lstops.items():
        c = light.get(sid) or byname.get((True, st["tc"].replace("(", " (").replace(")", ")")))
        if c:
            st["lat"], st["lon"] = c
        else:
            lmissing.append([sid, st["tc"]])
    print("LRT stops", len(lstops), "routes", sorted(lroutes), "OSM coords missing", lmissing)

    brows, lm = fetch_csv("mtr_bus_routes.csv", "https://opendata.mtr.com.hk/data/mtr_bus_routes.csv")
    note("港鐵巴士路綫 CSV", "https://opendata.mtr.com.hk/data/mtr_bus_routes.csv", lm)
    srows, lm = fetch_csv("mtr_bus_stops.csv", "https://opendata.mtr.com.hk/data/mtr_bus_stops.csv")
    note("港鐵巴士車站 CSV", "https://opendata.mtr.com.hk/data/mtr_bus_stops.csv", lm)
    frows, lm = fetch_csv("mtr_bus_fares.csv", "https://opendata.mtr.com.hk/data/mtr_bus_fares.csv")
    note("港鐵巴士車費 CSV", "https://opendata.mtr.com.hk/data/mtr_bus_fares.csv", lm)
    bfares = {r["ROUTE_ID"].strip(): r["FARE_OCTO_ADULT"].strip() for r in frows}
    broutes = {}
    for r in brows:
        rid = r["ROUTE_ID"].strip()
        broutes.setdefault(rid, {"tc": r["ROUTE_NAME_CHI"].strip(), "en": r["ROUTE_NAME_ENG"].strip(),
                                 "circ": r["IS_CIRCULAR"].strip() == "1", "fare": bfares.get(rid), "dirs": {}})
    bstops = {}
    for r in srows:
        rid, sid = r["ROUTE_ID"].strip(), r["STATION_ID"].strip()
        bstops[sid] = [r["STATION_NAME_CHI"].strip(), r["STATION_NAME_ENG"].strip(),
                       round(float(r["STATION_LATITUDE"]), 6), round(float(r["STATION_LONGITUDE"]), 6)]
        if rid in broutes:
            broutes[rid]["dirs"].setdefault(r["DIRECTION"].strip(), []).append((int(r["STATION_SEQNO"]), sid))
    for rt in broutes.values():
        rt["dirs"] = {d: [s for _, s in sorted(v)] for d, v in rt["dirs"].items()}
    print("MTR bus routes", len(broutes), "stops", len(bstops))

    # 無障礙設施：只計 Y 數量，檔日期舊要標示
    bf = {}
    try:
        rows, lm = fetch_csv("barrier_free.csv", "https://opendata.mtr.com.hk/data/barrier_free_facilities.csv")
        note("港鐵車站無障礙設施 CSV（日期較舊）", "https://opendata.mtr.com.hk/data/barrier_free_facilities.csv", lm)
        for r in rows:
            if r.get("Value", "").strip() == "Y":
                bf[r["Station_No"].strip()] = bf.get(r["Station_No"].strip(), 0) + 1
    except Exception as e:
        print("barrier free fail", e)

    dump("rail.json", {"lineInfo": LINE_INFO, "lines": lines, "stations": stations,
                       "lrtRoutes": lroutes, "lrtStops": lstops,
                       "busRoutes": broutes, "busStops": bstops, "barrierFree": bf})
    return stations, lstops

def build_fares():
    out = {}
    rows, lm = fetch_csv("mtr_fares.csv", "https://opendata.mtr.com.hk/data/mtr_lines_fares.csv")
    note("港鐵車費 CSV", "https://opendata.mtr.com.hk/data/mtr_lines_fares.csv", lm)
    out["mtr"] = {f'{r["SRC_STATION_ID"].strip()}-{r["DEST_STATION_ID"].strip()}':
                  [r["OCT_ADT_FARE"].strip(), r["SINGLE_ADT_FARE"].strip()] for r in rows}
    rows, lm = fetch_csv("ael_fares.csv", "https://opendata.mtr.com.hk/data/airport_express_fares.csv")
    note("機場快綫車費 CSV", "https://opendata.mtr.com.hk/data/airport_express_fares.csv", lm)
    out["ael"] = {f'{r["ST_FROM_ID"].strip()}-{r["ST_TO_ID"].strip()}':
                  [r["OCT_ADT_FARE"].strip(), r["SINGLE_ADT_FARE"].strip()] for r in rows}
    rows, lm = fetch_csv("lrt_fares.csv", "https://opendata.mtr.com.hk/data/light_rail_fares.csv")
    note("輕鐵車費 CSV", "https://opendata.mtr.com.hk/data/light_rail_fares.csv", lm)
    out["lrt"] = {f'{r["from_station_id"].strip()}-{r["to_station_id"].strip()}':
                  [r["fare_octo_adult"].strip(), r["fare_single_adult"].strip()] for r in rows}
    dump("fares.json", out)

# ---------- 九巴 / 城巴 ----------
def build_kmb():
    routes, _ = fetch_json("kmb_route.json", "https://data.etabus.gov.hk/v1/transport/kmb/route/")
    stops, _ = fetch_json("kmb_stop.json", "https://data.etabus.gov.hk/v1/transport/kmb/stop")
    rs, _ = fetch_json("kmb_route_stop.json", "https://data.etabus.gov.hk/v1/transport/kmb/route-stop")
    note("九巴/龍運路線、車站、站序 API", "https://data.etabus.gov.hk/v1/transport/kmb/", None, "每日更新目錄")
    seq = {}
    for r in rs["data"]:
        seq.setdefault(f'{r["route"]}|{r["bound"]}|{r["service_type"]}', []).append((int(r["seq"]), r["stop"]))
    out_routes = {}
    for r in routes["data"]:
        k = f'{r["route"]}|{r["bound"]}|{r["service_type"]}'
        out_routes[k] = [r["orig_tc"], r["dest_tc"], r["orig_en"], r["dest_en"], r.get("orig_sc", r["orig_tc"]), r.get("dest_sc", r["dest_tc"]),
                         [s for _, s in sorted(seq.get(k, []))]]
    out_stops = {s["stop"]: [s["name_tc"], s["name_en"], s["name_sc"],
                             round(float(s["lat"]), 6), round(float(s["long"]), 6)] for s in stops["data"]}
    print("KMB route-dirs", len(out_routes), "stops", len(out_stops))
    dump("kmb.json", {"routes": out_routes, "stops": out_stops})

def build_ctb():
    routes, _ = fetch_json("ctb_route.json", "https://rt.data.gov.hk/v2/transport/citybus/route/CTB")
    note("城巴路線/站序/車站 API", "https://rt.data.gov.hk/v2/transport/citybus/", None, "每日更新目錄")
    jobs = [(r["route"], d) for r in routes["data"] for d in ("outbound", "inbound")]
    def rs(job):
        route, d = job
        try:
            data, _ = fetch_json(f"ctb_rs_{route}_{d}.json",
                                 f"https://rt.data.gov.hk/v2/transport/citybus/route-stop/CTB/{route}/{d}")
            return route, d, [x["stop"] for x in sorted(data["data"], key=lambda x: x["seq"])]
        except Exception as e:
            print("ctb rs fail", route, d, e); return route, d, []
    route_stops, stop_ids = {}, set()
    with ThreadPoolExecutor(max_workers=10) as ex:
        for route, d, ids in ex.map(rs, jobs):
            if ids:
                route_stops[f"{route}|{'O' if d == 'outbound' else 'I'}"] = ids
                stop_ids.update(ids)
    print("CTB route-dirs", len(route_stops), "unique stops", len(stop_ids))
    def stop(sid):
        try:
            data, _ = fetch_json(f"ctb_stop_{sid}.json", f"https://rt.data.gov.hk/v2/transport/citybus/stop/{sid}")
            s = data["data"]
            return sid, [s["name_tc"], s["name_en"], s.get("name_sc", ""), round(float(s["lat"]), 6), round(float(s["long"]), 6)]
        except Exception as e:
            print("ctb stop fail", sid, e); return sid, None
    out_stops = {}
    with ThreadPoolExecutor(max_workers=10) as ex:
        for sid, v in ex.map(stop, sorted(stop_ids)):
            if v:
                out_stops[sid] = v
    out_routes = {r["route"]: [r["orig_tc"], r["dest_tc"], r["orig_en"], r["dest_en"], r.get("orig_sc", r["orig_tc"]), r.get("dest_sc", r["dest_tc"])]
                  for r in routes["data"]}
    print("CTB routes", len(out_routes), "stops fetched", len(out_stops))
    dump("ctb.json", {"routes": out_routes, "routeStops": route_stops, "stops": out_stops})

# ---------- 運輸署車費/車程 + GTFS 班距首尾班 ----------
def build_td():
    body, lm = fetch("td_route_bus.xml", "https://static.data.gov.hk/td/routes-fares-xml/ROUTE_BUS.xml")
    note("運輸署公共交通路線及收費（巴士 XML）", "https://static.data.gov.hk/td/routes-fares-xml/ROUTE_BUS.xml", lm)
    root = ET.fromstring(body)
    fares = {}
    for r in root.iter("ROUTE"):
        g = lambda t: (r.findtext(t) or "").strip()
        key = f'{g("COMPANY_CODE")}|{g("ROUTE_NAMEE")}'
        fare, jt = g("FULL_FARE"), g("JOURNEY_TIME")
        if key not in fares or (fare and float(fare) > float(fares[key][0] or 0)):
            fares[key] = [fare, jt]
    print("TD bus fares", len(fares))

    routes, lm = fetch_csv("gtfs_routes.txt", "https://static.data.gov.hk/td/pt-headway-en/routes.txt")
    note("運輸署 GTFS 班次資料", "https://static.data.gov.hk/td/pt-headway-en/routes.txt", lm, "每兩星期")
    rmap = {r["route_id"]: (r["agency_id"], r["route_short_name"]) for r in routes}
    trips, _ = fetch_csv("gtfs_trips.txt", "https://static.data.gov.hk/td/pt-headway-en/trips.txt")
    freq, _ = fetch_csv("gtfs_frequencies.txt", "https://static.data.gov.hk/td/pt-headway-en/frequencies.txt")
    head = {}
    for f in freq:
        parts = f["trip_id"].split("-")
        if len(parts) < 2 or parts[0] not in rmap:
            continue
        agency, short = rmap[parts[0]]
        k = f"{agency}|{short}|{parts[1]}"
        h = head.setdefault(k, {"first": "99:99", "last": "00:00", "hw": []})
        h["first"] = min(h["first"], f["start_time"][:5]); h["last"] = max(h["last"], f["end_time"][:5])
        h["hw"].append(int(f["headway_secs"]) // 60)
    for t in trips:  # 無 frequency 的班次以 trip_id 時間補首尾
        parts = t["trip_id"].split("-")
        if len(parts) < 4 or parts[0] not in rmap:
            continue
        agency, short = rmap[parts[0]]
        k = f"{agency}|{short}|{parts[1]}"
        tm = parts[3][:2] + ":" + parts[3][2:4]
        h = head.setdefault(k, {"first": "99:99", "last": "00:00", "hw": []})
        h["first"] = min(h["first"], tm); h["last"] = max(h["last"], tm)
    for h in head.values():
        hw = sorted(h.pop("hw"))
        h["headway"] = hw[len(hw) // 2] if hw else None
    print("GTFS headway keys", len(head))
    dump("td.json", {"busFares": fares, "headway": head})

# ---------- 嶼巴 NLB / 專線小巴 GMB（官方開放 API，2026-12-30 實測） ----------
def build_nlb():
    """嶼巴：rt.data.gov.hk/v2/transport/nlb/ 路線+站序（含座標/車費）；
    即時到站用 batch stop-eta/NLB/{stop_id}（一站全部路線）。"""
    data, _ = fetch_json("nlb_routes.json", "https://rt.data.gov.hk/v2/transport/nlb/route.php?action=list")
    note("嶼巴路線/站序/到站 API", "https://rt.data.gov.hk/v2/transport/nlb/", None, "DATA.GOV.HK 官方")
    def stops_of(r):
        rid = r["routeId"]
        try:
            d, _ = fetch_json(f"nlb_stops_{rid}.json",
                              f"https://rt.data.gov.hk/v2/transport/nlb/stop.php?action=list&routeId={rid}")
            return rid, d.get("stops", [])
        except Exception as e:
            print("nlb stops fail", rid, e); return rid, []
    routes, stops = {}, {}
    with ThreadPoolExecutor(max_workers=3) as ex:  # NLB 伺服器平行太密會斷線（實測）
        stop_lists = dict(ex.map(stops_of, data["routes"]))
    for r in data["routes"]:
        rid = str(r["routeId"])
        # routeName_c 形如「東涌站巴士總站 > 大澳」
        def split_name(s):
            p = [x.strip() for x in (s or "").split(">")]
            return (p[0], p[-1]) if len(p) > 1 else ("", p[0] if p else "")
        o_tc, d_tc = split_name(r.get("routeName_c")); o_sc, d_sc = split_name(r.get("routeName_s"))
        o_en, d_en = split_name(r.get("routeName_e"))
        ids = []
        for s in stop_lists.get(r["routeId"], []):
            sid = str(s["stopId"]); ids.append(sid)
            stops[sid] = [s.get("stopName_c", ""), s.get("stopName_e", ""), s.get("stopName_s", ""),
                          round(float(s["latitude"]), 6), round(float(s["longitude"]), 6)]
        fare = None
        sl = stop_lists.get(r["routeId"], [])
        if sl:
            try: fare = max(float(x.get("fare") or 0) for x in sl) or None
            except Exception: fare = None
        routes[rid] = [r["routeNo"], o_tc, d_tc, o_en, d_en, o_sc, d_sc, ids, fare,
                       1 if r.get("specialRoute") else 0]
    print("NLB routes", len(routes), "stops", len(stops))
    dump("nlb.json", {"routes": routes, "stops": stops})

def build_gmb():
    """專線小巴：運輸署 data.etagmb.gov.hk 路線/站序/站座標；即時到站 /eta/stop/{id}。
    只收支援即時到站嘅路線（官方 route listing 本身就係呢批）。"""
    listing, _ = fetch_json("gmb_route_list.json", "https://data.etagmb.gov.hk/route")
    note("專線小巴路線/站序/座標/到站 API", "https://data.etagmb.gov.hk/", None, "運輸署官方")
    codes = [(region, code) for region, cs in listing["data"]["routes"].items() for code in cs]
    def route_detail(job):
        region, code = job
        try:
            d, _ = fetch_json(f"gmb_route_{region}_{code}.json",
                              f"https://data.etagmb.gov.hk/route/{region}/{urllib.parse.quote(code)}")
            return [(region, r) for r in d.get("data", [])]
        except Exception as e:
            print("gmb route fail", region, code, e); return []
    variations = []
    with ThreadPoolExecutor(max_workers=12) as ex:
        for part in ex.map(route_detail, codes):
            variations.extend(part)
    def route_stops(job):
        rid, seq = job
        try:
            d, _ = fetch_json(f"gmb_rs_{rid}_{seq}.json",
                              f"https://data.etagmb.gov.hk/route-stop/{rid}/{seq}")
            return job, d["data"].get("route_stops", [])
        except Exception as e:
            print("gmb rs fail", job, e); return job, []
    jobs = [(r["route_id"], dr["route_seq"]) for _, r in variations for dr in r.get("directions", [])]
    with ThreadPoolExecutor(max_workers=12) as ex:
        rs_map = dict(ex.map(route_stops, jobs))
    stop_names = {}
    for stops in rs_map.values():
        for s in stops:
            stop_names.setdefault(str(s["stop_id"]), [s.get("name_tc", ""), s.get("name_en", ""), s.get("name_sc", "")])
    def stop_coord(sid):
        try:
            d, _ = fetch_json(f"gmb_stop_{sid}.json", f"https://data.etagmb.gov.hk/stop/{sid}")
            w = d["data"]["coordinates"]["wgs84"]
            return sid, [round(float(w["latitude"]), 6), round(float(w["longitude"]), 6)]
        except Exception as e:
            print("gmb stop fail", sid, e); return sid, None
    with ThreadPoolExecutor(max_workers=16) as ex:
        coords = dict(ex.map(stop_coord, sorted(stop_names)))
    stops = {sid: names + coords[sid] for sid, names in stop_names.items() if coords.get(sid)}
    routes = {}
    for region, r in variations:
        dirs = {}
        for dr in r.get("directions", []):
            ids = [str(s["stop_id"]) for s in sorted(rs_map.get((r["route_id"], dr["route_seq"]), []),
                                                     key=lambda x: x["stop_seq"])]
            ids = [i for i in ids if i in stops]
            hw = dr.get("headways") or []
            first = min((h["start_time"][:5] for h in hw if h.get("start_time")), default=None)
            last = max((h["end_time"][:5] for h in hw if h.get("end_time")), default=None)
            freq = sorted(h["frequency"] for h in hw if h.get("frequency"))
            dirs[str(dr["route_seq"])] = [dr.get("orig_tc", ""), dr.get("dest_tc", ""),
                                           dr.get("orig_en", ""), dr.get("dest_en", ""),
                                           dr.get("orig_sc", ""), dr.get("dest_sc", ""), ids,
                                           first, last, freq[len(freq) // 2] if freq else None]
        if dirs:
            routes[str(r["route_id"])] = [region, r["route_code"],
                                           (r.get("description_tc") or "").strip(), dirs]
    print("GMB route variations", len(routes), "stops", len(stops), "codes", len(codes))
    dump("gmb.json", {"routes": routes, "stops": stops})

BUILDERS = {"rail": build_rail, "fares": build_fares, "kmb": build_kmb,
            "ctb": build_ctb, "td": build_td, "nlb": build_nlb, "gmb": build_gmb}

if __name__ == "__main__":
    t0 = time.time()
    only = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--only=")), None)
    if only:
        for name in only.split(","):
            BUILDERS[name]()
        print("done (only=" + only + ") in", round(time.time() - t0), "s")
        sys.exit(0)
    build_rail(); build_fares(); build_kmb(); build_ctb(); build_td(); build_nlb(); build_gmb()
    dump("meta.json", {"builtAt": datetime.now(HKT).isoformat(timespec="seconds"),
                       "sources": meta_sources,
                       "note": "座標：港鐵/輕鐵站經地政總署 ALS 地址搜尋建置時配對，屬約數；其餘座標來自營運商/運輸署目錄。"})
    print("done in", round(time.time() - t0), "s")

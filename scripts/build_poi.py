#!/usr/bin/env python3
"""POI 索引：OSM(ODbL)分類 + 社署護老院/綜合青少年服務中心 + 醫管局設施。
官方名單無座標者以地政 ALS 地址查詢補座標（建置時，結果入索引）。
輸出 data/poi.json: {meta, types, items:[[label,sub,lat,lon,type,en],...]}
用法: python3 scripts/build_poi.py [--refresh]
"""
import csv, io, json, os, re, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.join(ROOT, ".cache"); DATA = os.path.join(ROOT, "data")
os.makedirs(CACHE, exist_ok=True)
REFRESH = "--refresh" in sys.argv
UA = {"User-Agent": "TransitPulseHK-build/0.1 (open data POI index)"}

def fetch(name, url, headers=None, post=None):
    p = os.path.join(CACHE, name)
    if os.path.exists(p) and not REFRESH:
        return open(p, "rb").read()
    req = urllib.request.Request(url, data=post, headers={**UA, **(headers or {})})
    for i in range(3):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                body = r.read()
            open(p, "wb").write(body); return body
        except Exception as e:
            print("retry", name, e); time.sleep(3 * (i + 1))
    raise RuntimeError(name)

items = []  # [label, sub, lat, lon, type, en, priority]
def add(label, sub, lat, lon, typ, en="", pri=1):
    label = (label or "").strip()
    if not label or lat is None or lon is None: return
    if not (22.1 < lat < 22.6 and 113.8 < lon < 114.5): return
    items.append([label, (sub or "").strip(), round(lat, 6), round(lon, 6), typ, (en or "").strip(), pri])

# ---------- OSM 分類（香港範圍 area 3600913110） ----------
CATS = {
 "youth": '["amenity"~"social_centre|community_centre"]',
 "church": '["amenity"="place_of_worship"]',
 "library": '["amenity"="library"]',
 "sports": '["leisure"~"sports_centre|sports_hall|stadium"]',
 "market": '["amenity"="marketplace"]',
 "clinic": '["amenity"~"clinic|hospital|doctors"]',
 "elderly": '["amenity"~"nursing_home|social_facility"]',
 "school": '["amenity"~"school|kindergarten|college|university"]',
 "mall": '["shop"~"mall|department_store"]',
 "hotel": '["tourism"~"hotel|guest_house|hostel|motel"]',
 "attraction": '["tourism"~"attraction|museum|zoo|theme_park|viewpoint|gallery"]',
 "gov": '["amenity"~"townhall|police|fire_station|post_office|courthouse"]',
 "govoffice": '["office"="government"]',
 "park": '["leisure"~"park|garden"]',
 "food": '["amenity"~"restaurant|fast_food|cafe"]["brand"]',
 "estate": '["place"~"neighbourhood|quarter"]',
}
def refine(cat, t, name):
    a = t.get("amenity", ""); tour = t.get("tourism", "")
    if cat == "youth":
        return "youth" if re.search(r"青年|青少年|兒童及青年|Youth|Children", name, re.I) else "community"
    if cat == "clinic":
        return "hospital" if a == "hospital" or "醫院" in name else "clinic"
    if cat == "school":
        if a == "kindergarten" or "幼稚園" in name or "幼兒園" in name: return "kindergarten"
        if a == "university" or re.search(r"大學|University", name): return "university"
        return "school"
    if cat in ("gov","govoffice"):
        if a == "police" or "警署" in name: return "police"
        if a == "fire_station" or "消防" in name: return "fire"
        return "gov"
    if cat == "elderly":
        return "elderly" if re.search(r"護老|安老|老人|長者|nursing|elderly", name, re.I) else "community"
    return cat

for cat, filt in CATS.items():
    q = f'[out:json][timeout:120];area(3600913110)->.a;(node{filt}(area.a);way{filt}(area.a);relation{filt}(area.a););out center tags;'
    body = fetch(f"osmhk_{cat}.json", "https://overpass-api.de/api/interpreter",
                 post=urllib.parse.urlencode({"data": q}).encode())
    d = json.loads(body.decode("utf-8"))
    n = 0
    for e in d.get("elements", []):
        t = e.get("tags") or {}
        name = t.get("name:zh") or t.get("name:zh-Hant") or t.get("name") or ""
        if not name: continue
        lat = e.get("lat") or (e.get("center") or {}).get("lat")
        lon = e.get("lon") or (e.get("center") or {}).get("lon")
        addr = " ".join(x for x in [t.get("addr:district", ""), t.get("addr:street", ""),
                                    t.get("addr:housenumber", "")] if x)
        add(name, addr, lat, lon, refine(cat, t, name), t.get("name:en", ""), 1); n += 1
    print(cat, n, flush=True)

# ---------- ALS 補座標（建置時） ----------
als_cache_path = os.path.join(CACHE, "als_poi_cache.json")
als_cache = json.load(open(als_cache_path)) if os.path.exists(als_cache_path) else {}
def als_coord(query):
    if query in als_cache: return als_cache[query]
    url = "https://www.als.gov.hk/lookup?q=" + urllib.parse.quote(query) + "&n=5"
    try:
        req = urllib.request.Request(url, headers={**UA, "Accept": "application/json", "Accept-Language": "zh-Hant"})
        d = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8"))
    except Exception:
        return None
    best = None
    for s in d.get("SuggestedAddress", []):
        pa = s["Address"]["PremisesAddress"]; geo = pa.get("GeospatialInformation", {})
        try: lat, lon = float(geo["Latitude"]), float(geo["Longitude"])
        except Exception: continue
        if not (22.1 < lat < 22.6 and 113.8 < lon < 114.5): continue
        score = float(s.get("ValidationInformation", {}).get("Score", 0))
        if best is None or score > best[0]: best = [score, lat, lon]
    als_cache[query] = best
    return best

def geocode_all(rows):
    """rows: [(label, sub, typ, en, queries)] -> add with coords; 回傳成功數"""
    def one(r):
        label, sub, typ, en, queries = r
        for q in queries:
            b = als_coord(q)
            if b and b[0] >= 40: return (r, b)
        return (r, None)
    ok = 0
    with ThreadPoolExecutor(max_workers=6) as ex:
        for r, b in ex.map(one, rows):
            if b:
                add(r[0], r[1], b[1], b[2], r[2], r[3], 2); ok += 1
    json.dump(als_cache, open(als_cache_path, "w"), ensure_ascii=False)
    return ok

# ---------- 社署安老院舍（每日更新 XML） ----------
body = fetch("swd_rche.xml", "https://elderlyinfo.swd.gov.hk/sites/ltc-swd/files/rche_rsp_list.xml")
root = ET.fromstring(body); ns = {"n": "https://elderlyinfo.swd.gov.hk"}
rows = []
for u in root.findall(".//n:serviceUnit", ns):
    name = u.findtext("n:nameTChinese", "", ns); addr = u.findtext("n:addressTChinese", "", ns)
    dist = u.findtext("n:districtTChinese", "", ns); en = u.findtext("n:nameEnglish", "", ns)
    if name: rows.append((name, f"{dist} · {addr}" if dist else addr, "elderly", en, [addr, name]))
print("SWD RCHE", len(rows), "geocoded", geocode_all(rows), flush=True)

# ---------- 社署綜合青少年服務中心 CSV ----------
body = fetch("swd_icysc.csv", "https://www.swd.gov.hk/datagovhk/ycb/list-of-icyscs.csv")
text = None
for enc in ("utf-16", "utf-8-sig", "big5"):
    try: text = body.decode(enc); break
    except Exception: pass
rows = []
if text:
    rd = list(csv.reader(io.StringIO(text), delimiter="\t"))
    for r in rd[1:]:
        if len(r) < 4: continue
        name = (r[1] or r[0]).strip(); dist = r[3].strip() if len(r)>3 else ""; addr = r[5].strip() if len(r)>5 else ""
        if name: rows.append((name, f"{dist} · {addr}", "youth", r[0].strip(), [addr, name]))
print("SWD ICYSC", len(rows), "geocoded", geocode_all(rows), flush=True)

# ---------- 醫管局設施（有座標） ----------
body = fetch("ha_facility.json", "https://www.ha.org.hk/opendata/facility-hosp.json")
ha = json.loads(body.decode("utf-8-sig")); n = 0
for h in ha:
    name = h.get("institution_tc", ""); addr = h.get("address_tc", "")
    typ = "hospital" if "醫院" in name else "clinic"
    add(name, addr, h.get("latitude"), h.get("longitude"), typ, h.get("institution_eng", ""), 2); n += 1
print("HA", n, flush=True)

# ---------- 去重：同名+約150米，官方(pri2)優先 ----------
items.sort(key=lambda x: -x[6])
seen = {}; out = []
for it in items:
    key = re.sub(r"[\s()（）\-·・.,，。/]", "", it[0].lower())
    dup = False
    for prev in seen.get(key, []):
        if abs(prev[2] - it[2]) < 0.003 and abs(prev[3] - it[3]) < 0.003: dup = True; break
    if dup: continue
    seen.setdefault(key, []).append(it); out.append(it[:6])
out.sort(key=lambda x: x[0])
from collections import Counter
print("TOTAL", len(out), Counter(x[4] for x in out))
meta = {"built": time.strftime("%Y-%m-%d %H:%M HKT", time.gmtime(time.time() + 8 * 3600)),
        "sources": ["OpenStreetMap (ODbL) via Overpass", "社會福利署安老院舍名單(每日)",
                    "社會福利署綜合青少年服務中心名單", "醫院管理局設施目錄",
                    "地政總署 ALS 建置時補座標"],
        "count": len(out)}
with open(os.path.join(DATA, "poi.json"), "w", encoding="utf-8") as f:
    json.dump({"meta": meta, "items": out}, f, ensure_ascii=False, separators=(",", ":"))
print("poi.json", os.path.getsize(os.path.join(DATA, "poi.json")))

#!/usr/bin/env python3
"""Playwright 驗收：模擬定位（天水圍站公開座標）、拒絕定位、規劃、截圖。"""
import json, os, sys, time
sys.path.insert(0, os.path.expanduser("~/.local/lib/python3.12/site-packages"))
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765/index.html"
EXE = os.path.expanduser("~/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell")
SHOTS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "screenshots")
os.makedirs(SHOTS, exist_ok=True)
results = {}
def click_sug(page, sel):
    try:
        page.wait_for_selector(sel + " button", timeout=4000)
        page.click(sel + " button")
    except Exception:
        pass

def proxy_route(route):
    """測試環境 Chromium 無法直連外網：經 Python 轉發真實 API（只限測試，唔入產品）。"""
    import urllib.request
    req = route.request
    if "tile.openstreetmap.org" in req.url:
        route.abort(); return
    if "127.0.0.1" in req.url:
        route.continue_(); return
    try:
        data = req.post_data.encode() if req.post_data else None
        r = urllib.request.Request(req.url, data=data, method=req.method,
            headers={"User-Agent": "TransitPulseHK-e2e", "Content-Type": "application/json",
                     "Accept": "application/json", "Accept-Language": "zh-Hant"})
        with urllib.request.urlopen(r, timeout=20) as resp:
            body = resp.read()
            route.fulfill(status=resp.status, body=body,
                headers={"Access-Control-Allow-Origin": "*",
                         "Content-Type": resp.headers.get("Content-Type", "application/json")})
    except Exception as e:
        route.fulfill(status=502, body=str(e), headers={"Access-Control-Allow-Origin": "*"})

with sync_playwright() as pw:
    proxy = None
    if os.environ.get("https_proxy"):
        from urllib.parse import urlparse
        u = urlparse(os.environ["https_proxy"])
        proxy = {"server": f"{u.scheme}://{u.hostname}:{u.port}",
                 "username": u.username, "password": u.password,
                 "bypass": "127.0.0.1,localhost"}
    browser = pw.chromium.launch(executable_path=EXE, args=["--no-sandbox"], proxy=proxy)
    # 手機 + 定位天水圍站附近
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True,
        geolocation={"latitude": 22.4477, "longitude": 114.0043, "accuracy": 25},
        permissions=["geolocation"], locale="zh-HK")
    page = ctx.new_page(); page.route("**/*", proxy_route)
    errors = []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append(str(e)))
    t0 = time.time()
    page.goto(BASE, wait_until="networkidle", timeout=90000)
    page.wait_for_timeout(6000)
    results["cold_start_s"] = round(time.time() - t0, 2)
    results["hero"] = page.inner_text("#hero")[:300]
    results["glance_strip"] = page.inner_text("#nearby-strip")[:400]
    results["glance_list"] = page.inner_text("#glance-list")[:500]
    results["nearby_first"] = page.inner_text("#nearby-list")[:500]
    page.screenshot(path=f"{SHOTS}/01-mobile-home.png")
    page.screenshot(path=f"{SHOTS}/02-mobile-home-full.png", full_page=True)
    # 搜尋 968
    page.fill("#global-search", "968"); page.wait_for_timeout(2500)
    results["search_968"] = page.inner_text("#search-results")[:300]
    page.screenshot(path=f"{SHOTS}/03-mobile-search.png")
    # 規劃：天水圍站 -> 中環站
    page.click("#bottomnav [data-view='plan']")
    page.fill("#plan-from", "天水圍站"); page.wait_for_timeout(800)
    click_sug(page, "#plan-from-sug")
    page.fill("#plan-to", "中環站"); page.wait_for_timeout(800)
    click_sug(page, "#plan-to-sug")
    t0 = time.time(); page.click("#plan-go")
    page.wait_for_selector(".plan-card", timeout=60000)
    results["plan_tsw_central_s"] = round(time.time() - t0, 2)
    results["plan_tsw_central"] = page.inner_text("#plan-results")[:1200]
    page.screenshot(path=f"{SHOTS}/04-mobile-plan.png", full_page=True)
    # 規劃去機場（情境交接）
    page.fill("#plan-to", "機場"); page.wait_for_timeout(800)
    click_sug(page, "#plan-to-sug")
    page.click("#plan-go"); page.wait_for_selector(".plan-card", timeout=60000)
    results["plan_airport"] = page.inner_text("#plan-results")[:800]
    # 港鐵頁 + 巴士頁 + 我的
    page.click("#bottomnav [data-view='mtr']"); page.wait_for_timeout(800)
    page.screenshot(path=f"{SHOTS}/05-mobile-mtr.png")
    page.click("#bottomnav [data-view='bus']"); page.wait_for_timeout(500)
    page.fill("#bus-search", "968"); page.wait_for_timeout(1500)
    page.screenshot(path=f"{SHOTS}/06-mobile-bus.png")
    page.click("#bottomnav [data-view='me']"); page.wait_for_timeout(800)
    page.screenshot(path=f"{SHOTS}/07-mobile-me.png", full_page=True)
    results["console_errors"] = errors[:20]
    ctx.close()
    # 拒絕定位
    ctx2 = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, locale="zh-HK")
    p2 = ctx2.new_page(); p2.goto(BASE, wait_until="networkidle", timeout=90000); p2.wait_for_timeout(4000)
    results["denied_hero"] = p2.inner_text("#hero")[:300]
    p2.screenshot(path=f"{SHOTS}/08-mobile-denied.png")
    ctx2.close()
    # 平板 + 桌面
    for name, vp in [("tablet", {"width": 820, "height": 1180}), ("desktop", {"width": 1280, "height": 800})]:
        c = browser.new_context(viewport=vp,
            geolocation={"latitude": 22.4477, "longitude": 114.0043}, permissions=["geolocation"], locale="zh-HK")
        pg = c.new_page(); pg.route("**/*", proxy_route); pg.goto(BASE, wait_until="networkidle", timeout=90000); pg.wait_for_timeout(5000)
        pg.screenshot(path=f"{SHOTS}/09-{name}-home.png")
        c.close()
    browser.close()
print(json.dumps(results, ensure_ascii=False, indent=1))

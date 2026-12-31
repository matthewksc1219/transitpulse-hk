# 測試報告 TESTING（2026-12-30）

## 五類 ETA 實測（官方 API，CORS 全部 `*`，瀏覽器可直連，唔需後端）

| 類別 | 端點 | 結果 |
|---|---|---|
| 港鐵重鐵 10 綫 | `rt.data.gov.hk/v1/transport/mtr/getSchedule.php` | AEL/HOK、TCL/HOK、TML/TIS、TKL/TKO、EAL/ADM、SIL/OCP、TWL/CEN、ISL/CEN、KTL/KOT、DRL/DIS 全部 HTTP 200、status 1、有真班次（含機場快綫、迪士尼綫） |
| 輕鐵 | `.../mtr/lrt/getSchedule?station_id=430` | 200，天水圍站 3 個月台分組 |
| 港鐵巴士 | `POST .../mtr/bus/getSchedule` K65 | 200，42 個站，含 busLocation |
| 九巴／龍運 | `data.etabus.gov.hk/v1/transport/kmb/stop-eta/{id}` | 200，968 真 ETA＋「原定班次」標示 |
| 城巴 | `rt.data.gov.hk/v1/transport/batch/stop-eta/CTB/001027` | 200，57 項 ETA；batch 目的地只有英文，已用路線目錄補繁中 |

注意：天水圍重鐵站碼係 `TIS` 唔係 `TSW`（TSW 係荃灣）；聯營綫（如 968）城巴目錄冇獨營資料，要兩邊查再合併，已處理。

## 資料索引建置

`python3 scripts/build_data.py`：港鐵 98 站／10 綫、輕鐵 68 站／11 綫、港鐵巴士 27 綫／719 站、九巴 1,604 路線方向／6,763 站、城巴 413 綫／694 方向／2,593 站、運輸署車費 1,087、GTFS 班距 2,568 keys。索引共約 2.7MB。

座標核實：ALS 配對實測會配錯（天水圍站配到 13 公里外、欣澳／迪士尼／大埔墟／茘景／茘枝角無結果），已改用 OpenStreetMap 站座標以 ref 對照，98 重鐵站＋68 輕鐵站全部有座標（天水圍 22.447703, 114.004258 核實正確）。

地圖底圖：地政總署 XYZ 圖磚試路徑全部 404、vector tile 需渲染庫＋條款要求 logo／版權標示；改用 OpenStreetMap 圖磚（200、CORS *）＋正確標示，自寫 slippy map 引擎，唔用 CDN。

AI 供應商 CORS（OPTIONS 預檢，無真 Key）：Agnes 204 `*`、Gemini 200、OpenRouter 204 `*`、Groq 403 無 CORS（標明暫未支援直連）。

叫車／交接官方連結 HEAD 核實 200：閃的、滴滴香港、GoGoX、九巴、城巴、HKeMobility、天星小輪、電車、機管局、高鐵、12306、運輸署。MTR Mobile 深連結、港珠澳穿梭巴士、Uber Taxi 未核實，冇加入。

## 自動化測試

- 單元測試 `node tests/test_lib.js`：9 項全過（距離、步行、ETA 格式化、聯營合併、鄰近合併、幾時出門、Dijkstra、過時分級）。
- Playwright `tests/e2e.py`（Chromium headless，模擬定位天水圍站公開座標 22.4477, 114.0043）：主頁最近站＝天水圍站、鄰近橫排＋大字列表＋趕得切判斷、真 ETA 顯示、搜尋 968、規劃天水圍→中環（約 55–57 分鐘、轉車 1 次、車費明細）、天水圍→機場（約 67 分鐘＋機場交接卡）、拒絕定位狀態、港鐵／巴士／我的分頁、手機 390／平板 820／桌面 1280 截圖（`screenshots/` 9 張）。Console error 0。
- 測試環境 Chromium 無法直連外網，e2e 經 Python 轉發真實官方 API（只限測試 harness，產品本身瀏覽器直連，CORS 已逐端點實測）；因此冷啟動／規劃牆鐘時間（約 35s／22s）係轉發串行化假象，唔代表真機速度。規劃引擎本身計時 0.4–1.9s（畫面顯示）。
- 私隱／密鑰掃描：程式碼無真 Key、無密碼；定位／收藏／Key 只存裝置。

## 首屏密度

手機首屏：頂欄＋搜尋＋車務條＋晨早一覽（可關）＋最近站 hero；鄰近一眼睇晒喺 hero 之下。截圖查無遮擋／溢出（修復：晨早一覽 undefined、primary 掣文字對比、ETA 目的地截斷、即將到站 popup 只在用戶開通知先彈）。

## 未驗（誠實清單）

- 真 iPhone／iPad GPS、加入主畫面、通知真機送達、鎖屏行為、語音辨識真機。
- 商標／域名／社交查冊。
- 馬場站（RAC）ETA 以站碼試，賽馬日以外可能無班次；站 ID 71 未經官方核實。
- 東涌綫往香港／九龍／青衣車費官方 CSV 缺，顯示未提供。
- 無障礙設施資料 2023 年舊檔，唔作即時升降機狀態。
- AI 供應商免費政策／模型名以官方為準，未用真 Key 實測生成質素。
- 未公開部署、未開公開倉庫（等 Kenny 批）。

## 2026-12-30 ETA 偏差全面修復批次
- 根源：整數分鐘來源（輕鐵/港鐵 ttnt/港鐵巴士）顯示凍結唔倒數；絕對時間戳用 round 系統性 +1；港鐵巴士 round 同官方 floor 文字唔一致；聯營綫以 dir 去重（101 等兩公司 O/I 相反會誤合併）。
- 修復：displayMins 倒數、etaMinutes floor、mtrBusMins floor、輕鐵「-」過濾、港鐵用官方 ttnt、valid=N 唔隱藏、逐綫 allSettled、聯營以目的地去重、15 秒就地倒數、主頁 30 秒/港鐵巴士分頁 45 秒刷新、過時變灰標分鐘前。
- 單元測試增至 14 項（洪水橋 16:42:45 對照 fixture、輕鐵 Arriving、港鐵巴士 floor、絕對 eta floor、聯營 101 反方向）。
- 同批：路線行爆版 grid 修復（390px 特大字體長目的地截圖 23）、徽章去重、chips scroll-margin、規劃起點/中途/終點目前位置掣（截圖 24）、出行交接五分類（截圖 25，飛的合併入 Uber、HKTaxi 已停運唔列、五支持牌車隊、GoGoX/Lalamove 貨運）、附近生活摺疊區（停車場空位/EV/AQHI/口岸連結/專線小巴官方 ETA/收藏尾班，截圖 26）、屋企/常用/讀出到站大掣。
- 下一批（數據未核實唔估）：嶼巴/電車/渡輪即時 ETA、口岸即時輪候、行車時間指標、EV 即時充電空位。
- 未驗：真機 GPS/PWA/通知、推送後 Kenny 刷新實測、AI 真 Key。

## 2026-12-30 晚批次驗證
- node --check app.js 過；單元測試 14 項全過。
- Playwright 手機 390×844（公開測試座標天水圍站附近，經 Python 轉發真 API）：fresh 深色同意卡（唔自動定位）、深色五分頁、淺色主頁主角卡（天水圍站 4 米、屯馬綫 2 分鐘、趕得切）、事故橫額全文換行、大掣深色對比正常、pageerror 0。
- 截圖 29–36（29 同意、30 深色主頁、31 淺色主頁、33 港鐵、34 巴士、35 規劃、36 我的；32 英文為較早版本）。
- 未驗：真 iPhone 深色手感／GPS／PWA 更新、通知送達、有天氣警告徽章版面、AI 真 Key、商標查冊、三語全站零殘留（主要字串已修，官方資料原文除外）。

## 2026-12-30 18:42 真機顯示截斷緊急修復
- Kenny iPhone 深色截圖：一眼列表去到 258D 斷、下半版全黑、捲唔到下面。
- Chromium 390×844 重現量度（注入同構 10 行到站）：文件本身可捲（docH 3459、scrollBottom=max），唔係固定高度/overflow hidden；但一眼卡高 1496px（特大字 1907px）、漸層＋大陰影＋transform transition/active scale、sticky 頂欄 backdrop-filter 毛玻璃半透明遮內容——iOS Safari 大合成圖層 raster 超限唔 repaint 嘅典型組合。
- 修法：頂欄實色去毛玻璃、卡片去 transform transition/active scale、一眼卡實色去大陰影、[hidden] 全域守衛、overflow-x clip、body min-height 100dvh、到站行分鐘改右欄＋步行距離獨立全寬行（大/特大字分鐘落下一行）、SW 升 v4。
- 驗證：Playwright 390×844 深色標準/大/特大＋淺色，主頁捲到底（y=max）、五分頁逐頁捲到底截圖（40–43 及 39-after6-*），行高 92→82px（標準），pageerror 0，單元測試 14 項全過。
- 未驗：真 iPhone Safari repaint 係咪完全修好，要 Kenny 刷新真機確認；Chromium 本身重現唔到 iOS 圖層空白。

## 2026-12-30 晚：規劃頁唔work＋速度調節
- 根源：收藏匯出/匯入綁定碼誤植入 `handoffHtml()`，`el is not defined` 例外令每次規劃渲染中斷，畫面停喺借用嘅「車務狀況載入中…」。已移返 `renderMe()`。
- `runPlan` 全面防靜默失敗：進度文字（解析→計算）、30 秒 watchdog、try/catch 講原因＋重試掣、起點/終點空明確提示＋focus、解析唔到列建議掣、ALS 模糊配到唔相干地點唔自動採用、規劃中 disable 掣防重複撳。
- 車務 `loadStatus` 加 8 秒逾時＋inflight 去重；取唔到標最後成功時間＋撳入重試（sheet）。
- 全站載入審計：ETA 載入文字唔再借用車務字句；AI 助手加 try/catch；fetchJSON 預設逾時 12→8 秒；ALS 5 秒；天氣詳情平行；小巴三區平行；「我的」索引未載入唔再無限載入中。
- 速度：SW v5 數據索引/圖示 cache-first 背景更新（唔再每次重下載約 2.7MB）、shell 網絡優先 2.5 秒逾時用快取、fares 入 shell＋閒置預載；規劃唔等天氣、車費最多等 2.5 秒、本地站名命中唔等 ALS、第一程即時 ETA 平行＋4 秒上限；一眼/巴士最近漸進顯示第一批；附近列表首 6 卡先查 ETA 其餘閒置；地圖摺疊唔載圖磚；車務/天氣同索引平行載入。
- 量度（Playwright 390×844 深色，公開座標天水圍站，經 Python 轉發真 API，串行化假象唔代表真機）：規劃 目前定位→洪福邨 修前 >60 秒無結果（例外），修後約 5.0 秒出 4 方案；打字天水圍站→洪福邨 約 6.6 秒；起點空/終點空/解析唔到即時出提示；車務 XML 掛起 25 秒情境顯示「取唔到，撳入重試」唔無限載入；一眼到站修前 39.7 秒、修後 28.7 秒（測試環境數字）。
- 單元測試 14 項全過；截圖 44–46（本機）。

## 2026-12-30 晚：參考 Check車先加強（嶼巴＋小巴入附近＋關注置頂）

- 嶼巴 NLB 官方 API 實測：路線清單 `rt.data.gov.hk/v2/transport/nlb/route.php?action=list`（66 路線方向）、站序 `stop.php?action=list&routeId=`（含座標/車費，332 站）、即時到站 batch `v1/transport/batch/stop-eta/NLB/{stop_id}`（一站全部路線，CORS `*`；noGPS=1 標原定班次，wheelChair 標 ♿，長 rmk 唔顯示只用 routeVariantName）。注意：建置時 urllib 連 NLB stop.php 會斷線，curl 通，`build_data.py` 已加 curl 後備；瀏覽器直連 CORS 已核實，真機未驗。
- 專線小巴 GMB 官方 API 實測：運輸署 `data.etagmb.gov.hk` 路線 573 車號／781 路線變體、站序 1,167 方向、站座標逐站查 4,796 站（索引 `data/gmb.json` 約 1.06MB，`data/nlb.json` 約 45KB）；即時到站 `/eta/stop/{id}` CORS `*`，remarks「未開出」標原定班次。建置可用 `python3 scripts/build_data.py --only=nlb,gmb` 只更新呢兩項（有快取）。
- 七類同一附近畫面：主頁鄰近一眼睇晒／附近列表／地圖圖釘篩選／巴士分頁附近最近＋九宮格／搜尋車號（完全相同車號排最前，搜 11 見嶼巴 11、搜 44 見專線小巴 44 分地區）／路線頁站序＋逐站 ETA＋方向切換。嶼巴入最佳路線規劃圖；專線小巴未入轉乘規劃圖（站太多免拖慢，README 標明）。
- 關注置頂：搜尋車號→路線頁揀站→「關注呢站（1公里內置頂）」（取唔到 ETA 都可關注）；收藏成條路線／車站同樣生效。1 公里內喺一眼睇晒橫排＋最近到站、附近列表、巴士最近自動置頂標「★ 已關注」；超出所選半徑但 1 公里內嘅關注站亦加入置頂。只存裝置。
- 天氣警告＋特別交通消息同屏核對：頂欄右上天氣 pill＋警告徽章、主頁交通消息橫額、晨早一覽同列，已有齊，唔重複加卡（截圖 47 同屏見天氣 19°＋交通事故橫額＋附近到站）。
- 測試：單元測試 16 項全過（新增 pinWatched 1 公里置頂、聯營合併唔誤食嶼巴/小巴同號路線）；Playwright 手機 390×844（公開座標東涌站/天水圍站，官方 API 經本機轉發真數據，pageerror 0）：東涌附近見嶼巴徽章＋主角卡 37H、巴士分頁嶼巴 38/37M 真 ETA、搜尋 11→嶼巴路線頁揀站 ETA＋關注掣、天水圍小巴入附近＋預置關注站置頂第一卡標已關注、搜尋 44 見小巴。截圖 47–50。
- 未驗：真 iPhone/iPad GPS、嶼巴/小巴 ETA 真機直連、SW v6 更新生效（刷新可能兩次）、關注置頂真機手感；電車/渡輪未核實官方即時 ETA，冇接唔估。

## 2026-12-31 九宮格溢出修復
- Kenny 真機淺色截圖：巴士九宮格右欄被切（268X/68X 目的地徽章截斷）。
- 根源：格仔 grid 欄寬用 1fr（minmax(auto,1fr)），grid item min-width:auto，「即將抵達」大字＋「趕唔切」徽章唔換行 min-content 撐闊成欄，body overflow-x:clip 切走右欄；Safari 計 min-content 同 Chromium 有差異。
- 修法：全站 grid 欄寬改 minmax(0,1fr)（tile-grid/bn-grid/weather-grid/bigbtns/tools/bottomnav），格仔 min-width:0，目的地/站名 overflow-wrap:anywhere 正常換行，分鐘＋徽章 flex-wrap 徽章唔夠位落下一行，SW 升 v7。
- 驗證：Playwright 390×844 注入同構最差內容格仔（巴士最近/港鐵附近/常用小格/附近生活/交接/天氣/三掣），深淺色×標準/大/特大 6 組量度右邊界同內部 scrollWidth，修前右欄 right=529.8px（vw 390）重現，修後 6 組零溢出、pageerror 0；截圖 51-grid-* 6 張；單元測試 16 項全過。
- 未驗：真 iPhone Safari 刷新後實測（SW v7，可能刷新兩次）。

## 2026-12-31 地方建議＋輕鐵/港鐵巴士準確度＋格仔靠頂
- 輕鐵 poll 證據（2026-12-31 13:38–13:42 HKT，天水圍430/洪水橋390/屯門碼頭600，每 20 秒 10 次）：官方分鐘約每分鐘 :15 跳變；舊模型（抓取+60 秒）喺 13:39:25 顯示 8、官方 7，多 1 分鐘，10 次 poll 大部分班次重現。修法 system_time 相位倒數，fixture 測試鎖定 13:38:40 抓取 8 分鐘→13:39:25 顯示 7、13:40:31 顯示 6、13:41:38 顯示 5。
- K54/K54A 官方原始：K54A 只回 D010（departure 原定）/D020，往兆康方向冇站回應；舊版借另一方向站 ID 令兩方向同 41 分鐘。修後格仔只顯示 K54 往和田邨 4 分鐘、K54A 往和田邨·原定班次 35 分鐘，兆康站(北)/欣田邨各一格。
- ALS 實測：打「何福堂」回何福堂中心/何福堂小學/何福堂書院（屯門區青山公路新墟段 28）等；CDP 轉發真 API 驗證建議下拉出齊車站＋ALS 地方、揀書院規劃成功約 16 分鐘、pageerror 0。截圖 52–56（本機）。
- 格仔靠頂：截圖 56 驗證 ETA 緊貼站名下、格高按內容、唔再中間空白沉底。
- 單元測試 23 項全過。未驗：真 iPhone ALS 直連/下拉手感、輕鐵相位真機對照、SW v8 更新生效（刷新可能兩次）。

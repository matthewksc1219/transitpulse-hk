# 港行到站 TransitPulse HK

> 工作名，商標／域名／社交帳號未查冊，公開前須查冊。
> Working name; trademark/domain/social handles not yet cleared.

一個 WebApp 睇晒港鐵重鐵、輕鐵、港鐵巴士、九巴／龍運、城巴到站時間，兼最佳路線規劃。冇廣告、免登入、開源（MIT）。定位、收藏、設定、AI Key 只存用戶裝置，唔上傳。

One WebApp for MTR heavy rail, Light Rail, MTR Bus, KMB/LWB and Citybus ETAs plus best-route planning. No ads, no login, open source (MIT). Location, favourites, settings and AI keys stay on the device.

## 功能 Features

- **鄰近一眼睇晒**：頂部鄰近站橫排（五類交通合併、步行米數＋分鐘＋方向、半徑 300米／500米／1公里），揀站大字路線＋下三班＋「趕得切／要跑／趕唔切」判斷；定位移動自動更新，顯示定位誤差。
- **自動定位最近站**：重鐵／輕鐵／港鐵巴士／九巴／城巴按距離排，步行與到站分開顯示，每路線下三班；拒絕定位有手動搜尋後備。
- **五類真 ETA**：港鐵全部 10 綫（機場快綫、迪士尼綫在內）、全部輕鐵（按月台）、全部港鐵巴士、九巴／龍運、城巴；聯營綫合併標營運商；來源＋更新時間＋過時標示。
- **地圖**：定位藍點、五類站圖釘可篩選、撳釘出到站卡（OpenStreetMap 底圖，© OpenStreetMap contributors；地政總署圖磚條款／路徑實測唔合用，見 TESTING.md）。
- **最佳路線**：跨五類交通組合，最快／最少步行／最少轉車／最平／無障礙優先；步行直達同表比較；逐步指引、車費明細、接駁餘裕、尾班斷鏈警告、中途點、預約時間、交通偏好；地圖折線。
- **右上角天氣＋事故改道**：頂欄右上角天文台圖示＋現時氣溫，有警告先出徽章；撳開睇濕度、雨量、本地／九天天氣預報同警告全文。惡劣天氣唔推步行；事故一掣改推替代方案；乘車定步行一句推薦。
- **快狠準**：平行請求、索引本機快取、請求去重逾時、搜尋防抖；「幾時出門」倒數；尾班守護；落車提示（前景 GPS＋手動逐站）；廣東話語音搜尋＋朗讀；分享／深連結；智能常用（只存裝置可關可清）。
- **收藏地點一掣路線**、通勤模式、晨早一覽卡、數據健康燈、深色／省電、回報錯誤（只存裝置）。
- **AI 問路助手（BYOK）**：本機引擎先算真方案，AI 只白話解釋，唔作時間／車費／路線；最多 5 個 Key 槽（Agnes／Gemini／OpenRouter／Groq），Key 只存裝置；無 Key 用本機規則助手。傳俾 AI 只限輸入文字＋方案摘要。
- **出行交接目錄**：步行導航（Google／Apple／高德）、官方 App、叫車後備（閃的／滴滴的士、GoGoX 貨運標明唔係的士）、渡輪／電車／機場／高鐵等官方入口；中立排序、冇佣金、確認先離開、唔自動傳定位。
- **介面**：一般模式大字大掣＋進階模式；繁中／簡中／英文即時切換；字體三級；高對比、鍵盤、螢幕閱讀器、減少動畫；bottom sheet／popup 去重；本機通知（見限制）。
- **PWA**：manifest＋Service Worker 離線殼＋索引快取，可加主畫面。

## 數據來源 Data sources

有接入政府大數據／官方開放數據。分兩類：**即時直連**（用戶裝置直接查官方 API）同**建置時索引**（`scripts/build_data.py` 抓官方檔案轉精簡 JSON 放 `data/`，附 `data/meta.json` 建置日期；更新索引行 `python3 scripts/build_data.py --refresh`）。

| 數據 | 來源 | 更新 | 用途 |
|---|---|---|---|
| 港鐵重鐵 Next Train | DATA.GOV.HK `rt.data.gov.hk` 港鐵即時 API | 即時直連 | 全部 10 綫下班車、延誤欄位 |
| 輕鐵到站 | DATA.GOV.HK `rt.data.gov.hk` 輕鐵即時 API | 即時直連 | 全部輕鐵站、按月台 |
| 港鐵巴士到站 | DATA.GOV.HK `rt.data.gov.hk` 港鐵巴士即時 API（POST） | 即時直連 | 全部港鐵巴士路線到站 |
| 城巴到站 | DATA.GOV.HK `rt.data.gov.hk` 城巴即時 API | 即時直連（約每分鐘） | 城巴下三班、聯營合併 |
| 九巴／龍運到站 | 九巴開放數據 `data.etabus.gov.hk` | 即時直連（約每分鐘） | 九巴／龍運下三班、聯營合併 |
| 特別交通消息 | 運輸署 `resource.data.one.gov.hk` XML | 即時直連 | 事故、封路、公共交通安排、改道提示 |
| 天氣 | 香港天文台開放數據 API `data.weather.gov.hk`（`rhrread`／`flw`／`fnd`／`warnsum`／`warningInfo`） | 即時直連，本機快取約 10 分鐘，畫面標來源更新時間 | 右上角氣溫／圖示／警告徽章、濕度、雨量、本地及九天天氣預報、警告全文 |
| 地址搜尋 | 地政總署地址搜尋服務 ALS `als.gov.hk` | 即時直連，只傳用戶輸入地址文字 | 地址／地點轉座標再搵最近站同規劃 |
| 港鐵綫站、車費、無障礙設施 | 港鐵開放數據 CSV `opendata.mtr.com.hk`（重鐵／機場快綫／輕鐵／港鐵巴士車費、綫站、無障礙設施） | 建置時索引，約每月更新；無障礙檔日期較舊（2023 年）已標示 | 站序、車費明細、無障礙優先排序 |
| 九巴／龍運、城巴目錄 | 九巴 `data.etabus.gov.hk`、城巴 `rt.data.gov.hk` 路線／車站／站序 API | 建置時索引，目錄每日更新 | 搜尋、附近站、路線時間軸、規劃建圖 |
| 公共交通路線及收費 | 運輸署路線收費 XML（DATA.GOV.HK） | 建置時索引，運輸署約每月更新兩次 | 巴士分段車費、站序核對 |
| 班距／首尾班 | 運輸署 GTFS 班次資料（DATA.GOV.HK） | 建置時索引，約每兩星期更新 | 班距、首尾班（時間表推算，已標明唔係即時） |

非政府數據（分清標示）：地圖底圖同港鐵／輕鐵站座標用 OpenStreetMap（ODbL，© OpenStreetMap contributors），因官方 CSV 無站座標、ALS 配對實測會配錯站，改以 OSM `ref` 對照站碼／站號。

未接（下一批）：運輸署行車時間指標（約每 2 分鐘）、行車速度圖（約每 5 分鐘）、TDAS 行車路線預計速度／總行車時間、交通快拍、停車場空位、專線小巴／嶼巴／電車／渡輪到站。

## 誠實限制 Limitations

- 步行時間＝直線距離×路網係數估算；車程／等候以站距、班距或即時 ETA 估算，唔係保證。
- 東涌綫往香港／九龍／青衣等站車費不在港鐵車費 CSV 內，顯示「未提供」，唔估。
- iOS 真背景推送要加入主畫面（iOS 16.4+）＋後端推送伺服器，靜態 GitHub Pages 做唔到；今版只做 App 開住／已安裝 PWA 本機通知，冇原生鎖屏實況活動。
- 車廂載客量、MTR 分、車票等開放數據冇，連官方 App，唔扮有。
- Groq 瀏覽器直連 CORS 實測唔通，標明暫未支援直連；AI 免費政策以各供應商官方為準。
- 已公開：倉庫 https://github.com/matthewksc1219/transitpulse-hk 、網站 https://matthewksc1219.github.io/transitpulse-hk/ ；真 iPhone／iPad GPS、加入主畫面、通知送達未驗（見 TESTING.md）。

## 下一批 Next batch

專線小巴／嶼巴／電車／渡輪 ETA、運輸署行車時間指標／速度圖／TDAS／交通快拍／停車場空位、實時車輛位置（港鐵巴士 busLocation 真顯示、其餘標推算）、轉乘優惠精算、無障礙逐步核查、天氣聯動深化、口岸／機場模式、港鐵出口指南（逐站核實）、泊車轉乘、分享即時行程（需後端批准）、手錶／桌面小工具、大型活動散場模式、班次穩定性評分、離線地圖包、多人集合點、緊急模式。唔做：廣告／積分／遊戲、未授權載客量估算。

## 開發 Development

Vanilla JS、無 build step，GitHub Pages 直接部署。本地：`python3 -m http.server` 後開 `index.html`。
測試：`node tests/test_lib.js`；`python3 tests/e2e.py`（需 Playwright＋Chromium，見 TESTING.md）。

## 授權 License

MIT（見 LICENSE）。地圖與站座標 © OpenStreetMap contributors（ODbL）。官方數據版權屬各數據提供者。

## 訂閱通知與真背景推送方案（下一批）

今版本機層：訂閱路線／車站／地區只存裝置，前景／已安裝 PWA 監察運輸署特別交通消息、港鐵延誤欄位、天文台警告，分類開關、靜音時段、每日上限、去重。

真背景推送（似 MTR Mobile 鎖屏彈「九龍塘站進出安排」）下一批方案，未部署：
- 後端定時巡官方消息（運輸署 XML、港鐵 API、天文台）＋ Web Push（VAPID）。
- iOS 要加入主畫面（16.4+）先收到；Android Chrome 支援較完整。
- 訂閱只存主題（路線／車站／地區），唔存定位；退訂即刪。
- 免費後端選項：Cloudflare Worker＋Cron＋KV（免費額度內），成本近零；屬平台例外決定，等 Kenny 批准先部署。
- 車站進出安排等官方開放數據冇嘅細節唔作，推送只引用官方消息原文要點＋連官方後備。

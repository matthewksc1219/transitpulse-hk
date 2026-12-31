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
      // flipPhaseMs：官方整數分鐘唔係喺抓取後 60 秒先跳，係跟官方系統時鐘相位跳
      // （輕鐵實測約每分鐘 :15 跳；抓取喺 :40，約 35 秒後官方已減 1，
      // 舊模型等足 60 秒，成日多官方 1 分鐘）。相位由 system_time 計。
      return Math.max(0, e.minsAtFetch - Math.floor((n - e.fetchedAt + (e.flipPhaseMs || 0)) / 60000));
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
        if (used.has(t.key)) continue;
        const a = norm(s.tc), b = norm(t.tc);
        // 跨公司鄰近合併（<=60米名稱相近）；同公司同名站（對面線/唔同方向站牌，
        // 例港鐵巴士兆康站(北)相距20米）<=80米合併成一卡，唔好重複兩格
        const mergeable = t.mode === s.mode
          ? (a === b && haversine(s, t) <= 80)
          : (haversine(s, t) <= RADIUS && (a === b || a.includes(b) || b.includes(a)));
        if (mergeable) { group.push(t); used.add(t.key); }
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
  /* ---------- 地方名搜尋：繁簡歸一、模糊評分、ALS 解析 ---------- */
  // 常用香港地名繁->簡對照（只為搜尋歸一，唔改顯示文字）
  const T2S = { "灣":"湾","圍":"围","邨":"邨","苑":"苑","場":"场","廣":"广","鐵":"铁","輕":"轻","線":"线","專":"专","嶼":"屿","龍":"龙","運":"运","國":"国","際":"际","機":"机","場":"场","橋":"桥","門":"门","頭":"头","碼":"码","豐":"丰","樂":"乐","華":"华","興":"兴","榮":"荣","麗":"丽","寶":"宝","寧":"宁","順":"顺","達":"达","遠":"远","邊":"边","區":"区","鄉":"乡","鎮":"镇","島":"岛","灣":"湾","灘":"滩","磡":"磡","嶺":"岭","崗":"岗","徑":"径","裡":"里","裏":"里","學":"学","書":"书","院":"院","醫":"医","療":"疗","護":"护","養":"养","長":"长","者":"者","兒":"儿","園":"园","廈":"厦","樓":"楼","閣":"阁","軒":"轩","匯":"汇","環":"环","滙":"汇","恆":"恒","領":"领","都":"都","薈":"荟","匯":"汇","時":"时","代":"代","廣":"广","場":"场","購":"购","物":"物","貿":"贸","業":"业","商":"商","務":"务","辦":"办","公":"公","寫":"写","字":"字","廠":"厂","倉":"仓","庫":"库","貨":"货","櫃":"柜","埠":"埠","灣":"湾","澳":"澳","洲":"洲","環":"环","島":"岛","嶼":"屿","礁":"礁","峽":"峡","灣":"湾","澗":"涧","涌":"涌","滘":"滘","塱":"塱","氹":"氹","氹":"氹","觀":"观","塘":"塘","將":"将","軍":"军","澳":"澳","坑":"坑","口":"口","寶":"宝","琳":"琳","康":"康","城":"城","調":"调","景":"景","嶺":"岭","油":"油","塘":"塘","藍":"蓝","田":"田","秀":"秀","茂":"茂","坪":"坪","石":"石","硤":"硖","尾":"尾","彩":"彩","虹":"虹","鑽":"钻","鳳":"凤","凰":"凰","慈":"慈","雲":"云","山":"山","樂":"乐","富":"富","橫":"横","頭":"头","磡":"磡","土":"土","瓜":"瓜","灣":"湾","九":"九","龍":"龙","灣":"湾","牛":"牛","頭":"头","角":"角","佐":"佐","敦":"敦","尖":"尖","沙":"沙","咀":"咀","柯":"柯","士":"士","甸":"甸","旺":"旺","角":"角","太":"太","子":"子","深":"深","水":"水","埗":"埗","長":"长","沙":"沙","灣":"湾","荔":"荔","枝":"枝","角":"角","美":"美","孚":"孚","葵":"葵","芳":"芳","興":"兴","荃":"荃","灣":"湾","大":"大","窩":"窝","口":"口","梨":"梨","木":"木","樹":"树","深":"深","井":"井","青":"青","衣":"衣","欣":"欣","花":"花","園":"园","東":"东","涌":"涌","機":"机","場":"场","博":"博","覽":"览","館":"馆","迪":"迪","士":"士","尼":"尼","欣":"欣","澳":"澳","東":"东","涌":"涌","東":"东","鐵":"铁","綫":"线","東":"东","鐵":"铁","綫":"线","馬":"马","鞍":"鞍","山":"山","烏":"乌","溪":"溪","沙":"沙","大":"大","圍":"围","車":"车","公":"公","廟":"庙","沙":"沙","田":"田","火":"火","炭":"炭","大":"大","學":"学","大":"大","埔":"埔","墟":"墟","太":"太","和":"和","粉":"粉","嶺":"岭","上":"上","水":"水","羅":"罗","湖":"湖","落":"落","馬":"马","洲":"洲","屯":"屯","門":"门","天":"天","水":"水","圍":"围","朗":"朗","屏":"屏","洪":"洪","水":"水","橋":"桥","兆":"兆","康":"康","屯":"屯","門":"门","市":"市","中":"中","心":"心","建":"建","生":"生","三":"三","聖":"圣","大":"大","棠":"棠","業":"业","屯":"屯","友":"友","愛":"爱","安":"安","定":"定","良":"良","景":"景","田":"田","景":"景","新":"新","圍":"围","鍾":"钟","屋":"屋","村":"村","何":"何","福":"福","堂":"堂","書":"书","院":"院","青":"青","山":"山","公":"公","路":"路","新":"新","墟":"墟","段":"段","龍":"龙","門":"门","路":"路","區":"区","新":"新","界":"界","九":"九","龍":"龙","港":"港","島":"岛","中":"中","環":"环","金":"金","鐘":"钟","灣":"湾","仔":"仔","銅":"铜","鑼":"锣","灣":"湾","天":"天","后":"后","炮":"炮","台":"台","北":"北","角":"角","鰂":"鲗","魚":"鱼","涌":"涌","太":"太","古":"古","西":"西","灣":"湾","河":"河","筲":"筲","箕":"箕","灣":"湾","杏":"杏","花":"花","邨":"邨","柴":"柴","灣":"湾","小":"小","西":"西","灣":"湾","堅":"坚","尼":"尼","地":"地","城":"城","香":"香","港":"港","大":"大","學":"学","西":"西","營":"营","盤":"盘","上":"上","環":"环","中":"中","環":"环","金":"金","鐘":"钟","灣":"湾","仔":"仔","會":"会","展":"展","灣":"湾","仔":"仔","銅":"铜","鑼":"锣","灣":"湾","天":"天","后":"后","炮":"炮","台":"台","北":"北","角":"角","鰂":"鲗","魚":"鱼","涌":"涌","太":"太","古":"古","西":"西","灣":"湾","河":"河","筲":"筲","箕":"箕","灣":"湾","杏":"杏","花":"花","邨":"邨","柴":"柴","灣":"湾","黃":"黄","竹":"竹","坑":"坑","海":"海","洋":"洋","公":"公","園":"园","利":"利","東":"东","鴨":"鸭","脷":"脷","洲":"洲","南":"南","港":"港","島":"岛","綫":"线","綫":"线","綫":"线","站":"站","碼":"码","頭":"头","總":"总","站":"站","巴":"巴","士":"士","小":"小","巴":"巴","專":"专","線":"线","嶼":"屿","輕":"轻","鐵":"铁","港":"港","鐵":"铁","九":"九","巴":"巴","城":"城","巴":"巴","龍":"龙","運":"运","學":"学","校":"校","書":"书","院":"院","小":"小","學":"学","中":"中","學":"学","幼":"幼","稚":"稚","園":"园","大":"大","學":"学","學":"学","院":"院","商":"商","場":"场","廣":"广","場":"场","邨":"邨","苑":"苑","花":"花","園":"园","大":"大","廈":"厦","中":"中","心":"心","醫":"医","院":"院","診":"诊","所":"所","街":"街","道":"道","路":"路","里":"里","巷":"巷","圍":"围","村":"村","鄉":"乡","屋":"屋","邨":"邨","苑":"苑","閣":"阁","樓":"楼","軒":"轩","居":"居","庭":"庭","臺":"台","台":"台","峯":"峰","峰":"峰","嶺":"岭","崗":"岗","山":"山","莊":"庄","堡":"堡","城":"城","都":"都","匯":"汇","環":"环","薈":"荟","領":"领","展":"展","貿":"贸","業":"业","工":"工","業":"业","廠":"厂","倉":"仓","庫":"库","貨":"货","櫃":"柜","碼":"码","頭":"头","機":"机","場":"场","口":"口","岸":"岸","關":"关","閘":"闸","橋":"桥","隧":"隧","道":"道","天":"天","橋":"桥","交":"交","匯":"汇","處":"处","公":"公","園":"园","遊":"游","樂":"乐","場":"场","運":"运","動":"动","場":"场","體":"体","育":"育","館":"馆","圖":"图","書":"书","館":"馆","博":"博","物":"物","館":"馆","文":"文","化":"化","中":"中","心":"心","會":"会","堂":"堂","教":"教","堂":"堂","寺":"寺","廟":"庙","觀":"观","庵":"庵","祠":"祠","墳":"坟","場":"场","殯":"殡","儀":"仪","館":"馆","火":"火","葬":"葬","場":"场","警":"警","署":"署","消":"消","防":"防","局":"局","郵":"邮","政":"政","局":"局","銀":"银","行":"行","市":"市","場":"场","街":"街","市":"市","超":"超","市":"市","百":"百","貨":"货","公":"公","司":"司","酒":"酒","店":"店","賓":"宾","館":"馆","餐":"餐","廳":"厅","茶":"茶","餐":"餐","廳":"厅","戲":"戏","院":"院","電":"电","影":"影","院":"院","劇":"剧","院":"院","會":"会","所":"所","俱":"俱","樂":"乐","部":"部","健":"健","身":"身","室":"室","泳":"泳","池":"池","球":"球","場":"场","網":"网","球":"球","場":"场","足":"足","球":"球","場":"场","籃":"篮","球":"球","場":"场","羽":"羽","毛":"毛","球":"球","場":"场","乒":"乒","乓":"乓","球":"球","場":"场","壁":"壁","球":"球","場":"场","高":"高","爾":"尔","夫":"夫","球":"球","場":"场","賽":"赛","馬":"马","會":"会","馬":"马","場":"场","跑":"跑","馬":"马","地":"地","沙":"沙","灘":"滩","海":"海","濱":"滨","長":"长","廊":"廊","碼":"码","頭":"头","渡":"渡","輪":"轮","碼":"码","頭":"头","停":"停","車":"车","場":"场","充":"充","電":"电","站":"站","油":"油","站":"站","氣":"气","站":"站","電":"电","車":"车","站":"站","港":"港","鐵":"铁","站":"站","輕":"轻","鐵":"铁","站":"站","巴":"巴","士":"士","總":"总","站":"站","小":"小","巴":"巴","站":"站","的":"的","士":"士","站":"站","專":"专","線":"线","小":"小","巴":"巴" };
  function normSearch(s) {
    return String(s || "").toLowerCase().replace(/[\s()（）\-·・.,，。/\\'’]/g, "")
      .split("").map(ch => T2S[ch] || ch).join("");
  }
  function levenshtein(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i-1][j] + 1, dp[i][j-1] + 1, dp[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
    return dp[a.length][b.length];
  }
  // 搜尋評分：完全相同 > 開頭 > 包含 > 英文縮寫 > 錯別字相近（編輯距離1）> 部分字重疊
  function searchScore(query, fields) {
    const q = normSearch(query); if (!q) return 0;
    let best = 0;
    for (const f of fields || []) {
      if (!f) continue;
      const s = normSearch(f); if (!s) continue;
      if (s === q) best = Math.max(best, 100);
      else if (s.startsWith(q)) best = Math.max(best, 85 - Math.min(10, s.length - q.length));
      else if (s.includes(q)) best = Math.max(best, 68 - Math.min(8, s.indexOf(q)));
      else {
        // 英文名縮寫：tinshuiwai -> tsw
        const words = String(f).toLowerCase().split(/[^a-z]+/).filter(Boolean);
        if (words.length > 1 && /^[a-z]+$/.test(q)) {
          const initials = words.map(w => w[0]).join("");
          if (initials === q) best = Math.max(best, 70);
          else if (initials.startsWith(q)) best = Math.max(best, 55);
        }
        // 錯別字：同長度±1、編輯距離 1（例 何福堂書院打成何福堂書完）
        if (q.length >= 3 && Math.abs(s.length - q.length) <= 1 && levenshtein(q, s) === 1)
          best = Math.max(best, 58);
        else if (q.length >= 3) {
          // 子串錯一字：q 同 s 某段距離1
          for (let i = 0; i + q.length <= s.length && best < 50; i++)
            if (levenshtein(q, s.slice(i, i + q.length)) === 1) { best = Math.max(best, 50); break; }
          // 部分字重疊（最少一半字相同且順序一致）
          if (best < 40) {
            let hit = 0, pos = 0;
            for (const ch of q) { const idx = s.indexOf(ch, pos); if (idx >= 0) { hit++; pos = idx + 1; } }
            if (hit >= Math.ceil(q.length * 0.75) && hit >= 2) best = Math.max(best, 35 + hit);
          }
        }
      }
    }
    return best;
  }

  const POI_TYPES = {
    elderly:{icon:"🧓",tc:"護老院",sc:"护老院",en:"Elderly home"},
    youth:{icon:"🧑‍🤝‍🧑",tc:"青少年中心",sc:"青少年中心",en:"Youth centre"},
    community:{icon:"🏘️",tc:"社區中心",sc:"社区中心",en:"Community centre"},
    hotel:{icon:"🏨",tc:"酒店／賓館",sc:"酒店／宾馆",en:"Hotel"},
    school:{icon:"🎓",tc:"學校",sc:"学校",en:"School"},
    kindergarten:{icon:"🧸",tc:"幼稚園",sc:"幼稚园",en:"Kindergarten"},
    university:{icon:"🏛️",tc:"大學",sc:"大学",en:"University"},
    hospital:{icon:"🏥",tc:"醫院",sc:"医院",en:"Hospital"},
    clinic:{icon:"🩺",tc:"診所",sc:"诊所",en:"Clinic"},
    church:{icon:"⛪",tc:"教會／宗教場所",sc:"教会／宗教场所",en:"Place of worship"},
    library:{icon:"📚",tc:"圖書館",sc:"图书馆",en:"Library"},
    sports:{icon:"🏟️",tc:"體育館",sc:"体育馆",en:"Sports centre"},
    market:{icon:"🧺",tc:"街市",sc:"街市",en:"Market"},
    mall:{icon:"🛍️",tc:"商場",sc:"商场",en:"Mall"},
    estate:{icon:"🏠",tc:"屋苑",sc:"屋苑",en:"Estate"},
    gov:{icon:"🏛️",tc:"政府部門",sc:"政府部门",en:"Government"},
    police:{icon:"🚓",tc:"警署",sc:"警署",en:"Police station"},
    fire:{icon:"🚒",tc:"消防局",sc:"消防局",en:"Fire station"},
    park:{icon:"🌳",tc:"公園",sc:"公园",en:"Park"},
    attraction:{icon:"🎡",tc:"景點",sc:"景点",en:"Attraction"},
    food:{icon:"🍽️",tc:"餐廳",sc:"餐厅",en:"Restaurant"},
    station:{icon:"🚇",tc:"車站",sc:"车站",en:"Station"},
    centre:{icon:"🏢",tc:"中心",sc:"中心",en:"Centre"},
    address:{icon:"📍",tc:"地址",sc:"地址",en:"Address"},
  };
  // POI 索引搜尋：items=[[label,sub,lat,lon,type,en],...]，預篩共同字加速
  function searchPoiIndex(items, query, limit) {
    const q = normSearch(query); if (!q || !items) return [];
    const out = [];
    for (const it of items) {
      if (!it._n) it._n = normSearch(it[0]) + "|" + normSearch(it[5] || "");
      if (!it._n.includes(q) && ![...q].some(ch => it._n.includes(ch))) continue;
      const score = searchScore(query, [it[0], it[5]]);
      if (score < 40) continue;
      const meta = POI_TYPES[it[4]] || POI_TYPES.address;
      out.push({ label: it[0], sub: it[1], lat: it[2], lon: it[3], type: it[4],
        icon: meta.icon, typeLabel: meta, score: score + 4, source: "poi" });
    }
    return out.sort((a, b) => b.score - a.score).slice(0, limit || 8);
  }
  function classifyPlace(label) {
    const s = String(label || "");
    if (/護老院|安老院|老人院|長者之家/i.test(s)) return { type:"elderly", ...POI_TYPES.elderly };
    if (/青少年中心|青年中心|兒童及青年中心/i.test(s)) return { type:"youth", ...POI_TYPES.youth };
    if (/社區中心|社區會堂/i.test(s)) return { type:"community", ...POI_TYPES.community };
    if (/酒店|賓館|HOTEL|HOSTEL/i.test(s)) return { type:"hotel", ...POI_TYPES.hotel };
    if (/圖書館|LIBRARY/i.test(s)) return { type:"library", ...POI_TYPES.library };
    if (/體育館|運動場|SPORTS/i.test(s)) return { type:"sports", ...POI_TYPES.sports };
    if (/街市|MARKET/i.test(s)) return { type:"market", ...POI_TYPES.market };
    if (/警署|POLICE/i.test(s)) return { type:"police", ...POI_TYPES.police };
    if (/消防局|FIRE STATION/i.test(s)) return { type:"fire", ...POI_TYPES.fire };
    if (/學校|書院|小學|中學|幼稚園|大學|學院|SCHOOL|COLLEGE|UNIVERSITY|KINDERGARTEN/i.test(s))
      return { type: "school", icon: "🎓", tc: "學校", sc: "学校", en: "School" };
    if (/教會|禮拜堂|CHURCH/i.test(s)) return { type:"church", ...POI_TYPES.church };
    if (/醫院|診所|醫療|HOSPITAL|CLINIC/i.test(s))
      return { type: "hospital", icon: "🏥", tc: "醫院", sc: "医院", en: "Hospital" };
    if (/商場|廣場|MALL|PLAZA|百貨/i.test(s))
      return { type: "mall", icon: "🛍️", tc: "商場", sc: "商场", en: "Mall" };
    if (/車站|港鐵站|輕鐵站|巴士總站|STATION|TERMINUS/i.test(s))
      return { type: "station", icon: "🚇", tc: "車站", sc: "车站", en: "Station" };
    if (/邨|苑|花園|大廈|閣|樓|軒|居|庭|ESTATE|COURT|GARDEN|MANSION|TOWER|HOUSE/i.test(s))
      return { type: "estate", icon: "🏠", tc: "屋苑／大廈", sc: "屋苑／大厦", en: "Estate" };
    if (/中心|CENTRE|CENTER/i.test(s))
      return { type: "centre", icon: "🏢", tc: "中心", sc: "中心", en: "Centre" };
    if (/公園|PARK/i.test(s))
      return { type: "park", icon: "🌳", tc: "公園", sc: "公园", en: "Park" };
    return { type: "address", icon: "📍", tc: "地址", sc: "地址", en: "Address" };
  }
  // ALS 回應解析：名稱＋地區/街道地址＋類型＋座標；同名唔同區保留分清，完全重複去重
  function parseAls(d, lang) {
    const out = [], seen = new Set();
    for (const s of (d && d.SuggestedAddress) || []) {
      const pa = s.Address && s.Address.PremisesAddress; if (!pa) continue;
      const chi = pa.ChiPremisesAddress || {}, eng = pa.EngPremisesAddress || {};
      const geo = pa.GeospatialInformation || {};
      const lat = parseFloat(geo.Latitude), lon = parseFloat(geo.Longitude);
      if (!isFinite(lat) || !isFinite(lon)) continue;
      const chiStreet = [chi.ChiStreet && chi.ChiStreet.StreetName,
        chi.ChiStreet && chi.ChiStreet.BuildingNoFrom].filter(Boolean).join(" ");
      const engStreet = [eng.EngStreet && eng.EngStreet.BuildingNoFrom,
        eng.EngStreet && eng.EngStreet.StreetName].filter(Boolean).join(" ");
      const label = lang === "en"
        ? (eng.BuildingName || engStreet || chi.BuildingName || chiStreet)
        : (chi.BuildingName || chiStreet || eng.BuildingName || engStreet);
      if (!label) continue;
      const district = lang === "en"
        ? ((eng.EngDistrict && eng.EngDistrict.DcDistrict) || "")
        : ((chi.ChiDistrict && chi.ChiDistrict.DcDistrict) || "");
      const street = lang === "en" ? engStreet : chiStreet;
      const sub = [district, street && street !== label ? street : ""].filter(Boolean).join(" · ");
      const key = normSearch(label) + "|" + district + "|" + lat.toFixed(4) + "|" + lon.toFixed(4);
      if (seen.has(key)) continue; seen.add(key);
      const cls = classifyPlace((chi.BuildingName || "") + " " + (eng.BuildingName || ""));
      out.push({ label, sub, district, lat, lon, source: "als",
        type: cls.type, icon: cls.icon, typeLabel: cls,
        alsScore: parseFloat(s.ValidationInformation && s.ValidationInformation.Score) || 0,
        names: [chi.BuildingName, eng.BuildingName, chiStreet, engStreet].filter(Boolean) });
    }
    return out;
  }
  // 同名唔同地點（相距 >500 米）唔靜默揀：回傳 true 表示要用戶揀
  function ambiguousPlace(list, query) {
    if (!list || list.length < 2) return false;
    const q = normSearch(query);
    const exact = list.filter(x => normSearch(x.label) === q);
    const pool = exact.length >= 2 ? exact : list.slice(0, 2);
    if (pool.length < 2) return false;
    return normSearch(pool[0].label) === normSearch(pool[1].label) &&
      haversine(pool[0], pool[1]) > 500;
  }
  // 輕鐵官方分鐘跳變相位：system_time 秒數 -> 距下次跳變嘅相位毫秒
  function lrtFlipPhaseMs(systemTime) {
    const m = /(\d{2}):(\d{2}):(\d{2})/.exec(String(systemTime || ""));
    if (!m) return 0;
    const sec = +m[3];
    return ((sec - 15 + 60) % 60) * 1000;
  }

  // ETA 穩定性：同一班車預計到站時刻前後漂移（秒）。>120 秒標波動，唔好扮準。
  function etaDriftSec(prevEpoch, newEpoch) {
    if (!prevEpoch || !newEpoch) return null;
    return Math.round((newEpoch - prevEpoch) / 1000);
  }
  function etaStabilityLabel(driftSec) {
    if (driftSec === null || driftSec === undefined) return null;
    const a = Math.abs(driftSec);
    return a <= 60 ? "stable" : a <= 120 ? "slight" : "volatile";
  }
  // 行車時間指標 XML（運輸署，每 2 分鐘）：解析 LOCATION/DESTINATION/分鐘/顏色
  function parseJti(xml) {
    const out = [];
    const re = /<jtis_journey_time>([\s\S]*?)<\/jtis_journey_time>/g;
    let m;
    const tag = (b, n) => { const x = new RegExp("<" + n + ">([^<]*)</" + n + ">").exec(b); return x ? x[1].trim() : ""; };
    while ((m = re.exec(String(xml || "")))) {
      const b = m[1];
      out.push({ loc: tag(b, "LOCATION_ID"), dest: tag(b, "DESTINATION_ID"),
        capture: tag(b, "CAPTURE_DATE"), type: +tag(b, "JOURNEY_TYPE") || 0,
        mins: parseFloat(tag(b, "JOURNEY_DATA")), colour: parseInt(tag(b, "COLOUR_ID"), 10),
        desc: tag(b, "JOURNEY_DESC") });
    }
    return out.filter(x => x.type === 1 && isFinite(x.mins));
  }
  // 機場：航班時間減預留（分鐘）= 最遲到機場時間 "HH:MM"
  function airportArriveBy(flightHHMM, bufferMin) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(flightHHMM || ""));
    if (!m) return null;
    let t = (+m[1]) * 60 + (+m[2]) - (bufferMin || 120);
    t = ((t % 1440) + 1440) % 1440;
    return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0");
  }
  // 分享行程連結：#planx?f=label|lat|lon&t=label|lat|lon（只含用戶揀嘅地點，唔含定位歷史）
  function encodePlanLink(from, to) {
    const enc = p => [p.label || "", (+p.lat).toFixed(5), (+p.lon).toFixed(5)].join("|");
    return "#planx?f=" + encodeURIComponent(enc(from)) + "&t=" + encodeURIComponent(enc(to));
  }
  function decodePlanLink(hash) {
    const m = /planx\?(.+)$/.exec(String(hash || ""));
    if (!m) return null;
    const q = new URLSearchParams(m[1]);
    const dec = v => { if (!v) return null; const [label, lat, lon] = v.split("|");
      const la = parseFloat(lat), lo = parseFloat(lon);
      return label && isFinite(la) && isFinite(lo) ? { label, lat: la, lon: lo } : null; };
    const from = dec(q.get("f")), to = dec(q.get("t"));
    return from && to ? { from, to } : null;
  }
  // POI 最近設施（緊急模式）：items 同 searchPoiIndex 格式
  function nearestPoi(items, pos, types, limit) {
    if (!pos) return [];
    return (items || []).filter(it => types.includes(it[4]))
      .map(it => ({ label: it[0], sub: it[1], lat: it[2], lon: it[3], type: it[4],
        dist: haversine(pos, { lat: it[2], lon: it[3] }) }))
      .sort((a, b) => a.dist - b.dist).slice(0, limit || 3);
  }
  const api = { haversine, walkMinutes, fmtDist, etaMinutes, displayMins, parseLrtMins, mtrBusMins, normDest, fmtEta, clockOf, mergeJointEtas, mergeNearbyStops, leaveNow, dijkstra, staleLevel, pinWatched, normSearch, searchScore, classifyPlace, parseAls, ambiguousPlace, lrtFlipPhaseMs, POI_TYPES, searchPoiIndex, etaDriftSec, etaStabilityLabel, parseJti, airportArriveBy, encodePlanLink, decodePlanLink, nearestPoi };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.TPLib = api;
})(typeof window !== "undefined" ? window : globalThis);

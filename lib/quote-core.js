// 装修报价体检：标准项目库、匹配、单位与价格检查、漏项与重复计费（无依赖，浏览器与 Node 通用）
(function (root) {
  var CHAT = "来源：用户 Grok 对话，未独立核验";
  // 价格区间均为对话给出的 2026 年公开市场参考区间，不是官方定额
  var STD = [
    { id: "demo_wall", cat: "拆除", name: "拆除非承重隔墙", unit: "㎡", lo: 45, hi: 120, scope: "含装袋至堆放点，不含外运", kw: ["拆墙", "砸墙", "隔墙拆除", "拆除隔墙", "墙体拆除", "拆除墙", "隔墙"] },
    { id: "demo_tile", cat: "拆除", name: "墙地砖拆除", unit: "㎡", lo: 25, hi: 70, scope: "剔至结构层", kw: ["拆砖", "铲砖", "瓷砖拆除", "地砖拆除", "墙砖拆除", "砖拆除"] },
    { id: "bagging", cat: "拆除", name: "垃圾装袋", unit: "项", lo: null, hi: null, scope: "通常已含在拆除单价里", kw: ["装袋"] },
    { id: "haul_truck", cat: "清运", name: "垃圾清运（按车）", unit: "车", lo: 300, hi: 760, scope: "约 3–8m³ 一车", kw: ["清运按车", "垃圾外运", "渣土外运", "清运车"] },
    { id: "haul_area", cat: "清运", name: "垃圾清运（按面积包干）", unit: "㎡", lo: 12, hi: 50, scope: "按建筑面积包干", kw: ["清运包干", "垃圾清运", "清运"] },
    { id: "elec", cat: "水电", name: "强弱电暗线", unit: "米", lo: 38, hi: 70, scope: "含开槽、回填", kw: ["强电", "弱电", "电路", "电线", "布线", "暗线"] },
    { id: "water", cat: "水电", name: "PPR 水路", unit: "米", lo: 45, hi: 95, scope: "含开槽、回填、打压", kw: ["水路", "水管", "ppr", "给水"] },
    { id: "slot", cat: "水电", name: "开槽", unit: "米", lo: null, hi: null, scope: "通常已含在水电按米单价里", kw: ["开槽", "剔槽", "切槽"] },
    { id: "paint", cat: "墙面", name: "铲墙重做（腻子+漆）", unit: "㎡", lo: 40, hi: 90, scope: "按展开面积", kw: ["腻子", "乳胶漆", "刷漆", "铲墙", "墙面漆"] },
    { id: "wall_tile", cat: "墙面", name: "墙砖铺贴", unit: "㎡", lo: 55, hi: 120, scope: "大板上浮", kw: ["墙砖铺贴", "贴墙砖", "墙砖"] },
    { id: "waterproof", cat: "墙面", name: "防水", unit: "㎡", lo: 55, hi: 95, scope: "需写明上翻高度与闭水试验", kw: ["防水"] },
    { id: "level", cat: "地面", name: "地面找平", unit: "㎡", lo: 25, hi: 50, scope: "", kw: ["找平"] },
    { id: "floor_tile", cat: "地面", name: "地砖铺贴", unit: "㎡", lo: 50, hi: 120, scope: "", kw: ["地砖铺贴", "贴地砖", "铺地砖", "地砖"] },
    { id: "cabinet", cat: "柜体", name: "全屋定制柜体", unit: "投影㎡", lo: 700, hi: 1600, scope: "基础颗粒板 E0–ENF；展开面积通常为投影的 2.5–4 倍", kw: ["衣柜", "橱柜", "定制柜", "柜体", "书柜", "鞋柜"] },
    { id: "carry", cat: "运输", name: "材料搬运上楼", unit: "项", lo: null, hi: null, scope: "按层、按袋或包干；无电梯上浮；与清运分开", kw: ["搬运", "上楼", "运输"] }
  ];
  var UNIT = { "平方米": "㎡", "平米": "㎡", "平": "㎡", "m2": "㎡", "m²": "㎡", "㎡": "㎡", "米": "米", "m": "米", "延米": "米", "车": "车", "项": "项", "套": "项", "投影㎡": "投影㎡", "投影面积": "投影㎡", "投影": "投影㎡", "展开㎡": "展开㎡", "展开面积": "展开㎡", "展开": "展开㎡" };
  var EXPAND = { lo: 2.5, hi: 4 }; // 展开/投影 倍数，对话给出
  function normUnit(u) { u = String(u || "").trim().toLowerCase().replace(/\s/g, ""); return UNIT[u] || u; }
  function match(name) {
    var n = String(name || "").toLowerCase(), best = null, bl = 0;
    STD.forEach(function (s) { s.kw.forEach(function (k) { if (n.indexOf(k) >= 0 && k.length > bl) { best = s; bl = k.length; } }); });
    return best;
  }
  function num(v) { var x = parseFloat(String(v == null ? "" : v).replace(/,/g, "")); return isFinite(x) ? x : null; }
  function audit(lines, opt) {
    opt = opt || {}; var out = [], issues = [], sum = 0, seen = {};
    lines.forEach(function (l, i) {
      var u = normUnit(l.unit), s = match(l.name);
      if (s && s.id === "haul_area" && u === "车") s = STD.filter(function (x) { return x.id === "haul_truck"; })[0];
      var q = num(l.qty), p = num(l.price), amt = q != null && p != null ? Math.round(q * p * 100) / 100 : null, f = [];
      var note = String(l.note || "");
      if (amt != null) sum += amt;
      if (!s) f.push({ k: "unmatched", lv: "提示", t: "没有对应的标准项，需人工确认范围" });
      else {
        (seen[s.id] = seen[s.id] || []).push(i);
        if (s.id === "cabinet") {
          if (u === "展开㎡") {
            f.push({ k: "unit", lv: "注意", t: "柜体按展开面积报价，和投影口径混用时容易藏漏项；按 2.5–4 倍折算后再比价" });
            if (p != null) { var lo = Math.round(p * EXPAND.lo), hi = Math.round(p * EXPAND.hi); f.push({ k: "conv", lv: "提示", t: "折合投影单价约 " + lo + "–" + hi + " 元/投影㎡（参考区间 " + s.lo + "–" + s.hi + "）" }); }
          } else if (u !== "投影㎡") f.push({ k: "unit", lv: "注意", t: "柜体单位写的是「" + (l.unit || "空") + "」，建议统一为投影面积" });
          if (!/抽屉|见光板|封边|拉直器/.test(note)) f.push({ k: "scope", lv: "注意", t: "没写抽屉、见光板、封边、拉直器是否含在内，这些常另计" });
        } else if (s.unit !== "项" && u && u !== s.unit) f.push({ k: "unit", lv: "注意", t: "单位「" + l.unit + "」和标准项「" + s.unit + "」不同，先换算再比价" });
        if (s.lo != null && p != null && (s.id !== "cabinet" || u === "投影㎡") && (u === s.unit)) {
          if (p > s.hi) f.push({ k: "high", lv: "注意", t: "单价高于参考区间上沿 " + s.hi + "，高 " + Math.round((p - s.hi) / s.hi * 100) + "%" });
          if (p < s.lo) f.push({ k: "low", lv: "提示", t: "单价低于参考区间下沿 " + s.lo + "，问清是否另有加项" });
        }
        if ((s.id === "elec" || s.id === "water") && (/按实|实际/.test(note) || u === "项") && !/上限|封顶|不超过/.test(note)) f.push({ k: "cap", lv: "风险", t: "水电按实结算但没写上限，建议写明点位或米数上限" });
        if (s.id === "waterproof" && !(/闭水/.test(note) && /上翻|高度|cm|厘米|米/.test(note))) f.push({ k: "scope", lv: "注意", t: "防水没写清上翻高度和闭水试验" });
      }
      out.push({ i: i, std: s ? s.id : null, stdName: s ? s.name : "未匹配", unit: u, amount: amt, flags: f });
    });
    var has = function (id) { return !!seen[id]; };
    // 重复计费
    Object.keys(seen).forEach(function (id) { if (seen[id].length > 1 && id !== "cabinet") issues.push({ k: "dup", lv: "风险", t: "「" + STD.filter(function (s) { return s.id === id; })[0].name + "」出现 " + seen[id].length + " 行，确认是否重复", rows: seen[id] }); });
    if (has("bagging") && (has("demo_wall") || has("demo_tile"))) issues.push({ k: "dup", lv: "风险", t: "拆除单价通常已含装袋，又单列了装袋费", rows: seen.bagging });
    if (has("haul_truck") && has("haul_area")) issues.push({ k: "dup", lv: "风险", t: "清运同时按车和按面积计费", rows: seen.haul_truck.concat(seen.haul_area) });
    if (has("slot") && (has("elec") || has("water"))) issues.push({ k: "dup", lv: "风险", t: "水电按米单价通常含开槽回填，又单列了开槽", rows: seen.slot });
    if (has("level") && has("floor_tile") && seen.floor_tile.some(function (r) { return /含找平/.test(lines[r].note || ""); })) issues.push({ k: "dup", lv: "风险", t: "地砖铺贴写了含找平，又单列了找平", rows: seen.level });
    // 漏项
    if ((has("demo_wall") || has("demo_tile")) && !has("haul_truck") && !has("haul_area")) issues.push({ k: "miss", lv: "漏项", t: "有拆除没有清运，外运费可能后加" });
    if ((has("wall_tile") || has("floor_tile")) && !has("waterproof") && lines.some(function (l) { return /卫生间|厨房|厨卫|阳台/.test((l.name || "") + (l.note || "")); })) issues.push({ k: "miss", lv: "漏项", t: "卫生间、厨房有铺贴但没有防水" });
    if (opt.noLift && !has("carry")) issues.push({ k: "miss", lv: "漏项", t: "无电梯但没有材料搬运上楼费，后期可能加价" });
    if ((has("elec") || has("water")) && !lines.some(function (l) { return /上限|封顶/.test(l.note || ""); })) issues.push({ k: "miss", lv: "注意", t: "水电没有任何一行写上限" });
    var total = num(opt.total), diff = total != null ? Math.round((total - sum) * 100) / 100 : null;
    if (diff != null && Math.abs(diff) >= 1) issues.push({ k: "sum", lv: "风险", t: "报价单写的合计 " + total + " 元，逐行复算是 " + Math.round(sum * 100) / 100 + " 元，差 " + diff + " 元" });
    var cnt = { "风险": 0, "漏项": 0, "注意": 0, "提示": 0 };
    out.forEach(function (o) { o.flags.forEach(function (f) { cnt[f.lv]++; }); }); issues.forEach(function (x) { cnt[x.lv]++; });
    return { lines: out, issues: issues, sum: Math.round(sum * 100) / 100, total: total, diff: diff, count: cnt };
  }
  function parse(text) {
    return String(text || "").split(/\r?\n/).map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) {
      var c = r.split(/\t|,|，/).map(function (x) { return x.trim(); });
      return { name: c[0] || "", unit: c[1] || "", qty: c[2] || "", price: c[3] || "", note: c.slice(4).join("，") };
    }).filter(function (l) { return !/^项目|^名称/.test(l.name); });
  }
  function toMd(lines, res) {
    var L = ["# 装修报价体检结果", "", "- 逐行复算合计：" + res.sum + " 元" + (res.total != null ? "；报价单合计：" + res.total + " 元；差 " + res.diff + " 元" : ""),
      "- 风险 " + res.count["风险"] + " · 漏项 " + res.count["漏项"] + " · 注意 " + res.count["注意"] + " · 提示 " + res.count["提示"], "", "## 整单问题", ""];
    if (!res.issues.length) L.push("没有发现整单问题。");
    res.issues.forEach(function (x) { L.push("- 【" + x.lv + "】" + x.t); });
    L.push("", "## 逐行", "", "| 项目 | 对应标准项 | 单位 | 数量 | 单价 | 金额 | 提示 |", "|---|---|---|---|---|---|---|");
    lines.forEach(function (l, i) { var o = res.lines[i]; L.push("| " + [l.name, o.stdName, l.unit, l.qty, l.price, o.amount == null ? "—" : o.amount, o.flags.map(function (f) { return "【" + f.lv + "】" + f.t; }).join("；") || "—"].join(" | ") + " |"); });
    L.push("", "> 参考区间来源：用户 Grok 对话，未独立核验，是公开市场聚合区间，不是官方定额。实际以现场复尺与书面约定为准。");
    return L.join("\n");
  }
  var api = { STD: STD, EXPAND: EXPAND, normUnit: normUnit, match: match, audit: audit, parse: parse, toMd: toMd, CHAT: CHAT };
  if (typeof module !== "undefined") module.exports = api; else root.QuoteCore = api;
})(this);

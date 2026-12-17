(function () {
  var C = window.QuoteCore, $ = function (s) { return document.querySelector(s); }, KEY = "chat24-quote";
  var SAMPLE = "拆除卫生间隔墙,㎡,6,85,含装袋\n厨卫墙砖拆除,㎡,32,40,剔至结构层\n垃圾装袋,项,1,300,\n强弱电改造,项,1,4800,按实结算\nPPR 水路,米,28,68,\n开槽,米,40,15,\n卫生间墙砖铺贴,㎡,30,95,\n地面找平,㎡,8,35,\n卫生间地砖铺贴,㎡,8,110,含找平\n墙面腻子乳胶漆,㎡,120,45,展开面积\n定制衣柜,展开㎡,9,480,颗粒板 E0\n材料搬运上楼,项,1,600,";
  var st = { text: "", total: "", noLift: false }; try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
  $("#qtext").value = st.text; $("#qtotal").value = st.total; $("#nolift").checked = !!st.noLift;
  function esc(x) { return String(x == null ? "" : x).replace(/[&<>"]/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]; }); }
  var last = null;
  function run() {
    st.text = $("#qtext").value; st.total = $("#qtotal").value; st.noLift = $("#nolift").checked; localStorage.setItem(KEY, JSON.stringify(st));
    var lines = C.parse(st.text), res = C.audit(lines, { total: st.total, noLift: st.noLift }); last = { lines: lines, res: res };
    $("#lc").textContent = lines.length + " 行";
    $("#sum").textContent = lines.length ? res.sum.toLocaleString("zh-CN") + " 元" : "—";
    $("#diff").textContent = res.diff == null ? "未填报价单合计" : (Math.abs(res.diff) < 1 ? "与报价单合计一致" : "比报价单合计" + (res.diff > 0 ? "少 " : "多 ") + Math.abs(res.diff).toLocaleString("zh-CN") + " 元");
    $("#diff").className = res.diff != null && Math.abs(res.diff) >= 1 ? "bad" : "";
    ["风险", "漏项", "注意", "提示"].forEach(function (k, i) { $("#c" + i).textContent = res.count[k]; });
    $("#issues").innerHTML = res.issues.length ? res.issues.map(function (x, k) { return '<li class="lv-' + x.k + '"><span class="ix">' + (k + 1) + '</span><b class="tag t-' + x.lv + '">' + x.lv + "</b>" + esc(x.t) + (x.rows ? '<small>涉及第 ' + x.rows.map(function (r) { return r + 1; }).join("、") + " 行</small>" : "") + "</li>"; }).join("") : '<li class="none">' + (lines.length ? "没有发现整单问题。" : "先粘贴报价单或载入示例。") + "</li>";
    var ref = {}; res.issues.forEach(function (x, k) { (x.rows || []).forEach(function (r) { (ref[r] = ref[r] || []).push(k + 1); }); });
    $("#rows").innerHTML = lines.map(function (l, i) { var o = res.lines[i]; if (ref[i]) o = Object.assign({}, o, { flags: o.flags.concat([{ lv: "风险", t: "疑似重复计费，见整单问题第 " + ref[i].join("、") + " 条" }]) });
      return "<tr><td class=n>" + (i + 1) + "</td><td>" + esc(l.name) + "<small>" + esc(l.note) + "</small></td><td>" + esc(o.stdName) + "</td><td>" + esc(l.unit) + "</td><td class=n>" + esc(l.qty) + "</td><td class=n>" + esc(l.price) + "</td><td class=n>" + (o.amount == null ? "—" : o.amount.toLocaleString("zh-CN")) + "</td><td>" + (o.flags.length ? '<ul class="fl">' + o.flags.map(function (f) { return '<li><b class="tag t-' + f.lv + '">' + f.lv + "</b>" + esc(f.t) + "</li>"; }).join("") + "</ul>" : '<span class="ok">未见问题</span>') + "</td></tr>"; }).join("");
    $("#empty").hidden = lines.length > 0;
  }
  ["#qtext", "#qtotal"].forEach(function (s) { $(s).addEventListener("input", run); }); $("#nolift").addEventListener("change", run);
  $("#sample").addEventListener("click", function () { $("#qtext").value = SAMPLE; $("#qtotal").value = "23900"; $("#nolift").checked = true; run(); });
  $("#clear").addEventListener("click", function () { $("#qtext").value = ""; $("#qtotal").value = ""; run(); });
  $("#exp").addEventListener("click", function () { if (!last) return; var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([C.toMd(last.lines, last.res)], { type: "text/markdown" })); a.download = "装修报价体检.md"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 300); });
  $("#lib").innerHTML = C.STD.map(function (s) { return "<tr><td>" + s.cat + "</td><td>" + s.name + "</td><td>" + s.unit + "</td><td class=n>" + (s.lo == null ? "—" : s.lo + "–" + s.hi) + "</td><td>" + esc(s.scope || "—") + "</td></tr>"; }).join("");
  run();
})();

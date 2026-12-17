export default async function (page) {
  const log = []; let pass = 0, fail = 0;
  const ok = (n, c) => { if (c) { pass++; log.push("ok - " + n); } else { fail++; log.push("FAIL - " + n); } };
  ok("初始无报价行并提示", (await page.isVisible("#empty")) && (await page.$$eval("#rows tr", l => l.length)) === 0);
  await page.click("#sample"); ok("载入示例 12 行", (await page.$$eval("#rows tr", l => l.length)) === 12 && (await page.textContent("#lc")) === "12 行");
  ok("复算合计 23,724 元", (await page.textContent("#sum")).replace(/\s/g, "") === "23,724元");
  ok("与报价单合计差 176 元", (await page.textContent("#diff")).includes("少 176"));
  const iss = await page.textContent("#issues");
  ok("整单问题含装袋、开槽、找平三处重复", iss.includes("装袋") && iss.includes("开槽") && iss.includes("找平"));
  ok("整单问题含清运、防水漏项", iss.includes("没有清运") && iss.includes("没有防水"));
  ok("柜体行显示折合投影单价", (await page.textContent("#rows tr:nth-child(11)")).includes("1200–1920"));
  ok("风险计数大于 0", parseInt(await page.textContent("#c0")) > 0);
  await page.fill("#qtotal", "23724"); ok("改合计后显示一致", (await page.textContent("#diff")).includes("一致"));
  await page.uncheck("#nolift"); ok("取消无电梯后不再提示搬运漏项", !(await page.textContent("#issues")).includes("无电梯"));
  const t = await page.inputValue("#qtext");
  await page.fill("#qtext", t + "\n垃圾清运,车,2,500,"); ok("补上清运后漏项消失", !(await page.textContent("#issues")).includes("没有清运"));
  await page.fill("#qtext", "卫生间防水,㎡,20,70,上翻 180cm，闭水 48 小时\n卫生间地砖铺贴,㎡,8,110,");
  ok("写清防水后不提示防水范围", !(await page.textContent("#rows")).includes("上翻高度和闭水"));
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#exp")]);
  const fs = await import("node:fs"); const md = fs.readFileSync(await dl.path(), "utf8");
  ok("导出 Markdown 含逐行表", md.includes("| 项目 | 对应标准项") && md.includes("卫生间防水"));
  await page.reload(); ok("刷新后内容仍在", (await page.inputValue("#qtext")).includes("卫生间防水"));
  await page.click("#clear"); ok("清空", (await page.$$eval("#rows tr", l => l.length)) === 0);
  ok("标准项目库 15 行", (await page.$$eval("#lib tr", l => l.length)) === 15);
  const h = await page.$eval("#sample", b => b.getBoundingClientRect().height); ok("按钮高度≥44px", h >= 44);
  return { pass, fail, log };
}

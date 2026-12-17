# RapidFuzz：把报价单里的项目名对到标准项名（不用关键词，纯字符串相似度），看能对上多少
import json, rapidfuzz
from rapidfuzz import process, fuzz
STD = ["拆除非承重隔墙", "墙地砖拆除", "垃圾装袋", "垃圾清运（按车）", "垃圾清运（按面积包干）", "强弱电暗线", "PPR 水路", "开槽", "铲墙重做（腻子+漆）", "墙砖铺贴", "防水", "地面找平", "地砖铺贴", "全屋定制柜体", "材料搬运上楼"]
QUOTE = ["拆除卫生间隔墙", "厨卫墙砖拆除", "垃圾装袋", "强弱电改造", "PPR 水路", "开槽", "卫生间墙砖铺贴", "地面找平", "卫生间地砖铺贴", "墙面腻子乳胶漆", "定制衣柜", "材料搬运上楼"]
EXPECT = ["拆除非承重隔墙", "墙地砖拆除", "垃圾装袋", "强弱电暗线", "PPR 水路", "开槽", "墙砖铺贴", "地面找平", "地砖铺贴", "铲墙重做（腻子+漆）", "全屋定制柜体", "材料搬运上楼"]
rows = []
for q, e in zip(QUOTE, EXPECT):
    best = process.extractOne(q, STD, scorer=fuzz.WRatio)
    rows.append({"quote": q, "best": best[0], "score": round(best[1], 1), "expect": e, "hit": best[0] == e})
print(json.dumps({"rapidfuzz": rapidfuzz.__version__, "hits": sum(r["hit"] for r in rows), "total": len(rows), "rows": rows}, ensure_ascii=False, indent=1))

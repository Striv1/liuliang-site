#!/usr/bin/env python3
"""把本站的 Nginx 日志汇总成一页中文统计摘要（/stats/ 的首页）。只用标准库。

由 liuliang-stats.sh 每 10 分钟调用一次。
- 只统计真实访客：排除爬虫、扫描程序、无头浏览器和命令行工具；同一 IP 一天内错误请求 >= 10 次的整天排除；
  还要求当天加载过页面资源（图片、样式、脚本、视频），或者带着缓存回访（网页返回 304）。
  只抓网页本身、不加载任何资源的，基本是伪装成浏览器的爬虫，不算。
- 访客 = 同一天里同一 IP + 同一浏览器标识算 1 位。多天相加时，回访的人会被重复计算。
- 只保存每天的汇总数字（/var/lib/liuliang-stats/daily.json），不保存任何 IP。
"""
import datetime as dt
import glob
import gzip
import html
import json
import os
import re
from collections import Counter, defaultdict
from urllib.parse import urlparse

LOG_DIR = "/www/wwwlogs"
SITE_LOG = "liuliang.xin.log"
MAIL_LOG = "liuliang-mail.log"
SITE_ROOT = "/www/wwwroot/liuliang-site/current"
STORE = "/var/lib/liuliang-stats/daily.json"
OUT = "/www/wwwroot/liuliang-stats/index.html"
KEEP_DAYS = 90

LINE = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) \S+ "([^"]*)" "([^"]*)"')
BOTS = re.compile(r"bot|spider|crawl|slurp|headless|curl|wget|python|go-http|java/|scan|leakix|zgrab|httpclient|okhttp|"
                  r"facebookexternalhit|axios|node-fetch|monitor|uptime|feedfetcher|setup-check|^-$|^$", re.I)
PAGES = {"/": "中文首页", "/index.html": "中文首页", "/en.html": "英文首页",
         "/ahs-demo.html": "演示页（中文）", "/ahs-demo-en.html": "演示页（英文）"}
SEARCH = ("google.", "bing.", "baidu.", "sogou.", "so.com", "sm.cn", "duckduckgo.", "yandex.")
SEG = re.compile(r"^/assets/videos/(ahs-highlight-hls-\d+|ahs-hls-\d+)/[a-z]+/segment-(\d+)\.ts$")
MP4 = re.compile(r"^/assets/videos/(ahs-highlight-\d+|ahs-feishu-demo-compatible)\.mp4$")


def open_log(path):
    return gzip.open(path, "rt", errors="replace") if path.endswith(".gz") else open(path, errors="replace")


def log_files(name):
    files = glob.glob(os.path.join(LOG_DIR, name + "*"))
    return sorted(files, key=os.path.getmtime)


def parse(name):
    for path in log_files(name):
        with open_log(path) as f:
            for line in f:
                m = LINE.match(line)
                if not m:
                    continue
                ip, ts, method, url, status, ref, ua = m.groups()
                try:
                    when = dt.datetime.strptime(ts, "%d/%b/%Y:%H:%M:%S %z")
                except ValueError:
                    continue
                yield {"ip": ip, "day": when.date().isoformat(), "method": method, "url": url,
                       "path": urlparse(url).path, "status": int(status), "ref": ref, "ua": ua}


def last_segment(video_dir):
    """视频最后一个分段的编号（看到结尾 = 请求到最后两个分段之一）。"""
    try:
        with open(os.path.join(SITE_ROOT, "assets/videos", video_dir, "original/index.m3u8")) as f:
            return sum(1 for l in f if l.startswith("segment-")) - 1
    except OSError:
        return None


def source_of(ua, ref):
    if "MicroMessenger" in ua:
        return "微信"
    if "Lark" in ua or "Feishu" in ua:
        return "飞书"
    if "DingTalk" in ua:
        return "钉钉"
    host = urlparse(ref).netloc.lower().split(":")[0] if ref not in ("", "-") else ""
    if not host or host.endswith("liuliang.xin"):
        return "直接打开"
    if any(s in host for s in SEARCH):
        return "搜索引擎"
    if host.endswith("github.com"):
        return "GitHub"
    if host in ("x.com", "t.co", "twitter.com") or host.endswith(".x.com"):
        return "X"
    return host.removeprefix("www.")


def device_of(ua):
    if "iPad" in ua or ("Android" in ua and "Mobile" not in ua):
        return "平板"
    if "iPhone" in ua or "Android" in ua or "Mobile" in ua:
        return "手机"
    return "电脑"


def summarize():
    reqs = [r for r in parse(SITE_LOG)]
    errors = Counter((r["day"], r["ip"]) for r in reqs if r["status"] >= 400)
    scanners = {k for k, n in errors.items() if n >= 10}
    # 真实浏览器：当天加载过页面资源，或者带缓存回访拿到 304
    real = {(r["day"], r["ip"], r["ua"]) for r in reqs
            if (r["path"].startswith("/assets/") or r["path"] == "/favicon.ico") and r["status"] < 400
            or (r["path"] in PAGES and r["status"] == 304)}
    ends = {}
    days = defaultdict(lambda: {"pv": 0, "visitors": set(), "pages": defaultdict(set), "first": {},
                                "hl_start": set(), "hl_end": set(), "full_start": set(), "full_end": set()})
    for r in reqs:
        if BOTS.search(r["ua"]) or (r["day"], r["ip"]) in scanners or r["method"] != "GET" \
                or (r["day"], r["ip"], r["ua"]) not in real:
            continue
        d, who = days[r["day"]], (r["ip"], r["ua"])
        if r["status"] in (200, 304) and r["path"] in PAGES:
            d["pv"] += 1
            d["visitors"].add(who)
            d["pages"][PAGES[r["path"]]].add(who)
            d["first"].setdefault(who, (source_of(r["ua"], r["ref"]), device_of(r["ua"])))
            continue
        m = SEG.match(r["path"])
        if m and r["status"] in (200, 206, 304):
            video, n = m.group(1), int(m.group(2))
            kind = "hl" if "highlight" in video else "full"
            if video not in ends:
                ends[video] = last_segment(video)
            d[kind + "_start"].add(who)
            if ends[video] is not None and n >= ends[video] - 1:
                d[kind + "_end"].add(who)
            continue
        m = MP4.match(r["path"])
        if m and r["status"] in (200, 206):
            d[("hl" if "highlight" in m.group(1) else "full") + "_start"].add(who)

    mail = Counter(r["day"] for r in parse(MAIL_LOG) if r["path"] == "/mail-log" and "r=ok" in r["url"])

    out = {}
    for day, d in days.items():
        out[day] = {
            "pv": d["pv"], "uv": len(d["visitors"]),
            "pages": {k: len(v) for k, v in d["pages"].items()},
            "sources": dict(Counter(s for s, _ in d["first"].values())),
            "devices": dict(Counter(v for _, v in d["first"].values())),
            "hl_start": len(d["hl_start"]), "hl_end": len(d["hl_end"]),
            "full_start": len(d["full_start"]), "full_end": len(d["full_end"]),
            "mail": mail.get(day, 0),
        }
    for day, n in mail.items():
        out.setdefault(day, {"pv": 0, "uv": 0, "pages": {}, "sources": {}, "devices": {},
                             "hl_start": 0, "hl_end": 0, "full_start": 0, "full_end": 0})["mail"] = n
    return out


def merge(fresh):
    try:
        with open(STORE) as f:
            store = json.load(f)
    except (OSError, ValueError):
        store = {}
    for day, v in fresh.items():
        old = store.get(day)
        # 最早那天的日志可能已被轮转删掉一部分：新算出来的比存下的少，就保留旧的
        if not old or v["pv"] >= old.get("pv", 0):
            store[day] = v
    cutoff = (dt.date.today() - dt.timedelta(days=KEEP_DAYS)).isoformat()
    store = {k: v for k, v in sorted(store.items()) if k >= cutoff}
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    tmp = STORE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(store, f, ensure_ascii=False)
    os.replace(tmp, STORE)
    return store


def window(store, n):
    today = dt.date.today()
    return [store.get((today - dt.timedelta(days=i)).isoformat()) for i in range(n - 1, -1, -1)]


def total(rows, key):
    return sum(r[key] for r in rows if r)


def sum_maps(rows, key):
    c = Counter()
    for r in rows:
        if r:
            c.update(r.get(key, {}))
    return c


def bars(counter, empty="这段时间还没有数据"):
    if not counter:
        return f'<p class="empty">{empty}</p>'
    top = counter.most_common(8)
    peak = top[0][1] or 1
    items = "".join(
        f'<li><span class="name">{html.escape(k)}</span>'
        f'<span class="track"><span class="bar" style="width:{max(2, round(v / peak * 100))}%"></span></span>'
        f'<span class="num">{v}</span></li>' for k, v in top)
    return f'<ul class="hbars">{items}</ul>'


def render(store):
    today = dt.date.today()
    d30 = window(store, 30)
    d7 = d30[-7:]
    # 「从哪天开始统计」按第一天有访客的日期算（留言记录可能更早）
    first_day = min([k for k, v in store.items() if v.get("uv")] or [today.isoformat()])
    peak = max([r["uv"] for r in d30 if r] + [1])
    cols = []
    for i, r in enumerate(d30):
        day = today - dt.timedelta(days=29 - i)
        uv, pv = (r["uv"], r["pv"]) if r else (0, 0)
        h = round(uv / peak * 100) if uv else 0
        label = f"{day.month}月{day.day}日：{uv} 位访客，{pv} 次浏览"
        tick = f'<span class="tick">{day.month}/{day.day}</span>' if i % 5 == 4 or i == 29 else ""
        cap = f'<span class="cap">{uv}</span>' if uv and (uv == peak or i == 29) else ""
        cols.append(f'<div class="col" tabindex="0" aria-label="{label}" data-tip="{label}">'
                    f'<span class="bar" style="height:{h}%">{cap}</span>{tick}</div>')
    rows = "".join(
        f"<tr><td>{(today - dt.timedelta(days=29 - i)).isoformat()}</td><td>{r['uv'] if r else 0}</td>"
        f"<td>{r['pv'] if r else 0}</td><td>{r['mail'] if r else 0}</td></tr>"
        for i, r in reversed(list(enumerate(d30))))
    hl_s, hl_e, full_s, full_e = (total(d7, k) for k in ("hl_start", "hl_end", "full_start", "full_end"))
    now = dt.datetime.now().strftime("%Y-%m-%d %H:%M")

    def tile(label, value, note=""):
        return f'<div class="tile"><div class="label">{label}</div><div class="value">{value}</div><div class="note">{note}</div></div>'

    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>访问统计 · liuliang.xin</title>
<style>
:root, .viz-root {{ color-scheme: light; --surface-1: #ffffff; --page: #f6f6f4; --text-primary: #191919; --text-secondary: #666666;
  --line: #e6e6e3; --track: #f0f0ee; --series-1: #257de0; }}
@media (prefers-color-scheme: dark) {{ :root, .viz-root {{ color-scheme: dark; --surface-1: #191919; --page: #111111; --text-primary: #efefef;
  --text-secondary: #9c9c9c; --line: #2e2e2e; --track: #232323; --series-1: #338ced; }} }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--page); }}
.viz-root {{ max-width: 880px; margin: 0 auto; padding: 32px 20px 56px; color: var(--text-primary);
  font: 15px/1.6 -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }}
h1 {{ margin: 0; font-size: 22px; }}
.meta {{ margin: 4px 0 24px; color: var(--text-secondary); font-size: 13px; }}
.meta a {{ color: inherit; }}
section {{ margin: 0 0 16px; padding: 20px; background: var(--surface-1); border: 1px solid var(--line); border-radius: 14px; }}
h2 {{ margin: 0 0 14px; font-size: 16px; }}
.tiles {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 16px; }}
.tile {{ padding: 16px; background: var(--surface-1); border: 1px solid var(--line); border-radius: 14px; }}
.tile .label {{ color: var(--text-secondary); font-size: 13px; }}
.tile .value {{ margin-top: 4px; font-size: 30px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }}
.tile .note {{ min-height: 1.4em; color: var(--text-secondary); font-size: 12px; }}
.cols {{ position: relative; display: flex; align-items: flex-end; gap: 2px; height: 180px; padding-bottom: 22px; border-bottom: 1px solid var(--line); }}
.col {{ position: relative; flex: 1; display: flex; justify-content: center; align-items: flex-end; height: 100%; outline: none; }}
.col .bar {{ position: relative; width: 100%; max-width: 24px; min-height: 0; background: var(--series-1); border-radius: 4px 4px 0 0; }}
.col .cap {{ position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); padding-bottom: 2px; color: var(--text-primary); font-size: 12px; font-variant-numeric: tabular-nums; }}
.col .tick {{ position: absolute; bottom: -20px; color: var(--text-secondary); font-size: 11px; white-space: nowrap; }}
.col:hover::after, .col:focus::after {{ content: attr(data-tip); position: absolute; bottom: calc(100% - 8px); left: 50%; z-index: 2;
  transform: translateX(-50%); padding: 6px 10px; color: var(--surface-1); background: var(--text-primary); border-radius: 8px; font-size: 12px; white-space: nowrap; pointer-events: none; }}
.col:first-child:hover::after, .col:first-child:focus::after {{ left: 0; transform: none; }}
.col:last-child:hover::after, .col:last-child:focus::after {{ left: auto; right: 0; transform: none; }}
.col:hover .bar, .col:focus .bar {{ opacity: .8; }}
.grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }}
.grid2 section {{ margin: 0; }}
.hbars {{ margin: 0; padding: 0; list-style: none; }}
.hbars li {{ display: grid; grid-template-columns: 7.5em 1fr 2.5em; align-items: center; gap: 10px; margin: 8px 0; font-size: 14px; }}
.hbars .name {{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }}
.hbars .track {{ height: 14px; }}
.hbars .bar {{ display: block; height: 100%; background: var(--series-1); border-radius: 0 4px 4px 0; }}
.hbars .num {{ text-align: right; font-variant-numeric: tabular-nums; }}
.video p {{ margin: 6px 0; }}
.video b {{ font-size: 20px; font-variant-numeric: tabular-nums; }}
.empty, .fine {{ color: var(--text-secondary); font-size: 13px; }}
.fine li {{ margin: 4px 0; }}
details {{ margin-top: 14px; font-size: 13px; }}
summary {{ cursor: pointer; color: var(--text-secondary); }}
table {{ width: 100%; margin-top: 8px; border-collapse: collapse; font-variant-numeric: tabular-nums; }}
th, td {{ padding: 6px 8px 6px 0; text-align: left; border-bottom: 1px solid var(--line); }}
th {{ color: var(--text-secondary); font-weight: 400; }}
@media (max-width: 640px) {{ .grid2 {{ grid-template-columns: 1fr; }} .tile .value {{ font-size: 26px; }} }}
</style></head>
<body><main class="viz-root">
<h1>访问统计</h1>
<p class="meta">liuliang.xin · 更新于 {now}（每 10 分钟更新）· 从 {first_day} 开始统计 · 已排除爬虫和扫描程序 · <a href="detail.html">英文详细报表</a></p>

<div class="tiles">
{tile("今天的访客", total(d30[-1:], "uv"), f"{total(d30[-1:], 'pv')} 次浏览")}
{tile("最近 7 天的访客", total(d7, "uv"), f"{total(d7, 'pv')} 次浏览")}
{tile("最近 30 天的访客", total(d30, "uv"), f"{total(d30, 'pv')} 次浏览")}
{tile("精华版看到结尾", hl_e, f"最近 7 天 · 共 {hl_s} 人点开")}
{tile("网站留言", total(d30, "mail"), "最近 30 天")}
</div>

<section>
<h2>最近 30 天，每天有多少位访客</h2>
<div class="cols" role="img" aria-label="最近 30 天每天的访客数柱状图，具体数字见下方数据表">{"".join(cols)}</div>
<details><summary>查看每天的数据表</summary>
<table><thead><tr><th>日期</th><th>访客</th><th>浏览次数</th><th>留言</th></tr></thead><tbody>{rows}</tbody></table></details>
</section>

<div class="grid2">
<section><h2>大家看了哪些页面（最近 7 天）</h2>{bars(sum_maps(d7, "pages"))}</section>
<section><h2>从哪里来（最近 7 天）</h2>{bars(sum_maps(d7, "sources"))}</section>
<section><h2>用什么设备（最近 7 天）</h2>{bars(sum_maps(d7, "devices"))}</section>
<section class="video"><h2>演示视频（最近 7 天）</h2>
<p>90 秒精华版：<b>{hl_s}</b> 人点开，<b>{hl_e}</b> 人看到结尾</p>
<p>10 分钟完整实录：<b>{full_s}</b> 人点开，<b>{full_e}</b> 人看到结尾</p>
<p class="fine">「看到结尾」按视频最后几秒有没有被加载来算，是近似值。</p></section>
</div>

<section class="fine"><h2>这些数字是怎么算的</h2><ul>
<li>只算真人：打开页面时加载过图片、样式等资源的才计入（爬虫通常只抓网页本身）。带缓存回访的也算，所以数字偏保守、不会虚高。</li>
<li>同一天里，同一网络、同一浏览器算 1 位访客。「最近 7 天 / 30 天」是每天的访客相加，同一个人隔天再来会算两次。</li>
<li>在微信、飞书里点开链接一般不带来源信息，所以按打开它的 App 计入「微信」「飞书」；「直接打开」是输入网址、书签，或从其他 App 打开。</li>
<li>浏览次数只算页面（首页、英文页、演示页），不算图片、视频等文件。打开履历、邮件、项目这些弹窗不会产生新的浏览记录。</li>
<li>只保存每天的汇总数字，不保存任何 IP；最多保留 90 天。</li>
</ul></section>
</main></body></html>"""


def main():
    store = merge(summarize())
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tmp = OUT + ".tmp"
    with open(tmp, "w") as f:
        f.write(render(store))
    os.replace(tmp, OUT)


if __name__ == "__main__":
    main()

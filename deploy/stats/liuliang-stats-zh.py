#!/usr/bin/env python3
"""把本站的 Nginx 日志汇总成一页中文统计（/stats/ 的首页）。只用标准库。

由 liuliang-stats.sh 每 10 分钟调用一次。
- 只统计真人：排除爬虫、扫描程序、无头浏览器和命令行工具；同一 IP 一天内错误请求 >= 10 次的整天排除；
  还要求当天加载过页面资源（图片、样式、脚本、视频），或者带缓存回访（网页返回 304）；
  来自云服务商机房的访问（多半是会执行脚本的爬虫）单独记数，不算访客。
- 一次访问 = 同一天里同一 IP + 同一浏览器标识。多天相加时，回访的人会被重复计算。
- IP 只在本机转换成「省市 + 运营商」（离线地址库 ip2region，Apache-2.0 / MIT），保存的统计里不含任何 IP。
- 专属链接：给某个人发 liuliang.xin/?from=标记，统计里会单独列出带这个标记的访问。
"""
import datetime as dt
import glob
import gzip
import html
import json
import os
import re
import struct
from collections import Counter, defaultdict
from urllib.parse import parse_qs, urlparse

LOG_DIR = "/www/wwwlogs"
SITE_LOG = "liuliang.xin.log"
MAIL_LOG = "liuliang-mail.log"
SITE_ROOT = "/www/wwwroot/liuliang-site/current"
STORE = "/var/lib/liuliang-stats/daily.json"
IPDB = "/var/lib/liuliang-stats/ip2region_v4.xdb"
OUT = "/www/wwwroot/liuliang-stats/index.html"
KEEP_DAYS = 90
TZ = dt.timezone(dt.timedelta(hours=8))

LINE = re.compile(r'^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3}) \S+ "([^"]*)" "([^"]*)"')
BOTS = re.compile(r"bot|spider|crawl|slurp|headless|curl|wget|python|go-http|java/|scan|leakix|zgrab|httpclient|okhttp|"
                  r"facebookexternalhit|axios|node-fetch|monitor|uptime|feedfetcher|setup-check|^-$|^$", re.I)
# 「腾讯」：微信转发链接时，腾讯的服务器会先打开页面做安全检查，真人上网的 IP 不会归属腾讯
CLOUD = re.compile(r"google|amazon|aws|microsoft|azure|alibaba|aliyun|阿里云|tencent|腾讯|huawei|华为云|百度云|ucloud|金山云|京东云|"
                   r"digitalocean|ovh|hetzner|linode|akamai|vultr|choopa|oracle|cloudflare|contabo|m247|leaseweb|"
                   r"datacamp|hostinger|scaleway|ionos|godaddy|centurylink", re.I)
PAGES = {"/": "首页", "/index.html": "首页", "/en.html": "英文首页",
         "/ahs-demo.html": "演示页", "/ahs-demo-en.html": "英文演示页"}
SEARCH = ("google.", "bing.", "baidu.", "sogou.", "so.com", "sm.cn", "duckduckgo.", "yandex.")
SEG = re.compile(r"^/assets/videos/(ahs-highlight-hls-\d+|ahs-hls-\d+)/[a-z]+/segment-(\d+)\.ts$")
MP4 = re.compile(r"^/assets/videos/(ahs-highlight-\d+|ahs-feishu-demo-compatible)\.mp4$")


# ---------- IP → 省市 / 运营商（ip2region xdb，IPv4） ----------
_db = None


def region(ip):
    global _db
    try:
        if _db is None:
            with open(IPDB, "rb") as f:
                _db = f.read()
        b = bytes(int(x) for x in ip.split("."))
    except (OSError, ValueError):
        return "", "", "", ""
    if len(b) != 4:
        return "", "", "", ""
    n = int.from_bytes(b, "big")
    s, e = struct.unpack_from("<II", _db, 256 + (b[0] * 256 + b[1]) * 8)
    lo, hi = 0, (e - s) // 14
    while s and lo <= hi:
        mid = (lo + hi) >> 1
        sip, eip, dlen, dptr = struct.unpack_from("<IIHI", _db, s + mid * 14)
        if n < sip:
            hi = mid - 1
        elif n > eip:
            lo = mid + 1
        else:
            parts = (_db[dptr:dptr + dlen].decode("utf-8", "replace").split("|") + ["", "", "", ""])[:4]
            return tuple("" if p == "0" else p for p in parts)
    return "", "", "", ""


def place(country, province, city):
    if country in ("中国", ""):
        p, c = province.rstrip("省市"), city.rstrip("市")
        if p and c and c != p:
            return f"{p} · {c}"
        return p or c or "未知"
    return " · ".join(x for x in (country, city or province) if x)


# ---------- 日志 ----------
def open_log(path):
    return gzip.open(path, "rt", errors="replace") if path.endswith(".gz") else open(path, errors="replace")


def parse(name):
    for path in sorted(glob.glob(os.path.join(LOG_DIR, name + "*")), key=os.path.getmtime):
        with open_log(path) as f:
            for line in f:
                m = LINE.match(line)
                if not m:
                    continue
                ip, ts, method, url, status, ref, ua = m.groups()
                try:
                    when = dt.datetime.strptime(ts, "%d/%b/%Y:%H:%M:%S %z").astimezone(TZ)
                except ValueError:
                    continue
                u = urlparse(url)
                yield {"ip": ip, "when": when, "day": when.date().isoformat(), "method": method, "url": url,
                       "path": u.path, "query": u.query, "status": int(status), "ref": ref, "ua": ua}


def last_segment(video_dir):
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
    kind = "平板" if ("iPad" in ua or ("Android" in ua and "Mobile" not in ua)) else \
        "手机" if ("iPhone" in ua or "Android" in ua or "Mobile" in ua) else "电脑"
    system = "iPhone" if "iPhone" in ua else "iPad" if "iPad" in ua else "安卓" if "Android" in ua else \
        "Mac" if "Macintosh" in ua else "Windows" if "Windows" in ua else "Linux" if "Linux" in ua else ""
    app = "微信" if "MicroMessenger" in ua else "飞书" if ("Lark" in ua or "Feishu" in ua) else \
        "钉钉" if "DingTalk" in ua else "Edge" if "Edg/" in ua else "Chrome" if ("Chrome/" in ua or "CriOS" in ua) else \
        "Firefox" if "Firefox" in ua else "Safari" if "Safari" in ua else ""
    return kind, " ".join(p for p in (system, app) if p)


def from_tag(query):
    return (parse_qs(query).get("from") or [""])[0].strip()[:40]


# ---------- 汇总 ----------
def summarize():
    reqs = list(parse(SITE_LOG))
    errors = Counter((r["day"], r["ip"]) for r in reqs if r["status"] >= 400)
    scanners = {k for k, n in errors.items() if n >= 10}
    real = {(r["day"], r["ip"], r["ua"]) for r in reqs
            if (r["path"].startswith("/assets/") or r["path"] == "/favicon.ico") and r["status"] < 400
            or (r["path"] in PAGES and r["status"] == 304)}
    ends, geo = {}, {}
    visits = {}                      # (day, ip, ua) -> 访问记录
    cloud = set()                    # 被排除的机房访问
    for r in reqs:
        key = (r["day"], r["ip"], r["ua"])
        if BOTS.search(r["ua"]) or (r["day"], r["ip"]) in scanners or r["method"] != "GET" or key not in real:
            continue
        if r["ip"] not in geo:
            geo[r["ip"]] = region(r["ip"])
        country, province, city, isp = geo[r["ip"]]
        if CLOUD.search(isp):
            if r["path"] in PAGES and r["status"] in (200, 304):
                cloud.add(key)
            continue
        v = visits.get(key)
        if v is None:
            kind, agent = device_of(r["ua"])
            v = visits[key] = {"first": r["when"], "last": r["when"], "pages": [], "pv": 0, "back": False,
                               "source": None, "from": "", "device": kind, "agent": agent,
                               "place": place(country, province, city), "isp": isp or "未知", "hl": 0, "full": 0}
        v["last"] = max(v["last"], r["when"])
        v["first"] = min(v["first"], r["when"])
        if r["path"] in PAGES and r["status"] in (200, 304):
            v["pv"] += 1
            name = PAGES[r["path"]]
            if not v["pages"] or v["pages"][-1] != name:
                v["pages"].append(name)
            v["back"] = v["back"] or r["status"] == 304
            if v["source"] is None:
                v["source"] = source_of(r["ua"], r["ref"])
            v["from"] = v["from"] or from_tag(r["query"])
            continue
        m = SEG.match(r["path"])
        if m and r["status"] in (200, 206, 304):
            video, n = m.group(1), int(m.group(2))
            kind = "hl" if "highlight" in video else "full"
            if video not in ends:
                ends[video] = last_segment(video)
            done = ends[video] is not None and n >= ends[video] - 1
            v[kind] = max(v[kind], 2 if done else 1)       # 1 = 点开，2 = 看到结尾
            continue
        m = MP4.match(r["path"])
        if m and r["status"] in (200, 206):
            k = "hl" if "highlight" in m.group(1) else "full"
            v[k] = max(v[k], 1)

    mail = Counter(r["day"] for r in parse(MAIL_LOG) if r["path"] == "/mail-log" and "r=ok" in r["url"])
    days = defaultdict(list)
    for (day, _, _), v in visits.items():
        fast = v["pv"] >= 4 and (v["last"] - v["first"]).total_seconds() < 60
        if fast:                                          # 1 分钟内连翻 4 页以上，是程序不是人
            cloud.add((day, "fast", id(v)))
        elif v["pv"]:                                     # 只加载了文件、没打开页面的不算一次访问
            days[day].append({
                "t": v["first"].strftime("%H:%M"), "min": round((v["last"] - v["first"]).total_seconds() / 60),
                "pages": v["pages"], "pv": v["pv"], "back": v["back"], "source": v["source"] or "直接打开",
                "from": v["from"], "device": v["device"], "agent": v["agent"], "place": v["place"],
                "isp": v["isp"], "hl": v["hl"], "full": v["full"]})
    out = {}
    for day in set(days) | set(mail) | {k[0] for k in cloud}:
        out[day] = {"visits": sorted(days.get(day, []), key=lambda x: x["t"]), "mail": mail.get(day, 0),
                    "cloud": sum(1 for k in cloud if k[0] == day)}
    return out


def merge(fresh):
    try:
        with open(STORE) as f:
            store = json.load(f)
    except (OSError, ValueError):
        store = {}
    store = {k: v for k, v in store.items() if "visits" in v}      # 旧格式的汇总直接丢掉，按日志重算
    for day, v in fresh.items():
        old = store.get(day)
        # 最早那天的日志可能已被轮转删掉一部分：新算出来的比存下的少，就保留旧的
        if not old or len(v["visits"]) >= len(old["visits"]):
            store[day] = v
    cutoff = (dt.datetime.now(TZ).date() - dt.timedelta(days=KEEP_DAYS)).isoformat()
    store = {k: v for k, v in sorted(store.items()) if k >= cutoff}
    os.makedirs(os.path.dirname(STORE), exist_ok=True)
    tmp = STORE + ".tmp"
    with open(tmp, "w") as f:
        json.dump(store, f, ensure_ascii=False)
    os.replace(tmp, STORE)
    return store


# ---------- 页面 ----------
E = html.escape


def bars(counter, empty="这段时间还没有数据", limit=8):
    if not counter:
        return f'<p class="empty">{empty}</p>'
    top = counter.most_common(limit)
    peak = top[0][1] or 1
    items = "".join(
        f'<li><span class="name" title="{E(k)}">{E(k)}</span>'
        f'<span class="track"><span class="bar" style="width:{max(2, round(v / peak * 100))}%"></span></span>'
        f'<span class="num">{v}</span></li>' for k, v in top)
    return f'<ul class="hbars">{items}</ul>'


def watched(v):
    out = []
    for k, name in (("hl", "精华版"), ("full", "完整实录")):
        if v.get(k) == 2:
            out.append(f"{name}看到结尾")
        elif v.get(k) == 1:
            out.append(f"点开{name}")
    return out


def visit_row(day, v):
    stay = "不到 1 分钟" if v["min"] < 1 else f"约 {v['min']} 分钟"
    tags = []
    if v["from"]:
        tags.append(f'<span class="tag tag--from">专属链接：{E(v["from"])}</span>')
    if v["back"]:
        tags.append('<span class="tag">回访</span>')
    what = " → ".join(v["pages"]) + "".join(f" · {w}" for w in watched(v))
    md = f"{int(day[5:7])}/{int(day[8:10])}"
    return (f'<li><div class="v1"><span class="when">{md} {v["t"]}</span><span>{E(v["place"])}</span>'
            f'<span class="muted">{E(v["isp"])}</span><span class="muted">{E(v["device"])} · {E(v["agent"] or "未知")}</span>'
            f'<span class="muted">从{E(v["source"])}</span>{"".join(tags)}</div>'
            f'<div class="v2">{E(what)}<span class="muted"> · {stay}</span></div></li>')


def render(store):
    now = dt.datetime.now(TZ)
    today = now.date()
    dates = [(today - dt.timedelta(days=i)).isoformat() for i in range(29, -1, -1)]
    d30 = [store.get(d) for d in dates]
    d7 = d30[-7:]

    def visits(rows):
        return [v for r in rows if r for v in r["visits"]]

    v1, v7, v30 = visits(d30[-1:]), visits(d7), visits(d30)
    pv = lambda vs: sum(v["pv"] for v in vs)
    first_day = min([k for k, v in store.items() if v.get("visits")] or [today.isoformat()])
    peak = max([len(r["visits"]) for r in d30 if r] + [1])

    cols = []
    for i, (d, r) in enumerate(zip(dates, d30)):
        n, p = (len(r["visits"]), pv(r["visits"])) if r else (0, 0)
        label = f"{int(d[5:7])}月{int(d[8:10])}日：{n} 次访问，{p} 次浏览"
        tick = f'<span class="tick">{int(d[5:7])}/{int(d[8:10])}</span>' if i % 5 == 4 or i == 29 else ""
        cap = f'<span class="cap">{n}</span>' if n and (n == peak or i == 29) else ""
        cols.append(f'<div class="col" tabindex="0" aria-label="{label}" data-tip="{label}">'
                    f'<span class="bar" style="height:{round(n / peak * 100) if n else 0}%">{cap}</span>{tick}</div>')

    hours = Counter(int(v["t"][:2]) for v in v30)
    hpeak = max(hours.values() or [1])
    hcols = "".join(
        f'<div class="col" tabindex="0" aria-label="{h} 点：{hours.get(h, 0)} 次访问" data-tip="{h}:00–{h}:59：{hours.get(h, 0)} 次访问">'
        f'<span class="bar" style="height:{round(hours.get(h, 0) / hpeak * 100)}%"></span>'
        + (f'<span class="tick">{h}:00</span>' if h % 6 == 0 else "") + '</div>' for h in range(24))

    tagged = defaultdict(list)
    for d, r in zip(dates, d30):
        for v in (r or {}).get("visits", []):
            if v["from"]:
                tagged[v["from"]].append((d, v))
    if tagged:
        trs = "".join(
            f"<tr><td>{E(tag)}</td><td>{len(vs)}</td><td>{int(vs[-1][0][5:7])}/{int(vs[-1][0][8:10])} {vs[-1][1]['t']}</td>"
            f"<td>{E(' / '.join(sorted({p for _, v in vs for p in v['pages']})))}"
            f"{E(''.join(' · ' + w for w in sorted({w for _, v in vs for w in watched(v)})))}</td></tr>"
            for tag, vs in sorted(tagged.items(), key=lambda kv: kv[1][-1][0] + kv[1][-1][1]["t"], reverse=True))
        tagged_html = (f'<table><thead><tr><th>标记</th><th>访问次数</th><th>最近一次</th><th>看了什么</th></tr></thead>'
                       f'<tbody>{trs}</tbody></table>')
    else:
        tagged_html = '<p class="empty">还没有人通过专属链接访问。</p>'

    recent = [(d, v) for d, r in zip(dates, d30) for v in (r or {}).get("visits", [])]
    recent.sort(key=lambda dv: dv[0] + dv[1]["t"], reverse=True)
    rows = "".join(visit_row(d, v) for d, v in recent[:60]) or '<li class="empty">还没有访问记录。</li>'
    table = "".join(
        f"<tr><td>{d}</td><td>{len(r['visits']) if r else 0}</td><td>{pv(r['visits']) if r else 0}</td>"
        f"<td>{r['mail'] if r else 0}</td><td>{r['cloud'] if r else 0}</td></tr>"
        for d, r in reversed(list(zip(dates, d30))))
    hl = Counter(v["hl"] for v in v7)
    full = Counter(v["full"] for v in v7)
    cloud7 = sum(r["cloud"] for r in d7 if r)

    def tile(label, value, note=""):
        return f'<div class="tile"><div class="label">{label}</div><div class="value">{value}</div><div class="note">{note}</div></div>'

    return f"""<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>访问统计 · liuliang.xin</title>
<style>
:root, .viz-root {{ color-scheme: light; --surface-1: #ffffff; --page: #f6f6f4; --text-primary: #191919; --text-secondary: #666666;
  --line: #e6e6e3; --series-1: #257de0; --tag: #e3eefc; }}
@media (prefers-color-scheme: dark) {{ :root, .viz-root {{ color-scheme: dark; --surface-1: #191919; --page: #111111; --text-primary: #efefef;
  --text-secondary: #9c9c9c; --line: #2e2e2e; --series-1: #338ced; --tag: #1d2a3a; }} }}
* {{ box-sizing: border-box; }}
body {{ margin: 0; background: var(--page); }}
.viz-root {{ max-width: 920px; margin: 0 auto; padding: 32px 20px 56px; color: var(--text-primary);
  font: 15px/1.6 -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }}
h1 {{ margin: 0; font-size: 22px; }}
.meta {{ margin: 4px 0 24px; color: var(--text-secondary); font-size: 13px; }}
.meta a {{ color: inherit; }}
section {{ margin: 0 0 16px; padding: 20px; background: var(--surface-1); border: 1px solid var(--line); border-radius: 14px; }}
h2 {{ margin: 0 0 14px; font-size: 16px; }}
h2 small {{ margin-left: 6px; color: var(--text-secondary); font-size: 12.5px; font-weight: 400; }}
.tiles {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 16px; }}
.tile {{ padding: 16px; background: var(--surface-1); border: 1px solid var(--line); border-radius: 14px; }}
.tile .label {{ color: var(--text-secondary); font-size: 13px; }}
.tile .value {{ margin-top: 4px; font-size: 30px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }}
.tile .note {{ min-height: 1.4em; color: var(--text-secondary); font-size: 12px; }}
.cols {{ position: relative; display: flex; align-items: flex-end; gap: 2px; height: 170px; padding-bottom: 22px; border-bottom: 1px solid var(--line); }}
.cols--short {{ height: 110px; }}
.col {{ position: relative; flex: 1; display: flex; justify-content: center; align-items: flex-end; height: 100%; outline: none; }}
.col .bar {{ position: relative; width: 100%; max-width: 24px; background: var(--series-1); border-radius: 4px 4px 0 0; }}
.col .cap {{ position: absolute; bottom: 100%; left: 50%; transform: translateX(-50%); padding-bottom: 2px; font-size: 12px; font-variant-numeric: tabular-nums; }}
.col .tick {{ position: absolute; bottom: -20px; color: var(--text-secondary); font-size: 11px; white-space: nowrap; }}
.col:hover::after, .col:focus::after {{ content: attr(data-tip); position: absolute; bottom: calc(100% - 8px); left: 50%; z-index: 2;
  transform: translateX(-50%); padding: 6px 10px; color: var(--surface-1); background: var(--text-primary); border-radius: 8px; font-size: 12px; white-space: nowrap; pointer-events: none; }}
.col:nth-child(-n+3):hover::after, .col:nth-child(-n+3):focus::after {{ left: 0; transform: none; }}
.col:nth-last-child(-n+3):hover::after, .col:nth-last-child(-n+3):focus::after {{ left: auto; right: 0; transform: none; }}
.col:hover .bar, .col:focus .bar {{ opacity: .8; }}
.grid2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 16px; }}
.grid2 section {{ margin: 0; }}
.hbars {{ margin: 0; padding: 0; list-style: none; }}
.hbars li {{ display: grid; grid-template-columns: 8.5em 1fr 2.5em; align-items: center; gap: 10px; margin: 8px 0; font-size: 14px; }}
.hbars .name {{ overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }}
.hbars .track {{ height: 14px; }}
.hbars .bar {{ display: block; height: 100%; background: var(--series-1); border-radius: 0 4px 4px 0; }}
.hbars .num {{ text-align: right; font-variant-numeric: tabular-nums; }}
.video p {{ margin: 6px 0; }}
.video b {{ font-size: 20px; font-variant-numeric: tabular-nums; }}
.visits {{ margin: 0; padding: 0; list-style: none; }}
.visits li {{ padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }}
.visits li:last-child {{ border-bottom: 0; }}
.v1 {{ display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 12px; }}
.v2 {{ margin-top: 2px; }}
.when {{ font-weight: 600; font-variant-numeric: tabular-nums; }}
.muted {{ color: var(--text-secondary); }}
.tag {{ padding: 0 8px; color: var(--text-secondary); background: var(--line); border-radius: 999px; font-size: 12px; }}
.tag--from {{ color: var(--text-primary); background: var(--tag); }}
.empty, .fine {{ color: var(--text-secondary); font-size: 13px; }}
.fine li {{ margin: 6px 0; }}
.fine b {{ color: var(--text-primary); font-weight: 500; }}
.fine code {{ padding: 1px 5px; background: var(--line); border-radius: 4px; }}
details {{ margin-top: 14px; font-size: 13px; }}
summary {{ cursor: pointer; color: var(--text-secondary); }}
.scroll {{ overflow-x: auto; }}
table {{ width: 100%; margin-top: 8px; border-collapse: collapse; font-size: 14px; font-variant-numeric: tabular-nums; }}
th, td {{ padding: 7px 10px 7px 0; text-align: left; border-bottom: 1px solid var(--line); vertical-align: top; }}
th {{ color: var(--text-secondary); font-weight: 400; font-size: 13px; }}
@media (max-width: 640px) {{ .grid2 {{ grid-template-columns: 1fr; }} .tile .value {{ font-size: 26px; }} }}
</style></head>
<body><main class="viz-root">
<h1>访问统计</h1>
<p class="meta">liuliang.xin · 更新于 {now:%Y-%m-%d %H:%M}（每 10 分钟更新）· 从 {first_day} 开始统计 · 只算真人访客 · <a href="detail.html">英文详细报表</a></p>

<div class="tiles">
{tile("今天", len(v1), f"次访问 · {pv(v1)} 次浏览")}
{tile("最近 7 天", len(v7), f"次访问 · {pv(v7)} 次浏览")}
{tile("最近 30 天", len(v30), f"次访问 · {pv(v30)} 次浏览")}
{tile("专属链接", sum(1 for v in v30 if v["from"]), "最近 30 天的访问")}
{tile("网站留言", sum(r["mail"] for r in d30 if r), "最近 30 天")}
</div>

<section>
<h2>专属链接 <small>最近 30 天 · 发链接时在后面加 ?from=标记</small></h2>
<div class="scroll">{tagged_html}</div>
</section>

<section>
<h2>访问明细 <small>最近 60 次 · 只显示大概地区和网络，不保存 IP</small></h2>
<ul class="visits">{rows}</ul>
</section>

<section>
<h2>最近 30 天，每天的访问次数</h2>
<div class="cols" role="img" aria-label="最近 30 天每天的访问次数柱状图，具体数字见下方数据表">{"".join(cols)}</div>
<details><summary>查看每天的数据表</summary><div class="scroll">
<table><thead><tr><th>日期</th><th>访问</th><th>浏览</th><th>留言</th><th>排除的程序访问</th></tr></thead><tbody>{table}</tbody></table></div></details>
</section>

<div class="grid2">
<section><h2>来自哪里 <small>最近 7 天</small></h2>{bars(Counter(v["place"] for v in v7))}</section>
<section><h2>用什么网络 <small>最近 7 天</small></h2>{bars(Counter(v["isp"] for v in v7))}</section>
<section><h2>从哪里打开 <small>最近 7 天</small></h2>{bars(Counter(v["source"] for v in v7))}</section>
<section><h2>用什么设备 <small>最近 7 天</small></h2>{bars(Counter(f'{v["device"]} · {v["agent"] or "未知"}' for v in v7))}</section>
<section><h2>看了哪些页面 <small>最近 7 天</small></h2>{bars(Counter(p for v in v7 for p in v["pages"]))}</section>
<section class="video"><h2>演示视频 <small>最近 7 天</small></h2>
<p>90 秒精华版：<b>{hl[1] + hl[2]}</b> 人点开，<b>{hl[2]}</b> 人看到结尾</p>
<p>10 分钟完整实录：<b>{full[1] + full[2]}</b> 人点开，<b>{full[2]}</b> 人看到结尾</p>
<p class="fine">「看到结尾」按视频最后几秒有没有被加载来算，是近似值。</p></section>
</div>

<section>
<h2>一般几点来 <small>最近 30 天 · 北京时间</small></h2>
<div class="cols cols--short" role="img" aria-label="一天 24 小时的访问分布">{hcols}</div>
</section>

<section class="fine"><h2>这些数字是怎么算的</h2><ul>
<li><b>一次访问</b>：同一天里，同一网络、同一浏览器算一次。同一个人隔天再来会算两次；「回访」表示浏览器里有本站的缓存，说明以前来过。</li>
<li><b>只算真人</b>：打开时加载过图片、样式等资源的才计入（简单的爬虫只抓网页本身）；来自云服务商机房的访问（多半是会执行脚本的爬虫，也包括微信转发链接时腾讯服务器的安全检查）、1 分钟内连翻 4 页以上的，也不算，最近 7 天一共排除了 {cloud7} 次。所以数字偏保守、不会虚高。</li>
<li><b>地区和网络</b>：由 IP 在服务器本机查离线地址库得到，只精确到城市；用 VPN、代理或公司专线的访客，显示的是出口所在地。</li>
<li><b>从哪里打开</b>：微信、飞书里点开链接一般不带来源，按打开它的 App 计入；「直接打开」是输入网址、书签，或从其他 App 打开。</li>
<li><b>专属链接</b>：想知道某个人有没有看，就发 <code>liuliang.xin/?from=标记</code>，比如 <code>?from=字节-HR</code>。标记用你自己认得出的词；对方能看到链接，别写对方不想被看到的内容。</li>
<li><b>停留时间</b>：同一次访问里第一个和最后一个请求之间的时间，只是估算；只看了一页、没有别的操作，会显示「不到 1 分钟」。</li>
<li>只保存每天的汇总和每次访问的大概信息，不保存任何 IP；最多保留 90 天。打开履历、邮件、项目这些弹窗不会产生新的记录。</li>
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

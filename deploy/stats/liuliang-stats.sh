#!/bin/sh
# 访问统计：用 GoAccess 把本站的 Nginx 日志生成一页 HTML 报告，放在 https://liuliang.xin/stats/（有密码）。
# 由 /etc/cron.d/liuliang-stats 每 10 分钟运行一次。数据库持久保存，日志按天轮转也不会丢历史，保留 90 天。
# IP 做匿名化（只保留前几段），爬虫不计入。HLS 分段、字体、图片算作静态资源，不混进页面访问量。
set -eu
LOG=/www/wwwlogs/liuliang.xin.log
DB=/var/lib/goaccess-liuliang
OUT=/www/wwwroot/liuliang-stats
[ -s "$LOG" ] || exit 0
mkdir -p "$DB" "$OUT"
goaccess "$LOG" \
  --log-format=COMBINED \
  --persist --restore --db-path="$DB" --keep-last=90 \
  --anonymize-ip --ignore-crawlers \
  --static-file=.ts --static-file=.m3u8 --static-file=.woff2 --static-file=.webp --static-file=.ico --static-file=.mp4 \
  --html-report-title="liuliang.xin 访问统计" \
  --no-global-config \
  -o "$OUT/report.tmp.html"
mv -f "$OUT/report.tmp.html" "$OUT/index.html"

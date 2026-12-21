#!/bin/zsh
# 构建并发布，服务器保留最近 5 个版本
# 用法：zsh scripts/deploy.sh            构建并发布
#       zsh scripts/deploy.sh --dry-run  只列出会变的文件，不上传
set -e
DRY=0; [ "$1" = "--dry-run" ] && DRY=1
SRC=${0:A:h:h}
# 服务器地址放在 .deploy-host（不提交），或用 DEPLOY_HOST
HOST=${DEPLOY_HOST:-$(cat "${0:A:h:h}/.deploy-host" 2>/dev/null)}
[ -n "$HOST" ] || { echo "缺少服务器地址：写进 .deploy-host 或设置 DEPLOY_HOST"; exit 1; }
REMOTE=/www/wwwroot/liuliang-site
BUILD=${TMPDIR:-/tmp}/liuliang-site-dist
R=$(date +%Y%m%d-%H%M%S)

rm -rf $BUILD; mkdir -p $BUILD
# 只上传网站本身
rsync -a \
  --exclude '.DS_Store' --exclude '.claude' --exclude '*.bak*' \
  --exclude '.git' --exclude '.gitignore' --exclude '.deploy-host' --exclude 'LICENSE' \
  --exclude 'archive' --exclude 'deploy' --exclude 'scripts' --exclude 'server' --exclude 'README.md' --exclude 'AGENTS.md' --exclude 'CLAUDE.md' --exclude 'GEMINI.md' \
  --exclude 'assets/videos/ahs-feishu-demo.mp4' --exclude 'assets/videos/ahs-feishu-demo-web.mp4' \
  $SRC/ $BUILD/

node $SRC/scripts/prerender.mjs $BUILD
node $SRC/scripts/cache-bust.mjs $BUILD

for f in $BUILD/assets/js/*.js; do
  npx -y esbuild@0.24.0 $f --minify --target=es2020 --charset=utf8 --log-level=warning --outfile=$f --allow-overwrite
done
for f in $BUILD/assets/css/*.css; do
  npx -y esbuild@0.24.0 $f --minify --charset=utf8 --log-level=warning --outfile=$f --allow-overwrite
done
find $BUILD -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.svg' -o -name '*.xml' -o -name '*.txt' \) -exec gzip -9 -kf {} \;

# 放开读权限，否则 Nginx 会报 403
chmod -R u=rwX,go=rX $BUILD

if [ $DRY = 1 ]; then
  echo "和线上相比会变的文件（不含 .gz）："
  rsync -rlpn --checksum --delete -i $BUILD/ $HOST:$REMOTE/current/ | grep -v '\.gz$' | grep -v '^\.d\.\.t' | awk '{print "  " $1 "  " $2}'
  exit 0
fi

ssh $HOST "mkdir -p $REMOTE/releases/$R"
# 没变的文件硬链接上一个版本；不带 -o/-g，否则无法复用
rsync -rlptz --delete --link-dest=$REMOTE/current/ $BUILD/ $HOST:$REMOTE/releases/$R/
ssh $HOST "cd $REMOTE && chown -R www:www releases/$R && ln -sfn releases/$R current && ls -1t releases | tail -n +6 | sed 's#^#releases/#' | xargs -r rm -rf && echo deployed $R"

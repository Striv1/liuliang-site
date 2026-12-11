#!/bin/zsh
# 构建并发布到服务器：压缩 JS/CSS、预生成 gzip，上传为新版本后原子切换 current 软链，保留最近 5 个版本。
# 用法：zsh scripts/deploy.sh
set -e
SRC=${0:A:h:h}                       # 项目根目录
# 服务器地址（如 root@1.2.3.4）放在项目根目录的 .deploy-host 里，这个文件不提交到 git；也可以用 DEPLOY_HOST 环境变量
HOST=${DEPLOY_HOST:-$(cat "${0:A:h:h}/.deploy-host" 2>/dev/null)}
[ -n "$HOST" ] || { echo "缺少服务器地址：写进 .deploy-host 或设置 DEPLOY_HOST"; exit 1; }
REMOTE=/www/wwwroot/liuliang-site
BUILD=${TMPDIR:-/tmp}/liuliang-site-dist
R=$(date +%Y%m%d-%H%M%S)

rm -rf $BUILD; mkdir -p $BUILD
# 只发布网站本身：开发工具、服务端代码、部署配置和归档文件都不上传
rsync -a \
  --exclude '.DS_Store' --exclude '.claude' --exclude '*.bak*' \
  --exclude '.git' --exclude '.gitignore' --exclude '.deploy-host' --exclude 'LICENSE' \
  --exclude 'archive' --exclude 'deploy' --exclude 'scripts' --exclude 'server' --exclude 'README.md' \
  --exclude 'assets/videos/ahs-feishu-demo.mp4' --exclude 'assets/videos/ahs-feishu-demo-web.mp4' \
  $SRC/ $BUILD/
# 上面两个视频页面没用到：前者是生成 HLS 的原片，只留在本机

# 把正文和结构化数据预渲染进首页 HTML（搜索引擎、链接预览、不跑脚本时可读）
node $SRC/scripts/prerender.mjs $BUILD

for f in $BUILD/assets/js/*.js; do
  npx -y esbuild@0.24.0 $f --minify --target=es2020 --charset=utf8 --log-level=warning --outfile=$f --allow-overwrite
done
npx -y esbuild@0.24.0 $BUILD/assets/css/main.css --minify --charset=utf8 --log-level=warning --outfile=$BUILD/assets/css/main.css --allow-overwrite
find $BUILD -type f \( -name '*.html' -o -name '*.js' -o -name '*.css' -o -name '*.svg' -o -name '*.xml' -o -name '*.txt' \) -exec gzip -9 -kf {} \;

ssh $HOST "mkdir -p $REMOTE/releases/$R"
# 没变的文件（主要是视频）直接硬链接上一个版本，不重传也不多占空间。
# 不带 -o/-g：属主统一由下面的 chown 设置，否则属主不同会导致无法复用。
rsync -rlptz --delete --link-dest=$REMOTE/current/ $BUILD/ $HOST:$REMOTE/releases/$R/
ssh $HOST "cd $REMOTE && chown -R www:www releases/$R && ln -sfn releases/$R current && ls -1t releases | tail -n +6 | sed 's#^#releases/#' | xargs -r rm -rf && echo deployed $R"

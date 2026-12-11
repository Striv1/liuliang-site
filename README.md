# 刘梁 · 个人网站

纯静态站点，无构建依赖；部署时用 esbuild 压缩并预生成 gzip。

## 关于这个仓库

这是 [liuliang.xin](https://liuliang.xin) 的全部源码。一个人的名片网站，也是一次把小东西做完整的练习：

- **纯静态、无框架、无构建依赖**：改 `assets/js/site-content.js` 就能改全站内容；部署时用 esbuild 压缩、预生成 gzip，
  再把正文和 JSON-LD 预渲染进 HTML（`scripts/prerender.mjs`），搜索引擎和链接预览不跑脚本也能读到。
- **演示视频自适应播放**：HLS 三档（原画 / 1600 / 960），原画档只封装不重压；iPhone 微信和飞书走原生播放，
  其他浏览器用本地固定版本的 hls.js，都不行时回退 MP4（`scripts/prepare-demo-hls.py`、`assets/js/demo-player.js`）。
- **邮件表单双通道**：先走自己服务器的国内直发（`server/mail-relay/`，163 SMTP），失败再走 Web3Forms；
  带蜜罐防机器人，日志只记结果代码、不记内容。
- **原子发布**：每次上传成新版本目录，没变的文件硬链接复用上一版，最后切换软链，保留最近 5 个版本可回滚（`scripts/deploy.sh`）。
- **自托管访问统计**：GoAccess 读 Nginx 日志，IP 匿名化，前端没有任何统计脚本（`deploy/stats/`）。
- **细节**：深浅色无闪烁切换、键盘可用的弹窗与焦点归还、`prefers-reduced-motion`、照片发布前去掉 EXIF/GPS。

演示视频体积太大，没有放进仓库。代码以 MIT 授权；文案、照片、截图等个人内容保留所有权利，详见 [LICENSE](LICENSE)。

线上地址：https://liuliang.xin/（旧个人站链接会跳转，保留原页面路径和查询参数）。

## 目录结构

```
liuliang-site/
├── index.html                    中文首页
├── en.html                       英文首页
├── 404.html                      找不到页面时的提示页（nginx error_page）
├── robots.txt / sitemap.xml      给搜索引擎
├── favicon.ico                   站点图标（另有 brand/favicon-32.png、apple-touch-icon.png）
├── assets/
│   ├── css/
│   │   └── main.css              全站样式
│   ├── js/
│   │   ├── theme-init.js         在样式加载前恢复深浅色，避免闪烁（放在 <head>）
│   │   ├── site-content.js       全站内容：文案、履历、项目、相册（改内容只改这里）
│   │   ├── app.js                渲染页面，履历 / 邮件 / 项目 / 相册弹窗与路由
│   │   ├── sound-effects.js      交互音效（Web Audio 实时合成）
│   │   └── glass-background.js   磨砂玻璃背景（WebGL）
│   ├── fonts/                    自托管字体子集（woff2）
│   └── images/
│       ├── brand/                头像、X 横幅、签名标记、分享封面 og-cover.jpg
│       ├── hero/                 首屏封面及其模糊占位图
│       ├── projects/
│       │   ├── icons/            项目图标（<项目>.svg）
│       │   └── screenshots/      项目截图（<项目>-<序号>.webp）
│       └── albums/
│           └── <yyyy-mm-事件>/   相册：photo-<序号>.webp 与 photo-<序号>-thumb.webp
├── server/
│   └── mail-relay/               邮件转发服务（163 SMTP）及 systemd 单元，部署在 /opt/liuliang-mail
├── deploy/
│   └── nginx/                    nginx location 配置（服务器上 include 的同一份）
├── scripts/
│   ├── deploy.sh                 构建并发布到服务器
│   └── prerender.mjs             部署时把正文和 JSON-LD 预渲染进首页 HTML
└── archive/                      暂不使用的素材，不会发布
```

## 命名约定

- 文件和目录一律小写 kebab-case：`site-content.js`、`og-cover.jpg`。
- 图片按用途分目录，文件名写清内容，序号两位补零：`harness-01.webp`、`photo-03-thumb.webp`。
- 相册目录用 `年-月-事件`，如 `2026-06-kingdee-salon`，新相册照此新建一个目录，再在 `site-content.js` 的 `albums` 里加一项。
- 图片统一 webp（分享封面用 jpg，兼容各聊天应用）；照片发布前去掉 EXIF/GPS。

## 常用操作

本地预览：

```bash
python3 -m http.server 4173
```

发布到服务器：

```bash
zsh scripts/deploy.sh
```

主域名的 Nginx 配置见 `deploy/nginx/liuliang.xin.conf`，旧入口跳转见 `deploy/nginx/liuliang-site.redirect`。证书由服务器上的 Certbot 定时任务检查和续签，续签后自动重载 Nginx。

部署时 `scripts/prerender.mjs` 会把 `site-content.js` 的内容写进 `index.html` / `en.html` 的 `#root`，
供搜索引擎、链接预览和不跑脚本的环境读取；浏览器里 app.js 渲染后整体替换，源文件里的 HTML 保持不变。

访问统计：Nginx 把本站请求单独记一份日志，`deploy/stats/liuliang-stats.sh` 每 10 分钟更新一次，放在需要密码的 `/stats/` 下：
首页是 `liuliang-stats-zh.py` 生成的中文统计：访问明细、专属链接（`?from=标记`）、地区与网络、来源、设备、视频完成度。
只算真人（加载过页面资源、不来自云机房、不是 1 分钟内连翻多页）；IP 只在服务器本机用离线地址库
[ip2region](https://github.com/lionsoul2014/ip2region)（Apache-2.0 / MIT）转成省市和运营商，统计里不保存 IP。`detail.html` 是 GoAccess 英文详细报表。IP 匿名化、不计爬虫、保留 90 天，前端没有任何统计脚本。

`www.liuliang.xin` 跳转配置在 `deploy/nginx/liuliang.xin-www.conf`，启用步骤写在文件开头（先加 DNS，再扩证书）。

改了 JS / CSS 后，把 `index.html`、`en.html`、两个演示页和 `404.html` 里的 `?v=` 版本号一起改掉，浏览器才会拿到新文件。

## 演示视频

`ahs-demo.html` 与英文页共用 `assets/js/demo-player.js`，只有一个原生播放器。
iPhone 微信 / 飞书使用原生 HLS，并允许系统全屏播放；其他支持 HLS 的浏览器直接播放，
其余现代浏览器使用本地固定版本的 HLS.js（`assets/js/vendor/`，附许可证）。
无法播放 HLS 时在同一播放器回退到兼容 MP4。

HLS 三档分别为原片 2400 × 1508、1600 × 1006、960 × 604，均为 30 fps。
原片档仅重新封装，不重新压缩；低两档统一每 2 秒关键帧、每 4 秒分段，音轨一致。
播放器根据网络自动选择清晰度，最高可到原片，不按页面尺寸限制。

重新生成分段需要本机 FFmpeg / ffprobe：

```bash
python3 scripts/prepare-demo-hls.py assets/videos/ahs-hls-YYYYMMDD
```

演示页上方是 86 秒精华版（`ahs-highlight-20261210.mp4` 及其 HLS 目录），下方是完整实录。
精华版由原片剪辑并加了三张字卡，HLS 打包时把精华版作为第二个参数传给脚本：

```bash
python3 scripts/prepare-demo-hls.py assets/videos/ahs-highlight-hls-YYYYMMDD assets/videos/ahs-highlight-YYYYMMDD.mp4
```

每次使用新目录，并修改两个 HTML 中的 m3u8 地址，避免旧缓存混入新分段。
生成后检查三档分段时长与关键帧对齐、完整解码、播放和跳转进度，再上传所有分段后切换页面。
Nginx 须提供 `application/vnd.apple.mpegurl`（m3u8）和 `video/mp2t`（ts）类型。
桌面浏览器模拟不代表 iPhone 微信真机验收。

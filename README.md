# 刘梁 · 个人网站

[liuliang.xin](https://liuliang.xin) 的源码。一张名片，几篇笔记，一段演示视频。

## 怎么做的

HTML、CSS 和原生 JavaScript，没有框架。首页的文案、履历和项目都在 `assets/js/site-content.js`，笔记一篇一个 HTML 文件。

## 目录

- `index.html`、`en.html`：中英文首页
- `notes/`：笔记，`notes/en/` 是英文版
- `ahs-demo.html`、`ahs-demo-en.html`：演示视频页
- `assets/`：样式、脚本、字体、图片
- `scripts/`：发布和测试

## 本地看

```bash
python3 -m http.server 8961
```

打开 http://localhost:8961 就能看。演示视频太大，没有放进来。

## 授权

代码用 MIT 授权。文案、照片和截图不在内，保留所有权利，详见 [LICENSE](LICENSE)。

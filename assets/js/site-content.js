// 网站的全部内容都在这个文件里，改这里就够了。
window.SITE = {
  zh: {
    greeting: "我是",
    name: "刘梁",
    bio: "白天，我在企业现场让 AI 真的用起来：\n把业务听明白，把知识理清楚，再让它替人把事做完。\n黄昏，我把自己交给一片湖，看太阳把一天慢慢收走。\n大多数好念头，都是那时候从背后走过来的。",
    note: "出来走走",
    proof: "90 秒实测：AI 为什么给出两份名单？",
    socialsLabel: "社交链接",
    projectsLabel: "项目",
    shotLabel: "截图",
    switchTo: { label: "EN", href: "en.html", title: "English" },
    github: { sub: "我的 GitHub" },
    x: { following: "正在关注", followers: "关注者" },
    wechat: { label: "微信", sub: "微信扫一扫，加我好友", tip: "在微信里打开时，长按二维码即可识别" },
    mailSub: "来打个招呼",
    copied: "已复制",
    // 发邮件的弹窗
    mail: {
      open: "邮件", title: "写邮件", subject: "标题", subjectHint: "选填", message: "想聊点什么，写在这里",
      from: "邮箱", fromHint: "留个邮箱，我会回复到这里", badEmail: "这个邮箱格式好像不太对", send: "发送", sending: "发送中", done: "好的",
      sentTitle: "邮件已发出", sentText: "谢谢你的来信，我会尽快回复到", close: "关闭",
      needMessage: "先写点什么吧", needEmail: "留个邮箱，我才能回复你",
      failed: "没发出去。可以直接写信到 ", or: "，或", fallback: "用邮件 App 发送", resumeSubject: "想要一份完整履历",
    },
    darkMode: "切换为深色",
    lightMode: "切换为浅色",
    soundOn: "开启声音",
    soundOff: "关闭声音",
    // 点开作品后的卡片
    work: { hint: "点开看看", visit: "打开项目", shot: "截图", photo: "照片", watch: "90 秒看结果", media: "演示与现场", mediaShort: "演示", backToMedia: "返回演示与现场", count: (n) => `${n} 张` },
    cv: {
      open: "履历",
      title: "履历",
      close: "关闭",
      role: "FDE 工程师 · 把大模型带进企业现场",
      summary: "4 年+ ToB 数字化经验。从听懂业务到上线交付，一路跟到 AI 真的替人把活干完。",
      jobs: [
        { time: "2026.07 — 至今", org: "爱化身科技（北京）", role: "FDE 工程师", note: "驻场企业客户，把大模型落进真实的业务流程。" },
        { time: "2026.05 — 2026.07", org: "金蝶国际软件集团", sub: "中科国软", role: "AI 应用落地 / FDE", note: "企业微信 AI 建单：逐项录入变成「一次描述 + 一次确认」。" },
        { time: "2023.05 — 2026.05", org: "中国旅游集团", sub: "中旅汽车", role: "IT 规划与项目管理", note: "14 个月落地客运信息系统，推动 105 项需求上线。" },
        { time: "2022.02 — 2023.05", org: "伊顿国际教育集团", role: "测试开发工程师", note: "支撑 7+ 个项目交付，推动解决 113+ 个缺陷。" },
      ],
      schoolLabel: "教育",
      school: "东北师范大学 · 计算机科学与技术 · 本科",
      skillsLabel: "技术",
      skills: ["Ontology", "RAG", "Agent", "私有化部署"],
      toolsLabel: "工具",
      tools: ["Claude Code", "Codex", "Cursor", "Protégé"],
      more: "要完整版简历，发邮件给我",
    },
  },
  en: {
    greeting: "i'm",
    name: "liu liang",
    bio: "by day, i make ai truly useful inside companies, until it finishes real work.\nat dusk, i hand myself to a lake and watch the sun put the day away.\nmost of my good ideas walk up behind me around then.",
    note: "out for a walk",
    proof: "90-second demo: why AI gave two shortlists",
    socialsLabel: "Social links",
    projectsLabel: "Projects",
    shotLabel: "screen",
    switchTo: { label: "中", href: "index.html", title: "中文" },
    github: { sub: "my github" },
    x: { following: "Following", followers: "Followers" },
    wechat: { label: "WeChat", sub: "scan with WeChat to add me", tip: "inside WeChat, long-press the code to scan it" },
    mailSub: "say hi",
    copied: "Copied",
    // the email dialog
    mail: {
      open: "Email", title: "Write an email", subject: "Subject", subjectHint: "Optional", message: "Write your message",
      from: "From", fromHint: "Your email, I'll reply here", badEmail: "That email doesn't look right", send: "Send", sending: "Sending", done: "Done",
      sentTitle: "Email sent", sentText: "Thanks for writing. I'll reply to", close: "Close",
      needMessage: "Write something first", needEmail: "Leave an email so I can reply",
      failed: "That didn't go through. Write to ", or: ", or ", fallback: "send with your mail app", resumeSubject: "Full résumé, please",
    },
    darkMode: "Switch to dark mode",
    lightMode: "Switch to light mode",
    soundOn: "Turn sound on",
    soundOff: "Turn sound off",
    work: { hint: "take a look", visit: "open project", shot: "screen", photo: "photo", watch: "Results in 90 s", media: "Demos & events", mediaShort: "demos", backToMedia: "Back to demos & events", count: (n) => `${n} photos` },
    cv: {
      open: "résumé",
      title: "résumé",
      close: "Close",
      role: "forward deployed engineer · bringing llms into real companies",
      summary: "4+ years in b2b digital work. from understanding the business to shipping, i stay until the ai actually does the work.",
      jobs: [
        { time: "2026.07 — now", org: "Aihuashen Technology", role: "FDE", note: "on site with enterprise clients, fitting llms into real workflows." },
        { time: "2026.05 — 2026.07", org: "Kingdee International Software Group", sub: "Zhongke Guoruan", role: "AI delivery / FDE", note: "an ai ticket assistant in wecom: one description, one confirm." },
        { time: "2023.05 — 2026.05", org: "China Tourism Group", sub: "CTG Coach", role: "IT planning & project lead", note: "shipped a coach system in 14 months, 105 requirements live." },
        { time: "2022.02 — 2023.05", org: "Eton International Education Group", role: "QA engineer", note: "supported 7+ project deliveries, resolved 113+ bugs." },
      ],
      schoolLabel: "school",
      school: "Northeast Normal University · B.Sc. Computer Science",
      skillsLabel: "stack",
      skills: ["Ontology", "RAG", "Agent", "Private deployment"],
      toolsLabel: "tools",
      tools: ["Claude Code", "Codex", "Cursor", "Protégé"],
      more: "email me for the full résumé",
    },
  },


  email: "decisicon@gmail.com",
  // 发邮件弹窗的发送服务：先走自己服务器的国内直发通道（api/mail，163 SMTP），不通再走 Web3Forms（免费，每月 250 封，access key 可以公开）
  contact: { direct: "api/mail", endpoint: "https://api.web3forms.com/submit", key: "d1765d3b-e333-4379-ad4a-19e085a637b0" },
  github: { handle: "Striv1", name: "LIANG", url: "https://github.com/Striv1", avatar: "assets/images/brand/avatar-github.webp" },
  // 微信：首页社交按钮第三个位置（GitHub、X、微信、邮件）。二维码图片换了就改这里
  wechat: { name: "六两", qr: "assets/images/brand/wechat-qr.webp" },
  // X：verified 为 true 时，悬停卡片的名字后面显示蓝 V。关注数不会自动更新，想更新或隐藏就改这里（删掉 following 和 followers 就不显示）
  x: {
    handle: "decisicon", name: "六两", verified: true, url: "https://x.com/decisicon", bio: "AI FDE | Work, Build & Life",
    avatar: "assets/images/brand/avatar.webp", banner: "assets/images/brand/x-banner.webp",
  },

  // url：项目的公开链接，留空时点击不跳转；icon：图标；shots：悬停时显示的截图；color：卡片和追踪框的颜色。
  projects: [
    {
      color: "47, 91, 234", url: "",
      icon: "assets/images/projects/icons/harness.svg",
      shots: ["assets/images/projects/screenshots/harness-01.webp", "assets/images/projects/screenshots/harness-02.webp"],
      zh: {
        name: "本体中心",
        short: "本体中心",
        thought: "搭一个本体要走很长的路：接入来源、设计语义、构建验收、发布问答。我想让每一步都查得到，停在哪里，一眼就看见。",
        credit: "二次开发",
      },
      en: {
        name: "Ontology Center",
        short: "ontology",
        thought: "building an ontology is a long walk: sources, semantics, acceptance, then answers. i wanted every step to be checkable, and where things stopped to be obvious at a glance.",
        credit: "custom development",
      },
    },
    {
      color: "104, 72, 220", url: "",
      icon: "assets/images/projects/icons/protege.svg",
      shots: ["assets/images/projects/screenshots/protege-01.webp", "assets/images/projects/screenshots/protege-02.webp"],
      zh: {
        name: "Protégé 本体助手",
        short: "本体助手",
        thought: "Protégé 很强，门槛也不低。如果本体旁边就坐着一个助手，可以问它，也可以让它提修改建议，改动当场显示，还能撤销，会轻松很多。",
        credit: "基于 Protégé 二次开发，界面全面汉化",
      },
      en: {
        name: "Protégé Assistant",
        short: "protégé",
        thought: "protégé is powerful, and not easy to start with. with a helper right beside the ontology, you can ask it, let it suggest edits, see changes at once and undo them. it gets much easier.",
        credit: "custom development on Protégé, fully localised into Chinese",
      },
    },
    {
      color: "22, 160, 110", url: "",
      icon: "assets/images/projects/icons/analyst.svg",
      shots: ["assets/images/projects/screenshots/analyst-01.webp", "assets/images/projects/screenshots/analyst-02.webp"],
      zh: {
        name: "AHS 分析助手",
        short: "分析助手",
        thought: "用大白话问数据，答案要追得到出处：查了哪张表、哪几行，一条条列出来。追不到来源的数字，我自己都不敢信。",
        credit: "二次开发 · 基于本体的可追溯问答",
      },
      en: {
        name: "AHS Analyst",
        short: "analyst",
        thought: "ask your data in plain words, and every answer has to trace back: which table, which rows, listed one by one. a number with no source is one i wouldn't trust myself.",
        credit: "custom development · traceable answers on an ontology",
      },
    },
    {
      color: "232, 130, 30", url: "",
      icon: "assets/images/projects/icons/ops.svg",
      shots: ["assets/images/projects/screenshots/ops-02.webp", "assets/images/projects/screenshots/ops-01.webp"],
      zh: {
        name: "AHS 本体运营台",
        short: "运营台",
        thought: "数据接进来，经过转换，映射成实体、关系、规则和动作。Agent 面对的不该是一堆表，而是一个讲得通的业务世界。",
        credit: "二次开发 · 从数据到智能体的运营台",
      },
      en: {
        name: "AHS Ontology Ops",
        short: "ops",
        thought: "data comes in, gets transformed, and maps to entities, links, rules and actions. agents shouldn't face a pile of tables, but a business world that makes sense.",
        credit: "custom development · from data to agents",
      },
    },
  ],
  demo: {
    zh: { page: "ahs-demo.html", title: "AHS × 飞书" },
    en: { page: "ahs-demo-en.html", title: "AHS × Feishu" },
  },
  // 活动相册：从演示与现场入口打开。
  // src：大图（约 1600px）；thumb：小图（约 360px，缩略条用）；zh/en：每张一句说明。
  albums: [
    {
      zh: { title: "金蝶灵基 · 客户观影沙龙", credit: "2026.06.06 · 主讲" },
      en: { title: "Kingdee Lingee · client salon", credit: "2026.06.06 · speaker" },
      photos: [
        { src: "assets/images/albums/2026-06-kingdee-salon/photo-01.webp", thumb: "assets/images/albums/2026-06-kingdee-salon/photo-01-thumb.webp", zh: "开场：灵基，企业 AI 操作系统", en: "the opening: lingee, an operating system for enterprise ai" },
        { src: "assets/images/albums/2026-06-kingdee-salon/photo-02.webp", thumb: "assets/images/albums/2026-06-kingdee-salon/photo-02-thumb.webp", zh: "企业现在真的缺 AI 吗？不缺工具，缺的是能进业务的底座", en: "do companies really lack ai? not tools. a foundation that gets into the work" },
        { src: "assets/images/albums/2026-06-kingdee-salon/photo-03.webp", thumb: "assets/images/albums/2026-06-kingdee-salon/photo-03-thumb.webp", zh: "散场前，和来的客户一起留个影", en: "a photo with everyone who came, before the lights went up" },
      ],
    },
  ],
};

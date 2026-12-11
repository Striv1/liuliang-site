#!/usr/bin/env python3
"""国内直发通道：网站的邮件表单先发到这里，再用 163 邮箱的 SMTP 转给你。

只监听本机 127.0.0.1:8787，由 nginx 转发 /liuliang/api/mail 过来。
配置在 /etc/liuliang-mail.env（只有 root 能读）：
    SMTP_USER=你的163邮箱@163.com
    SMTP_PASS=163 邮箱的 SMTP 授权码（不是登录密码）
    MAIL_TO=收信地址
没填授权码时返回 503，网页会自动改走 Web3Forms。
只在日志里记结果，不记邮件内容和邮箱。
"""
import json
import os
import re
import smtplib
import ssl
import sys
from email.message import EmailMessage
from email.utils import formataddr
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HOST, PORT = "127.0.0.1", 8787
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MAX_BODY = 20_000


def load_env(path="/etc/liuliang-mail.env"):
    env = {}
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env[k.strip()] = v.strip().strip('"').strip("'")
    except FileNotFoundError:
        pass
    return env


def log(msg):
    print(msg, file=sys.stderr, flush=True)


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):  # 默认的访问日志带 IP 和路径，交给 nginx 记
        pass

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        if length <= 0 or length > MAX_BODY:
            return self.reply(413, {"success": False, "message": "too large"})
        try:
            data = json.loads(self.rfile.read(length))
        except Exception:
            return self.reply(400, {"success": False, "message": "bad json"})

        if data.get("botcheck"):  # 隐藏的勾选框被勾了，是机器人；假装成功
            log("result=bot")
            return self.reply(200, {"success": True})

        message = str(data.get("message") or "").strip()[:8000]
        sender = str(data.get("email") or "").strip()[:200]
        subject = re.sub(r"[\r\n]+", " ", str(data.get("subject") or "").strip())[:150]
        if not message or not EMAIL_RE.match(sender):
            return self.reply(400, {"success": False, "message": "missing fields"})

        env = load_env(os.path.join(os.environ["CREDENTIALS_DIRECTORY"], "env") if os.environ.get("CREDENTIALS_DIRECTORY") else "/etc/liuliang-mail.env")
        user, password, to = env.get("SMTP_USER"), env.get("SMTP_PASS"), env.get("MAIL_TO")
        if not (user and password and to):
            log("result=not-configured")
            return self.reply(503, {"success": False, "message": "not configured"})

        mail = EmailMessage()
        mail["From"] = formataddr(("刘梁的网站", user))
        mail["To"] = to
        mail["Reply-To"] = sender  # 在邮箱里点“回复”就是回给对方
        mail["Subject"] = subject or "网站来信"
        mail.set_content(f"{message}\n\n——\n来自：{sender}\n")

        try:
            with smtplib.SMTP_SSL("smtp.163.com", 465, timeout=15, context=ssl.create_default_context()) as s:
                s.login(user, password)
                s.send_message(mail)
        except smtplib.SMTPAuthenticationError:
            log("result=auth-failed")
            return self.reply(502, {"success": False, "message": "smtp auth"})
        except Exception as e:
            log(f"result=smtp-error {type(e).__name__}")
            return self.reply(502, {"success": False, "message": "smtp error"})

        log("result=ok")
        return self.reply(200, {"success": True})


if __name__ == "__main__":
    log(f"mail relay listening on {HOST}:{PORT}")
    ThreadingHTTPServer((HOST, PORT), Handler).serve_forever()

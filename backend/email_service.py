"""
E-mail de boas-vindas, enviado em segundo plano (a API responde sem esperar).

Atenção: o plano grátis do Render BLOQUEIA as portas de e-mail (25, 465 e 587).
Lá, o envio por SMTP falha. Sem as variáveis MAIL_* o envio é só pulado,
sem erro. Para e-mail em produção, use um serviço por API HTTP (Resend, Brevo).
"""

import smtplib
from datetime import date
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from html import escape

from fastapi import BackgroundTasks

from config import EMAIL_CONFIGURADO, MAIL_FROM, MAIL_PASSWORD, MAIL_USERNAME

SERVIDOR_SMTP = "smtp.gmail.com"
PORTA_SMTP = 465  # SSL direto
SEGUNDOS_DE_ESPERA = 10


def enviar_agora(destinatario: str, assunto: str, corpo_html: str) -> None:
    try:
        mensagem = MIMEMultipart("alternative")
        mensagem["Subject"] = assunto
        mensagem["From"] = f"WF Restaurant <{MAIL_FROM}>"
        mensagem["To"] = destinatario
        mensagem.attach(MIMEText(corpo_html, "html", "utf-8"))

        with smtplib.SMTP_SSL(SERVIDOR_SMTP, PORTA_SMTP, timeout=SEGUNDOS_DE_ESPERA) as servidor:
            servidor.login(MAIL_USERNAME, MAIL_PASSWORD)
            servidor.sendmail(MAIL_FROM, destinatario, mensagem.as_string())
        print(f"✓ E-mail enviado para {destinatario}")
    except Exception as erro:  # e-mail nunca pode derrubar o cadastro
        print(f"✕ Não foi possível enviar e-mail para {destinatario}: {erro}")


def montar_boas_vindas(nome: str, email: str) -> str:
    nome, email = escape(nome), escape(email)  # o nome vem do usuário: nada de HTML injetado
    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<body style="margin:0;background:#f4efe5;font-family:Arial,sans-serif">
  <div style="max-width:520px;margin:40px auto;background:#fff;border-radius:12px;overflow:hidden">
    <div style="background:#29251e;padding:28px 32px;text-align:center">
      <h1 style="color:#d9a55b;font-size:22px;margin:0">WF Restaurant</h1>
      <p style="color:#e7dfcf;font-size:13px;margin:6px 0 0">Sabor em cada detalhe.</p>
    </div>
    <div style="padding:32px;color:#29251e;font-size:14px;line-height:1.7">
      <h2 style="font-size:19px;margin:0 0 12px">Olá, {nome}!</h2>
      <p>Seu cadastro no <strong>WF Restaurant</strong> foi feito. Já dá para entrar e fazer seu pedido.</p>
      <p style="background:#f4efe5;border-left:4px solid #8c6418;padding:12px 16px;border-radius:6px">
        E-mail cadastrado: <strong>{email}</strong></p>
      <p style="color:#6b6255">Se não foi você, é só ignorar este e-mail.</p>
    </div>
    <div style="background:#e7dfcf;padding:16px;text-align:center;color:#6b6255;font-size:12px">
      WF Restaurant © {date.today().year} · e-mail automático, não responda.
    </div>
  </div>
</body>
</html>"""


def enviar_boas_vindas(background: BackgroundTasks, nome: str, email: str) -> None:
    if not EMAIL_CONFIGURADO:
        return
    background.add_task(enviar_agora, email, "Bem-vindo ao WF Restaurant!", montar_boas_vindas(nome, email))

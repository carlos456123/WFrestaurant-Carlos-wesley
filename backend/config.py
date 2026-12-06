"""
Todas as configurações do sistema num lugar só.

Os valores vêm das variáveis de ambiente (arquivo .env no seu computador,
painel "Environment" no Render). Se a variável não existir, vale o padrão
abaixo, que serve para rodar localmente sem configurar nada.
"""

import os

from dotenv import load_dotenv

load_dotenv()  # lê o arquivo .env, se existir


def ler_lista(nome_variavel: str, padrao: str) -> list[str]:
    """Transforma "a, b, c" em ["a", "b", "c"]."""
    valor = os.getenv(nome_variavel, padrao)
    return [item.strip() for item in valor.split(",") if item.strip()]


# ── BANCO DE DADOS ───────────────────────────────────────
# Local: um arquivo SQLite na pasta do projeto (não precisa instalar nada).
# O nome "tarefas.db" ficou da versão anterior; mantive para não perder seus dados locais.
# Produção: a URL do Postgres (Neon, Supabase...). Veja o README.
ENDERECO_BANCO = os.getenv("DATABASE_URL", "sqlite:///./tarefas.db")

# ── LOGIN (JWT) ──────────────────────────────────────────
# Em produção, SEMPRE defina CHAVE_SECRETA no Render. Quem conhece essa
# chave consegue fabricar um token de admin.
CHAVE_SECRETA = os.getenv("CHAVE_SECRETA", "troque-esta-chave-em-producao")
ALGORITMO_TOKEN = "HS256"
MINUTOS_ATE_EXPIRAR = int(os.getenv("MINUTOS_ATE_EXPIRAR", "480"))  # 8 h, um turno

# ── ADMIN INICIAL ────────────────────────────────────────
# Se definidos, o admin é criado sozinho quando o servidor liga.
# Assim você não precisa rodar o seed.py no Render.
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "")
ADMIN_SENHA = os.getenv("ADMIN_SENHA", "")

# Coloca os 15 pratos de exemplo quando o cardápio estiver vazio.
CARREGAR_CARDAPIO_INICIAL = os.getenv("CARREGAR_CARDAPIO_INICIAL", "sim").lower() in ("sim", "true", "1")

# ── CORS ─────────────────────────────────────────────────
# Quais sites podem chamar a API. "*" libera todos.
# Ex.: https://carlos456123.github.io
ORIGENS_PERMITIDAS = ler_lista("ORIGENS_PERMITIDAS", "*")

# ── E-MAIL ───────────────────────────────────────────────
MAIL_USERNAME = os.getenv("MAIL_USERNAME", "")
MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
MAIL_FROM = os.getenv("MAIL_FROM", "")
EMAIL_CONFIGURADO = bool(MAIL_USERNAME and MAIL_PASSWORD and MAIL_FROM)

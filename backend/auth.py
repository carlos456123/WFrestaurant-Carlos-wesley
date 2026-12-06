"""
Senha, token e perfil.

Duas "portarias" para usar nas rotas:
  - usuario_logado: qualquer pessoa com login válido (cliente fazendo pedido).
  - apenas_admin:   só quem tem role "admin" (cozinha, cardápio, painel).
"""

from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from config import ALGORITMO_TOKEN, CHAVE_SECRETA, MINUTOS_ATE_EXPIRAR
from database import get_db
from models import PERFIL_ADMIN, Usuario

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/login")


# ── SENHA ────────────────────────────────────────────────

def gerar_hash(senha: str) -> str:
    return bcrypt.hashpw(senha.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def senha_confere(senha_digitada: str, senha_hash: str) -> bool:
    return bcrypt.checkpw(senha_digitada.encode("utf-8"), senha_hash.encode("utf-8"))


# ── TOKEN ────────────────────────────────────────────────

def criar_token(usuario: Usuario) -> str:
    expira_em = datetime.now(timezone.utc) + timedelta(minutes=MINUTOS_ATE_EXPIRAR)
    conteudo = {"sub": usuario.email, "nome": usuario.nome, "role": usuario.role, "exp": expira_em}
    return jwt.encode(conteudo, CHAVE_SECRETA, algorithm=ALGORITMO_TOKEN)


# ── LOGIN ────────────────────────────────────────────────

def buscar_usuario_por_email(db: Session, email: str) -> Optional[Usuario]:
    return db.query(Usuario).filter(Usuario.email == email.strip().lower()).first()

def autenticar_usuario(db: Session, email: str, senha: str) -> Optional[Usuario]:
    usuario = buscar_usuario_por_email(db, email)
    if usuario and senha_confere(senha, usuario.senha_hash):
        return usuario
    return None


# ── PORTARIAS DAS ROTAS ──────────────────────────────────

def usuario_logado(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Usuario:
    """Confere o token E busca o usuário no banco (se ele foi apagado, o token deixa de valer)."""
    acesso_negado = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sua sessão expirou. Faça login novamente.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        conteudo = jwt.decode(token, CHAVE_SECRETA, algorithms=[ALGORITMO_TOKEN])
    except JWTError:
        raise acesso_negado

    usuario = buscar_usuario_por_email(db, conteudo.get("sub", ""))
    if not usuario:
        raise acesso_negado
    return usuario


def apenas_admin(usuario: Usuario = Depends(usuario_logado)) -> Usuario:
    """O perfil vem do BANCO, não do token: rebaixar alguém vale na hora."""
    if usuario.role != PERFIL_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Só a equipe do restaurante (admin) pode fazer isso.",
        )
    return usuario

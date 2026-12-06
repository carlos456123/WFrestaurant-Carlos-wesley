"""
Conexão com o banco.

O mesmo código funciona com SQLite (no seu computador) e Postgres (produção).
Só muda a variável DATABASE_URL.
"""

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from config import ENDERECO_BANCO


def ajustar_endereco(endereco: str) -> str:
    """Neon, Render e Supabase entregam "postgres://..."; o SQLAlchemy quer o driver no nome."""
    if endereco.startswith("postgres://"):
        endereco = endereco.replace("postgres://", "postgresql://", 1)
    if endereco.startswith("postgresql://"):
        endereco = endereco.replace("postgresql://", "postgresql+psycopg://", 1)
    return endereco


ENDERECO = ajustar_endereco(ENDERECO_BANCO)
USANDO_SQLITE = ENDERECO.startswith("sqlite")

if USANDO_SQLITE:
    engine = create_engine(ENDERECO, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def ligar_chaves_estrangeiras(conexao, _registro):
        # O SQLite vem com as chaves estrangeiras DESLIGADAS. Sem isso ele deixava
        # apagar um prato que ainda tinha pedidos, e a lista de pedidos quebrava.
        cursor = conexao.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
else:
    # pool_pre_ping testa a conexão antes de usar: bancos grátis "dormem"
    # e derrubam conexões paradas.
    engine = create_engine(ENDERECO, pool_pre_ping=True)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """Abre uma sessão por requisição e fecha no fim, mesmo se der erro."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

"""Tabelas do banco. Os nomes são os mesmos da versão anterior, então o front continua igual."""

from sqlalchemy import Boolean, Column, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from database import Base

PERFIL_ADMIN = "admin"
PERFIL_USUARIO = "usuario"


class Usuario(Base):
    __tablename__ = "usuarios"

    id         = Column(Integer, primary_key=True, index=True)
    nome       = Column(String, nullable=False)
    email      = Column(String, unique=True, nullable=False, index=True)
    senha_hash = Column(String, nullable=False)
    role       = Column(String, nullable=False, default=PERFIL_USUARIO)  # "admin" ou "usuario"


class Produto(Base):
    __tablename__ = "produtos"

    id         = Column(Integer, primary_key=True, index=True)
    nome       = Column(String, nullable=False)
    descricao  = Column(String, nullable=False, default="")
    preco      = Column(Float, nullable=False)
    disponivel = Column(Boolean, nullable=False, default=True)
    imagem     = Column(String, nullable=False, default="")

    pedidos = relationship("Pedido", back_populates="produto_rel")


class Pedido(Base):
    __tablename__ = "pedidos"

    id           = Column(Integer, primary_key=True, index=True)
    nome_cliente = Column(String, nullable=False)
    telefone     = Column(String, nullable=False)  # telefone OU "Mesa 12" (onde entregar)
    quantidade   = Column(Integer, nullable=False, default=1)
    valor_total  = Column(Float, nullable=False)
    status       = Column(String, nullable=False, default="Preparando")

    # RESTRICT: o banco recusa apagar um prato que ainda aparece em algum pedido.
    produto_id  = Column(Integer, ForeignKey("produtos.id", ondelete="RESTRICT"), nullable=False, index=True)
    produto_rel = relationship("Produto", back_populates="pedidos")

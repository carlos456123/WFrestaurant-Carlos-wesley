"""
Operações no banco. Aqui não tem HTTP: só ler, criar, alterar e apagar.
Quem decide o código de erro (404, 409...) é o main.py.
"""

import math
from typing import Optional

from sqlalchemy.orm import Query, Session, joinedload

from auth import gerar_hash
from models import PERFIL_USUARIO, Pedido, Produto, Usuario
from schemas import PedidoCreate, PedidoUpdate, ProdutoCreate, ProdutoUpdate, UsuarioCreate


def paginar(consulta: Query, pagina: int, itens_por_pagina: int) -> dict:
    """Corta a consulta na página pedida e devolve no formato que o front espera."""
    total = consulta.count()
    total_de_paginas = max(1, math.ceil(total / itens_por_pagina))
    itens = consulta.offset((pagina - 1) * itens_por_pagina).limit(itens_por_pagina).all()
    return {"data": itens, "total": total, "page": pagina, "limit": itens_por_pagina, "pages": total_de_paginas}


def calcular_total(produto: Produto, quantidade: int) -> float:
    return round(produto.preco * quantidade, 2)


# ── PRATOS ───────────────────────────────────────────────

def listar_produtos(db: Session, nome: Optional[str], pagina: int, itens_por_pagina: int) -> dict:
    consulta = db.query(Produto).order_by(Produto.id)
    if nome:
        consulta = consulta.filter(Produto.nome.ilike(f"%{nome.strip()}%"))
    return paginar(consulta, pagina, itens_por_pagina)

def buscar_produto(db: Session, produto_id: int) -> Optional[Produto]:
    return db.get(Produto, produto_id)

def criar_produto(db: Session, dados: ProdutoCreate) -> Produto:
    produto = Produto(**dados.model_dump())
    db.add(produto)
    db.commit()
    db.refresh(produto)
    return produto

def atualizar_produto(db: Session, produto: Produto, dados: ProdutoUpdate) -> Produto:
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        setattr(produto, campo, valor)
    db.commit()
    db.refresh(produto)
    return produto

def produto_tem_pedidos(db: Session, produto_id: int) -> bool:
    return db.query(Pedido.id).filter(Pedido.produto_id == produto_id).first() is not None

def apagar_produto(db: Session, produto: Produto) -> None:
    db.delete(produto)
    db.commit()


# ── PEDIDOS ──────────────────────────────────────────────

def listar_pedidos(db: Session, pagina: int, itens_por_pagina: int) -> dict:
    # joinedload traz o prato junto, numa consulta só. Sem isso eram
    # 1 + N consultas (uma por pedido), lento num banco na nuvem.
    consulta = db.query(Pedido).options(joinedload(Pedido.produto_rel)).order_by(Pedido.id)
    return paginar(consulta, pagina, itens_por_pagina)

def buscar_pedido(db: Session, pedido_id: int) -> Optional[Pedido]:
    return db.get(Pedido, pedido_id)

def criar_pedido(db: Session, dados: PedidoCreate, produto: Produto) -> Pedido:
    pedido = Pedido(
        nome_cliente = dados.nome_cliente,
        telefone     = dados.telefone,
        produto_id   = produto.id,
        quantidade   = dados.quantidade,
        valor_total  = calcular_total(produto, dados.quantidade),
        status       = dados.status,
    )
    db.add(pedido)
    db.commit()
    db.refresh(pedido)
    return pedido

def atualizar_pedido(db: Session, pedido: Pedido, dados: PedidoUpdate, produto: Produto) -> Pedido:
    mudancas = dados.model_dump(exclude_unset=True, exclude={"valor_total"})
    for campo, valor in mudancas.items():
        setattr(pedido, campo, valor)
    # Só refaz o total se trocou o prato ou a quantidade. Mudar só o status
    # não mexe no valor (o preço do prato pode ter mudado depois do pedido).
    if "produto_id" in mudancas or "quantidade" in mudancas:
        pedido.valor_total = calcular_total(produto, pedido.quantidade)
    db.commit()
    db.refresh(pedido)
    return pedido

def apagar_pedido(db: Session, pedido: Pedido) -> None:
    db.delete(pedido)
    db.commit()


# ── USUÁRIOS ─────────────────────────────────────────────

def criar_usuario(db: Session, dados: UsuarioCreate, perfil: str = PERFIL_USUARIO) -> Usuario:
    usuario = Usuario(nome=dados.nome, email=dados.email, senha_hash=gerar_hash(dados.senha), role=perfil)
    db.add(usuario)
    db.commit()
    db.refresh(usuario)
    return usuario

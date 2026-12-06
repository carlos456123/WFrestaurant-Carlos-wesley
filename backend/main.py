"""
WF Restaurant: rotas da API.

Quem pode o quê:
  Público ........ ver o cardápio, criar conta, entrar
  Logado ......... fazer pedido
  Admin .......... mexer no cardápio, ver e mudar os pedidos
"""

from contextlib import asynccontextmanager
from typing import Optional

from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Query, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import crud
from auth import apenas_admin, autenticar_usuario, buscar_usuario_por_email, criar_token, usuario_logado
from config import ORIGENS_PERMITIDAS
from database import Base, engine, get_db
from email_service import enviar_boas_vindas
from models import Pedido, Produto, Usuario
from schemas import (
    LoginRequest, TokenResponse,
    UsuarioCreate, UsuarioResponse,
    ProdutoCreate, ProdutoUpdate, ProdutoResponse, ProdutoPaginado,
    PedidoCreate, PedidoUpdate, PedidoResponse, PedidoPaginado,
)
from seed import preparar_banco


@asynccontextmanager
async def ao_ligar_o_servidor(_app: FastAPI):
    Base.metadata.create_all(bind=engine)  # cria as tabelas que ainda não existem
    preparar_banco()                       # admin inicial e cardápio de exemplo, se configurados
    yield


app = FastAPI(title="WF Restaurant", version="2.0", lifespan=ao_ligar_o_servidor)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGENS_PERMITIDAS,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── FUNÇÕES DE APOIO ─────────────────────────────────────

def produto_ou_404(db: Session, produto_id: int) -> Produto:
    produto = crud.buscar_produto(db, produto_id)
    if not produto:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Prato não encontrado.")
    return produto

def pedido_ou_404(db: Session, pedido_id: int) -> Pedido:
    pedido = crud.buscar_pedido(db, pedido_id)
    if not pedido:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Pedido não encontrado.")
    return pedido


# ── STATUS ───────────────────────────────────────────────

@app.get("/", tags=["status"])
def servidor_no_ar():
    """Útil para "acordar" o Render e para o health check."""
    return {"status": "ok", "servico": "WF Restaurant API"}


# ── LOGIN E CADASTRO ─────────────────────────────────────

@app.post("/login", response_model=TokenResponse, tags=["conta"])
def login(dados: LoginRequest, db: Session = Depends(get_db)):
    usuario = autenticar_usuario(db, dados.email, dados.senha)
    if not usuario:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "E-mail ou senha incorretos.")
    return {"access_token": criar_token(usuario), "token_type": "bearer", "nome": usuario.nome, "role": usuario.role}


@app.post("/usuarios", response_model=UsuarioResponse, status_code=201, tags=["conta"])
def criar_conta(dados: UsuarioCreate, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Cadastro público. Sempre cria como "usuario"; admin só pelo ADMIN_EMAIL ou pelo seed."""
    if buscar_usuario_por_email(db, dados.email):
        raise HTTPException(status.HTTP_409_CONFLICT, "Este e-mail já está cadastrado. Tente fazer login.")
    usuario = crud.criar_usuario(db, dados)
    enviar_boas_vindas(background, usuario.nome, usuario.email)
    return usuario


# ── PRATOS ───────────────────────────────────────────────

@app.get("/produtos", response_model=ProdutoPaginado, tags=["pratos"])
def listar_pratos(
    nome:  Optional[str] = Query(None, description="Filtrar pelo nome"),
    page:  int           = Query(1, ge=1, description="Página"),
    limit: int           = Query(8, ge=1, le=100, description="Pratos por página (máx. 100)"),
    db:    Session       = Depends(get_db),
):
    return crud.listar_produtos(db, nome, page, limit)


@app.get("/produtos/{produto_id}", response_model=ProdutoResponse, tags=["pratos"])
def ver_prato(produto_id: int, db: Session = Depends(get_db)):
    return produto_ou_404(db, produto_id)


@app.post("/produtos", response_model=ProdutoResponse, status_code=201, tags=["pratos"])
def criar_prato(dados: ProdutoCreate, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    return crud.criar_produto(db, dados)


@app.put("/produtos/{produto_id}", response_model=ProdutoResponse, tags=["pratos"])
def editar_prato(produto_id: int, dados: ProdutoUpdate, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    produto = produto_ou_404(db, produto_id)
    return crud.atualizar_produto(db, produto, dados)


@app.delete("/produtos/{produto_id}", status_code=204, tags=["pratos"])
def apagar_prato(produto_id: int, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    produto = produto_ou_404(db, produto_id)
    if crud.produto_tem_pedidos(db, produto_id):
        # Antes isso apagava o prato e quebrava a lista de pedidos (erro 500).
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Este prato já tem pedidos e não pode ser excluído. Marque como indisponível para tirá-lo do cardápio.",
        )
    crud.apagar_produto(db, produto)


# ── PEDIDOS ──────────────────────────────────────────────

@app.get("/pedidos", response_model=PedidoPaginado, tags=["pedidos"])
def listar_pedidos(
    page:   int     = Query(1, ge=1, description="Página"),
    limit:  int     = Query(10, ge=1, le=500, description="Pedidos por página (máx. 500)"),
    db:     Session = Depends(get_db),
    _admin: Usuario = Depends(apenas_admin),  # tem nome e telefone de cliente: só a equipe vê
):
    return crud.listar_pedidos(db, page, limit)


@app.get("/pedidos/{pedido_id}", response_model=PedidoResponse, tags=["pedidos"])
def ver_pedido(pedido_id: int, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    return pedido_ou_404(db, pedido_id)


@app.post("/pedidos", response_model=PedidoResponse, status_code=201, tags=["pedidos"])
def fazer_pedido(dados: PedidoCreate, db: Session = Depends(get_db), _cliente: Usuario = Depends(usuario_logado)):
    produto = produto_ou_404(db, dados.produto_id)
    if not produto.disponivel:
        raise HTTPException(status.HTTP_409_CONFLICT, f"{produto.nome} está fora do cardápio hoje.")
    return crud.criar_pedido(db, dados, produto)


@app.put("/pedidos/{pedido_id}", response_model=PedidoResponse, tags=["pedidos"])
def editar_pedido(pedido_id: int, dados: PedidoUpdate, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    pedido = pedido_ou_404(db, pedido_id)
    produto = produto_ou_404(db, dados.produto_id or pedido.produto_id)
    return crud.atualizar_pedido(db, pedido, dados, produto)


@app.delete("/pedidos/{pedido_id}", status_code=204, tags=["pedidos"])
def apagar_pedido(pedido_id: int, db: Session = Depends(get_db), _admin: Usuario = Depends(apenas_admin)):
    pedido = pedido_ou_404(db, pedido_id)
    crud.apagar_pedido(db, pedido)

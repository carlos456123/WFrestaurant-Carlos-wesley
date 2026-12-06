"""
Formato dos dados que entram e saem da API, com as regras de validação.

Se alguém mandar preço negativo, quantidade zero ou um status inventado,
a API responde 422 antes de chegar no banco.
"""

from typing import Annotated, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, StringConstraints

# ── TIPOS REUTILIZÁVEIS ──────────────────────────────────
TextoObrigatorio = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
TextoOpcional    = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
Email            = Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, max_length=120,
                                                    pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")]
Preco            = Annotated[float, Field(gt=0, le=10_000)]
Quantidade       = Annotated[int, Field(ge=1, le=50)]

# Os quatro estados que o painel conhece, na ordem em que um pedido anda.
StatusPedido = Literal["Preparando", "Pronto", "Entregue", "Cancelado"]


# ── LOGIN E USUÁRIO ──────────────────────────────────────

class LoginRequest(BaseModel):
    email: Email
    senha: str

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    nome:         str
    role:         str  # "admin" ou "usuario"

class UsuarioCreate(BaseModel):
    nome:  TextoObrigatorio
    email: Email
    senha: Annotated[str, Field(min_length=6, max_length=72)]  # 72 é o limite do bcrypt

class UsuarioResponse(BaseModel):
    id:    int
    nome:  str
    email: str
    role:  str
    model_config = ConfigDict(from_attributes=True)


# ── PRATO (PRODUTO) ──────────────────────────────────────

class ProdutoCreate(BaseModel):
    nome:       TextoObrigatorio
    descricao:  TextoOpcional = ""
    preco:      Preco
    disponivel: bool = True
    imagem:     TextoOpcional = ""

class ProdutoUpdate(BaseModel):
    """Na edição, todo campo é opcional: só muda o que for enviado."""
    nome:       Optional[TextoObrigatorio] = None
    descricao:  Optional[TextoOpcional] = None
    preco:      Optional[Preco] = None
    disponivel: Optional[bool] = None
    imagem:     Optional[TextoOpcional] = None

class ProdutoResponse(BaseModel):
    id:         int
    nome:       str
    descricao:  str
    preco:      float
    disponivel: bool
    imagem:     str
    model_config = ConfigDict(from_attributes=True)


# ── PEDIDO ───────────────────────────────────────────────

class PedidoCreate(BaseModel):
    nome_cliente: TextoObrigatorio
    telefone:     TextoObrigatorio  # telefone ou "Mesa 12"
    produto_id:   int
    quantidade:   Quantidade
    # Aceito para o front antigo não quebrar, mas IGNORADO:
    # o servidor calcula o total com o preço do banco.
    valor_total:  Optional[float] = None
    status:       StatusPedido = "Preparando"

class PedidoUpdate(BaseModel):
    nome_cliente: Optional[TextoObrigatorio] = None
    telefone:     Optional[TextoObrigatorio] = None
    produto_id:   Optional[int] = None
    quantidade:   Optional[Quantidade] = None
    valor_total:  Optional[float] = None  # também ignorado, recalculado
    status:       Optional[StatusPedido] = None

class PedidoResponse(BaseModel):
    id:           int
    nome_cliente: str
    telefone:     str
    quantidade:   int
    valor_total:  float
    status:       str
    produto_id:   int
    produto_rel:  ProdutoResponse
    model_config = ConfigDict(from_attributes=True)


# ── PAGINAÇÃO ────────────────────────────────────────────

class ProdutoPaginado(BaseModel):
    data:  list[ProdutoResponse]
    total: int
    page:  int
    limit: int
    pages: int

class PedidoPaginado(BaseModel):
    data:  list[PedidoResponse]
    total: int
    page:  int
    limit: int
    pages: int

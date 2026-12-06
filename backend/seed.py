"""
Prepara o banco: admin inicial e cardápio de exemplo.

Roda sozinho quando o servidor liga (main.py). Também dá para rodar na mão:
    python seed.py
"""

from auth import buscar_usuario_por_email, gerar_hash
from config import ADMIN_EMAIL, ADMIN_SENHA, CARREGAR_CARDAPIO_INICIAL
from database import Base, SessionLocal, engine
from models import PERFIL_ADMIN, Produto, Usuario

# Admin usado quando você roda "python seed.py" sem ADMIN_EMAIL no .env (só para testar local).
ADMIN_LOCAL_EMAIL = "admin@wf.com"
ADMIN_LOCAL_SENHA = "admin123"

# Os nomes das fotos batem com os arquivos de frontend/img/.
CARDAPIO_INICIAL = [
    ("Frango à Parmegiana",    "Filé de frango empanado, molho de tomate e queijo gratinado, com arroz e espaguete.", 42.90, "frango_parmegiana.jpg"),
    ("Frango ao Molho Branco", "Peito grelhado ao molho branco cremoso, arroz e purê de batata.",                       39.90, "frango_molho_branco.jpg"),
    ("Frango com Champignon",  "Frango em tiras ao molho de champignon, arroz e salada.",                              41.90, "frango_champignon.jpg"),
    ("Frango à Cubana",        "Filé empanado com banana e croquete, arroz à grega e purê.",                           44.90, "frango_cubana.jpg"),
    ("Frango Delícia",         "Frango gratinado com milho e creme, arroz e batata frita.",                            40.90, "frango_delicia.jpg"),
    ("Filé à Parmegiana",      "Filé mignon empanado, molho de tomate e muçarela, com espaguete.",                     62.90, "file_parmegiana.jpg"),
    ("Filé Acebolado",         "Filé mignon grelhado com cebola, arroz, feijão e fritas.",                             58.90, "file_acebolado.jpg"),
    ("Filé ao Madeira",        "Medalhões ao molho madeira, arroz, legumes e fritas.",                                 64.90, "file_madeira.jpg"),
    ("Filé Quatro Queijos",    "Filé ao molho de quatro queijos, arroz e fritas.",                                     66.90, "file_quatro_queijos.jpg"),
    ("Peixe à Parmegiana",     "Filé de peixe empanado e gratinado, espaguete e salpicão.",                             49.90, "peixe_parmegiana.jpg"),
    ("Peixe Delícia",          "Peixe gratinado com banana e creme, arroz e purê.",                                     47.90, "peixe_delicia.jpg"),
    ("Peixe com Camarão",      "Peixe grelhado coberto com camarões ao molho, arroz e purê.",                           56.90, "peixe_camarao.jpg"),
    ("Camarão à Parmegiana",   "Camarões empanados e gratinados ao sugo, com espaguete.",                               69.90, "camarao_parmegiana.jpg"),
    ("Camarão na Moranga",     "Camarão ao catupiry servido cremoso, com arroz.",                                       72.90, "camarao_catupiry.jpg"),
    ("Camarão à Grega",        "Camarões salteados com legumes e arroz branco.",                                        64.90, "camarao_grega.jpg"),
]


def garantir_admin(db, email: str, senha: str) -> None:
    """Cria o admin se ainda não existir. Uma conta que já existe nunca é promovida
    sozinha: alguém poderia ter se cadastrado antes com esse e-mail e a própria senha."""
    email = email.strip().lower()
    usuario = buscar_usuario_por_email(db, email)
    if usuario is None:
        db.add(Usuario(nome="Administrador", email=email, senha_hash=gerar_hash(senha), role=PERFIL_ADMIN))
        db.commit()
        print(f"✓ Admin criado: {email}")
    elif usuario.role != PERFIL_ADMIN:
        print(f"⚠ {email} já existe como usuário comum. Use outro ADMIN_EMAIL ou promova pelo banco.")


def carregar_cardapio_se_vazio(db) -> None:
    if db.query(Produto.id).first() is not None:
        return
    for nome, descricao, preco, imagem in CARDAPIO_INICIAL:
        db.add(Produto(nome=nome, descricao=descricao, preco=preco, imagem=imagem, disponivel=True))
    db.commit()
    print(f"✓ Cardápio inicial carregado ({len(CARDAPIO_INICIAL)} pratos)")


def preparar_banco(admin_email: str = ADMIN_EMAIL, admin_senha: str = ADMIN_SENHA) -> None:
    db = SessionLocal()
    try:
        if admin_email and admin_senha:
            garantir_admin(db, admin_email, admin_senha)
        if CARREGAR_CARDAPIO_INICIAL:
            carregar_cardapio_se_vazio(db)
    finally:
        db.close()


if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    email = ADMIN_EMAIL or ADMIN_LOCAL_EMAIL
    senha = ADMIN_SENHA or ADMIN_LOCAL_SENHA
    preparar_banco(email, senha)
    print(f"  Login de admin: {email} / {'(senha do .env)' if ADMIN_SENHA else senha}")

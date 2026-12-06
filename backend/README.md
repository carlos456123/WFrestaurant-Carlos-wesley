# WF Restaurant: back-end 2.0

API em FastAPI. Mesmas rotas e mesmos campos da versão anterior, organizada e com segurança.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `config.py` | Todas as configurações (lidas do `.env` ou do Render) |
| `database.py` | Conexão: SQLite no seu PC, Postgres em produção |
| `models.py` | Tabelas: `usuarios`, `produtos`, `pedidos` |
| `schemas.py` | Formato e validação dos dados que entram e saem |
| `auth.py` | Senha, token e as portarias `usuario_logado` / `apenas_admin` |
| `crud.py` | Ler, criar, alterar e apagar no banco |
| `main.py` | As rotas, com quem pode acessar cada uma |
| `seed.py` | Admin inicial e cardápio de exemplo |
| `email_service.py` | E-mail de boas-vindas (opcional) |

## Quem pode o quê

| Rota | Público | Logado | Admin |
|---|:-:|:-:|:-:|
| `GET /produtos`, `GET /produtos/{id}` | ✓ | ✓ | ✓ |
| `POST /usuarios` (cadastro), `POST /login` | ✓ | ✓ | ✓ |
| `POST /pedidos` (fazer pedido) | | ✓ | ✓ |
| `POST/PUT/DELETE /produtos` | | | ✓ |
| `GET/PUT/DELETE /pedidos` | | | ✓ |

Sem login a API responde **401**. Logado sem ser admin, **403**.

## Rodar no seu computador

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows  (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
python seed.py                  # cria admin@wf.com / admin123 e os 15 pratos
uvicorn main:app --reload
```

A documentação interativa fica em http://127.0.0.1:8000/docs. Sem `.env`, o banco é o arquivo `tarefas.db`.

## Banco de dados em produção (por que e como)

**O problema:** no Render grátis, os arquivos do servidor são apagados a cada deploy ou reinício.
Com SQLite, o banco é um arquivo, então cardápio, pedidos e contas sumiam, inclusive o admin.

**A solução:** um Postgres grátis fora do Render. Recomendo o **Neon** (grátis, sem prazo de validade,
1 GB). O Postgres grátis do próprio Render expira em 30 dias.

1. Crie a conta em neon.com e um projeto (região mais perto: São Paulo, se houver).
2. Em **Connect**, copie a *connection string* (`postgresql://...`).
3. No Render, no serviço do back-end, abra **Environment** e adicione:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | a string do Neon |
| `CHAVE_SECRETA` | uma chave longa e aleatória (veja `.env.example`) |
| `ADMIN_EMAIL` | o e-mail do admin |
| `ADMIN_SENHA` | uma senha forte |
| `ORIGENS_PERMITIDAS` | `https://carlos456123.github.io` |

4. Salve. O Render reinicia sozinho, e na primeira vez o servidor **cria as tabelas, o admin e o cardápio**.
   Você não precisa escrever nenhum SQL.

Configuração do serviço no Render: *Root Directory* `backend`, *Build* `pip install -r requirements.txt`,
*Start* `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## E-mail

O plano grátis do Render bloqueia as portas de e-mail (SMTP). Sem as variáveis `MAIL_*`, o envio é
pulado sem erro. Para ter e-mail em produção, o caminho é um serviço por API HTTP (Resend, Brevo).

## O que mudou da versão anterior

- **Perfil admin de verdade.** Antes, qualquer conta logada podia criar, editar e apagar pratos e pedidos.
- **Pedidos protegidos.** A lista tinha nome e telefone dos clientes e estava aberta para qualquer pessoa.
- **O total do pedido é calculado no servidor.** Antes, o navegador mandava o valor, e dava para pagar R$ 0,01.
- **Prato com pedidos não pode ser excluído** (resposta 409). Antes isso quebrava a lista de pedidos com erro 500.
- **Validação:** preço > 0, quantidade de 1 a 50, status só dos 4 válidos, e-mail válido, senha com 6+ caracteres.
- **Não aceita pedido de prato indisponível.**
- **Chave secreta e banco saem do código** e vão para variáveis de ambiente.
- **Lista de pedidos em uma consulta só**, em vez de uma por pedido, e com limite máximo por página.
- E-mail ignora maiúsculas e espaços no login e no cadastro.
- `requirements.txt` regravado em UTF-8 (estava em UTF-16), com o driver do Postgres.

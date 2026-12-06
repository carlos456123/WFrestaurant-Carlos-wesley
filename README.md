# 🍽️ WF Restaurant

Sistema de gestão para restaurante: o cliente vê o cardápio e faz o pedido, e a cozinha acompanha tudo num painel e mantém o cardápio em dia. Feito com **FastAPI** no back-end e **HTML, CSS e JavaScript puro** no front-end.

## Sobre o projeto

Este é um **projeto de estudo**, e não um produto profissional. Ele nasceu para praticar, num cenário concreto, os conceitos que sustentam um sistema web de verdade: **CRUD completo**, **autenticação com token**, **controle de acesso por perfil**, **validação de dados**, **persistência em banco** e uma interface funcional que consome tudo isso.

O restaurante é o pretexto. O que importa aqui é a base: o código é separado em camadas (rotas, regras, acesso ao banco, validação), com nomes legíveis e responsabilidades claras. Isso deixa o projeto pronto para crescer, seja com novos módulos (estoque, pagamentos, relatórios), seja trocando peças sem reescrever o resto.

🔗 **[Abrir o sistema](https://carlos456123.github.io/WFrestaurant-Carlos-wesley/)**

| Parte | Onde está |
|---|---|
| Site (front-end) | https://carlos456123.github.io/WFrestaurant-Carlos-wesley/ |
| API (back-end) | https://wfrestaurant-backend.onrender.com |
| Documentação da API | https://wfrestaurant-backend.onrender.com/docs |

> ⏳ O back-end roda no plano grátis do Render, que "dorme" quando fica um tempo sem uso. O primeiro acesso depois disso pode levar uns 30 segundos para acordar. É normal, e depois fica rápido.

---

## O que o sistema faz

**Para o cliente**
- Ver o cardápio com foto, descrição e preço, e buscar pelo nome.
- Montar o pedido num carrinho e informar onde entregar (um telefone ou a mesa).
- Criar conta e entrar.

**Para a equipe do restaurante (perfil admin)**
- **Painel de pedidos** que agrupa os pratos do mesmo cliente numa comanda e mostra o caminho de cada uma: *Na cozinha → Pronto → Entregue* (ou *Cancelado*). Tem resumo do dia, prato mais pedido e busca.
- **Gestão do cardápio:** tirar um prato do ar com um clique (indisponível hoje), editar e excluir.
- **Criar e editar prato** com prévia ao vivo de como ele aparece para o cliente.
- **Editar pedido** quando o cliente muda de ideia.

---

## Como funciona por baixo

```
  Navegador (GitHub Pages)          API (Render)              Banco (Neon)
 ┌──────────────────────┐        ┌───────────────┐        ┌────────────────┐
 │ HTML + CSS + JS      │ ─────▶ │ FastAPI       │ ─────▶ │ PostgreSQL     │
 │ guarda só o login    │ ◀───── │ regras e      │ ◀───── │ usuários,      │
 │ (token) no navegador │        │ segurança     │        │ pratos, pedidos│
 └──────────────────────┘        └───────────────┘        └────────────────┘
        página                    não guarda dado            guarda tudo
```

Cada peça tem um trabalho só. O site mostra as telas, a API decide o que cada pessoa pode fazer, e o banco guarda os dados. Se uma das peças reinicia, as outras não perdem nada.

---

## Persistência dos dados (a mudança mais importante)

**O problema que existia.** A primeira versão guardava tudo num arquivo SQLite (`tarefas.db`) dentro do próprio servidor. Acontece que o plano grátis do Render **apaga os arquivos do servidor** sempre que ele reinicia ou recebe um deploy. Na prática, cardápio, pedidos e contas podiam desaparecer sem aviso, inclusive a conta do administrador.

**O que mudou.** Os dados agora ficam num **PostgreSQL no Neon**, um serviço de banco separado do servidor. A API só se conecta a ele pela internet, com o endereço configurado fora do código. Ela não guarda nenhum dado por conta própria.

**O que isso muda no dia a dia:**
- ✅ Reiniciar ou fazer deploy no Render **não apaga mais nada**.
- ✅ Contas, pratos e pedidos sobrevivem entre acessos, entre deploys e entre dias.
- ✅ Na primeira vez que o servidor liga com um banco vazio, ele **se prepara sozinho**: cria as tabelas, cria o administrador e carrega um cardápio inicial de 15 pratos. Não é preciso rodar nenhum script nem escrever SQL.
- 💻 No computador de quem desenvolve, nada muda: sem configurar nada, o sistema usa um SQLite local e funciona igual.

O mesmo código roda nos dois bancos. Quem decide qual usar é apenas a configuração do ambiente.

---

## Segurança: quem pode fazer o quê

Antes, qualquer pessoa com uma conta conseguia mexer no cardápio e nos pedidos chamando a API direto, porque só o front escondia as telas de admin. Agora **o back-end confere o perfil em cada rota**:

| Ação | Sem login | Cliente | Admin |
|---|:-:|:-:|:-:|
| Ver o cardápio | ✓ | ✓ | ✓ |
| Criar conta e entrar | ✓ | ✓ | ✓ |
| Fazer um pedido | | ✓ | ✓ |
| Criar, editar e excluir pratos | | | ✓ |
| Ver, editar e excluir pedidos | | | ✓ |

Sem login a API responde `401`. Com login, mas sem permissão, responde `403`. Os pedidos têm nome e telefone de cliente, por isso só a equipe os enxerga.

Outros cuidados que entraram:
- **O total do pedido é calculado no servidor**, com o preço do banco. Antes o navegador mandava o valor, e dava para "pagar" qualquer quantia.
- **Validação dos dados:** preço maior que zero, quantidade de 1 a 50, status só entre os quatro válidos, e-mail com formato correto, senha com pelo menos 6 caracteres.
- **Não dá para pedir prato indisponível.**
- **Prato que já tem pedidos não pode ser excluído** (a API explica o motivo e sugere marcá-lo como indisponível). Antes isso quebrava a lista de pedidos.
- **Senhas guardadas com bcrypt**, e login por token JWT com validade de 8 horas.
- **Configuração sensível fora do código:** nada de chaves ou senhas dentro do repositório; tudo é lido do ambiente.
- O cadastro público **sempre cria cliente comum**. Admin só nasce pela configuração do servidor.

---

## Tecnologias

**Back-end:** Python, FastAPI, SQLAlchemy, PostgreSQL (produção) e SQLite (local), JWT (python-jose), bcrypt.

**Front-end:** HTML, CSS e JavaScript puro, sem framework. Um arquivo `core.js` concentra o que é comum às telas (chamadas à API, login, avisos, confirmações e menu lateral).

**Hospedagem:** GitHub Pages (site), Render (API) e Neon (banco).

---

## Estrutura do projeto

```
projeto-web/
├── backend/
│   ├── main.py            ← rotas e quem pode acessar cada uma
│   ├── config.py          ← todas as configurações num lugar só
│   ├── database.py        ← conexão (SQLite local ou Postgres)
│   ├── models.py          ← tabelas
│   ├── schemas.py         ← formato e validação dos dados
│   ├── auth.py            ← senha, token e perfil admin
│   ├── crud.py            ← ler, criar, alterar e apagar no banco
│   ├── seed.py            ← admin inicial e cardápio de exemplo
│   ├── email_service.py   ← e-mail de boas-vindas (opcional)
│   ├── requirements.txt
│   └── README.md          ← detalhes do back-end
│
├── frontend/
│   ├── login.html · cadastro.html · index.html   ← entrada e cardápio
│   ├── config.js          ← endereço da API
│   ├── css/app.css
│   ├── js/                ← core, cardapio, painel, pratos, prato, pedido
│   ├── pages/             ← pedidos, cardápio admin, prato, pedido
│   ├── img/               ← fotos dos pratos e logomarca
│   └── MUDANCAS.md        ← o que mudou no front e bugs corrigidos
│
└── index.html             ← redireciona para o login
```

---

## Rodando no seu computador

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows (Linux/Mac: source .venv/bin/activate)
pip install -r requirements.txt
python seed.py                    # cria um admin de teste e o cardápio inicial
uvicorn main:app --reload
```

- A API sobe em http://127.0.0.1:8000 (documentação interativa em `/docs`).
- Para o front falar com ela, mude `api` em `frontend/config.js` para `http://127.0.0.1:8000` e abra `frontend/login.html`.
- Em desenvolvimento o banco é um arquivo local (SQLite), que não vai para o Git.
- Para ver as telas **sem servidor nenhum**, ponha `demo: true` em `frontend/config.js`: o front usa dados de exemplo guardados no navegador.

---

## Rotas da API

| Método | Rota | Quem pode | O que faz |
|---|---|---|---|
| POST | `/login` | todos | Devolve o token de acesso |
| POST | `/usuarios` | todos | Cria conta de cliente |
| GET | `/produtos` | todos | Lista pratos (`?nome=`, `?page=`, `?limit=` até 100) |
| GET | `/produtos/{id}` | todos | Busca um prato |
| POST · PUT · DELETE | `/produtos` · `/produtos/{id}` | admin | Cria, edita e exclui prato |
| POST | `/pedidos` | logado | Faz um pedido |
| GET | `/pedidos` · `/pedidos/{id}` | admin | Lista (`?limit=` até 500) e busca pedidos |
| PUT · DELETE | `/pedidos/{id}` | admin | Edita e exclui pedido |

---

## Limites conhecidos

- **Plano grátis dorme.** O primeiro acesso após um tempo parado é mais lento. O banco do Neon também "adormece" sem uso, mas os dados continuam seguros.
- **O e-mail de boas-vindas está desativado em produção.** A hospedagem gratuita bloqueia o envio por SMTP; o caminho natural é um serviço de e-mail por API.
- **A mesa é guardada no campo `telefone`** (ex.: "Mesa 12"), porque a tabela de pedidos ainda não tem um campo próprio para isso.
- **Cada prato é um pedido separado.** O painel junta os pratos do mesmo cliente numa comanda só na tela.
- **Não há recuperação de senha nem pagamento online** por enquanto.

---

## Próximos passos possíveis

Como a base é modular, a evolução natural passa por: campo próprio para a mesa, um pedido agrupando vários pratos, recuperação de senha, testes automatizados, controle de estoque e relatórios de venda.

---

## Autor

**Carlos Wesley**, estudante de Sistemas de Informação (UPE Surubim).

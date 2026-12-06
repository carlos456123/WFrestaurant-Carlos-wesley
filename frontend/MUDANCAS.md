"# WF Restaurant 0.2 : front-end refeito

Front-end novo em HTML, CSS e JavaScript puro (sem jQuery e sem Bootstrap), falando com a mesma API
FastAPI. Visual pela taste-lite (paleta "Limewash and ochre": cal, palha e ocre, que conversam com as
fotos em esteira de bambu; fonte Geist; botões em pílula). Movimento pelas regras do Emil Kowalski:
curvas de saída fortes, menos de 300 ms, só transform e opacity, botão afunda 3% no clique, hover só
onde existe mouse, tudo parado com "reduzir movimento".

## Como usar

1. Substitua a pasta `frontend/` por esta (os nomes antigos `criar-prato.html`, `editar-prato.html` e
   `editar-pedido.html` continuam funcionando: redirecionam para as telas novas).
2. A URL da API fica em `config.js`. Com `demo: true` as telas rodam com dados de exemplo no navegador,
   sem servidor (bom para apresentar quando o Render está dormindo).

## Telas

| Tela | Arquivo | O que mudou |
|---|---|---|
| Entrar | `login.html` | Fotos reais dos pratos ao lado, mostrar/ocultar senha, aviso quando o servidor está acordando, Enter envia |
| Criar conta | `cadastro.html` | Validação por campo (nome, email, senha de 6+, repetir senha), volta ao login com o email preenchido |
| Cardápio e pedido | `index.html` | Filtro Frango/Filé/Peixe/Camarão com contagem, busca sem acento, quantidade no próprio card, carrinho com +/−/remover, Salão ou Delivery, gaveta no celular, carrinho salvo ao recarregar |
| Painel de pedidos | `pages/pedidos.html` | Pratos do mesmo cliente e mesa viram uma comanda; colunas Na cozinha → Prontos → Entregues com um clique; resumo com faturamento sem cancelados, ticket médio e prato mais pedido; busca; atualiza sozinho a cada 30 s |
| Pratos do cardápio | `pages/cardapio-admin.html` | Disponível hoje num interruptor, editar, excluir com confirmação, busca e páginas |
| Novo / editar prato | `pages/prato.html` (`?id=`) | Uma tela só; foto escolhida numa grade das fotos da casa; preço digitado como 42,90; prévia igual ao card do cliente; "Salvar e criar outro"; aviso ao sair sem salvar |
| Editar pedido | `pages/pedido.html?id=` | Valor recalculado por preço × quantidade (ajustável à mão), status em botões, excluir com confirmação |

## Bugs do front antigo que foram corrigidos

1. **Editar prato apagava a foto.** `editar-prato.js` mandava `imagem: ""` no PUT; todo prato editado perdia a imagem.
2. **Editar pedido não abria.** `editar-pedido.js` fazia `lista.forEach` na resposta de `/produtos`, que é `{ data, total, ... }`: a tela quebrava. Também só viriam 8 pratos (limite padrão).
3. **Mensagens de sucesso apareciam como erro.** `avisar(msg, "success")` ignora o tipo e sempre mostra "Erro" em vermelho (excluir prato, criar prato, atualizar pedido).
4. **Prato criado sem aviso visível.** O redirecionamento acontecia no mesmo instante do toast.
5. **Página de editar pedido sem login obrigatório** (não chamava `exigirLogin`).
6. **Qualquer usuário via as telas de admin.** Agora só `role: admin` entra no painel e na gestão; cliente vê só o cardápio.
7. **Carrinho sem como tirar item** nem mudar quantidade; um erro no meio do envio deixava parte do pedido gravada e parte perdida, sem dizer qual. Agora envia prato a prato, mostra o progresso e o que falhar fica no carrinho.
8. **Preço no formato errado:** `R$ 39.90` em vez de `R$ 39,90`.
9. **Texto do servidor virava HTML** (nome do cliente, nome do prato): um nome com `<script>` executava. Tudo passa por escape agora.
10. **Faturamento somava pedidos cancelados.**

## Para o back-end (não mexi, só anotei)

- **As rotas protegidas só checam se há token, não o papel.** Qualquer conta criada em `/usuarios` pode
  criar, editar e excluir pratos e pedidos pela API. Vale checar `role == "admin"` em `verificar_token`
  para essas rotas.
- **Excluir um prato que já tem pedidos quebra `GET /pedidos`.** `PedidoResponse.produto_rel` é
  obrigatório; com o prato apagado vira `None` e a resposta dá erro 500. Opções: impedir a exclusão
  (marcar indisponível) ou tornar `produto_rel` opcional.
- A mesa é gravada no campo `telefone` ("Mesa 12"), como no front antigo. Um campo `mesa` no modelo
  deixaria isso mais limpo.
- Algumas fotos têm uma marca d'água pequena (estrela) num canto.

## O que foi verificado

Todas as telas rodaram em modo demonstração num Chrome real, em 1440 e em 390 de largura: entrar,
adicionar pratos, enviar o pedido, avançar comanda no painel, ligar e desligar prato, editar preço,
editar pedido e os redirecionamentos antigos, sem erro de JavaScript. O verificador da taste-lite
passou em todas (bordas, nada vazando da tela, contraste, alvos de toque de 44 px, links).
Não foi testado contra o servidor real do Render (o ambiente de teste não acessa a internet); as
chamadas seguem os schemas do `backend/` deste repositório.

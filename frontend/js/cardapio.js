let pedido = [];
let tipoPedido = "salao";
let todosProds = [];

// ── TIPO DE PEDIDO ───────────────────────────────────────
function setTipo(tipo) {
    tipoPedido = tipo;
    $("#btn-salao").toggleClass("ativo", tipo === "salao");
    $("#btn-delivery").toggleClass("ativo", tipo === "delivery");
    $("#campo-salao").toggle(tipo === "salao");
    $("#campo-delivery").toggle(tipo === "delivery");
    atualizarModalInfo();
}

function atualizarModalInfo() {
    if (tipoPedido === "salao") {
        const mesa = $("#mesa").val();
        $("#modal-info").html(mesa
            ? `🍽️ <strong>Salão</strong> — Mesa ${mesa}`
            : `🍽️ <strong>Salão</strong> — preencha o número da mesa`);
    } else {
        const tel = $("#telefone-delivery").val();
        $("#modal-info").html(tel
            ? `🛵 <strong>Delivery</strong> — ${tel}`
            : `🛵 <strong>Delivery</strong> — preencha o telefone`);
    }
}

// ── CARREGAR PRATOS ──────────────────────────────────────
function carregar() {
    $.get(`${API}/produtos?limit=100`, function(res) {
        todosProds = res.data.filter(p => p.disponivel);
        renderProds(todosProds);
    }).fail(() => toast("Erro ao carregar cardápio.", "danger"));
}

function renderProds(lista) {
    if (!lista.length) {
        $("#lista").html(`<div class="col-12 text-center text-muted py-5">Nenhum prato encontrado.</div>`);
        return;
    }
    let html = "";
    lista.forEach(p => {
        html += `
        <div class="col-md-6">
            <div class="card card-prato">
                ${imagemPrato(p.imagem, p.nome, "")}
                <div class="card-body p-3">
                    <h6 class="mb-1" style="font-weight:700">${p.nome}</h6>
                    <p class="text-muted mb-3" style="font-size:12px;line-height:1.4">${p.descricao || ""}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <span class="preco">${formatarPreco(p.preco)}</span>
                        <button class="btn btn-vermelho btn-sm btn-pedir"
                            data-id="${p.id}" data-nome="${p.nome}" data-preco="${p.preco}">
                            + Adicionar
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    });
    $("#lista").html(html);
}

// ── BUSCA ────────────────────────────────────────────────
let timerBusca = null;
$("#input-busca").on("input", function() {
    clearTimeout(timerBusca);
    const termo = $(this).val().trim().toLowerCase();
    timerBusca = setTimeout(() => {
        const filtrado = termo
            ? todosProds.filter(p => p.nome.toLowerCase().includes(termo))
            : todosProds;
        renderProds(filtrado);
    }, 300);
});

// ── PEDIDO ───────────────────────────────────────────────
function atualizarPedido() {
    let html = "";
    let total = 0;

    pedido.forEach(item => {
        total += item.preco * item.quantidade;
        html += `
        <div class="item-pedido">
            <div class="d-flex justify-content-between">
                <strong style="font-size:13px">${item.nome}</strong>
                <span style="color:var(--vermelho);font-weight:600;font-size:13px">${formatarPreco(item.preco * item.quantidade)}</span>
            </div>
            <div class="text-muted" style="font-size:12px">Qtd: ${item.quantidade} × ${formatarPreco(item.preco)}</div>
        </div>`;
    });

    if (!pedido.length) html = `<p class="text-muted" style="font-size:13px">Nenhum item adicionado.</p>`;

    $("#pedido-lista").html(html);
    $("#total").text(formatarPreco(total));
    $("#btn-finalizar").prop("disabled", pedido.length === 0);
}

function adicionarPedido(produto) {
    const ex = pedido.find(i => i.id === produto.id);
    if (ex) ex.quantidade++;
    else pedido.push({ ...produto, quantidade: 1 });
    atualizarPedido();
    toast(`${produto.nome} adicionado!`, "success");
}

$(document).on("click", ".btn-pedir", function() {
    adicionarPedido({
        id:    $(this).data("id"),
        nome:  $(this).data("nome"),
        preco: parseFloat($(this).data("preco"))
    });
});

// Atualiza info do modal ao abrir
$("#modal-pedido").on("show.bs.modal", function() { atualizarModalInfo(); });

// ── CONFIRMAR PEDIDO ─────────────────────────────────────
$("#btn-confirmar").on("click", function() {
    const nome_cliente = $("#cli-nome").val().trim();

    if (!nome_cliente) { toast("Informe o nome do cliente!", "warning"); return; }

    // Valida campo do tipo
    let identificador = "";
    if (tipoPedido === "salao") {
        const mesa = $("#mesa").val().trim();
        if (!mesa) { toast("Informe o número da mesa!", "warning"); return; }
        identificador = `Mesa ${mesa}`;
    } else {
        const tel = $("#telefone-delivery").val().trim();
        if (!tel) { toast("Informe o telefone!", "warning"); return; }
        identificador = tel;
    }

    $("#btn-confirmar").prop("disabled", true).text("Enviando...");

    // produto campo: "Mesa 5" ou telefone — fica no campo telefone do pedido
    let promessas = pedido.map(item => $.ajax({
        url: `${API}/pedidos`,
        method: "POST",
        contentType: "application/json",
        headers: authHeader(),
        data: JSON.stringify({
            nome_cliente: nome_cliente,
            telefone:     identificador,
            produto_id:   item.id,
            quantidade:   item.quantidade,
            valor_total:  item.preco * item.quantidade,
            status:       "Preparando"
        })
    }));

    $.when(...promessas)
        .done(function() {
            bootstrap.Modal.getInstance(document.getElementById("modal-pedido")).hide();
            pedido = [];
            atualizarPedido();
            toast(`Pedido de ${nome_cliente} registrado!`, "success");
            $("#cli-nome").val("");
            $("#btn-confirmar").prop("disabled", false).text("Confirmar Pedido");
        })
        .fail(function(xhr) {
            if (xhr.status === 401) { toast("Sessão expirada.", "danger"); setTimeout(() => sair(""), 1500); }
            else toast("Erro ao registrar pedido.", "danger");
            $("#btn-confirmar").prop("disabled", false).text("Confirmar Pedido");
        });
});

mascaraTelefone("#telefone-delivery");
carregar();
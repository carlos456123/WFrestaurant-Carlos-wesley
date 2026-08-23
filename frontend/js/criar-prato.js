// ── PRÉ-VISUALIZAÇÃO AO VIVO ─────────────────────────────
function atualizarPreview() {
    const nome  = $("#nome").val().trim();
    const preco = parseFloat($("#preco").val());
    const img   = $("#imagem").val().trim();

    $("#preview-nome").text(nome || "Nome do prato");
    $("#preview-preco").text(isNaN(preco) ? "R$ 0,00" : formatarPreco(preco));

    if (img) {
        $("#preview-img").attr("src", `../img/${img}`).show();
        $("#preview-placeholder").hide();
        $("#preview-img")[0].onerror = function() {
            $(this).hide();
            $("#preview-placeholder").show();
        };
    } else {
        $("#preview-img").hide();
        $("#preview-placeholder").show();
    }
}

$("#nome, #preco, #imagem").on("input", atualizarPreview);

$("#form-criar").on("submit", function(e) {
    e.preventDefault();

    const dados = {
        nome:       $("#nome").val().trim(),
        descricao:  $("#descricao").val().trim(),
        preco:      parseFloat($("#preco").val()),
        disponivel: true,
        imagem:     $("#imagem").val().trim()
    };

    if (!dados.nome || isNaN(dados.preco)) {
        avisar("Preencha nome e preço!", "warning");
        return;
    }

    $("#btn-salvar").prop("disabled", true).html("Salvando...");

    $.ajax({
        url: `${API}/produtos`,
        method: "POST",
        contentType: "application/json",
        headers: authHeader(),
        data: JSON.stringify(dados),
        success() {
            avisar("Prato criado!", "success");
            window.location.href = "cardapio-admin.html";
        },
        error(xhr) {
            $("#btn-salvar").prop("disabled", false).html("Salvar Prato");
            if (xhr.status === 401) { avisar("Sessão expirada.", "danger"); sair("../"); }
            else { avisar("Erro ao criar prato!", "danger"); }
        }
    });
});

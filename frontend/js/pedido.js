// Editar um pedido (um prato de uma comanda). Corrige o bug da versão antiga, que lia /produtos como
// lista quando a API devolve { data, ... } e quebrava a tela. O valor acompanha preço × quantidade.
{
  const { api, esc, money, parseMoney, img, requireAdmin, toast, confirmar, shell, busy, go } = WF;
  if (requireAdmin()) init();

  function init() {
    shell("painel");
    const $ = (s) => document.querySelector(s);
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return go("pages/pedidos.html");
    let pratos = [], q = 1, status = "Preparando", manual = false;

    const prato = () => pratos.find((p) => p.id === +$("#prato").value);
    const recalc = () => { $("#q").textContent = q; const p = prato(); if (p && !manual) $("#valor").value = (p.preco * q).toFixed(2).replace(".", ","); pv(); };
    const pv = () => { const p = prato(); if (!p) return; $("#pv-img").innerHTML = p.imagem ? `<img src="${img(p.imagem)}" alt="">` : ""; $("#pv-nome").textContent = p.nome; $("#pv-desc").textContent = p.descricao || ""; $("#pv-preco").textContent = `${money(p.preco)} cada`; };
    const setSt = (s) => { status = s; const bs = [...document.querySelectorAll("[data-st]")]; bs.forEach((b, i) => { const on = b.dataset.st === s; b.setAttribute("aria-pressed", on); if (on) $("#st").style.setProperty("--i", i); }); };
    $("#st").addEventListener("click", (e) => { const b = e.target.closest("[data-st]"); if (b) setSt(b.dataset.st); });
    $("#q-inc").addEventListener("click", () => { q = Math.min(99, q + 1); manual = false; recalc(); });
    $("#q-dec").addEventListener("click", () => { q = Math.max(1, q - 1); manual = false; recalc(); });
    $("#prato").addEventListener("change", () => { manual = false; recalc(); });
    $("#valor").addEventListener("input", () => (manual = true));

    (async () => {
      try {
        const [lista, ped] = await Promise.all([api("/produtos?limit=100"), api(`/pedidos/${id}`)]);
        pratos = lista.data;
        if (!pratos.some((p) => p.id === ped.produto_id) && ped.produto_rel) pratos.push(ped.produto_rel);
        $("#prato").innerHTML = pratos.map((p) => `<option value="${p.id}">${esc(p.nome)} · ${money(p.preco)}${p.disponivel ? "" : " (fora do cardápio)"}</option>`).join("");
        $("#cli").value = ped.nome_cliente; $("#onde").value = ped.telefone; $("#prato").value = ped.produto_id; q = ped.quantidade;
        $("#valor").value = Number(ped.valor_total).toFixed(2).replace(".", ","); manual = Math.abs(ped.valor_total - (prato()?.preco || 0) * q) > 0.009;
        setSt(ped.status); $("#q").textContent = q; pv();
        $("#title").textContent = `Pedido #${ped.id}`; $("#sub").textContent = `${ped.nome_cliente} · ${ped.telefone}`;
      } catch (e) { toast(e.message, "erro"); setTimeout(() => go("pages/pedidos.html"), 1500); }
    })();

    const err = (s, bad) => { $("#" + s).setAttribute("aria-invalid", String(bad)); $(`#${s}-e`).hidden = !bad; return bad; };
    $("#form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const b1 = err("cli", !$("#cli").value.trim()), b2 = err("onde", !$("#onde").value.trim());
      if (b1 || b2) return (b1 ? $("#cli") : $("#onde")).focus();
      const valor = parseMoney($("#valor").value);
      if (isNaN(valor) || valor < 0) { toast("Escreva um valor válido, como 85,80.", "erro"); return $("#valor").focus(); }
      const btn = $("#save"); busy(btn, true, "Salvando…");
      try { await api(`/pedidos/${id}`, { method: "PUT", body: { nome_cliente: $("#cli").value.trim(), telefone: $("#onde").value.trim(), produto_id: +$("#prato").value, quantidade: q, valor_total: valor, status } }); toast("Pedido salvo."); setTimeout(() => go("pages/pedidos.html"), 600); }
      catch (ex) { busy(btn, false); toast(ex.message, "erro"); }
    });
    $("#del").addEventListener("click", async () => {
      if (!(await confirmar({ titulo: "Excluir pedido?", texto: "Ele sai do painel e do faturamento. Para manter o histórico, prefira marcar como Cancelado.", item: `#${id} · ${$("#cli").value}`, acao: "Excluir pedido" }))) return;
      try { await api(`/pedidos/${id}`, { method: "DELETE" }); go("pages/pedidos.html"); } catch (ex) { toast(ex.message, "erro"); }
    });
  }
}

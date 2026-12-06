// Pratos do cardápio (admin): busca no servidor com paginação, disponibilidade num toque (o PUT manda
// o prato inteiro, com a foto, para não apagar a imagem como a versão antiga fazia), editar e excluir.
{
  const { api, esc, money, img, requireAdmin, toast, confirmar, shell } = WF;
  if (requireAdmin()) init();

  function init() {
    shell("pratos");
    const $ = (s) => document.querySelector(s);
    let page = 1, data = [];
    async function load(p = 1) {
      page = p;
      const nome = $("#busca").value.trim();
      $("#rows").innerHTML = Array.from({ length: 4 }, () => '<div class="skel" style="height:78px"></div>').join("");
      try {
        const res = await api(`/produtos?page=${p}&limit=8${nome ? "&nome=" + encodeURIComponent(nome) : ""}`);
        if (res.pages && p > res.pages) return load(res.pages);
        data = res.data;
        $("#sub").textContent = `${res.total} ${res.total === 1 ? "prato" : "pratos"}${nome ? ` com “${nome}”` : " cadastrados"}`;
        $("#rows").innerHTML = data.length ? data.map(row).join("") : `<div class="empty card"><p>${nome ? `Nenhum prato com “${esc(nome)}”.` : "Nenhum prato cadastrado ainda."}</p><a class="btn btn--primary btn--sm" href="prato.html">Criar o primeiro prato</a></div>`;
        $("#pager").innerHTML = res.pages > 1 ? `<span>Página ${res.page} de ${res.pages}</span><div><button class="btn btn--ghost btn--sm" type="button" data-page="${res.page - 1}" ${res.page <= 1 ? "disabled" : ""}>Anterior</button><button class="btn btn--ghost btn--sm" type="button" data-page="${res.page + 1}" ${res.page >= res.pages ? "disabled" : ""}>Próxima</button></div>` : "";
      } catch (e) { $("#rows").innerHTML = `<div class="empty card"><p>${esc(e.message)}</p></div>`; }
    }
    const row = (p) => `
      <article class="row-item${p.disponivel ? "" : " is-off"}" data-id="${p.id}">
        ${p.imagem ? `<img src="${img(p.imagem)}" alt="" loading="lazy">` : '<span class="ph" aria-hidden="true"></span>'}
        <div class="txt"><h3>${esc(p.nome)}</h3><p>${esc(p.descricao) || "Sem descrição"}</p></div>
        <span class="price">${money(p.preco)}</span>
        <div class="switch-row"><button class="switch" type="button" role="switch" aria-checked="${p.disponivel}" aria-label="${esc(p.nome)} disponível" data-toggle="${p.id}"></button><small>${p.disponivel ? "No cardápio" : "Fora hoje"}</small></div>
        <div class="row-actions"><a class="btn btn--secondary btn--sm" href="prato.html?id=${p.id}">Editar</a><button class="icon-btn" type="button" data-del="${p.id}" aria-label="Excluir ${esc(p.nome)}"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></div>
      </article>`;
    document.addEventListener("click", async (e) => {
      const tg = e.target.closest("[data-toggle]"), del = e.target.closest("[data-del]"), pg = e.target.closest("[data-page]");
      if (pg) load(+pg.dataset.page);
      if (tg) {
        const p = data.find((x) => x.id === +tg.dataset.toggle); if (!p) return;
        const next = !p.disponivel; p.disponivel = next;
        const el = tg.closest(".row-item"); el.outerHTML = row(p); // optimistic
        try { await api(`/produtos/${p.id}`, { method: "PUT", body: { nome: p.nome, descricao: p.descricao, preco: p.preco, disponivel: next, imagem: p.imagem } }); toast(`${p.nome}: ${next ? "voltou ao cardápio" : "fora do cardápio hoje"}.`); }
        catch (ex) { p.disponivel = !next; document.querySelector(`[data-id="${p.id}"]`).outerHTML = row(p); toast(ex.message, "erro"); }
      }
      if (del) {
        const p = data.find((x) => x.id === +del.dataset.del); if (!p) return;
        if (!(await confirmar({ titulo: "Excluir prato?", texto: "Ele sai do cardápio e os pedidos com esse prato perdem a referência. Não dá para desfazer.", item: p.nome, acao: "Excluir prato" }))) return;
        try { await api(`/produtos/${p.id}`, { method: "DELETE" }); toast(`${p.nome} excluído.`); load(page); }
        catch (ex) { toast(ex.message, "erro"); }
      }
    });
    let t; $("#busca").addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => load(1), 300); });
    const saved = new URLSearchParams(location.search).get("salvo"); if (saved) toast(`${saved} salvo.`);
    load();
  }
}

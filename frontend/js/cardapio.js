// Cardápio e pedido: busca sem acento, filtro por tipo, carrinho com quantidade, Salão ou Delivery,
// envio item a item (a API grava um pedido por prato) com progresso, sem envio duplo, e o que falhar
// fica no carrinho para tentar de novo. O carrinho sobrevive a um recarregar da página.
{
  const { api, esc, money, img, categoria, session, requireLogin, toast, busy, shell, maskPhone } = WF;
  if (requireLogin()) init();

  function init() {
    shell("pedido");
    if (new URLSearchParams(location.search).get("aviso") === "admin") toast("Essa área é só para administradores.", "aviso");
    const $ = (s) => document.querySelector(s);
    const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    let pratos = [], filtro = "Todos";
    let cart = []; try { cart = JSON.parse(sessionStorage.getItem("wf-cart")) || []; } catch { }
    let tipo = sessionStorage.getItem("wf-tipo") || "salao";
    let enviado = null;
    const save = () => sessionStorage.setItem("wf-cart", JSON.stringify(cart));
    const qtd = (id) => cart.find((i) => i.id === id)?.quantidade || 0;

    // ── pratos ──
    (async () => {
      $("#dishes").innerHTML = Array.from({ length: 6 }, () => '<div class="skel" style="height:300px"></div>').join("");
      try {
        const res = await api("/produtos?limit=100");
        pratos = res.data.filter((p) => p.disponivel);
        // keep the cart in step with the menu: dishes gone or no longer served leave it
        const ids = new Set(pratos.map((p) => p.id)); const before = cart.length;
        cart = cart.filter((i) => ids.has(i.id)).map((i) => ({ ...i, ...pratos.find((p) => p.id === i.id), quantidade: i.quantidade })); save();
        if (cart.length < before) toast("Um prato do seu pedido saiu do cardápio e foi removido.", "aviso");
        $("#sub").textContent = `${pratos.length} pratos disponíveis hoje`;
        renderChips(); renderDishes(); renderCart();
      } catch (e) { $("#dishes").innerHTML = `<div class="empty card" style="grid-column:1/-1"><p>${esc(e.message)}</p><button class="btn btn--secondary" onclick="location.reload()">Tentar de novo</button></div>`; $("#sub").textContent = "Cardápio indisponível"; }
    })();

    function renderChips() {
      const cats = ["Todos", ...["Frango", "Filé", "Peixe", "Camarão", "Outros"].filter((c) => pratos.some((p) => categoria(p.nome) === c))];
      $("#chips").innerHTML = cats.map((c) => `<button class="chip" type="button" aria-pressed="${c === filtro}" data-cat="${c}">${c}<em>${c === "Todos" ? pratos.length : pratos.filter((p) => categoria(p.nome) === c).length}</em></button>`).join("");
    }
    $("#chips").addEventListener("click", (e) => { const b = e.target.closest("[data-cat]"); if (!b) return; filtro = b.dataset.cat; renderChips(); renderDishes(); });
    let t; $("#busca").addEventListener("input", () => { clearTimeout(t); t = setTimeout(renderDishes, 120); });
    document.addEventListener("keydown", (e) => { if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); $("#busca").focus(); } });

    const action = (p) => { const n = qtd(p.id); return n ? `<div class="stepper" role="group" aria-label="Quantidade de ${esc(p.nome)}"><button type="button" data-dec="${p.id}" aria-label="Tirar um">−</button><output aria-live="polite">${n}</output><button type="button" data-inc="${p.id}" aria-label="Pôr mais um">+</button></div>` : `<button class="btn btn--primary btn--sm" type="button" data-inc="${p.id}">Adicionar</button>`; };
    function renderDishes() {
      const q = norm($("#busca").value.trim());
      const list = pratos.filter((p) => (filtro === "Todos" || categoria(p.nome) === filtro) && (!q || norm(p.nome + " " + p.descricao).includes(q)));
      $("#dishes").innerHTML = list.length ? list.map((p) => `
        <article class="dish" data-id="${p.id}">
          <div class="dish__img">${p.imagem ? `<img src="${img(p.imagem)}" alt="${esc(p.nome)}" loading="lazy" onerror="this.remove()">` : ""}</div>
          <div class="dish__body"><h3>${esc(p.nome)}</h3><p>${esc(p.descricao)}</p>
            <div class="dish__foot"><span class="price">${money(p.preco)}</span><span data-act="${p.id}">${action(p)}</span></div></div>
        </article>`).join("") : `<div class="empty card" style="grid-column:1/-1"><p>Nenhum prato com “${esc($("#busca").value)}”${filtro !== "Todos" ? ` em ${filtro}` : ""}.</p><button class="btn btn--secondary btn--sm" type="button" id="limpar">Limpar busca</button></div>`;
      $("#limpar")?.addEventListener("click", () => { $("#busca").value = ""; filtro = "Todos"; renderChips(); renderDishes(); });
    }
    const refreshAct = (id) => { const el = document.querySelector(`[data-act="${id}"]`); const p = pratos.find((x) => x.id === id); if (el && p) el.innerHTML = action(p); };

    // ── carrinho ──
    function change(id, d) {
      enviado = null;
      const p = pratos.find((x) => x.id === id) || cart.find((x) => x.id === id); if (!p) return;
      const it = cart.find((i) => i.id === id);
      if (it) { it.quantidade += d; if (it.quantidade <= 0) cart = cart.filter((i) => i.id !== id); }
      else if (d > 0) cart.push({ id: p.id, nome: p.nome, preco: p.preco, imagem: p.imagem, quantidade: 1 });
      save(); refreshAct(id); renderCart();
    }
    document.addEventListener("click", (e) => {
      const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]"), rm = e.target.closest("[data-rm]");
      if (inc) change(+inc.dataset.inc, 1); else if (dec) change(+dec.dataset.dec, -1); else if (rm) { const id = +rm.dataset.rm; cart = cart.filter((i) => i.id !== id); save(); refreshAct(id); renderCart(); }
    });
    const totals = () => cart.reduce((a, i) => ({ n: a.n + i.quantidade, v: a.v + i.preco * i.quantidade }), { n: 0, v: 0 });
    const itens = (n) => `${n} ${n === 1 ? "item" : "itens"}`;
    function renderCart() {
      const { n, v } = totals();
      if (enviado) {
        $("#cart-body").innerHTML = `<div class="sent"><span class="sent__check"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
          <h3>Pedido de ${esc(enviado.nome)} na cozinha</h3><p class="muted">${itens(enviado.n)} · ${money(enviado.v)} · ${esc(enviado.onde)}</p></div>`;
      } else if (!cart.length) {
        $("#cart-body").innerHTML = `<div class="cart-empty"><b style="color:var(--ink);font-weight:500">Nenhum prato ainda</b><span>Toque em Adicionar nos pratos do cardápio.</span></div>`;
      } else {
        $("#cart-body").innerHTML = `<ul class="cart__lines">${cart.map((i) => `<li class="line">${i.imagem ? `<img src="${img(i.imagem)}" alt="">` : '<span class="skel" style="grid-row:span 2;width:48px;height:48px;animation:none"></span>'}<b>${esc(i.nome)}</b><span class="price">${money(i.preco * i.quantidade)}</span>
          <div class="stepper stepper--light" role="group" aria-label="Quantidade de ${esc(i.nome)}"><button type="button" data-dec="${i.id}" aria-label="Tirar um">−</button><output>${i.quantidade}</output><button type="button" data-inc="${i.id}" aria-label="Pôr mais um">+</button></div>
          <button class="rm" type="button" data-rm="${i.id}">Remover</button></li>`).join("")}</ul>`;
      }
      $("#count").textContent = itens(n); $("#total").textContent = money(v);
      $("#bar-count").textContent = itens(n); $("#bar-total").textContent = money(v);
      $("#send").disabled = !cart.length;
      $("#cartbar").hidden = !cart.length || $("#cart").classList.contains("is-open");
    }

    // ── salão ou delivery ──
    const seg = $("#tipo");
    function setTipo(tp) {
      tipo = tp; sessionStorage.setItem("wf-tipo", tp);
      seg.querySelectorAll("[data-tipo]").forEach((b, i) => { const on = b.dataset.tipo === tp; b.setAttribute("aria-pressed", on); if (on) seg.style.setProperty("--i", i); });
      $("#f-mesa").hidden = tp !== "salao"; $("#f-tel").hidden = tp !== "delivery";
    }
    seg.addEventListener("click", (e) => { const b = e.target.closest("[data-tipo]"); if (b) setTipo(b.dataset.tipo); });
    setTipo(tipo); maskPhone($("#tel"));
    $("#mesa").addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "")));

    // ── gaveta no celular ──
    const open = (o) => { $("#cart").classList.toggle("is-open", o); $("#scrim").classList.toggle("is-open", o); renderCart(); if (o) $("#cart").querySelector("button, input")?.focus({ preventScroll: true }); };
    $("#cartbar").addEventListener("click", () => open(true));
    $("#close").addEventListener("click", () => open(false)); $("#scrim").addEventListener("click", () => open(false));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("#cart").classList.contains("is-open")) open(false); });

    // ── enviar ──
    const err = (id, bad) => { $("#" + id).setAttribute("aria-invalid", String(bad)); $(`#${id}-e`).hidden = !bad; return bad; };
    $("#checkout").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nome = $("#cli").value.trim(), mesa = $("#mesa").value.trim(), tel = $("#tel").value.trim();
      const bad = [err("cli", nome.length < 2), tipo === "salao" ? err("mesa", !mesa) : err("tel", tel.replace(/\D/g, "").length < 10)];
      if (bad.some(Boolean)) { (bad[0] ? $("#cli") : tipo === "salao" ? $("#mesa") : $("#tel")).focus(); return; }
      if (!cart.length) return;
      const onde = tipo === "salao" ? `Mesa ${mesa}` : tel;
      const btn = $("#send"), lote = [...cart], { n, v } = totals(), falhou = [];
      busy(btn, true);
      for (const [k, i] of lote.entries()) {
        btn.textContent = lote.length > 1 ? `Enviando ${k + 1} de ${lote.length}…` : "Enviando…";
        try { await api("/pedidos", { method: "POST", body: { nome_cliente: nome, telefone: onde, produto_id: i.id, quantidade: i.quantidade, valor_total: Math.round(i.preco * i.quantidade * 100) / 100, status: "Preparando" } }); }
        catch (ex) { if (ex.status === 401) return; falhou.push(i); }
      }
      busy(btn, false); btn.textContent = "Enviar pedido para a cozinha";
      if (falhou.length === lote.length) { toast("Não foi possível enviar o pedido. Tente de novo.", "erro"); return; }
      cart = falhou; save();
      enviado = { nome, onde, n: n - falhou.reduce((a, i) => a + i.quantidade, 0), v: v - falhou.reduce((a, i) => a + i.preco * i.quantidade, 0) };
      if (falhou.length) toast(`${falhou.length} prato(s) não foram enviados e continuam no pedido.`, "erro");
      else { toast(`Pedido de ${nome} enviado para a cozinha.`); $("#cli").value = ""; $("#mesa").value = ""; $("#tel").value = ""; }
      renderDishes(); renderCart();
    });
  }
}

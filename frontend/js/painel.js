// Painel de pedidos: a API grava um pedido por prato, então o painel junta os pratos do mesmo
// cliente e lugar (mesa ou telefone) com o mesmo status numa comanda. Um clique avança a comanda
// inteira (Na cozinha → Pronto → Entregue). Números do resumo calculados dos pedidos reais:
// faturamento sem os cancelados, ticket médio por comanda, prato mais pedido.
{
  const { api, esc, money, img, requireAdmin, toast, confirmar, shell } = WF;
  if (requireAdmin()) init();

  function init() {
    shell("painel");
    const $ = (s) => document.querySelector(s);
    const COLS = [["Preparando", "Na cozinha", "Marcar pronto", "Pronto"], ["Pronto", "Prontos para entregar", "Entregar", "Entregue"], ["Entregue", "Entregues", null, null]];
    let pedidos = [], shown = "Preparando", loadedAt = 0, first = true, showCancel = false;
    const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

    async function load(quiet) {
      if (!quiet) $("#board").innerHTML = COLS.map(() => '<div class="col"><div class="skel" style="height:140px"></div><div class="skel" style="height:110px"></div></div>').join("");
      try {
        const res = await api("/pedidos?page=1&limit=500");
        pedidos = res.data; loadedAt = Date.now(); render();
      } catch (e) { if (!quiet) $("#board").innerHTML = `<div class="empty card" style="grid-column:1/-1"><p>${esc(e.message)}</p><button class="btn btn--secondary" id="again">Tentar de novo</button></div>`; $("#again")?.addEventListener("click", () => load()); }
    }

    // comandas: same client, same place, same status
    function comandas(list) {
      const map = new Map();
      for (const p of list) {
        const k = `${norm(p.nome_cliente)}|${norm(p.telefone)}|${p.status}`;
        if (!map.has(k)) map.set(k, { cliente: p.nome_cliente, onde: p.telefone, status: p.status, itens: [], total: 0, first: p.id });
        const c = map.get(k); c.itens.push(p); c.total += Number(p.valor_total) || 0; c.first = Math.min(c.first, p.id);
      }
      return [...map.values()].sort((a, b) => a.first - b.first);
    }

    function kpis() {
      const valid = pedidos.filter((p) => p.status !== "Cancelado");
      const all = comandas(valid);
      const fat = valid.reduce((a, p) => a + (Number(p.valor_total) || 0), 0);
      const count = (s) => comandas(pedidos.filter((p) => p.status === s)).length;
      const top = Object.values(valid.reduce((m, p) => { const r = p.produto_rel; if (r) { m[r.id] ??= { r, q: 0 }; m[r.id].q += p.quantidade; } return m; }, {})).sort((a, b) => b.q - a.q)[0];
      $("#kpis").innerHTML = `
        <div class="kpi card"><small>Na cozinha</small><strong class="cnt" data-to="${count("Preparando")}">${count("Preparando")}</strong><span>comandas em preparo</span></div>
        <div class="kpi card"><small>Prontos</small><strong class="cnt" data-to="${count("Pronto")}">${count("Pronto")}</strong><span>esperando entrega</span></div>
        <div class="kpi card"><small>Faturamento</small><strong class="num">${money(fat)}</strong><span>sem os cancelados</span></div>
        <div class="kpi card"><small>Ticket médio</small><strong class="num">${money(all.length ? fat / all.length : 0)}</strong><span>por comanda, ${all.length} no total</span></div>
        <div class="kpi kpi--top card">${top ? `${top.r.imagem ? `<img src="${img(top.r.imagem)}" alt="">` : ""}<small>Prato mais pedido</small><b>${esc(top.r.nome)}</b><span>${top.q} ${top.q === 1 ? "porção" : "porções"} em ${valid.filter((p) => p.produto_id === top.r.id).length} pedidos</span>` : `<small>Prato mais pedido</small><b>Sem pedidos ainda</b>`}</div>`;
      // count-once: the two counts roll up once, on the first load only (reduced motion: they stand)
      if (first && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        document.querySelectorAll(".cnt").forEach((el) => { const to = +el.dataset.to, t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / 700); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      }
      first = false;
    }

    function ticket(c, next) {
      const where = /^mesa/i.test(c.onde) ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9h16M6 9v10M18 9v10M9 5h6"/></svg>${esc(c.onde)} · salão` : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>${esc(c.onde)} · delivery`;
      const ids = c.itens.map((i) => i.id).join(",");
      return `<article class="ticket">
        <div class="ticket__head"><div><b>${esc(c.cliente)}</b><div class="ticket__where">${where}</div></div><span class="mono muted">#${c.first}</span></div>
        <ul>${c.itens.map((i) => `<li><span><span class="q">${i.quantidade}×</span><a href="pedido.html?id=${i.id}">${esc(i.produto_rel?.nome || "Prato removido")}</a></span><span class="num">${money(i.valor_total)}</span></li>`).join("")}</ul>
        <div class="ticket__foot"><span class="price">${money(c.total)}</span><div class="actions">
          ${c.status !== "Entregue" ? `<button class="btn btn--ghost btn--sm" type="button" data-cancel="${ids}" data-name="${esc(c.cliente)}">Cancelar</button>` : ""}
          ${next ? `<button class="btn btn--primary btn--sm" type="button" data-move="${ids}" data-to="${next[1]}">${next[0]}</button>` : ""}
        </div></div></article>`;
    }

    function render() {
      kpis();
      const q = norm($("#busca").value.trim());
      const match = (p) => !q || norm(`${p.nome_cliente} ${p.telefone}`).includes(q);
      $("#board").innerHTML = COLS.map(([st, label, act, to]) => {
        const cs = comandas(pedidos.filter((p) => p.status === st && match(p)));
        return `<section class="col col--${st}${st === shown ? " is-shown" : ""}" aria-label="${label}"><div class="col__head"><h2><span class="badge st-${st}">${label}</span></h2><span class="n">${cs.length}</span></div>
          ${cs.length ? cs.map((c) => ticket(c, act && [act, to])).join("") : `<p class="empty" style="padding:28px 8px">${q ? "Nada com essa busca." : st === "Preparando" ? "Cozinha livre. Os pedidos novos aparecem aqui." : "Nenhuma comanda aqui."}</p>`}</section>`;
      }).join("");
      const canc = pedidos.filter((p) => p.status === "Cancelado" && match(p));
      $("#cancel-note").hidden = !canc.length;
      $("#cancel-note").innerHTML = canc.length ? `${canc.length} ${canc.length === 1 ? "pedido cancelado" : "pedidos cancelados"} fora do painel. <button type="button" id="toggle-cancel">${showCancel ? "Esconder" : "Ver"}</button>${showCancel ? `<ul style="margin-top:8px;padding-left:18px">${canc.map((p) => `<li><a href="pedido.html?id=${p.id}">#${p.id} ${esc(p.nome_cliente)}, ${p.quantidade}× ${esc(p.produto_rel?.nome || "")}</a></li>`).join("")}</ul>` : ""}` : "";
      const total = pedidos.length;
      $("#sub").textContent = `${total} ${total === 1 ? "pedido" : "pedidos"} registrados`;
      stamp();
    }
    const stamp = () => { const s = Math.round((Date.now() - loadedAt) / 1000); $("#stamp").textContent = loadedAt ? (s < 10 ? "Atualizado agora" : `Atualizado há ${s < 60 ? s + " s" : Math.round(s / 60) + " min"}`) : ""; };
    setInterval(stamp, 5000);
    setInterval(() => { if (!document.hidden) load(true); }, 30000); // a kitchen screen stays current

    async function setStatus(ids, status) {
      const before = pedidos.map((p) => ({ ...p }));
      pedidos.forEach((p) => { if (ids.includes(p.id)) p.status = status; }); render(); // optimistic
      const fails = (await Promise.allSettled(ids.map((id) => api(`/pedidos/${id}`, { method: "PUT", body: { status } })))).filter((r) => r.status === "rejected");
      if (fails.length) { pedidos = before; render(); toast("Não foi possível mudar o status. Tente de novo.", "erro"); return false; }
      return true;
    }
    document.addEventListener("click", async (e) => {
      const mv = e.target.closest("[data-move]"), cn = e.target.closest("[data-cancel]");
      if (e.target.id === "toggle-cancel") { showCancel = !showCancel; render(); }
      if (mv) { const ids = mv.dataset.move.split(",").map(Number), to = mv.dataset.to; mv.disabled = true; if (await setStatus(ids, to)) toast(to === "Pronto" ? "Comanda pronta para entregar." : "Comanda entregue."); }
      if (cn) {
        const ids = cn.dataset.cancel.split(",").map(Number);
        if (await confirmar({ titulo: "Cancelar comanda?", texto: `${ids.length === 1 ? "O prato sai" : `Os ${ids.length} pratos saem`} do painel e do faturamento.`, item: cn.dataset.name, acao: "Cancelar comanda" })) { if (await setStatus(ids, "Cancelado")) toast("Comanda cancelada."); }
      }
    });
    let t; $("#busca").addEventListener("input", () => { clearTimeout(t); t = setTimeout(render, 120); });
    $("#refresh").addEventListener("click", () => load(true).then(() => toast("Painel atualizado.")));
    const seg = $("#seg");
    seg.addEventListener("click", (e) => { const b = e.target.closest("[data-col]"); if (!b) return; shown = b.dataset.col; seg.querySelectorAll("[data-col]").forEach((x, i) => { const on = x === b; x.setAttribute("aria-pressed", on); if (on) seg.style.setProperty("--i", i); }); document.querySelectorAll(".col").forEach((c) => c.classList.toggle("is-shown", c.classList.contains("col--" + shown))); });
    load();
  }
}

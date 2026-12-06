// WF Restaurant: núcleo compartilhado por todas as telas.
// API (fetch com token), sessão e papel, avisos (toast), diálogo de confirmação, dinheiro em pt-BR,
// escape de texto (nada vindo do servidor vira HTML sem passar por esc) e o menu lateral.
(() => {

  // storage that never throws (private mode, sandboxed previews): falls back to memory for the visit
  for (const k of ["localStorage", "sessionStorage"]) {
    try { window[k].setItem("_wf", "1"); window[k].removeItem("_wf"); }
    catch { const m = new Map(); try { Object.defineProperty(window, k, { configurable: true, value: { getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => m.set(x, String(v)), removeItem: (x) => m.delete(x), clear: () => m.clear() } }); } catch { } }
  }
  const CFG = window.WF_CONFIG || { api: "", demo: true };
  const BASE = document.documentElement.dataset.base || "";

  // ── texto e dinheiro ─────────────────────────────────────
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const money = (v) => brl.format(Number(v) || 0);
  const parseMoney = (s) => { const n = parseFloat(String(s).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isNaN(n) ? NaN : Math.round(n * 100) / 100; };
  const img = (file) => (file ? `${BASE}img/${encodeURIComponent(file)}` : "");
  const categoria = (nome) => { const n = (nome || "").toLowerCase(); if (n.startsWith("frango")) return "Frango"; if (n.startsWith("filé") || n.startsWith("file")) return "Filé"; if (n.startsWith("peixe")) return "Peixe"; if (n.startsWith("camar")) return "Camarão"; return "Outros"; };

  // ── sessão ───────────────────────────────────────────────
  const session = {
    get token() { return localStorage.getItem("token"); },
    get nome() { return localStorage.getItem("usuario") || "Usuário"; },
    get role() { return localStorage.getItem("role") || "usuario"; },
    get isAdmin() { return this.role === "admin"; },
    save(res) { localStorage.setItem("token", res.access_token); localStorage.setItem("usuario", res.nome); localStorage.setItem("role", res.role); },
    clear() { ["token", "usuario", "role"].forEach((k) => localStorage.removeItem(k)); },
  };
  const go = (path) => { location.href = BASE + path; };
  const requireLogin = () => { if (!session.token) { go("login.html"); return false; } return true; };
  const requireAdmin = () => { if (!requireLogin()) return false; if (!session.isAdmin) { go("index.html?aviso=admin"); return false; } return true; };
  const logout = () => { session.clear(); go("login.html"); };

  // ── API ──────────────────────────────────────────────────
  class ApiError extends Error { constructor(status, detail) { super(detail); this.status = status; } }
  async function api(path, { method = "GET", body, auth = true } = {}) {
    // Manda o token sempre que houver login: o back-end 2.0 protege também a leitura dos pedidos.
    if (CFG.demo) return demo(path, method, body);
    const headers = { "Content-Type": "application/json" };
    if (auth && session.token) headers.Authorization = `Bearer ${session.token}`;
    let res;
    try { res = await fetch(CFG.api + path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw new ApiError(0, "Sem conexão com o servidor. Ele pode estar acordando (até 30 s no plano grátis); tente de novo."); }
    if (res.status === 401 && path !== "/login") { toast("Sua sessão expirou. Entre de novo.", "erro"); setTimeout(logout, 1400); throw new ApiError(401, "Sessão expirada"); }
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, (data && (typeof data.detail === "string" ? data.detail : "Dados inválidos.")) || `Erro ${res.status}`);
    return data;
  }

  // ── modo demonstração: a mesma API, em memória (para ver as telas sem o servidor) ──
  const SEED = [
    ["Frango à Parmegiana", "Filé de frango empanado, molho de tomate e queijo gratinado, com arroz e espaguete.", 42.9, "frango_parmegiana.jpg"],
    ["Frango ao Molho Branco", "Peito grelhado ao molho branco cremoso, arroz e purê de batata.", 39.9, "frango_molho_branco.jpg"],
    ["Frango com Champignon", "Frango em tiras ao molho de champignon, arroz e salada.", 41.9, "frango_champignon.jpg"],
    ["Frango à Cubana", "Filé empanado com banana e croquete, arroz à grega e purê.", 44.9, "frango_cubana.jpg"],
    ["Frango Delícia", "Frango gratinado com milho e creme, arroz e batata frita.", 40.9, "frango_delicia.jpg"],
    ["Filé à Parmegiana", "Filé mignon empanado, molho de tomate e muçarela, com espaguete.", 62.9, "file_parmegiana.jpg"],
    ["Filé Acebolado", "Filé mignon grelhado com cebola, arroz, feijão e fritas.", 58.9, "file_acebolado.jpg"],
    ["Filé ao Madeira", "Medalhões ao molho madeira, arroz, legumes e fritas.", 64.9, "file_madeira.jpg"],
    ["Filé Quatro Queijos", "Filé ao molho de quatro queijos, arroz e fritas.", 66.9, "file_quatro_queijos.jpg"],
    ["Peixe à Parmegiana", "Filé de peixe empanado e gratinado, espaguete e salpicão.", 49.9, "peixe_parmegiana.jpg"],
    ["Peixe Delícia", "Peixe gratinado com banana e creme, arroz e purê.", 47.9, "peixe_delicia.jpg"],
    ["Peixe com Camarão", "Peixe grelhado coberto com camarões ao molho, arroz e purê.", 56.9, "peixe_camarao.jpg"],
    ["Camarão à Parmegiana", "Camarões empanados e gratinados ao sugo, com espaguete.", 69.9, "camarao_parmegiana.jpg"],
    ["Camarão na Moranga", "Camarão ao catupiry servido cremoso, com arroz.", 72.9, "camarao_catupiry.jpg"],
    ["Camarão à Grega", "Camarões salteados com legumes e arroz branco.", 64.9, "camarao_grega.jpg"],
  ];
  function demoDb() {
    let db = null; try { db = JSON.parse(sessionStorage.getItem("wf-demo")); } catch { }
    if (!db) {
      const produtos = SEED.map(([nome, descricao, preco, imagem], i) => ({ id: i + 1, nome, descricao, preco, imagem, disponivel: i !== 8 }));
      const P = (id, cli, tel, pid, q, st) => ({ id, nome_cliente: cli, telefone: tel, produto_id: pid, quantidade: q, valor_total: Math.round(produtos[pid - 1].preco * q * 100) / 100, status: st });
      const pedidos = [P(1, "Ana Beatriz", "Mesa 4", 1, 2, "Entregue"), P(2, "Ana Beatriz", "Mesa 4", 7, 1, "Entregue"), P(3, "Rafael Lima", "(81) 99812-3344", 13, 1, "Pronto"), P(4, "Rafael Lima", "(81) 99812-3344", 2, 1, "Pronto"), P(5, "Júlia Torres", "Mesa 9", 6, 2, "Preparando"), P(6, "Júlia Torres", "Mesa 9", 11, 1, "Preparando"), P(7, "Marcos Vinícius", "(81) 98701-2210", 15, 1, "Preparando"), P(8, "Letícia Souza", "Mesa 2", 4, 1, "Cancelado"), P(9, "Bruno Alves", "Mesa 7", 1, 1, "Preparando")];
      db = { produtos, pedidos, next: { p: 16, o: 10 } };
    }
    return db;
  }
  const saveDemo = (db) => sessionStorage.setItem("wf-demo", JSON.stringify(db));
  async function demo(path, method, body) {
    await new Promise((r) => setTimeout(r, 160 + Math.random() * 180));
    const db = demoDb(); const [p, q = ""] = path.split("?"); const qs = new URLSearchParams(q);
    const page = (list, def) => { const limit = +qs.get("limit") || def, pg = +qs.get("page") || 1, pages = Math.max(1, Math.ceil(list.length / limit)); return { data: list.slice((pg - 1) * limit, pg * limit), total: list.length, page: pg, limit, pages }; };
    const withRel = (o) => ({ ...o, produto_rel: db.produtos.find((x) => x.id === o.produto_id) });
    let m;
    if (p === "/login") { if (body.senha.length < 3) throw new ApiError(401, "Email ou senha incorretos."); return { access_token: "demo", token_type: "bearer", nome: body.email.split("@")[0].replace(/^\w/, (c) => c.toUpperCase()), role: "admin" }; }
    if (p === "/usuarios") return { id: 99, nome: body.nome, email: body.email, role: "usuario" };
    if (p === "/produtos" && method === "GET") { const n = (qs.get("nome") || "").toLowerCase(); return page(db.produtos.filter((x) => x.nome.toLowerCase().includes(n)), 8); }
    if (p === "/produtos" && method === "POST") { const x = { id: db.next.p++, ...body }; db.produtos.push(x); saveDemo(db); return x; }
    if ((m = p.match(/^\/produtos\/(\d+)$/))) {
      const i = db.produtos.findIndex((x) => x.id === +m[1]); if (i < 0) throw new ApiError(404, "Produto não encontrado");
      if (method === "GET") return db.produtos[i];
      if (method === "PUT") { db.produtos[i] = { ...db.produtos[i], ...body, id: +m[1] }; saveDemo(db); return db.produtos[i]; }
      if (method === "DELETE") { db.produtos.splice(i, 1); db.pedidos = db.pedidos.filter((o) => o.produto_id !== +m[1]); saveDemo(db); return null; }
    }
    if (p === "/pedidos" && method === "GET") return page(db.pedidos.map(withRel), 10);
    if (p === "/pedidos" && method === "POST") { const x = { id: db.next.o++, ...body }; db.pedidos.push(x); saveDemo(db); return withRel(x); }
    if ((m = p.match(/^\/pedidos\/(\d+)$/))) {
      const i = db.pedidos.findIndex((x) => x.id === +m[1]); if (i < 0) throw new ApiError(404, "Pedido não encontrado");
      if (method === "GET") return withRel(db.pedidos[i]);
      if (method === "PUT") { db.pedidos[i] = { ...db.pedidos[i], ...Object.fromEntries(Object.entries(body).filter(([, v]) => v != null)) }; saveDemo(db); return withRel(db.pedidos[i]); }
      if (method === "DELETE") { db.pedidos.splice(i, 1); saveDemo(db); return null; }
    }
    throw new ApiError(404, "Rota não encontrada");
  }

  // ── avisos (toast): entram de baixo, empilham, saem sozinhos; leitores de tela anunciam ──
  function toast(msg, tipo = "ok") {
    let host = document.getElementById("toasts");
    if (!host) { host = document.createElement("div"); host.id = "toasts"; host.setAttribute("role", "status"); host.setAttribute("aria-live", "polite"); document.body.append(host); }
    const t = document.createElement("div");
    t.className = `toast toast--${tipo}`;
    t.innerHTML = `<span class="toast__dot" aria-hidden="true"></span><span></span>`;
    t.lastChild.textContent = msg;
    host.append(t);
    setTimeout(() => { t.classList.add("is-leaving"); t.addEventListener("transitionend", () => t.remove(), { once: true }); setTimeout(() => t.remove(), 400); }, tipo === "erro" ? 5200 : 3200);
  }

  // ── confirmação: <dialog> nativo (foco preso, Esc fecha) ──
  function confirmar({ titulo, texto, item, acao = "Excluir" }) {
    return new Promise((resolve) => {
      let d = document.getElementById("confirm");
      if (!d) {
        d = document.createElement("dialog"); d.id = "confirm"; d.className = "dialog";
        d.innerHTML = `<form method="dialog"><h2 class="dialog__title"></h2><p class="dialog__text"></p><p class="dialog__item"></p><div class="dialog__actions"><button class="btn btn--secondary" value="no">Cancelar</button><button class="btn btn--danger" value="yes"></button></div></form>`;
        document.body.append(d);
      }
      d.querySelector(".dialog__title").textContent = titulo;
      d.querySelector(".dialog__text").textContent = texto;
      d.querySelector(".dialog__item").textContent = item || "";
      d.querySelector('[value="yes"]').textContent = acao;
      d.onclose = () => resolve(d.returnValue === "yes");
      d.addEventListener("click", (e) => { if (e.target === d) d.close("no"); }, { once: true });
      d.returnValue = ""; d.showModal(); d.querySelector('[value="no"]').focus();
    });
  }

  // ── menu lateral ─────────────────────────────────────────
  const ICON = {
    menu: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    pedido: '<path d="M6 3h12l-1 18H7z"/><path d="M9 7h6"/>',
    painel: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    pratos: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
    novo: '<path d="M12 5v14M5 12h14"/>',
    sair: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
  function shell(active) {
    const links = [["index.html", "pedido", "Fazer pedido", "Cardápio"]];
    if (session.isAdmin) links.push(["pages/pedidos.html", "painel", "Painel de pedidos", "Gestão"], ["pages/cardapio-admin.html", "pratos", "Pratos do cardápio", "Gestão"], ["pages/prato.html", "novo", "Novo prato", "Gestão"]);
    let group = "", nav = "";
    for (const [href, ic, label, g] of links) {
      if (g !== group) { nav += `<p class="side__group">${g}</p>`; group = g; }
      nav += `<a class="side__link" href="${BASE + href}"${active === ic ? ' aria-current="page"' : ""}>${icon(ic)}<span>${label}</span></a>`;
    }
    const el = document.createElement("aside");
    el.className = "side"; el.id = "side";
    el.innerHTML = `<a class="side__brand" href="${BASE}index.html"><img src="${BASE}img/marca/wf-logo.png" alt="WF Restaurant" width="220" height="68"></a>
      <nav aria-label="Principal">${nav}</nav>
      <div class="side__user"><span class="avatar" aria-hidden="true">${esc(session.nome.slice(0, 1).toUpperCase())}</span><span><b>${esc(session.nome)}</b><small>${session.isAdmin ? "Administrador" : "Cliente"}</small></span>
      <button class="icon-btn" type="button" data-logout aria-label="Sair">${icon("sair")}</button></div>`;
    document.body.prepend(el);
    el.querySelector("[data-logout]").addEventListener("click", logout);
    // phone: the menu button in the top bar opens the side as a sheet
    const btn = document.querySelector("[data-menu]");
    if (btn) {
      btn.innerHTML = icon("menu");
      const set = (o) => { document.body.classList.toggle("side-open", o); btn.setAttribute("aria-expanded", String(o)); };
      btn.addEventListener("click", () => set(!document.body.classList.contains("side-open")));
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
      el.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
      const scrim = document.createElement("div"); scrim.className = "scrim"; scrim.addEventListener("click", () => set(false)); document.body.append(scrim);
    }
    if (CFG.demo) { const b = document.createElement("p"); b.className = "demo-flag"; b.textContent = "Modo demonstração: dados de exemplo, nada vai para o servidor"; el.append(b); }
  }

  // ── telefone (máscara) ───────────────────────────────────
  const maskPhone = (input) => input.addEventListener("input", () => {
    let v = input.value.replace(/\D/g, "").slice(0, 11);
    input.value = v.length > 6 ? `(${v.slice(0, 2)}) ${v.slice(2, v.length > 10 ? 7 : 6)}-${v.slice(v.length > 10 ? 7 : 6)}` : v.length > 2 ? `(${v.slice(0, 2)}) ${v.slice(2)}` : v.length ? `(${v}` : "";
  });

  // ── botão ocupado: trava clique duplo e mostra o estado ──
  const busy = (btn, on, label) => { if (on) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.classList.add("is-busy"); if (label) btn.textContent = label; } else { btn.disabled = false; btn.classList.remove("is-busy"); if (btn.dataset.label) btn.textContent = btn.dataset.label; } };

  window.WF = { api, ApiError, esc, money, parseMoney, img, categoria, session, requireLogin, requireAdmin, logout, toast, confirmar, shell, icon, maskPhone, busy, demo: !!CFG.demo, go };
})();

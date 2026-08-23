const API = "https://wfrestaurant-backend.onrender.com";

// ── TOAST ────────────────────────────────────────────────
function toast(msg, tipo = "success") {
    if (!$("#toast-container").length) {
        $("body").append(`<div id="toast-container" class="toast-container position-fixed bottom-0 end-0 p-3" style="z-index:9999"></div>`);
    }

    const icones  = { success:"✓", danger:"✕", warning:"⚠", info:"ℹ" };
    const titulos = { success:"Sucesso", danger:"Erro", warning:"Atenção", info:"Informação" };
    const id = "toast-" + Date.now();

    $("#toast-container").append(`
        <div id="${id}" class="toast align-items-center border-0 mb-2" role="alert">
            <div class="d-flex">
                <div class="toast-body d-flex align-items-center gap-2">
                    <span class="badge bg-${tipo} rounded-circle p-1" style="font-size:12px;width:22px;height:22px;display:flex;align-items:center;justify-content:center">
                        ${icones[tipo]||"•"}
                    </span>
                    <div>
                        <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#888;letter-spacing:.05em">${titulos[tipo]||""}</div>
                        <div style="font-size:13px;color:#1c1c1c">${msg}</div>
                    </div>
                </div>
                <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        </div>
    `);

    const el = document.getElementById(id);
    const t  = new bootstrap.Toast(el, { delay: 3500 });
    t.show();
    el.addEventListener("hidden.bs.toast", () => el.remove());
}

function avisar(msg) { toast(msg, "danger"); }

// ── MODAL CONFIRMAÇÃO GLOBAL ─────────────────────────────
function confirmar(mensagem, nomeItem, aoConfirmar) {
    if (!$("#modal-confirmar").length) {
        $("body").append(`
            <div class="modal fade" id="modal-confirmar" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Confirmar ação</h5>
                            <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p id="modal-confirmar-msg" style="color:#555;font-size:14px;margin-bottom:6px"></p>
                            <p id="modal-confirmar-item" style="font-weight:700;color:#8b0000;font-size:14px;margin-bottom:6px"></p>
                            <p style="font-size:12px;color:#999;margin:0">Essa ação não pode ser desfeita.</p>
                        </div>
                        <div class="modal-footer">
                            <button class="btn btn-secondary btn-sm" data-bs-dismiss="modal">Cancelar</button>
                            <button class="btn btn-danger btn-sm" id="modal-confirmar-btn">Confirmar</button>
                        </div>
                    </div>
                </div>
            </div>
        `);
    }

    $("#modal-confirmar-msg").text(mensagem);
    $("#modal-confirmar-item").text(nomeItem || "");

    const modal = new bootstrap.Modal(document.getElementById("modal-confirmar"));
    modal.show();

    $("#modal-confirmar-btn").off("click").on("click", function() {
        modal.hide();
        aoConfirmar();
    });
}

// ── HELPERS GERAIS ───────────────────────────────────────
function formatarPreco(valor) {
    return `R$ ${parseFloat(valor).toFixed(2)}`;
}

function badgeStatus(status) {
    const map = {
        "Preparando": ["warning","text-dark"],
        "Pronto":     ["success","text-white"],
        "Entregue":   ["primary","text-white"],
        "Cancelado":  ["danger","text-white"]
    };
    const [bg, txt] = map[status] || ["secondary","text-white"];
    return `<span class="badge bg-${bg} ${txt}">${status}</span>`;
}

function badgeDisponivel(disp) {
    return disp
        ? `<span class="badge bg-success">Disponível</span>`
        : `<span class="badge bg-danger">Indisponível</span>`;
}

function mascaraTelefone(sel) {
    $(sel).on("input", function() {
        let v = $(this).val().replace(/\D/g,"");
        if (v.length > 11) v = v.slice(0,11);
        if      (v.length > 6) v = `(${v.slice(0,2)}) ${v.slice(2,7)}-${v.slice(7)}`;
        else if (v.length > 2) v = `(${v.slice(0,2)}) ${v.slice(2)}`;
        else if (v.length > 0) v = `(${v}`;
        $(this).val(v);
    });
}

function getIdDaUrl() { return new URLSearchParams(location.search).get("id"); }
function navAtivo(p)  { $(`.nav-link[data-p="${p}"]`).addClass("active"); }

// ── AUTH ─────────────────────────────────────────────────
function getToken()    { return localStorage.getItem("token"); }
function authHeader()  { return { "Authorization": `Bearer ${getToken()}` }; }

function exigirLogin(base) {
    if (!getToken()) location.href = base + "login.html";
}

function sair(base) {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    localStorage.removeItem("role");
    location.href = base + "login.html";
}

// ── IMAGENS ──────────────────────────────────────────────
function thumbPrato(arquivo, nome, base) {
    if (arquivo) {
        return `<img src="${base}img/${arquivo}" alt="${nome}" class="thumb-prato"
            onerror="this.outerHTML='<div class=\\'thumb-placeholder\\'>🍽️</div>'"/>`;
    }
    return `<div class="thumb-placeholder">🍽️</div>`;
}

function imagemPrato(arquivo, nome, base) {
    if (arquivo) {
        return `<img src="${base}img/${arquivo}" alt="${nome}" class="imagem-prato"
            onerror="this.parentElement.innerHTML='<div class=\\'imagem-placeholder\\'>🍽️</div>'"/>`;
    }
    return `<div class="imagem-placeholder">🍽️</div>`;
}

// ── SIDEBAR TOGGLE ────────────────────────────────────────
function initSidebarToggle() {
    if (!$("#sidebar-overlay").length) {
        $("body").append('<div class="sidebar-overlay" id="sidebar-overlay"></div>');
    }

    const isMobile = () => window.innerWidth <= 768;

    // Estado salvo no desktop
    if (!isMobile() && localStorage.getItem("sidebarFechada") === "true") {
        $("#sidebar").addClass("fechada");
        $(".main").addClass("expandido");
    }

    // Mobile começa sempre fechada
    if (isMobile()) {
        $("#sidebar").addClass("fechada");
    }

    $("#btn-hamburguer").on("click", function() {
        $("#sidebar").toggleClass("fechada");
        const fechada = $("#sidebar").hasClass("fechada");

        if (isMobile()) {
            $("#sidebar-overlay").toggleClass("ativo", !fechada);
        } else {
            $(".main").toggleClass("expandido", fechada);
            localStorage.setItem("sidebarFechada", fechada);
        }
    });

    $("#sidebar-overlay").on("click", function() {
        $("#sidebar").addClass("fechada");
        $(this).removeClass("ativo");
    });

    // Fecha ao clicar em link no mobile
    $(".sidebar .nav-link").on("click", function() {
        if (isMobile()) {
            $("#sidebar").addClass("fechada");
            $("#sidebar-overlay").removeClass("ativo");
        }
    });
}

// ── TOPBAR ────────────────────────────────────────────────
function initTopbar() {
    const topbar = $(".topbar");
    if (!topbar.length || $("#btn-hamburguer").length) return;

    const btn = `
        <button class="btn-hamburguer" id="btn-hamburguer" title="Menu">
            <svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <line x1="3" y1="6"  x2="21" y2="6"/>
                <line x1="3" y1="12" x2="21" y2="12"/>
                <line x1="3" y1="18" x2="21" y2="18"/>
            </svg>
        </button>`;

    const filho = topbar.children("div").first();
    if (filho.length) {
        filho.wrap('<div class="topbar-left"></div>');
        filho.before(btn);
    } else {
        topbar.prepend(btn);
    }

    initSidebarToggle();
}

// ── SIDEBAR HTML ──────────────────────────────────────────
function renderSidebar(base) {
    const usuario = localStorage.getItem("usuario") || "Usuário";
    return `
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="brand-row">
          <div class="logo-mark">WF</div>
          <div>
            <div class="brand-nome">WF Restaurant</div>
            <small>Sistema de Gestão</small>
          </div>
        </div>
      </div>

      <div class="nav-group">
        <div class="nav-group-label">Cardápio</div>
        <a href="${base}index.html" class="nav-link" data-p="inicio">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/>
            <line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>
          </svg>
          Fazer Pedido
        </a>
        <a href="${base}pages/cardapio-admin.html" class="nav-link" data-p="cardapio-admin">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
          </svg>
          Gerenciar Cardápio
        </a>
        <a href="${base}pages/criar-prato.html" class="nav-link" data-p="criar-prato">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
          </svg>
          Novo Prato
        </a>
      </div>

      <div class="nav-group">
        <div class="nav-group-label">Pedidos</div>
        <a href="${base}pages/pedidos.html" class="nav-link" data-p="pedidos">
          <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
            <rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/>
          </svg>
          Ver Pedidos
        </a>
      </div>

      <div class="sidebar-footer">
        <div class="sidebar-user-nome">${usuario}</div>
        <div class="sidebar-user-label">Usuário logado</div>
        <button class="btn-sair" onclick="sair('${base}')">← Sair</button>
      </div>
    </aside>`;
}
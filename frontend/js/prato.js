// Novo prato e editar prato numa tela só (?id=). Foto escolhida numa grade das fotos da casa, preço
// digitado como se fala (42,90), prévia igual ao card do cliente, aviso antes de sair sem salvar.
{
  const { api, esc, money, parseMoney, img, requireAdmin, toast, confirmar, shell, busy, go } = WF;
  const FOTOS = ["frango_parmegiana.jpg", "frango_molho_branco.jpg", "frango_champignon.jpg", "frango_cubana.jpg", "frango_delicia.jpg", "file_parmegiana.jpg", "file_acebolado.jpg", "file_madeira.jpg", "file_quatro_queijos.jpg", "peixe_parmegiana.jpg", "peixe_delicia.jpg", "peixe_camarao.jpg", "camarao_parmegiana.jpg", "camarao_catupiry.jpg", "camarao_grega.jpg"];
  if (requireAdmin()) init();

  function init() {
    const $ = (s) => document.querySelector(s);
    const id = new URLSearchParams(location.search).get("id");
    shell(id ? "pratos" : "novo");
    let foto = "", disp = true, dirty = false, original = null;

    $("#photos").innerHTML = FOTOS.map((f) => `<button class="photo" type="button" role="radio" aria-checked="false" data-foto="${f}" aria-label="${f.replace(/_/g, " ").replace(".jpg", "")}"><img src="${img(f)}" alt="" loading="lazy"></button>`).join("");
    const setFoto = (f) => { foto = f; document.querySelectorAll("[data-foto]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.foto === f))); if (!FOTOS.includes(f)) $("#arquivo").value = f; preview(); };
    $("#photos").addEventListener("click", (e) => { const b = e.target.closest("[data-foto]"); if (!b) return; setFoto(b.dataset.foto === foto ? "" : b.dataset.foto); dirty = true; });
    $("#photos").addEventListener("keydown", (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); const bs = [...document.querySelectorAll("[data-foto]")], i = Math.max(0, bs.indexOf(document.activeElement)); const n = bs[(i + k + bs.length) % bs.length]; n.focus(); setFoto(n.dataset.foto); dirty = true; });
    $("#arquivo").addEventListener("input", (e) => { foto = e.target.value.trim(); document.querySelectorAll("[data-foto]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.foto === foto))); preview(); dirty = true; });
    const setDisp = (v) => { disp = v; $("#disp").setAttribute("aria-checked", String(v)); $("#disp-t").textContent = v ? "Aparece no cardápio" : "Fora do cardápio"; preview(); };
    $("#disp").addEventListener("click", () => { setDisp(!disp); dirty = true; });

    function preview() {
      $("#pv-nome").textContent = $("#nome").value.trim() || "Nome do prato";
      $("#pv-desc").textContent = $("#desc").value.trim() || "A descrição aparece aqui.";
      const v = parseMoney($("#preco").value); $("#pv-preco").textContent = money(isNaN(v) ? 0 : v);
      $("#pv-img").innerHTML = foto ? `<img src="${img(foto)}" alt="" onerror="this.remove()">` : "";
      $("#desc-n").textContent = `${$("#desc").value.length}/160`;
      $("#pv-off").hidden = disp;
    }
    ["#nome", "#desc", "#preco"].forEach((s) => $(s).addEventListener("input", () => { dirty = true; preview(); }));
    $("#preco").addEventListener("blur", () => { const v = parseMoney($("#preco").value); if (!isNaN(v)) $("#preco").value = v.toFixed(2).replace(".", ","); });
    addEventListener("beforeunload", (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

    const err = (s, bad) => { $("#" + s).setAttribute("aria-invalid", String(bad)); $(`#${s}-e`).hidden = !bad; return bad; };
    async function save(again) {
      const nome = $("#nome").value.trim(), preco = parseMoney($("#preco").value);
      const bad = [err("nome", !nome), err("preco", isNaN(preco) || preco <= 0)];
      if (bad[0]) return $("#nome").focus(); if (bad[1]) return $("#preco").focus();
      const body = { nome, descricao: $("#desc").value.trim(), preco, disponivel: disp, imagem: foto };
      const btn = again ? $("#save-new") : $("#save"); busy(btn, true, "Salvando…");
      try {
        await api(id ? `/produtos/${id}` : "/produtos", { method: id ? "PUT" : "POST", body });
        dirty = false;
        if (again) { toast(`${nome} salvo. Pode criar o próximo.`); $("#form").reset(); setFoto(""); setDisp(true); preview(); busy(btn, false); $("#nome").focus(); }
        else go("pages/cardapio-admin.html?salvo=" + encodeURIComponent(nome));
      } catch (e) { busy(btn, false); toast(e.message, "erro"); }
    }
    $("#form").addEventListener("submit", (e) => { e.preventDefault(); save(false); });
    $("#save-new").addEventListener("click", () => save(true));

    if (id) {
      $("#title").textContent = "Editar prato"; $("#save-new").hidden = true; $("#del").hidden = false; document.title = "Editar prato · WF Restaurant";
      (async () => {
        try {
          original = await api(`/produtos/${id}`);
          $("#nome").value = original.nome; $("#desc").value = original.descricao || ""; $("#preco").value = Number(original.preco).toFixed(2).replace(".", ",");
          setDisp(original.disponivel); setFoto(original.imagem || ""); $("#sub").textContent = `Prato #${original.id}`; preview();
        } catch (e) { toast(e.message, "erro"); setTimeout(() => go("pages/cardapio-admin.html"), 1500); }
      })();
      $("#del").addEventListener("click", async () => {
        if (!(await confirmar({ titulo: "Excluir prato?", texto: "Ele sai do cardápio. Não dá para desfazer.", item: $("#nome").value, acao: "Excluir prato" }))) return;
        try { await api(`/produtos/${id}`, { method: "DELETE" }); dirty = false; go("pages/cardapio-admin.html"); } catch (e) { toast(e.message, "erro"); }
      });
    }
    preview();
  }
}

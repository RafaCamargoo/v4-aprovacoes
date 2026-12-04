/* Painel: criar e excluir páginas de aprovação.
   Fala com as funções /api da Vercel, que gravam no GitHub. */
(function () {
  const P = () => window.V4Painel;
  const CHAVE = "v4-painel-senha";
  const lerSenha = () => { try { return localStorage.getItem(CHAVE) || ""; } catch (e) { return ""; } };
  const salvarSenha = (s, lembrar) => { try { lembrar ? localStorage.setItem(CHAVE, s) : localStorage.removeItem(CHAVE); } catch (e) {} };

  async function post(rota, dados) {
    let r;
    try {
      r = await fetch(rota, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) });
    } catch (e) {
      throw new Error("Não consegui falar com o servidor. Criar e excluir só funcionam no site publicado na Vercel.");
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j.erro || (r.status === 404 || r.status === 405
        ? "As funções do painel não estão no ar. Isso só funciona no site da Vercel."
        : "Erro " + r.status + ".");
      const e = new Error(msg); e.status = r.status; throw e;
    }
    return j;
  }

  // reduz e converte a arte para JPEG antes de enviar (limite de 4,5 MB por envio na Vercel)
  async function prepararImagem(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2160 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const cx = cv.getContext("2d"); cx.fillStyle = "#fff"; cx.fillRect(0, 0, w, h); cx.drawImage(bmp, 0, 0, w, h);
    for (const q of [0.9, 0.82, 0.72]) {
      const blob = await new Promise((ok) => cv.toBlob(ok, "image/jpeg", q));
      const b64 = await new Promise((ok) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result).split(",")[1]); fr.readAsDataURL(blob); });
      if (b64.length < 4_000_000) return b64;
    }
    throw new Error(`A arte "${file.name}" é grande demais.`);
  }

  /* ---------- modal genérico ---------- */
  let modal;
  function abrir(html, onMount) {
    fechar();
    modal = document.createElement("div");
    modal.className = "modal";
    modal.innerHTML = `<div class="modal-box glass" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(modal);
    document.body.classList.add("modal-aberto");
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.closest("[data-fechar]")) fechar(); });
    requestAnimationFrame(() => modal.classList.add("open"));
    onMount && onMount(modal.querySelector(".modal-box"));
    const f = modal.querySelector("input:not([type=hidden]),button.btn"); f && f.focus();
  }
  function fechar() {
    if (!modal) return;
    if (modal.dataset.ocupado) return; // não fecha no meio do envio
    modal.remove(); modal = null; document.body.classList.remove("modal-aberto");
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });

  const campoSenha = () => `
    <label class="f"><span>Senha do painel</span>
      <input type="password" name="senha" autocomplete="current-password" value="${P().esc(lerSenha())}" required></label>
    <label class="check"><input type="checkbox" name="lembrar" checked> Lembrar neste navegador</label>`;

  /* ---------- excluir ---------- */
  function abrirExcluir(slug) {
    const c = P().clientes.find((x) => x.slug === slug);
    if (!c) return;
    const esc = P().esc;
    abrir(`
      <form class="m-form" novalidate>
        <h3>Excluir página?</h3>
        <p class="m-sub"><b>${esc(c.nome)}</b>${c.campanha ? " · " + esc(c.campanha) : ""}<br>
          As artes saem do ar e o link enviado ao cliente para de funcionar. Isso não pode ser desfeito pelo painel.</p>
        ${campoSenha()}
        <p class="m-erro" role="alert"></p>
        <div class="m-acoes">
          <button type="button" class="btn glass-btn" data-fechar>Cancelar</button>
          <button type="submit" class="btn perigo">Excluir</button>
        </div>
      </form>`, (box) => {
      const form = box.querySelector("form");
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const senha = form.senha.value, erro = form.querySelector(".m-erro"), btn = form.querySelector("[type=submit]");
        if (!senha) { erro.textContent = "Digite a senha do painel."; return; }
        erro.textContent = ""; btn.disabled = true; btn.textContent = "Excluindo…"; modal.dataset.ocupado = "1";
        try {
          await post("api/excluir/", { senha, slug });
          salvarSenha(senha, form.lembrar.checked);
          const lista = P().clientes, i = lista.findIndex((x) => x.slug === slug);
          if (i > -1) lista.splice(i, 1);
          delete modal.dataset.ocupado; fechar(); P().desenhar();
          P().toast("Página excluída. Sai do ar em cerca de 1 minuto.");
        } catch (err) {
          delete modal.dataset.ocupado;
          erro.textContent = err.message; btn.disabled = false; btn.textContent = "Excluir";
        }
      });
    });
  }

  /* ---------- nova página ---------- */
  function abrirNova() {
    const esc = P().esc;
    let colunas = [{ titulo: "Feed", arquivos: [] }];

    abrir(`
      <form class="m-form" novalidate>
        <h3>Nova página de aprovação</h3>
        <p class="m-sub">Preencha, escolha as artes e publique. O link fica pronto para enviar ao cliente.</p>
        <div class="f-row">
          <label class="f"><span>Cliente</span><input name="nome" placeholder="Ex.: New Safes" maxlength="60" required></label>
          <label class="f"><span>Título da aprovação</span><input name="campanha" placeholder="Ex.: Pedidos até 08/12" maxlength="80"></label>
        </div>
        <div class="f-row f-row-mini">
          <label class="f f-cor"><span>Cor do cliente</span><input type="color" name="cor" value="#E50915"></label>
          <label class="check check-box"><input type="checkbox" name="tema" checked> Usar o visual da V4 na página</label>
        </div>
        <div class="f-label">Artes <small>Cada coluna aparece lado a lado na página (ex.: Feed e Stories).</small></div>
        <div class="colunas-form"></div>
        <button type="button" class="btn glass-btn add-col">+ Adicionar coluna</button>
        ${campoSenha()}
        <p class="m-erro" role="alert"></p>
        <div class="m-progresso" hidden><div class="barra"><i></i></div><span></span></div>
        <div class="m-acoes">
          <button type="button" class="btn glass-btn" data-fechar>Cancelar</button>
          <button type="submit" class="btn v4">Criar página</button>
        </div>
      </form>`, (box) => {
      const form = box.querySelector("form");
      const wrapCols = form.querySelector(".colunas-form");
      const erro = form.querySelector(".m-erro");

      const desenharColunas = () => {
        wrapCols.innerHTML = colunas.map((c, ci) => `
          <div class="col-form" data-ci="${ci}">
            <div class="col-head">
              <input class="col-titulo" value="${esc(c.titulo)}" placeholder="Título da coluna" maxlength="40" aria-label="Título da coluna">
              ${colunas.length > 1 ? `<button type="button" class="x" data-rmcol="${ci}" aria-label="Remover coluna">×</button>` : ""}
            </div>
            <label class="drop">
              <input type="file" accept="image/*" multiple hidden>
              <b>Escolher artes</b><span>ou arraste as imagens para cá</span>
            </label>
            ${c.arquivos.length ? `<div class="thumbs">${c.arquivos.map((f, fi) => `
              <figure><img src="${f.url}" alt=""><button type="button" class="x" data-rmarq="${ci}:${fi}" aria-label="Remover arte">×</button></figure>`).join("")}</div>` : ""}
          </div>`).join("");
        form.querySelector(".add-col").hidden = colunas.length >= 4;
      };
      const addArquivos = (ci, files) => {
        [...files].filter((f) => f.type.startsWith("image/")).forEach((f) => colunas[ci].arquivos.push({ file: f, url: URL.createObjectURL(f) }));
        desenharColunas();
      };
      desenharColunas();

      wrapCols.addEventListener("input", (e) => {
        const col = e.target.closest(".col-form");
        if (e.target.classList.contains("col-titulo")) colunas[col.dataset.ci].titulo = e.target.value;
      });
      wrapCols.addEventListener("change", (e) => {
        if (e.target.type === "file") addArquivos(e.target.closest(".col-form").dataset.ci, e.target.files);
      });
      wrapCols.addEventListener("click", (e) => {
        const rc = e.target.closest("[data-rmcol]");
        if (rc) { colunas.splice(+rc.dataset.rmcol, 1); desenharColunas(); return; }
        const ra = e.target.closest("[data-rmarq]");
        if (ra) { const [ci, fi] = ra.dataset.rmarq.split(":").map(Number); colunas[ci].arquivos.splice(fi, 1); desenharColunas(); }
      });
      wrapCols.addEventListener("dragover", (e) => { const d = e.target.closest(".drop"); if (d) { e.preventDefault(); d.classList.add("over"); } });
      wrapCols.addEventListener("dragleave", (e) => { const d = e.target.closest(".drop"); if (d) d.classList.remove("over"); });
      wrapCols.addEventListener("drop", (e) => {
        const d = e.target.closest(".drop"); if (!d) return;
        e.preventDefault(); addArquivos(d.closest(".col-form").dataset.ci, e.dataTransfer.files);
      });
      form.querySelector(".add-col").addEventListener("click", () => {
        const sugest = ["Feed", "Stories", "Banner", "Versão B"].find((t) => !colunas.some((c) => c.titulo === t)) || "Artes";
        colunas.push({ titulo: sugest, arquivos: [] }); desenharColunas();
      });

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        erro.textContent = "";
        const nome = form.nome.value.trim(), senha = form.senha.value;
        const total = colunas.reduce((t, c) => t + c.arquivos.length, 0);
        const titulos = colunas.filter((c) => c.arquivos.length).map((c) => c.titulo.trim().toLowerCase());
        if (!nome) { erro.textContent = "Informe o nome do cliente."; form.nome.focus(); return; }
        if (!total) { erro.textContent = "Adicione pelo menos uma arte."; return; }
        if (new Set(titulos).size !== titulos.length) { erro.textContent = "Use títulos diferentes para cada coluna."; return; }
        if (!senha) { erro.textContent = "Digite a senha do painel."; form.senha.focus(); return; }

        const prog = form.querySelector(".m-progresso"), barra = prog.querySelector("i"), txt = prog.querySelector("span");
        const btn = form.querySelector("[type=submit]");
        const passo = (n, msg) => { barra.style.width = Math.round(n * 100) + "%"; txt.textContent = msg; };
        prog.hidden = false; btn.disabled = true; modal.dataset.ocupado = "1";
        form.querySelectorAll("input,button").forEach((el) => { if (el !== btn) el.disabled = true; });

        try {
          const grupos = [];
          let feitos = 0;
          for (const c of colunas) {
            if (!c.arquivos.length) continue;
            const shas = [];
            for (const a of c.arquivos) {
              passo(feitos / (total + 1), `Enviando arte ${feitos + 1} de ${total}…`);
              const base64 = await prepararImagem(a.file);
              const { sha } = await post("api/arquivo/", { senha, base64 });
              shas.push(sha); feitos++;
            }
            grupos.push({ titulo: c.titulo.trim() || "Artes", arquivos: shas });
          }
          passo(total / (total + 1), "Publicando a página…");
          const dados = { senha, nome, campanha: form.campanha.value.trim(), cor: form.cor.value, tema: form.tema.checked ? "v4" : "", grupos };
          const r = await post("api/pagina/", dados);
          passo(1, "Pronto!");
          salvarSenha(senha, form.lembrar.checked);

          P().clientes.push({
            slug: r.slug, nome, cor: dados.cor, status: "enviar", campanha: dados.campanha || undefined,
            grupos: grupos.map((g) => ({ titulo: g.titulo, arquivos: g.arquivos.map((_, i) => String(i)) })), _nova: true
          });
          P().desenhar();
          delete modal.dataset.ocupado;
          mostrarSucesso(nome, P().base.replace(/\/$/, "") + r.url);
        } catch (err) {
          delete modal.dataset.ocupado;
          prog.hidden = true; btn.disabled = false;
          form.querySelectorAll("input,button").forEach((el) => { el.disabled = false; });
          erro.textContent = err.message;
        }
      });
    });
  }

  function mostrarSucesso(nome, url) {
    const esc = P().esc;
    abrir(`
      <div class="m-form m-ok">
        <div class="ok-icone" aria-hidden="true">✓</div>
        <h3>Página criada!</h3>
        <p class="m-sub">A página de <b>${esc(nome)}</b> entra no ar em cerca de 1 minuto, assim que a Vercel terminar de publicar.</p>
        <div class="link-box"><code>${esc(url)}</code></div>
        <div class="m-acoes">
          <button type="button" class="btn glass-btn" data-fechar>Fechar</button>
          <button type="button" class="btn v4" data-copiar>Copiar link</button>
        </div>
      </div>`, (box) => {
      box.querySelector("[data-copiar]").addEventListener("click", () => P().copiar(url));
    });
  }

  /* ---------- senha avulsa (usada ao mover cards) ---------- */
  function pedirSenha() {
    return new Promise((ok) => {
      let resp = null;
      abrir(`
        <form class="m-form" novalidate>
          <h3>Senha do painel</h3>
          <p class="m-sub">Para salvar a nova posição dos cards, digite a senha do painel.</p>
          ${campoSenha()}
          <div class="m-acoes">
            <button type="button" class="btn glass-btn" data-fechar>Cancelar</button>
            <button type="submit" class="btn v4">Salvar</button>
          </div>
        </form>`, (box) => {
        const form = box.querySelector("form");
        const obs = new MutationObserver(() => { if (!form.isConnected) { obs.disconnect(); ok(resp); } });
        obs.observe(document.body, { childList: true });
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          if (!form.senha.value) return;
          resp = form.senha.value; salvarSenha(resp, form.lembrar.checked); fechar();
        });
      });
    });
  }

  /* ---------- salvar a coluna de um card (fila, um por vez) ---------- */
  let fila = Promise.resolve(), pendentes = 0;
  const sync = (estado, txt) => {
    const s = document.getElementById("sync"); if (!s) return;
    s.dataset.estado = estado; s.textContent = txt;
    clearTimeout(sync.t);
    if (estado === "ok") sync.t = setTimeout(() => { s.textContent = ""; s.dataset.estado = ""; }, 2200);
  };
  let senhaSessao = "";
  function salvarStatus(slug, status, antes, reverter) {
    pendentes++; sync("salvando", "Salvando…");
    fila = fila.then(async () => {
      try {
        let senha = lerSenha() || senhaSessao;
        if (!senha) senha = senhaSessao = (await pedirSenha()) || "";
        if (!senha) throw Object.assign(new Error("Movimento não salvo: senha não informada."), { status: 401 });
        await post("api/status/", { senha, slug, status, antes });
        if (--pendentes === 0) sync("ok", "Salvo ✓");
      } catch (err) {
        pendentes--;
        if (err.status === 401) { salvarSenha("", false); senhaSessao = ""; }
        sync("erro", "Não salvo");
        P().toast(err.message);
        reverter();
      }
    });
  }
  window.V4Admin = { salvarStatus };

  document.addEventListener("click", (e) => {
    if (!P()) return;
    if (e.target.closest("[data-nova]")) { abrirNova(); return; }
    const ex = e.target.closest("[data-excluir]");
    if (ex) abrirExcluir(ex.dataset.excluir);
  });
})();

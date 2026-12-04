(function () {
  const CFG = window.CONFIG || {};
  const CLIENTES = window.CLIENTES || [];
  const STATUS = { aguardando: "Aguardando aprovação", aprovado: "Aprovado", ajustes: "Ajustes pedidos" };

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // grupos da página: usa "grupos" se existir; senão, natal / anoNovo
  const gruposDe = (c) => (c.grupos || [
    { titulo: "Natal", arquivos: c.natal || [] },
    { titulo: "Ano Novo", arquivos: c.anoNovo || [] }
  ]).filter((g) => (g.arquivos || []).length);
  const iniciais = (nome) => nome.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  function toast(msg) {
    let t = document.querySelector(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ================= PAINEL (index principal) ================= */
  function renderPainel(root) {
    const base = location.href.replace(/index\.html.*$/, "").replace(/[?#].*$/, "").replace(/\/?$/, "/");
    const total = CLIENTES.length;
    const cont = (s) => CLIENTES.filter((c) => c.status === s).length;

    root.innerHTML = `
      <header class="hero"><div class="wrap">
        <span class="eyebrow">V4 Company · Design</span>
        <h1>Painel de aprovações</h1>
        <p>Abra a página de cada cliente ou copie o link para enviar. O status é atualizado no arquivo <code>dados.js</code>.</p>
        <div class="stats">
          <div class="stat"><b>${total}</b>páginas</div>
          <div class="stat"><b>${cont("aguardando")}</b>aguardando</div>
          <div class="stat"><b>${cont("aprovado")}</b>aprovados</div>
          <div class="stat"><b>${cont("ajustes")}</b>com ajustes</div>
        </div>
      </div></header>
      <main class="wrap"><div class="grid">
        ${CLIENTES.map((c) => {
          const gs = gruposDe(c);
          const n = gs.reduce((t, g) => t + g.arquivos.length, 0);
          const url = base + "clientes/" + c.slug + "/";
          return `
          <article class="card" style="--c:${esc(c.cor || "#D9B45A")}">
            <div class="card-top">
              <div class="avatar">${esc(iniciais(c.nome))}</div>
              <div><h2>${esc(c.nome)}</h2><small>${esc(c.campanha || CFG.campanha || "")} · ${n} arte${n === 1 ? "" : "s"}</small></div>
            </div>
            <span class="pill ${esc(c.status)}">${esc(STATUS[c.status] || c.status)}</span>
            <div class="card-actions">
              <a class="btn primary" href="clientes/${esc(c.slug)}/index.html">Abrir</a>
              <button class="btn" data-copy="${esc(url)}">Copiar link</button>
            </div>
          </article>`;
        }).join("")}
      </div></main>`;

    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      const url = b.dataset.copy;
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
        .then(() => toast("Link copiado ✓"))
        .catch(() => toast(url));
    });
  }

  /* ================= PÁGINA DO CLIENTE ================= */
  function renderCliente(root, slug) {
    const c = CLIENTES.find((x) => x.slug === slug);
    if (!c) { root.innerHTML = '<div class="wrap hero"><h1>Página não encontrada</h1></div>'; return; }
    const cor = c.cor || "#D9B45A";
    document.documentElement.style.setProperty("--accent", cor);
    document.title = c.nome + " · " + (c.campanha || CFG.campanha || "Aprovação");

    const grupos = gruposDe(c).map((g, i) => ({ ...g, id: "g" + (i + 1) }));
    const campanha = c.campanha || CFG.campanha || "Aprovação";

    const kvHTML = (g, arq, i) => {
      const id = g.titulo + " " + String(i + 1).padStart(2, "0");
      return `
      <figure class="kv" style="--d:${i * 120}ms">
        <div class="kv-tilt">
          <div class="kv-media">
            <img src="kvs/${esc(arq)}" alt="KV ${esc(id)} – ${esc(c.nome)}"
                 onerror="this.outerHTML='<div class=&quot;placeholder&quot;><div><strong>${esc(id)}</strong><em>Arte em finalização</em></div></div>'">
            <span class="kv-glare"></span>
          </div>
        </div>
        ${g.arquivos.length > 1 ? `<figcaption>${esc(id)}</figcaption>` : ""}
      </figure>`;
    };

    root.innerHTML = `
      <div class="spot" aria-hidden="true"></div>
      <header class="hero"><div class="wrap">
        <span class="eyebrow">${esc(campanha)}</span>
        <h1>${esc(c.nome)}</h1>
        <p>${esc(c.texto || "Confira as artes preparadas para vocês. Clique em uma arte para ver em tamanho maior.")}</p>
      </div></header>
      <main class="wrap">
        <div class="colunas cols-${grupos.length}">
          ${grupos.map((g, gi) => `
            <section class="coluna" id="${g.id}" style="--gd:${gi * 180}ms">
              <h2 class="coluna-titulo">${esc(g.titulo)}</h2>
              <div class="coluna-kvs">${g.arquivos.map((a, i) => kvHTML(g, a, i)).join("")}</div>
            </section>`).join("")}
        </div>
        <p class="credit">V4 Company · Design</p>
      </main>
      <div class="lightbox" aria-hidden="true"><button aria-label="Fechar">×</button><img alt=""></div>`;

    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // luz de fundo que segue o cursor
    const spot = root.querySelector(".spot");
    if (mouse && !reduz) {
      window.addEventListener("pointermove", (e) => {
        spot.style.setProperty("--x", e.clientX + "px");
        spot.style.setProperty("--y", e.clientY + "px");
        spot.classList.add("on");
      }, { passive: true });
    }

    // inclinação 3D + brilho nas artes
    if (mouse && !reduz) {
      root.querySelectorAll(".kv-tilt").forEach((el) => {
        let raf = 0;
        el.addEventListener("pointermove", (e) => {
          const r = el.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            el.style.setProperty("--rx", ((0.5 - py) * 10).toFixed(2) + "deg");
            el.style.setProperty("--ry", ((px - 0.5) * 12).toFixed(2) + "deg");
            el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
            el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
          });
          el.classList.add("hover");
        });
        el.addEventListener("pointerleave", () => {
          cancelAnimationFrame(raf);
          el.classList.remove("hover");
          el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg");
        });
      });
    }

    // entrada suave conforme a rolagem
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    root.querySelectorAll(".kv").forEach((k) => io.observe(k));

    // lightbox
    const lb = root.querySelector(".lightbox");
    root.addEventListener("click", (e) => {
      const img = e.target.closest(".kv-media img");
      if (img) { lb.querySelector("img").src = img.src; lb.classList.add("open"); return; }
      if (e.target.closest(".lightbox")) lb.classList.remove("open");
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") lb.classList.remove("open"); });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("app");
    const slug = document.body.dataset.cliente;
    slug ? renderCliente(root, slug) : renderPainel(root);
  });
})();

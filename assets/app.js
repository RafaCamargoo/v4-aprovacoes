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
    document.body.classList.add("painel");
    const base = location.href.replace(/index\.html.*$/, "").replace(/[?#].*$/, "").replace(/\/?$/, "/");
    const camadas = Array.from({ length: 14 }, (_, i) => `<span class="tile-layer" style="--z:${-(i + 1) * 2.2}px"></span>`).join("");
    const cubo = (cls) => `<div class="cube ${cls}"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
    const lixeira = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';

    root.innerHTML = `
      <div class="p-bg" aria-hidden="true">
        <span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>
        <div class="floor"></div>
        ${cubo("c1")}${cubo("c2")}${cubo("c3")}
      </div>
      <header class="p-hero"><div class="wrap p-hero-in">
        <div class="p-hero-txt">
          <span class="eyebrow">V4 Company · Design</span>
          <h1>Painel de<br>aprovações</h1>
          <p>Abra a página de cada cliente ou copie o link para enviar. Crie uma página nova ou exclua as que já foram aprovadas.</p>
          <div class="stats" id="stats"></div>
          <button class="btn v4 btn-nova" type="button" data-nova>+ Nova página</button>
        </div>
        <div class="logo3d" aria-hidden="true">
          <div class="tile">
            ${camadas}
            <span class="tile-front"><img src="assets/v4.png" alt=""><span class="tile-glare"></span></span>
          </div>
          <span class="tile-shadow"></span>
        </div>
      </div></header>
      <main class="wrap"><div class="grid" id="grid"></div></main>
      <p class="credit">V4 Company · Design</p>`;

    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const efeitos = mouse && !reduz;

    function desenhar() {
      const cont = (s) => CLIENTES.filter((c) => c.status === s).length;
      root.querySelector("#stats").innerHTML = `
        <div class="stat glass"><b>${CLIENTES.length}</b>páginas</div>
        <div class="stat glass"><b>${cont("aguardando")}</b>aguardando</div>
        <div class="stat glass"><b>${cont("aprovado")}</b>aprovados</div>
        <div class="stat glass"><b>${cont("ajustes")}</b>com ajustes</div>`;
      const grid = root.querySelector("#grid");
      grid.innerHTML = CLIENTES.length ? CLIENTES.map((c, i) => {
        const n = gruposDe(c).reduce((t, g) => t + g.arquivos.length, 0);
        const url = base + "clientes/" + c.slug + "/";
        return `
        <article class="card glass ${c._nova ? "is-new" : ""}" style="--c:${esc(c.cor || "#E50915")};--i:${i}">
          <span class="card-sheen"></span>
          <button class="card-del" type="button" data-excluir="${esc(c.slug)}" aria-label="Excluir página ${esc(c.nome)}" title="Excluir página">${lixeira}</button>
          <div class="card-top">
            <div class="avatar">${esc(iniciais(c.nome))}</div>
            <div><h2>${esc(c.nome)}</h2><small>${esc(c.campanha || CFG.campanha || "")} · ${n} arte${n === 1 ? "" : "s"}</small></div>
          </div>
          <span class="pill ${esc(c._nova ? "publicando" : c.status)}">${c._nova ? "Publicando… (~1 min)" : esc(STATUS[c.status] || c.status)}</span>
          <div class="card-actions">
            <a class="btn v4" href="clientes/${esc(c.slug)}/index.html">Abrir</a>
            <button class="btn glass-btn" type="button" data-copy="${esc(url)}">Copiar link</button>
          </div>
        </article>`;
      }).join("") : `<div class="vazio glass"><b>Nenhuma página por aqui.</b><span>Clique em “Nova página” para criar a primeira.</span></div>`;

      if (efeitos) grid.querySelectorAll(".card").forEach((card) => {
        card.addEventListener("pointermove", (e) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
          card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
          card.style.setProperty("--rx", ((0.5 - py) * 6).toFixed(2) + "deg");
          card.style.setProperty("--ry", ((px - 0.5) * 8).toFixed(2) + "deg");
          card.classList.add("hover");
        });
        card.addEventListener("pointerleave", () => {
          card.classList.remove("hover");
          card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg");
        });
      });
    }
    desenhar();

    root.addEventListener("click", (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      copiar(b.dataset.copy);
    });

    // o admin.js usa isto para atualizar o painel sem recarregar
    window.V4Painel = { clientes: CLIENTES, desenhar, toast, esc, base, copiar };

    if (!efeitos) return;
    const docEl = document.documentElement;
    let raf = 0;
    window.addEventListener("pointermove", (e) => {
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        docEl.style.setProperty("--px", x.toFixed(3));
        docEl.style.setProperty("--py", y.toFixed(3));
      });
    }, { passive: true });
  }

  function copiar(url) {
    (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject())
      .then(() => toast("Link copiado ✓"))
      .catch(() => toast(url));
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

    const v4 = c.tema === "v4";
    if (v4) document.body.classList.add("tema-v4");
    const cubo = (cls) => `<div class="cube ${cls}"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
    root.innerHTML = `
      ${v4 ? `<div class="p-bg" aria-hidden="true">
        <span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>
        <div class="floor"></div>${cubo("c1")}${cubo("c2")}${cubo("c3")}
      </div>` : ""}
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
        document.documentElement.style.setProperty("--px", (e.clientX / innerWidth - 0.5).toFixed(3));
        document.documentElement.style.setProperty("--py", (e.clientY / innerHeight - 0.5).toFixed(3));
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

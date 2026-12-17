(function () {
  const CFG = window.CONFIG || {};
  const CLIENTES = window.CLIENTES || [];
  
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

  /* ================= TEXTURA DE PONTOS 3D =================
     Grade de pontinhos no fundo; perto do cursor eles "sobem" e se afastam,
     como uma lente, ganhando tamanho, brilho, sombra e o vermelho da V4. */
  function pontos(cv) {
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext("2d");
    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GAP = 16, R = 380, BASE = 0.7;
    let W = 0, H = 0, raf = 0;
    const alvo = { x: -9999, y: -9999 }, cur = { x: -9999, y: -9999 };
    let forca = 0, forcaAlvo = 0;

    function tam() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pedir();
    }
    const pedir = () => { if (!raf) raf = requestAnimationFrame(desenhar); };

    function desenhar() {
      raf = 0;
      cur.x += (alvo.x - cur.x) * 0.06; cur.y += (alvo.y - cur.y) * 0.06;
      forca += (forcaAlvo - forca) * 0.04;
      ctx.clearRect(0, 0, W, H);
      const cols = Math.ceil(W / GAP) + 1, rows = Math.ceil(H / GAP) + 1;
      const ox = (W - (cols - 1) * GAP) / 2, oy = (H - (rows - 1) * GAP) / 2;
      const ativo = forca > 0.01, R2 = R * R, perto = [];

      ctx.beginPath();
      for (let j = 0; j < rows; j++) {
        const y = oy + j * GAP;
        for (let i = 0; i < cols; i++) {
          const x = ox + i * GAP, dx = x - cur.x, dy = y - cur.y, d2 = dx * dx + dy * dy;
          if (ativo && d2 < R2) perto.push(x, y, dx, dy, Math.sqrt(d2));
          else ctx.rect(x - BASE, y - BASE, BASE * 2, BASE * 2);
        }
      }
      ctx.fillStyle = "rgba(255,255,255,.04)";
      ctx.fill();

      // pontos perto do cursor: sombra primeiro, ponto elevado por cima
      for (let k = 0; k < perto.length; k += 5) {
        const x = perto[k], y = perto[k + 1], dx = perto[k + 2], dy = perto[k + 3], d = perto[k + 4];
        const q = d / R, e = Math.exp(-3.2 * q * q) * (1 - q * q) * forca;
        const nx = d ? dx / d : 0, ny = d ? dy / d : 0;
        const empurra = d * 0.11 * e, sobe = e * 3; // lente: o centro fica, a volta se espalha
        const px = x + nx * empurra, py = y + ny * empurra - sobe;
        const r = BASE + e * 1.8;
        if (e > 0.2) {
          ctx.fillStyle = `rgba(0,0,0,${(e * 0.07).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(x + nx * empurra * 0.6, y + ny * empurra * 0.6 + sobe * 0.35, r * 1.1, 0, 6.283); ctx.fill();
        }
        const verm = Math.max(0, (e - 0.45) / 0.55) * 0.55;
        const g = Math.round(255 - verm * 230), b = Math.round(255 - verm * 225);
        ctx.fillStyle = `rgba(255,${g},${b},${(0.04 + e * 0.32).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(px, py, r, 0, 6.283); ctx.fill();
      }
      if (Math.abs(alvo.x - cur.x) > 0.3 || Math.abs(alvo.y - cur.y) > 0.3 || Math.abs(forcaAlvo - forca) > 0.005) pedir();
    }

    tam();
    window.addEventListener("resize", tam);
    if (reduz) return;
    // o canvas está levemente ampliado (scale 1.04 no CSS): converte o cursor para a escala dele
    const conv = (cx, cy) => [W / 2 + (cx - W / 2) / 1.04, H / 2 + (cy - H / 2) / 1.04];
    window.addEventListener("pointermove", (e) => {
      [alvo.x, alvo.y] = conv(e.clientX, e.clientY);
      if (cur.x < -9000) { cur.x = alvo.x; cur.y = alvo.y; }
      forcaAlvo = 1; pedir();
    }, { passive: true });
    window.addEventListener("pointerdown", (e) => { [alvo.x, alvo.y] = conv(e.clientX, e.clientY); cur.x = alvo.x; cur.y = alvo.y; forcaAlvo = 1; pedir(); }, { passive: true });
    document.addEventListener("pointerleave", () => { forcaAlvo = 0; pedir(); });
    document.documentElement.addEventListener("mouseleave", () => { forcaAlvo = 0; pedir(); });
    window.addEventListener("blur", () => { forcaAlvo = 0; pedir(); });
  }

  /* ================= PAINEL (index principal) ================= */
  function renderPainel(root) {
    document.body.classList.add("painel");
    const base = location.href.replace(/index\.html.*$/, "").replace(/[?#].*$/, "").replace(/\/?$/, "/");
    const camadas = Array.from({ length: 14 }, (_, i) => `<span class="tile-layer" style="--z:${-(i + 1) * 2.2}px"></span>`).join("");
    const lixeira = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/></svg>';

    root.innerHTML = `
      <div class="p-bg" aria-hidden="true">
        <span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>
        <div class="floor"></div>
        <canvas class="pontos"></canvas>
      </div>
      <header class="p-hero"><div class="wrap p-hero-in">
        <div class="p-hero-txt">
          <span class="eyebrow">V4 Company · Design</span>
          <h1>Painel de<br>aprovações</h1>
          <p>Arraste os cards entre as colunas para acompanhar cada aprovação. Abra a página do cliente, copie o link para enviar ou crie uma página nova.</p>
          <div class="stats" id="stats"></div>
          <div class="hero-acoes">
            <button class="btn v4 btn-nova" type="button" data-nova>+ Nova página</button>
            <button class="btn glass-btn btn-som" type="button" data-som aria-pressed="true" title="Ligar ou desligar os sons"></button>
            <span class="sync" id="sync" aria-live="polite"></span>
          </div>
        </div>
        <div class="logo3d" aria-hidden="true">
          <div class="tile">
            ${camadas}
            <span class="tile-front"><img src="assets/v4.png" alt=""><span class="tile-glare"></span></span>
          </div>
          <span class="tile-shadow"></span>
        </div>
      </div></header>
      <main class="wrap"><div class="quadro" id="quadro"></div></main>
      <p class="credit">V4 Company · Design</p>`;

    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const efeitos = mouse && !reduz;
    const Q = window.V4Quadro;

    function estatisticas() {
      const cont = (id) => CLIENTES.filter((c) => Q.colunaDe(c) === id).length;
      root.querySelector("#stats").innerHTML = `
        <div class="stat glass"><b>${CLIENTES.length}</b>páginas</div>
        <div class="stat glass"><b>${cont("enviar")}</b>para enviar</div>
        <div class="stat glass"><b>${cont("aprovacao")}</b>em aprovação</div>
        <div class="stat glass"><b>${cont("aprovado")}</b>aprovadas</div>`;
    }
    const ctx = { root, clientes: CLIENTES, esc, iniciais, gruposDe, base, CFG, efeitos, aoMudar: estatisticas };
    function desenhar() { Q.desenhar(ctx); }
    desenhar();
    pontos(root.querySelector(".pontos"));

    // posição mais recente dos cards, direto do GitHub (quando o site está na Vercel)
    fetch("api/dados/", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!j || !Array.isArray(j.clientes) || Q.arrastando()) return;
        if (JSON.stringify(j.clientes) === JSON.stringify(CLIENTES)) return;
        CLIENTES.splice(0, CLIENTES.length, ...j.clientes);
        desenhar();
      })
      .catch(() => {});

    const som = root.querySelector("[data-som]");
    const iconeSom = (on) => {
      som.setAttribute("aria-pressed", String(on));
      som.setAttribute("aria-label", on ? "Desligar sons" : "Ligar sons");
      som.innerHTML = on
        ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg><span>Som</span>'
        : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg><span>Mudo</span>';
    };
    iconeSom(Q.Som.ligado());
    som.addEventListener("click", () => iconeSom(Q.Som.alternar()));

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

    const ehVideo = (arq) => /\.(mp4|webm|mov)$/i.test(arq);
    const temVideo = grupos.some((g) => g.arquivos.some(ehVideo));
    const icSom = (on) => on
      ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>'
      : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>';
    const icAmpliar = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';

    const limpa = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    const FORMATOS = { feed: "Feed", stories: "Stories", story: "Stories", reels: "Reels", banner: "Banner", carrossel: "Carrossel" };
    const formatoDe = (arq) => { const m = arq.toLowerCase().match(/(feed|stories|story|reels|banner|carrossel)/); return m ? FORMATOS[m[1]] : ""; };
    const nomeDownload = (g, arq, i) => {
      const ext = (arq.match(/\.[a-z0-9]+$/i) || [".jpg"])[0].toLowerCase();
      const f = (g.legendas && g.legendas[i]) || formatoDe(arq);
      const sufixo = f ? "-" + limpa(f) : g.arquivos.length > 1 ? "-" + String(i + 1).padStart(2, "0") : "";
      return `${limpa(c.nome)}-${limpa(g.titulo)}${sufixo}${ext}`;
    };

    const kvHTML = (g, arq, i) => {
      const id = g.titulo + " " + String(i + 1).padStart(2, "0");
      const legenda = (g.legendas && g.legendas[i]) || formatoDe(arq) || id;
      const midia = ehVideo(arq)
        ? `<video class="kv-video" src="kvs/${esc(arq)}" poster="kvs/${esc(arq.replace(/\.[^.]+$/, "-capa.jpg"))}"
                  muted loop playsinline preload="metadata" aria-label="Motion ${esc(id)} – ${esc(c.nome)}"></video>
           <div class="kv-ctrl">
             <button type="button" class="kv-btn" data-som aria-label="Ativar som" aria-pressed="false">${icSom(false)}</button>
             <button type="button" class="kv-btn" data-ampliar aria-label="Ver em tela cheia">${icAmpliar}</button>
           </div>`
        : `<img src="kvs/${esc(arq)}" alt="KV ${esc(id)} – ${esc(c.nome)}"
                 onerror="this.outerHTML='<div class=&quot;placeholder&quot;><div><strong>${esc(id)}</strong><em>Arte em finalização</em></div></div>'">`;
      return `
      <figure class="kv${ehVideo(arq) ? " kv-com-video" : ""}" style="--d:${i * 120}ms">
        <div class="kv-tilt">
          <div class="kv-media">
            ${midia}
            <span class="kv-glare"></span>
          </div>
        </div>
        <div class="kv-rodape">
          ${g.arquivos.length > 1 ? `<figcaption>${esc(legenda)}</figcaption>` : "<span></span>"}
          <a class="kv-baixar" href="kvs/${esc(arq)}" download="${esc(nomeDownload(g, arq, i))}">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
            Baixar ${ehVideo(arq) ? "motion" : "arte"}
          </a>
        </div>
      </figure>`;
    };

    const v4 = c.tema === "v4";
    if (v4) document.body.classList.add("tema-v4");
    root.innerHTML = `
      ${v4 ? `<div class="p-bg" aria-hidden="true">
        <span class="orb o1"></span><span class="orb o2"></span><span class="orb o3"></span>
        <div class="floor"></div><canvas class="pontos"></canvas>
      </div>` : ""}
      <div class="spot" aria-hidden="true"></div>
      <header class="hero"><div class="wrap">
        <span class="eyebrow">${esc(campanha)}</span>
        <h1>${esc(c.nome)}</h1>
        <p>${esc(c.texto || (temVideo
          ? "Confira os motions preparados para vocês. Use o botão de som para ouvir, ou abra em tela cheia."
          : "Confira as artes preparadas para vocês. Clique em uma arte para ver em tamanho maior."))}</p>
      </div></header>
      <main class="wrap">
        <div class="colunas cols-${grupos.length}${grupos.length === 1 && grupos[0].arquivos.length > 2 ? " em-grade" : ""}">
          ${grupos.map((g, gi) => `
            <section class="coluna" id="${g.id}" style="--gd:${gi * 180}ms">
              <h2 class="coluna-titulo">${esc(g.titulo)}</h2>
              <div class="coluna-kvs">${g.arquivos.map((a, i) => kvHTML(g, a, i)).join("")}</div>
            </section>`).join("")}
        </div>
        <p class="credit">V4 Company · Design</p>
      </main>
      <div class="lightbox" aria-hidden="true"><button aria-label="Fechar">×</button><img alt=""><video controls playsinline></video></div>`;

    const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (v4) pontos(root.querySelector(".pontos"));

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

    // vídeos: tocam sem som quando aparecem na tela, pausam fora dela
    const videos = [...root.querySelectorAll(".kv-video")];
    if (videos.length) {
      const vio = new IntersectionObserver((ents) => ents.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting && !reduz && !lb.classList.contains("open")) v.play().catch(() => {});
        else v.pause();
      }), { threshold: 0.35 });
      videos.forEach((v) => vio.observe(v));
    }
    const marcarSom = (btn, on) => {
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", on ? "Desativar som" : "Ativar som");
      btn.innerHTML = icSom(on);
    };

    // lightbox (imagem ou vídeo)
    const lb = root.querySelector(".lightbox");
    const lbImg = lb.querySelector("img"), lbVid = lb.querySelector("video");
    const fecharLb = () => {
      if (!lb.classList.contains("open")) return;
      lb.classList.remove("open", "is-video");
      lbVid.pause(); lbVid.removeAttribute("src"); lbVid.load();
      videos.forEach((v) => { const r = v.getBoundingClientRect(); if (!reduz && r.bottom > 0 && r.top < innerHeight) v.play().catch(() => {}); });
    };
    const abrirVideo = (v) => {
      videos.forEach((x) => x.pause());
      lbVid.src = v.currentSrc || v.src; lbVid.currentTime = 0; lbVid.muted = false;
      lb.classList.add("open", "is-video");
      lbVid.play().catch(() => { lbVid.muted = true; lbVid.play().catch(() => {}); });
    };
    root.addEventListener("click", (e) => {
      const som = e.target.closest("[data-som]");
      if (som) {
        const v = som.closest(".kv-media").querySelector("video");
        const ligar = v.muted;
        videos.forEach((x) => { if (x !== v) { x.muted = true; const b = x.closest(".kv-media").querySelector("[data-som]"); b && marcarSom(b, false); } });
        v.muted = !ligar;
        if (ligar) { v.play().catch(() => {}); }
        marcarSom(som, ligar);
        return;
      }
      const amp = e.target.closest("[data-ampliar]");
      if (amp) { abrirVideo(amp.closest(".kv-media").querySelector("video")); return; }
      const vid = e.target.closest(".kv-media video");
      if (vid) { abrirVideo(vid); return; }
      const img = e.target.closest(".kv-media img");
      if (img) { lbImg.src = img.src; lb.classList.add("open"); return; }
      if (e.target.closest(".lightbox") && (e.target === lb || e.target.closest(".lightbox > button") || e.target === lbImg)) fecharLb();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharLb(); });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const root = document.getElementById("app");
    const slug = document.body.dataset.cliente;
    slug ? renderCliente(root, slug) : renderPainel(root);
  });
})();

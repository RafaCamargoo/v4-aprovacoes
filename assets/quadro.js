/* Quadro do painel: 3 colunas, arrastar e soltar com animação e sons.
   A posição é salva no GitHub pela rota /api/status/ (ver admin.js para senha e envio). */
(function () {
  const COLS = [
    { id: "enviar", titulo: "Enviar para aprovação" },
    { id: "aprovacao", titulo: "Em aprovação" },
    { id: "aprovado", titulo: "Aprovado" }
  ];
  const colunaDe = (c) => (c.status === "enviar" ? "enviar" : c.status === "aprovado" ? "aprovado" : "aprovacao");
  const reduz = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.2,.7,.2,1)";

  /* ---------------- Sons (gerados no navegador) ---------------- */
  const Som = (() => {
    let ac = null;
    let ligado = true;
    try { ligado = localStorage.getItem("v4-som") !== "0"; } catch (e) {}
    const audio = () => {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ac = new AC(); }
      if (ac.state === "suspended") ac.resume();
      return ac;
    };
    function tom({ f = 440, f2 = 0, tipo = "sine", dur = 0.12, vol = 0.12, at = 0 }) {
      if (!ligado) return;
      const a = audio(); if (!a) return;
      const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.03);
    }
    return {
      pegar() { tom({ f: 360, f2: 720, dur: 0.09, vol: 0.11 }); tom({ f: 1400, f2: 1000, tipo: "triangle", dur: 0.05, vol: 0.03, at: 0.02 }); },
      passar() { tom({ f: 1050, dur: 0.035, vol: 0.03, tipo: "triangle" }); },
      soltar() { tom({ f: 540, f2: 250, tipo: "triangle", dur: 0.11, vol: 0.14 }); tom({ f: 150, f2: 80, dur: 0.1, vol: 0.12, at: 0.004 }); },
      aprovado() {
        [784, 988, 1175, 1568].forEach((f, i) => tom({ f, dur: 0.4, vol: 0.07, at: 0.03 + i * 0.07 }));
        tom({ f: 392, dur: 0.45, vol: 0.05, tipo: "triangle" });
      },
      voltar() { tom({ f: 320, f2: 190, dur: 0.14, vol: 0.07, tipo: "triangle" }); },
      ligado: () => ligado,
      alternar() { ligado = !ligado; try { localStorage.setItem("v4-som", ligado ? "1" : "0"); } catch (e) {} if (ligado) this.passar(); return ligado; }
    };
  })();

  /* ---------------- Ícones ---------------- */
  const ic = (d) => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const LIXO = ic('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>');
  const MOVER = ic('<path d="M7 4 3 8l4 4M3 8h13M17 20l4-4-4-4M21 16H8"/>');
  const ALCA = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';

  let C = null;        // contexto vindo do app.js
  let el = null;       // elemento do quadro
  let drag = null;     // estado do arraste

  /* ---------------- Desenho ---------------- */
  function cardHTML(c, i) {
    const { esc, iniciais, gruposDe, base, CFG } = C;
    const n = gruposDe(c).reduce((t, g) => t + g.arquivos.length, 0);
    const url = base + "clientes/" + c.slug + "/";
    return `
    <article class="card glass ${c._nova ? "is-new" : ""}" data-slug="${esc(c.slug)}" style="--c:${esc(c.cor || "#E50915")};--i:${i}">
      <span class="card-sheen"></span>
      <div class="card-top">
        <span class="alca" aria-hidden="true">${ALCA}</span>
        <div class="avatar">${esc(iniciais(c.nome))}</div>
        <h2 class="card-nome">${esc(c.nome)}</h2>
        <div class="card-tools">
          <button class="card-ico" type="button" data-mover="${esc(c.slug)}" aria-label="Mover ${esc(c.nome)} para outra coluna" title="Mover">${MOVER}</button>
          <button class="card-ico card-del" type="button" data-excluir="${esc(c.slug)}" aria-label="Excluir página ${esc(c.nome)}" title="Excluir página">${LIXO}</button>
        </div>
      </div>
      <small class="card-meta">${esc(c.campanha || CFG.campanha || "")} · ${n} arte${n === 1 ? "" : "s"}</small>
      ${c._nova ? `<span class="pill publicando">Publicando… (~1 min)</span>` : ""}
      <div class="card-actions">
        <a class="btn v4" href="clientes/${esc(c.slug)}/index.html" draggable="false">Abrir</a>
        <button class="btn glass-btn" type="button" data-copy="${esc(url)}">Copiar link</button>
      </div>
    </article>`;
  }

  function desenhar(ctx) {
    C = ctx;
    if (!el) { el = ctx.root.querySelector("#quadro"); ligar(); }
    let i = 0;
    el.innerHTML = COLS.map((col) => {
      const itens = C.clientes.filter((c) => colunaDe(c) === col.id);
      return `
      <section class="coluna-q" data-col="${col.id}">
        <header class="cq-head"><span class="cq-dot"></span><h2>${col.titulo}</h2><span class="cq-count">${itens.length}</span></header>
        <div class="cq-lista" data-col="${col.id}">
          ${itens.map((c) => cardHTML(c, i++)).join("")}
          <div class="cq-vazio">Arraste um card para cá</div>
        </div>
      </section>`;
    }).join("");
    contar();
  }

  function contar() {
    el.querySelectorAll(".coluna-q").forEach((s) => {
      s.querySelector(".cq-count").textContent = s.querySelectorAll(".cq-lista > .card").length;
    });
    C.aoMudar && C.aoMudar();
  }

  /* ---------------- Animação FLIP ---------------- */
  function flip(mutar) {
    const itens = [...el.querySelectorAll(".cq-lista > .card, .cq-placeholder")];
    const antes = new Map(itens.map((x) => [x, x.getBoundingClientRect()]));
    mutar();
    if (reduz) return;
    itens.forEach((x) => {
      const a = antes.get(x);
      if (!x.isConnected || x.style.display === "none") return;
      const b = x.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        x.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], { duration: 260, easing: EASE });
      }
    });
  }

  /* ---------------- Modelo ---------------- */
  // move no array: status novo e posição antes do slug "antes" (ou no fim)
  function moverNoModelo(slug, status, antes) {
    const lista = C.clientes, i = lista.findIndex((c) => c.slug === slug);
    if (i < 0) return;
    const [p] = lista.splice(i, 1);
    p.status = status;
    const j = antes ? lista.findIndex((c) => c.slug === antes) : -1;
    if (j >= 0) lista.splice(j, 0, p); else lista.push(p);
  }
  const fotografia = () => C.clientes.map((c) => ({ ref: c, status: c.status }));
  const restaurar = (foto) => {
    C.clientes.splice(0, C.clientes.length, ...foto.map((f) => { f.ref.status = f.status; return f.ref; }));
    desenhar(C);
  };

  function confirmar(slug, colAntes, colNova, antes, foto) {
    moverNoModelo(slug, colNova, antes);
    contar();
    const card = el.querySelector(`.card[data-slug="${slug}"]`);
    if (colNova === "aprovado" && colAntes !== "aprovado") { Som.aprovado(); card && festejar(card); }
    else Som.soltar();
    window.V4Admin && window.V4Admin.salvarStatus(slug, colNova, antes, () => { Som.voltar(); restaurar(foto); });
  }

  /* ---------------- Arrastar (mouse e toque) ---------------- */
  function ligar() {
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch" || e.button !== 0) return;
      const card = alvoCard(e); if (!card) return;
      preparar(card, e.clientX, e.clientY, "mouse");
    });
    el.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) return;
      const card = alvoCard(e); if (!card) return;
      const t = e.touches[0];
      preparar(card, t.clientX, t.clientY, "touch");
    }, { passive: true });

    window.addEventListener("pointermove", (e) => { if (drag && drag.modo === "mouse") mover(e.clientX, e.clientY); });
    window.addEventListener("pointerup", () => { if (drag && drag.modo === "mouse") soltar(); });
    document.addEventListener("touchmove", (e) => {
      if (!drag || drag.modo !== "touch") return;
      const t = e.touches[0];
      if (drag.ativo) { e.preventDefault(); mover(t.clientX, t.clientY); }
      else if (Math.hypot(t.clientX - drag.x0, t.clientY - drag.y0) > 8) cancelarPreparo(); // é rolagem
    }, { passive: false });
    document.addEventListener("touchend", () => { if (drag && drag.modo === "touch") soltar(); });
    document.addEventListener("touchcancel", () => { if (drag && drag.modo === "touch") soltar(true); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && drag && drag.ativo) soltar(true); });
    el.addEventListener("contextmenu", (e) => { if (drag) e.preventDefault(); });

    // efeito de vidro no hover
    if (C.efeitos) {
      el.addEventListener("pointermove", (e) => {
        if (drag && drag.ativo) return;
        const card = e.target.closest(".card"); if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
        card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100).toFixed(1) + "%");
        card.classList.add("hover");
      });
      el.addEventListener("pointerout", (e) => {
        const card = e.target.closest(".card");
        if (card && !card.contains(e.relatedTarget)) card.classList.remove("hover");
      });
    }

    // menu "Mover" (bom no celular e no teclado)
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-mover]");
      if (b) { e.stopPropagation(); abrirMenu(b); }
    });
  }

  const alvoCard = (e) => {
    if (e.target.closest("a,button,input")) return null;
    return e.target.closest(".cq-lista > .card");
  };

  function preparar(card, x, y, modo) {
    if (drag) return;
    drag = { card, modo, x0: x, y0: y, x, y, ativo: false };
    if (modo === "mouse") {
      drag.esperaMov = true; // começa ao mover 5px
    } else {
      card.classList.add("segurando");
      drag.timer = setTimeout(() => { if (drag && !drag.ativo) iniciar(); }, 220);
    }
  }
  function cancelarPreparo() {
    if (!drag) return;
    clearTimeout(drag.timer);
    drag.card.classList.remove("segurando");
    drag = null;
  }

  function iniciar() {
    const d = drag, card = d.card;
    card.classList.remove("segurando", "hover");
    const r = card.getBoundingClientRect();
    d.ativo = true;
    d.offX = d.x0 - r.left; d.offY = d.y0 - r.top;
    d.w = r.width;
    d.slug = card.dataset.slug;
    d.colOrigem = card.closest(".cq-lista").dataset.col;
    d.antesOrigem = proximoSlug(card);
    d.col = d.colOrigem;
    d.foto = fotografia();
    d.vx = 0; d.rot = 0;

    const g = card.cloneNode(true);
    g.classList.add("card-ghost");
    g.style.width = r.width + "px";
    g.style.height = r.height + "px";
    g.style.left = "0px"; g.style.top = "0px";
    g.style.translate = `${r.left}px ${r.top}px`;
    document.body.appendChild(g);
    d.ghost = g;

    const ph = document.createElement("div");
    ph.className = "cq-placeholder";
    ph.style.height = r.height + "px";
    card.before(ph);
    card.style.display = "none";
    d.ph = ph;

    document.body.classList.add("arrastando");
    card.closest(".coluna-q").classList.add("alvo");
    if (navigator.vibrate && d.modo === "touch") navigator.vibrate(12);
    Som.pegar();
    requestAnimationFrame(() => g.classList.add("no-ar"));
    d.loop = requestAnimationFrame(passo);
  }

  // inclinação do card conforme a velocidade + rolagem automática perto das bordas
  function passo() {
    const d = drag; if (!d || !d.ativo) return;
    d.rot += (Math.max(-9, Math.min(9, d.vx * 0.6)) - d.rot) * 0.18;
    d.vx *= 0.85;
    d.ghost.style.translate = `${d.x - d.offX}px ${d.y - d.offY}px`;
    d.ghost.style.rotate = `${d.rot.toFixed(2)}deg`;
    const borda = 80;
    if (d.y < borda) window.scrollBy(0, -Math.ceil((borda - d.y) / 5));
    else if (d.y > innerHeight - borda) window.scrollBy(0, Math.ceil((d.y - (innerHeight - borda)) / 5));
    d.loop = requestAnimationFrame(passo);
  }

  function mover(x, y) {
    const d = drag; if (!d) return;
    if (!d.ativo) {
      if (d.esperaMov && Math.hypot(x - d.x0, y - d.y0) > 5) iniciar(); else return;
    }
    d.vx = x - d.x; d.x = x; d.y = y;
    posicionarPlaceholder(x, y);
  }

  function posicionarPlaceholder(x, y) {
    const d = drag;
    const sob = document.elementFromPoint(x, y);
    const secao = sob && sob.closest(".coluna-q");
    if (!secao || !el.contains(secao)) return;
    const lista = secao.querySelector(".cq-lista");
    const cards = [...lista.querySelectorAll(":scope > .card")].filter((c) => c !== d.card);
    const depois = cards.find((c) => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
    const ref = depois || lista.querySelector(".cq-vazio");
    if (d.ph.nextElementSibling === ref && d.ph.parentElement === lista) return;
    if (ref === d.card) return;
    const mudouCol = lista.dataset.col !== d.col;
    flip(() => lista.insertBefore(d.ph, ref));
    if (mudouCol) {
      el.querySelectorAll(".coluna-q.alvo").forEach((s) => s.classList.remove("alvo"));
      secao.classList.add("alvo");
      d.col = lista.dataset.col;
      Som.passar();
    }
  }

  function proximoSlug(node) {
    let n = node.nextElementSibling;
    while (n && !(n.classList.contains("card") && n.style.display !== "none")) {
      if (n.classList.contains("cq-vazio")) return null;
      n = n.nextElementSibling;
    }
    return n ? n.dataset.slug : null;
  }

  function soltar(cancelar) {
    const d = drag; if (!d) return;
    clearTimeout(d.timer);
    if (!d.ativo) { d.card.classList.remove("segurando"); drag = null; return; }
    cancelAnimationFrame(d.loop);
    drag = null;
    document.body.classList.remove("arrastando");
    el.querySelectorAll(".coluna-q.alvo").forEach((s) => s.classList.remove("alvo"));

    if (cancelar) {
      // devolve o placeholder para a origem
      const listaO = el.querySelector(`.cq-lista[data-col="${d.colOrigem}"]`);
      const ref = d.antesOrigem ? listaO.querySelector(`.card[data-slug="${d.antesOrigem}"]`) : listaO.querySelector(".cq-vazio");
      flip(() => listaO.insertBefore(d.ph, ref));
    }

    const alvo = d.ph.getBoundingClientRect();
    const g = d.ghost;
    const terminar = () => {
      d.ph.replaceWith(d.card);
      d.card.style.display = "";
      g.remove();
      if (!reduz) d.card.animate([{ scale: 0.96 }, { scale: 1.025 }, { scale: 1 }], { duration: 320, easing: EASE });
      const colNova = d.card.closest(".cq-lista").dataset.col;
      const antes = proximoSlug(d.card);
      if (cancelar || (colNova === d.colOrigem && antes === d.antesOrigem)) { contar(); if (cancelar) Som.voltar(); else Som.soltar(); return; }
      confirmar(d.slug, d.colOrigem, colNova, antes, d.foto);
    };
    if (reduz) { terminar(); return; }
    g.classList.remove("no-ar");
    g.classList.add("pousando");
    g.style.rotate = "0deg";
    g.style.translate = `${alvo.left}px ${alvo.top}px`;
    g.addEventListener("transitionend", terminar, { once: true });
    setTimeout(() => { if (g.isConnected) terminar(); }, 400);
  }

  /* ---------------- Menu "Mover" ---------------- */
  let menu = null;
  function fecharMenu() { if (menu) { menu.remove(); menu = null; } }
  document.addEventListener("click", (e) => { if (menu && !menu.contains(e.target)) fecharMenu(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharMenu(); });
  let scrollAbertura = 0;
  window.addEventListener("scroll", () => { if (menu && Math.abs(scrollY - scrollAbertura) > 40) fecharMenu(); }, { passive: true });

  function abrirMenu(botao) {
    fecharMenu();
    const slug = botao.dataset.mover;
    const c = C.clientes.find((x) => x.slug === slug); if (!c) return;
    const atual = colunaDe(c);
    menu = document.createElement("div");
    menu.className = "menu-mover glass";
    menu.setAttribute("role", "menu");
    menu.innerHTML = `<span class="mm-tit">Mover para</span>` + COLS.map((col) =>
      `<button type="button" role="menuitem" data-para="${col.id}" ${col.id === atual ? "disabled" : ""}><span class="cq-dot" data-c="${col.id}"></span>${col.titulo}${col.id === atual ? " <em>(atual)</em>" : ""}</button>`).join("");
    document.body.appendChild(menu);
    const r = botao.getBoundingClientRect(), mw = menu.offsetWidth, mh = menu.offsetHeight;
    let left = Math.min(Math.max(8, r.right - mw), innerWidth - mw - 8);
    let top = r.bottom + 8; if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 8);
    menu.style.left = left + "px"; menu.style.top = top + "px";
    scrollAbertura = scrollY;
    const primeiro = menu.querySelector("button:not([disabled])"); primeiro && primeiro.focus({ preventScroll: true });
    menu.addEventListener("click", (e) => {
      const b = e.target.closest("[data-para]"); if (!b) return;
      fecharMenu();
      moverPorMenu(slug, atual, b.dataset.para);
    });
  }

  function moverPorMenu(slug, colAntes, colNova) {
    const card = el.querySelector(`.card[data-slug="${slug}"]`);
    const lista = el.querySelector(`.cq-lista[data-col="${colNova}"]`);
    const foto = fotografia();
    Som.pegar();
    flip(() => lista.insertBefore(card, lista.querySelector(".cq-vazio")));
    if (!reduz) card.animate([{ scale: 0.96 }, { scale: 1.03 }, { scale: 1 }], { duration: 340, easing: EASE });
    setTimeout(() => card.scrollIntoView({ block: "nearest", behavior: reduz ? "auto" : "smooth" }), 120);
    confirmar(slug, colAntes, colNova, null, foto);
  }

  /* ---------------- Confete ao aprovar ---------------- */
  function festejar(card) {
    if (reduz) return;
    const r = card.getBoundingClientRect();
    const cores = ["#E50915", "#ffffff", "#ff5a5f", "#3FB97A", "#FFD166"];
    for (let i = 0; i < 18; i++) {
      const p = document.createElement("i");
      p.className = "confete";
      p.style.background = cores[i % cores.length];
      p.style.left = r.left + r.width / 2 + "px";
      p.style.top = r.top + 24 + "px";
      document.body.appendChild(p);
      const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.4, dist = 60 + Math.random() * 70;
      p.animate([
        { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist + 40}px)) rotate(${Math.random() * 540}deg) scale(.6)`, opacity: 0 }
      ], { duration: 700 + Math.random() * 300, easing: "cubic-bezier(.15,.7,.3,1)" }).onfinish = () => p.remove();
    }
  }

  window.V4Quadro = { COLS, colunaDe, desenhar, Som, arrastando: () => !!(drag && drag.ativo) };
})();

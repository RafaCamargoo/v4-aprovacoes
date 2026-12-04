// POST /api/pagina/  { senha, nome, campanha, cor, tema, grupos: [{ titulo, arquivos: [sha] }] }
// Cria /clientes/<slug>/ com as artes e adiciona a página ao dados.js, num único commit.
const { autorizar, commit, slugify, paginaHTML, falha } = require("./_lib");

module.exports = async (req, res) => {
  const b = autorizar(req, res);
  if (!b) return;
  try {
    const nome = String(b.nome || "").trim().slice(0, 60);
    const campanha = String(b.campanha || "").trim().slice(0, 80);
    const cor = /^#[0-9a-fA-F]{6}$/.test(b.cor || "") ? b.cor : "#E50915";
    const grupos = (Array.isArray(b.grupos) ? b.grupos : [])
      .map((g) => ({
        titulo: String(g.titulo || "Artes").trim().slice(0, 40) || "Artes",
        arquivos: (Array.isArray(g.arquivos) ? g.arquivos : []).filter((s) => /^[0-9a-f]{40}$/.test(s))
      }))
      .filter((g) => g.arquivos.length)
      .slice(0, 6);
    if (!nome) return res.status(400).json({ erro: "Informe o nome do cliente." });
    if (!grupos.length) return res.status(400).json({ erro: "Adicione pelo menos uma arte." });

    let slug = "";
    const sha = await commit(`Nova página de aprovação: ${nome}${campanha ? " · " + campanha : ""}`, async (dados) => {
      const base = slugify(nome + (campanha ? "-" + campanha : "")) || "pagina";
      const usados = new Set(dados.clientes.map((c) => c.slug));
      slug = base;
      for (let i = 2; usados.has(slug); i++) slug = base + "-" + i;

      const entradas = [{ path: `clientes/${slug}/index.html`, mode: "100644", type: "blob", content: paginaHTML(slug) }];
      const gruposDados = grupos.map((g) => {
        const prefixo = slugify(g.titulo) || "arte";
        const arquivos = g.arquivos.map((s, i) => {
          const nomeArq = `${prefixo}-${String(i + 1).padStart(2, "0")}.jpg`;
          entradas.push({ path: `clientes/${slug}/kvs/${nomeArq}`, mode: "100644", type: "blob", sha: s });
          return nomeArq;
        });
        return { titulo: g.titulo, arquivos };
      });
      // evita nomes repetidos quando duas colunas têm o mesmo título
      const vistos = new Set();
      entradas.forEach((e) => { if (vistos.has(e.path)) throw new Error("Duas colunas com o mesmo título. Use títulos diferentes."); vistos.add(e.path); });

      const pagina = { slug, nome, cor, status: "aguardando" };
      if (campanha) pagina.campanha = campanha;
      if (b.tema === "v4") pagina.tema = "v4";
      pagina.grupos = gruposDados;
      pagina.criadaEm = new Date().toISOString();
      dados.clientes.push(pagina);
      return entradas;
    });
    res.status(200).json({ slug, url: `/clientes/${slug}/`, commit: sha });
  } catch (e) { falha(res, e); }
};

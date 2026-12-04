// POST /api/excluir/  { senha, slug }
// Remove a página do dados.js e apaga a pasta /clientes/<slug>/, num único commit.
const { autorizar, commit, falha } = require("./_lib");

module.exports = async (req, res) => {
  const b = autorizar(req, res);
  if (!b) return;
  const slug = String(b.slug || "");
  if (!/^[a-z0-9-]+$/.test(slug)) return res.status(400).json({ erro: "Página inválida." });
  try {
    let achou = false;
    await commit(`Página de aprovação excluída: ${slug}`, async (dados, arvore) => {
      const antes = dados.clientes.length;
      dados.clientes = dados.clientes.filter((c) => c.slug !== slug);
      achou = dados.clientes.length !== antes;
      if (!achou) { const e = new Error("Página não encontrada."); e.status = 404; throw e; }
      return (await arvore())
        .filter((t) => t.type === "blob" && t.path.startsWith(`clientes/${slug}/`))
        .map((t) => ({ path: t.path, mode: "100644", type: "blob", sha: null }));
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    if (e.status === 404) return res.status(404).json({ erro: e.message });
    falha(res, e);
  }
};

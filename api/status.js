// POST /api/status/  { senha, slug, status, antes }
// Move a página para outra coluna do painel ("enviar" | "aprovacao" | "aprovado").
// "antes" (opcional) é o slug do card que fica logo abaixo dela; sem ele, vai para o fim da coluna.
// O commit leva "[status]" na mensagem para a Vercel não refazer o site à toa (ver vercel.json).
const { autorizar, commit, falha } = require("./_lib");
const COLUNAS = ["enviar", "aprovacao", "aprovado"];
const NOMES = { enviar: "Enviar para aprovação", aprovacao: "Em aprovação", aprovado: "Aprovado" };

module.exports = async (req, res) => {
  const b = autorizar(req, res);
  if (!b) return;
  const slug = String(b.slug || ""), status = String(b.status || ""), antes = b.antes ? String(b.antes) : "";
  if (!/^[a-z0-9-]+$/.test(slug) || !COLUNAS.includes(status)) return res.status(400).json({ erro: "Dados inválidos." });
  try {
    await commit(`[status] ${slug} → ${NOMES[status]}`, async (dados) => {
      const lista = dados.clientes;
      const i = lista.findIndex((c) => c.slug === slug);
      if (i < 0) { const e = new Error("Página não encontrada."); e.status = 404; throw e; }
      const [pag] = lista.splice(i, 1);
      pag.status = status;
      const j = antes ? lista.findIndex((c) => c.slug === antes) : -1;
      if (j >= 0) lista.splice(j, 0, pag); else lista.push(pag);
      return [];
    });
    res.status(200).json({ ok: true });
  } catch (e) {
    if (e.status === 404) return res.status(404).json({ erro: e.message });
    falha(res, e);
  }
};

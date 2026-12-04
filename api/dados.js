// GET /api/dados/  →  { clientes }
// Lê o dados.js direto do GitHub, para o painel mostrar a posição mais recente dos cards
// mesmo quando a Vercel não refez o site (commits de "[status]").
const { lerDadosDoCommit, BRANCH, falha } = require("./_lib");

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.GITHUB_TOKEN) return res.status(500).json({ erro: "GITHUB_TOKEN não configurado." });
  try {
    const { clientes } = await lerDadosDoCommit(BRANCH);
    res.status(200).json({ clientes });
  } catch (e) { falha(res, e); }
};

// POST /api/arquivo/  { senha, base64 }  →  { sha }
// Envia uma arte ao GitHub como "blob"; a página usa os shas depois, num único commit.
const { gh, autorizar, falha } = require("./_lib");

module.exports = async (req, res) => {
  const b = autorizar(req, res);
  if (!b) return;
  try {
    const base64 = String(b.base64 || "").replace(/^data:[^,]+,/, "");
    if (!base64 || base64.length > 6_000_000) return res.status(400).json({ erro: "Arquivo vazio ou grande demais." });
    const blob = await gh(`/git/blobs`, { method: "POST", body: JSON.stringify({ content: base64, encoding: "base64" }) });
    res.status(200).json({ sha: blob.sha });
  } catch (e) { falha(res, e); }
};

/* Funções compartilhadas pelas rotas /api (arquivos com "_" não viram rota na Vercel).
   Variáveis de ambiente na Vercel:
     GITHUB_TOKEN   token do GitHub com permissão de escrita (Contents) neste repositório
     PAINEL_SENHA   senha pedida no painel para criar/excluir páginas
     GITHUB_REPO    opcional, padrão "RafaCamargoo/v4-aprovacoes"
     GITHUB_BRANCH  opcional, padrão "main"
*/
const REPO = process.env.GITHUB_REPO || "RafaCamargoo/v4-aprovacoes";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const API = process.env.GITHUB_API || "https://api.github.com";

async function gh(path, opts = {}) {
  const r = await fetch(`${API}/repos/${REPO}${path}`, {
    ...opts,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      "User-Agent": "v4-aprovacoes"
    }
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(`GitHub ${r.status}: ${data.message || "erro"}`);
    e.status = r.status;
    throw e;
  }
  return data;
}

function corpo(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch (e) { return {}; }
}

// Confere método, configuração e senha. Devolve o corpo da requisição ou null (já respondeu).
function autorizar(req, res) {
  if (req.method !== "POST") { res.status(405).json({ erro: "Use POST." }); return null; }
  if (!process.env.GITHUB_TOKEN || !process.env.PAINEL_SENHA) {
    res.status(500).json({ erro: "Configure GITHUB_TOKEN e PAINEL_SENHA nas variáveis de ambiente da Vercel." });
    return null;
  }
  const b = corpo(req);
  if (!b.senha || String(b.senha) !== process.env.PAINEL_SENHA) {
    res.status(401).json({ erro: "Senha incorreta." });
    return null;
  }
  return b;
}

const CABECALHO = `/* =========================================================
   DADOS DO PROJETO
   ---------------------------------------------------------
   Este arquivo é atualizado pelo painel (Nova página / Excluir),
   mas também pode ser editado à mão.
   • Para cada página:
     - slug: nome da pasta em /clientes/
     - nome: nome do cliente
     - cor: cor de destaque da página do cliente
     - status: coluna no painel: "enviar" | "aprovacao" | "aprovado"
     - campanha (opcional): nome da aprovação, aparece no topo da página
     - texto (opcional): frase de apoio abaixo do nome do cliente
     - tema (opcional): "v4" usa o visual da V4 (vermelho, 3D e vidro)
     - grupos: colunas lado a lado, cada uma com um título e a lista de
       arquivos dentro de /clientes/<slug>/kvs/
       (as páginas de Natal usam o atalho natal / anoNovo)
   ========================================================= */

`;

function lerDadosTexto(code) {
  const w = {};
  new Function("window", code)(w); // arquivo do próprio repositório
  return { config: w.CONFIG || {}, clientes: Array.isArray(w.CLIENTES) ? w.CLIENTES : [] };
}

function gerarDados({ config, clientes }) {
  return CABECALHO +
    "window.CONFIG = " + JSON.stringify(config, null, 2) + ";\n\n" +
    "window.CLIENTES = " + JSON.stringify(clientes, null, 2) + ";\n";
}

/* Faz um único commit. montar(dados, arvore) altera "dados" e devolve
   entradas extras da árvore (arquivos novos ou apagados). */
async function commit(mensagem, montar) {
  // tenta de novo se outro commit entrou no meio (ex.: dois cards movidos em sequência)
  for (let tentativa = 1; ; tentativa++) {
    try { return await commitUmaVez(mensagem, montar); }
    catch (e) {
      if ((e.status === 409 || e.status === 422) && tentativa < 4) { await new Promise((r) => setTimeout(r, 300 * tentativa)); continue; }
      throw e;
    }
  }
}

async function commitUmaVez(mensagem, montar) {
  const ref = await gh(`/git/ref/heads/${BRANCH}`);
  const head = ref.object.sha;
  const c = await gh(`/git/commits/${head}`);
  const dados = await lerDadosDoCommit(head);
  const arvore = async () => (await gh(`/git/trees/${c.tree.sha}?recursive=1`)).tree || [];
  const entradas = await montar(dados, arvore);
  entradas.push({ path: "dados.js", mode: "100644", type: "blob", content: gerarDados(dados) });
  const tree = await gh(`/git/trees`, { method: "POST", body: JSON.stringify({ base_tree: c.tree.sha, tree: entradas }) });
  const novo = await gh(`/git/commits`, { method: "POST", body: JSON.stringify({ message: mensagem, tree: tree.sha, parents: [head] }) });
  await gh(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: JSON.stringify({ sha: novo.sha }) });
  return novo.sha;
}

async function lerDadosDoCommit(ref) {
  const arq = await gh(`/contents/dados.js?ref=${encodeURIComponent(ref)}`);
  return lerDadosTexto(Buffer.from(arq.content, "base64").toString("utf8"));
}

const slugify = (t) => String(t || "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);

const paginaHTML = (slug) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Aprovação de artes</title>
<link rel="icon" type="image/png" sizes="32x32" href="../../assets/favicon-32.png">
<link rel="apple-touch-icon" href="../../assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../assets/style.css">
</head>
<body data-cliente="${slug}">
<div id="app"></div>
<script src="../../dados.js"></script>
<script src="../../assets/app.js"></script>
</body>
</html>
`;

function falha(res, e) {
  console.error(e);
  const msg = e.status === 401 || e.status === 403
    ? "O GitHub recusou o token. Confira se o GITHUB_TOKEN tem permissão de escrita neste repositório."
    : e.status === 409 || e.status === 422
      ? "O repositório mudou durante a operação. Tente de novo."
      : (e.message || "Erro inesperado.");
  res.status(500).json({ erro: msg });
}

module.exports = { gh, autorizar, commit, lerDadosDoCommit, BRANCH, slugify, paginaHTML, falha, lerDadosTexto, gerarDados };

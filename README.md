# V4 · Aprovações de design

Painel (`index.html`, só para uso interno) com links para as páginas de aprovação de cada cliente. Para o cliente, envie só o link da página dele: `/clientes/<slug>/`.

## Nova página de aprovação
1. Crie a pasta `clientes/<slug>/` copiando o `index.html` de outra página e troque o `data-cliente` pelo novo slug.
2. Coloque as artes em `clientes/<slug>/kvs/`.
3. Adicione a página em `dados.js`:

```js
{
  slug: "new-safes-ferias-coletivas",
  nome: "New Safes",
  cor: "#1F4E9C",
  status: "aguardando",          // aguardando | aprovado | ajustes
  campanha: "Pedidos até 08/12", // aparece no topo da página
  grupos: [                      // colunas lado a lado
    { titulo: "Feed", arquivos: ["feed-01.jpg"] },
    { titulo: "Stories", arquivos: ["stories-01.jpg"] }
  ]
}
```

As páginas de Natal usam o atalho `natal: [...]` / `anoNovo: [...]` no lugar de `grupos`.

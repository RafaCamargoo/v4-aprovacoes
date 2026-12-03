# Aprovação de KVs · Natal & Ano Novo

Painel (`index.html`) com links para a página de aprovação de cada cliente.

## Como usar
1. **Subir os KVs:** coloque as imagens em `clientes/<cliente>/kvs/` com os nomes listados em `dados.js` (ex.: `natal-01.jpg`, `ano-novo-01.jpg`). Enquanto o arquivo não existir, a página mostra um espaço reservado.
2. **Mais ou menos KVs:** edite as listas `natal` e `anoNovo` do cliente em `dados.js`.
3. **Status no painel:** troque `status` para `aguardando`, `aprovado` ou `ajustes`.
4. **WhatsApp:** preencha `whatsapp` em `dados.js` (ex.: `"5511999999999"`) para as aprovações chegarem direto num número.

## Novo cliente
Duplique uma pasta em `clientes/`, troque o `data-cliente` no `index.html` dela pelo novo slug e adicione o cliente em `dados.js`.

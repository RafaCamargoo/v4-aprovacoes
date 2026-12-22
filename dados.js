/* =========================================================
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

window.CONFIG = {
  "campanha": "Natal & Ano Novo 2026"
};

window.CLIENTES = [
  {
    "slug": "vloca-reels",
    "nome": "VLoca",
    "cor": "#FF5A0D",
    "status": "aprovacao",
    "campanha": "Reels · Motoboy & Envios iFood · Black prorrogada",
    "tema": "v4",
    "texto": "Confira o Reels preparado para vocês. Use o botão de som para ouvir, ou abra em tela cheia.",
    "grupos": [
      {
        "titulo": "Reels",
        "arquivos": [
          "reels-motoboy-ifood-black-v4.mp4"
        ]
      }
    ]
  },
  {
    "slug": "atlantica",
    "nome": "Atlântica",
    "cor": "#F26B0F",
    "status": "aprovacao",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-01.jpg"
    ],
    "anoNovo": [
      "ano-novo-01.jpg"
    ]
  },
  {
    "slug": "atlantica-reels",
    "nome": "Atlântica",
    "cor": "#F26B0F",
    "status": "aprovacao",
    "campanha": "Reels · 643 HATL",
    "tema": "v4",
    "texto": "Confira os Reels preparados para vocês. Use o botão de som para ouvir, ou abra em tela cheia.",
    "grupos": [
      {
        "titulo": "Reels 01",
        "arquivos": [
          "reels-643-hatl-01-v5.mp4"
        ]
      },
      {
        "titulo": "Reels 02",
        "arquivos": [
          "reels-643-hatl-02-v2.mp4"
        ]
      },
      {
        "titulo": "Reels 03",
        "arquivos": [
          "reels-643-hatl-03-v3.mp4"
        ]
      }
    ]
  },
  {
    "slug": "new-safes",
    "nome": "New Safes",
    "cor": "#1F4E9C",
    "status": "aprovacao",
    "natal": [
      "natal-motion-v3.mp4"
    ],
    "anoNovo": [
      "ano-novo-motion-v3.mp4"
    ]
  },
  {
    "slug": "tawa",
    "nome": "Tawá Veículos Especiais",
    "cor": "#E8B23A",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "vitoria-trofeus",
    "nome": "Vitória Store",
    "cor": "#C8202A",
    "status": "aprovado",
    "natal": [
      "natal-v2.jpg"
    ],
    "anoNovo": [
      "ano-novo-v2.jpg"
    ],
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4"
  },
  {
    "slug": "ald-arcotherm",
    "nome": "ALD Arcotherm",
    "cor": "#D7141A",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed-v2.jpg",
      "natal-stories-v2.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed-v2.jpg",
      "ano-novo-stories-v2.jpg"
    ]
  },
  {
    "slug": "fares-aquino-capas",
    "nome": "Fares Aquino Advocacia",
    "cor": "#C9A227",
    "status": "aprovado",
    "campanha": "Capas de Stories · Direito previdenciário",
    "tema": "v4",
    "grupos": [
      {
        "titulo": "Capas de Stories",
        "arquivos": [
          "aposentadoria-invalidez-v4.jpg",
          "auxilio-acidente-v4.jpg",
          "bpc-idoso-sem-renda-v4.jpg",
          "pensao-por-morte-v4.jpg",
          "salario-maternidade-v5.jpg",
          "acidente-de-trabalho-v4.jpg"
        ],
        "legendas": [
          "Aposentadoria por invalidez",
          "Auxílio-acidente",
          "BPC para idoso sem renda",
          "Pensão por morte",
          "Salário-maternidade",
          "Acidente de trabalho"
        ]
      }
    ]
  },
  {
    "slug": "solucao-locacao",
    "nome": "Solução Locação",
    "cor": "#0E8C96",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "grupos": [
      {
        "titulo": "Natal",
        "arquivos": [
          "natal-01.jpg",
          "natal-02.jpg"
        ],
        "legendas": [
          "Opção 1",
          "Opção 2"
        ]
      },
      {
        "titulo": "Ano Novo",
        "arquivos": [
          "ano-novo-01.jpg"
        ]
      }
    ]
  },
  {
    "slug": "pernambuco-quimica",
    "nome": "Pernambuco Química",
    "cor": "#A51C22",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "ice-polar",
    "nome": "Sorvetes Ice Polar",
    "cor": "#3CC8B4",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "jundia",
    "nome": "Sorvetes Jundiá",
    "cor": "#F5C400",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "techmax",
    "nome": "Techmax",
    "cor": "#F47B20",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "florestec",
    "nome": "Florestec",
    "cor": "#2DB83D",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "aerotd",
    "nome": "AeroTD",
    "cor": "#1B3F8F",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "fares-aquino",
    "nome": "Fares Aquino Advocacia",
    "cor": "#C9A227",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-01.jpg"
    ],
    "anoNovo": [
      "ano-novo-01.jpg"
    ]
  },
  {
    "slug": "pg-quimica",
    "nome": "PG Química",
    "cor": "#1FA35B",
    "status": "aprovado",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-feed-v2.jpg",
      "natal-stories.jpg"
    ],
    "anoNovo": [
      "ano-novo-feed-v3.jpg",
      "ano-novo-stories.jpg"
    ]
  },
  {
    "slug": "global-cotton",
    "nome": "Global Cotton",
    "cor": "#2A8FD8",
    "status": "aprovado",
    "natal": [
      "natal-01.jpg"
    ],
    "anoNovo": [
      "ano-novo-01.jpg"
    ]
  },
  {
    "slug": "vloca",
    "nome": "Vloca",
    "cor": "#E4572E",
    "status": "aprovado",
    "natal": [
      "natal-01.jpg"
    ],
    "anoNovo": [
      "ano-novo-01.jpg"
    ]
  },
  {
    "slug": "natuclean",
    "nome": "Natuclean",
    "cor": "#4CAF32",
    "status": "aprovacao",
    "campanha": "Natal & Ano Novo 2026",
    "tema": "v4",
    "natal": [
      "natal-01.jpg"
    ],
    "anoNovo": [
      "ano-novo-01.jpg"
    ]
  }
];

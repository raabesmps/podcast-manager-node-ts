# 🎙️ Podcast Manager: Web API em Node.js + TypeScript sem frameworks

[![ci](https://github.com/raabesmps/podcast-manager-node-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/raabesmps/podcast-manager-node-ts/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![frameworks](https://img.shields.io/badge/frameworks-nenhum-blue)

Desafio de projeto da **DIO**: uma **API REST** que centraliza episódios de **podcasts em vídeo** separados por categoria, no estilo de um app de streaming. Feita **só com o módulo `http` nativo do Node**, sem Express, Fastify ou similares.

Projeto de referência da aula: [felipeAguiarCode/node-ts-webapi-without-frameworks-podcast-menager](https://github.com/felipeAguiarCode/node-ts-webapi-without-frameworks-podcast-menager).

![Tela inicial do front-end](docs/tela-inicial.png)

## 🚀 Como rodar

Requisito: **Node.js 22.9 ou superior**.

```bash
git clone https://github.com/raabesmps/podcast-manager-node-ts.git
cd podcast-manager-node-ts
npm install
npm run start:dev        # http://localhost:3333
```

| Script | O que faz |
|---|---|
| `npm run start:dev` | roda o TypeScript direto com `tsx` |
| `npm run start:watch` | o mesmo, reiniciando a cada alteração |
| `npm run typecheck` | confere os tipos com `tsc` |
| `npm test` | roda os testes |
| `npm run start:dist` | gera o build com `tsup` e roda o JavaScript final |

A porta vem do `.env` (`PORT`, padrão `3333`). Copie o `.env.example` se quiser mudar. Sem `.env`, o servidor sobe na 3333.

## 📡 Endpoints

| Método | Rota | O que devolve |
|---|---|---|
| `GET` | `/api/list` | todos os episódios, mais recentes primeiro |
| `GET` | `/api/podcasts?p={nome}` | episódios filtrados pelo nome do podcast |
| `GET` | `/api/podcasts?category={categoria}` | episódios de uma categoria |
| `GET` | `/api/categories` | **sessões por categoria** (as "fileiras" do streaming) |
| `GET` | `/api/health` | status do servidor |

- A busca **ignora maiúsculas e acentos** e aceita **nome parcial**: `?p=codigo` encontra "Código & Café".
- `?p=` e `?category=` podem ser combinados.
- `?podcastName=` também funciona, como estava no README da aula.

**Exemplo:** `GET /api/categories`

```json
[
  {
    "category": "carreira",
    "total": 2,
    "episodes": [
      {
        "id": "ma-302",
        "podcastName": "Mente Aberta",
        "episode": "Como lidar com críticas sem desmoronar",
        "description": "Separar o que é feedback útil do que é só barulho.",
        "durationMinutes": 55,
        "publishedAt": "2026-10-23",
        "categories": ["mentalidade", "carreira"],
        "cover": null,
        "link": null
      }
    ]
  }
]
```

### Respostas de erro

| Situação | Status | Corpo |
|---|---|---|
| `/api/podcasts` sem `?p=` nem `?category=` | `400` | `{ "error": "Informe o nome do podcast (?p=nome) ou a categoria (?category=nome)." }` |
| rota que não existe | `404` | `{ "error": "Rota /api/x não encontrada." }` |
| método não aceito (ex.: `POST`) | `405` + cabeçalho `Allow` | `{ "error": "Método não permitido." }` |
| erro inesperado | `500` | `{ "error": "Erro interno no servidor." }` |

A API responde com **CORS** liberado (`Access-Control-Allow-Origin: *`) e trata o preflight `OPTIONS`, então pode ser consumida por um front-end em outro domínio.

## ✅ O que o projeto pede

- [x] API REST em Node.js + TypeScript **sem frameworks**
- [x] Listar os episódios de podcasts em **sessões de categorias**
- [x] Filtrar episódios pelo **nome do podcast**
- [x] Arquitetura em camadas: rotas → controller → service → repository
- [x] Build com `tsup` e desenvolvimento com `tsx`
- [x] Porta configurável por variável de ambiente

## 🔧 Melhorias e correções em relação ao código da aula

| No código da aula | Aqui |
|---|---|
| 🐛 Imports com maiúsculas erradas (`Podcast-Transfer-Model` para o arquivo `podcast-transfer-model.ts`): funciona no Windows e **quebra no Linux** | Nomes consistentes, e `forceConsistentCasingInFileNames` no `tsconfig` pega esse erro |
| 🐛 Rota desconhecida **nunca recebia resposta**: a requisição ficava pendurada até o timeout | `404` em JSON; método errado vira `405` com cabeçalho `Allow` |
| 🐛 Status `204 No Content` enviado **com corpo** (`[]`), o que o protocolo HTTP não permite | Buscas sem resultado devolvem `200` com `[]`. Quando há 204 (no `OPTIONS`), vai sem corpo |
| 🐛 Script `start:dist` quebrado (`npm run dist && --env-file=.env node/server.js`) | `npm run dist && node --env-file-if-exists=.env dist/server.js` |
| 🐛 Sem `.env`, `PORT` ficava `undefined` e o servidor subia numa porta aleatória | Porta padrão 3333 e validação do valor |
| A feature "listar em **sessões de categorias**" não existia: `/api/list` devolvia tudo misturado | `GET /api/categories` agrupa por categoria |
| Filtro por `split("?p=")`: quebrava com outros parâmetros e não decodificava acentos | `URLSearchParams`, busca sem acento, sem diferenciar maiúsculas e por nome parcial |
| README com rotas diferentes do código (`/list` × `/api/list`) | README e testes usam as mesmas rotas |
| `readFileSync` dentro de função `async` (trava o servidor durante a leitura) | `fs/promises` |
| Nenhum tratamento de erro: uma exceção derrubava a requisição | Erros viram `500` em JSON e o servidor continua de pé |
| Repositório chamado direto pelos services | Interface `PodcastRepository` injetada: dá para trocar o JSON por um banco ou por dados de teste |
| `.env` commitado | `.env.example` no git e `.env` no `.gitignore` |
| `enum` do TypeScript | Objetos `as const`, que geram JavaScript simples e funcionam até no type stripping nativo do Node |

## ✨ A novidade: front-end estilo streaming

O próprio servidor também entrega um **front-end em HTML, CSS e JavaScript puros** (também sem framework) que consome a API, com o layout clássico dos apps de streaming:

- **destaque em tela cheia** com o episódio mais recente, botões "Ver episódio" e "Todos de {podcast}";
- **cabeçalho transparente** que fica sólido ao rolar, com atalhos para cada categoria e **busca que se expande** ao clicar na lupa;
- **fileiras horizontais** ("Lançamentos" e uma por categoria, vindas de `/api/categories`), com setas para avançar e voltar;
- **miniaturas 16:9 que crescem ao passar o mouse** e mostram podcast, duração e categorias, além do selo "Novo episódio" para os últimos 14 dias;
- **janela de detalhes** com descrição, data, categorias, o botão "Assistir no YouTube" (quando o episódio tem vídeo) e a **lista de episódios do mesmo podcast**;
- arte gerada: cada podcast tem sua cor, e cada episódio ganha uma **onda sonora única** criada a partir do id;
- responsivo, navegável por teclado e respeita "reduzir movimento".

O layout segue as convenções de streaming, mas sem usar marca, logo ou cores de nenhuma plataforma real.

![Detalhes de um episódio](docs/detalhes.png)

Os arquivos estáticos são servidos com **proteção contra path traversal**: `/../../.env` devolve 404 e nunca lê nada fora da pasta `public/`.

### Sobre os dados

Os episódios em `data/podcasts.json` são **fictícios**. O projeto da aula usava pessoas reais e IDs de vídeo inventados (`"00000"`), que geravam links quebrados. Para ligar a um vídeo de verdade, basta adicionar `"videoId"` a um episódio: a API monta `cover` e `link` do YouTube sozinha, e o front mostra a thumbnail e o botão de assistir.

## 🧱 Arquitetura

```
src/
├── server.ts                  # sobe o http.createServer, lê PORT, encerra com calma
├── app.ts                     # recebe cada requisição: CORS, 404/405/500, rotas e estáticos
├── routes/
│   └── routes.ts              # tabela de rotas (método + caminho + controller)
├── controllers/
│   └── podcasts-controller.ts # HTTP ↔ service
├── services/                  # regras de negócio
│   ├── list-episodes-service.ts
│   ├── filter-episodes-service.ts
│   ├── list-categories-service.ts
│   └── episode-mapper.ts      # monta capa e link a partir do videoId
├── repositories/
│   └── podcasts-repository.ts # de onde vêm os dados (JSON hoje, banco amanhã)
├── models/                    # tipos: episódio, resposta, sessão de categoria
└── utils/                     # status code, content-type, envio de JSON, texto
public/                        # front-end (HTML, CSS e JS puros)
data/podcasts.json             # episódios de exemplo
test/                          # testes com node:test
```

Uma requisição percorre as camadas assim:

```
http.createServer → app.ts → routes.ts → controller → service → repository → podcasts.json
```

Cada camada só conhece a de baixo. O service não sabe que existe HTTP, e o controller não sabe de onde vêm os dados.

## 🧪 Testes

```bash
npm test
```

São 28 testes com o test runner nativo do Node (`node:test`):
- **services:** ordenação, filtros por nome (com e sem acento, parcial), por categoria e combinados, sessões por categoria, capa e link a partir do `videoId`.
- **API de ponta a ponta:** sobe um servidor real numa porta aleatória e testa cada rota, 400, 404, 405 com `Allow`, `OPTIONS`, `HEAD`, CORS, arquivos estáticos, path traversal e erro 500 sem derrubar o servidor.

O GitHub Actions roda typecheck, testes, build e um teste de fumaça do servidor de produção em Node 22 e 24 a cada push.

## 📄 Licença

[MIT](LICENSE)

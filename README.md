# Roterizado - Visualizador de Rotas KML

Aplicacao web em Next.js para listar e visualizar rotas KML com filtros encadeados por cidade, grupo e rota.

## Stack

- Next.js (Pages Router)
- React
- Leaflet + React Leaflet
- @tmcw/togeojson + @xmldom/xmldom para conversao KML -> GeoJSON no build

## Estrutura esperada

A aplicacao prioriza leitura dos arquivos em `public/kml/` durante o build.

Tambem existe fallback para `kml/` (raiz do projeto), util para desenvolvimento local.

```text
Roterizado/
  public/
    kml/
      KML_CIDADE_G<GRUPO>_R<ROTA>_<MEIO>_<ID>.kml
  src/
    pages/
    components/
    lib/
```

## Padrao de nome dos arquivos KML

`KML_CIDADE_G<GRUPO>_R<ROTA>_<MEIO>_<ID>.kml`

Exemplos:

- `KML_ALECRIM_G1_R501_PE_325.kml`
- `KML_MANOEL_VIANA_G14_R500_CARRO_313.kml`

## Como rodar localmente

1. Instale as dependencias:

```bash
npm install
```

2. Inicie o ambiente de desenvolvimento:

```bash
npm run dev
```

3. Acesse:

- http://localhost:3000

## Build de producao local

```bash
npm run build
npm start
```

## Deploy na Vercel

### Opcao 1: Via CLI

1. Instale a CLI (caso necessario):

```bash
npm i -g vercel
```

2. Faça login:

```bash
vercel login
```

3. Deploy:

```bash
vercel
```

4. Para promover para producao:

```bash
vercel --prod
```

### Opcao 2: Via GitHub + Dashboard Vercel

1. Suba o projeto para um repositorio GitHub.
2. Importe o repositorio na Vercel.
3. Framework detectado automaticamente: Next.js.
4. Comando de build: `npm run build`.
5. Output: padrao Next.js.

## Observacoes de performance

- Leitura e parse de KML acontecem apenas em build (`getStaticProps`).
- A pagina inicial renderiza somente metadados (sem GeoJSON) para reduzir payload.
- Filtros encadeados usam `useMemo` para evitar recalculos desnecessarios.
- Paginas de rota sao geradas estaticamente por slug (`getStaticPaths` + `getStaticProps`).

## Scripts disponiveis

- `npm run dev`: desenvolvimento
- `npm run build`: build de producao
- `npm start`: servidor de producao local
- `npm run lint`: lint do Next.js

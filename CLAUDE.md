# Agenda Local

Produto vendido a pequenos comércios de Joinville: agenda online, lembrete no WhatsApp, pedido de avaliação no Google. Contexto de negócio, MVP e o que fica fora: [docs/produto.md](docs/produto.md).

## Stack
- Vite + React 19 + TypeScript, React Router (`react-router`).
- Supabase para dados (esquema em `supabase/schema.sql`, ainda não aplicado).
- Testes: Vitest (`npm test`). Checagem de tipos e build: `npm run build`. Lint: `npm run lint` (oxlint).

## Convenções
- Código, textos e nomes em português (`gerarHorarios`, `clientes`, `agendamentos`).
- Um cliente = um JSON em `src/clientes/<slug>.json`. Não crie código por cliente.
- Repositório público: só `exemplo.json` é versionado. JSON de lead real fica fora do git (já no `.gitignore`).
- Lógica pura em `src/lib/` com teste ao lado (`*.test.ts`).
- Textos de interface em pt-BR, mobile primeiro: o cliente final agenda pelo celular.

## Regras que não mudam
- WhatsApp só pela API oficial (Cloud API, template aprovado) e só para quem marcou `aceita_whatsapp`. Nada de automação não oficial.
- Pedido de avaliação vai para todos os atendidos, sem filtro por satisfação e sem brinde (regra do Google).
- RLS ligado em toda tabela. O público só insere agendamento; só o dono lê os do próprio negócio.
- Segredos só em `.env.local` (ignorado pelo git). Chave `service_role` nunca no front-end.

## Antes de dizer que terminou
`npm test` e `npm run build` passando.

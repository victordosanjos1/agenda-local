# Agenda Local

Agenda online, lembrete no WhatsApp e pedido de avaliação no Google para pequenos comércios (barbearias, salões, clínicas de estética e odontologia).

Cada cliente é um arquivo JSON em `src/clientes/`. A página dele fica em `/<slug>`.

## Rodar

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes (Vitest)
npm run build    # checa tipos e gera dist/
```

## Criar a demonstração de um lead

1. Copie `src/clientes/exemplo.json` para `src/clientes/<slug>.json`. Esse arquivo fica só na sua máquina: o `.gitignore` impede que dados de leads reais vão para o repositório público.
2. Troque nome, endereço, WhatsApp (só dígitos, com 55 e DDD), nota, serviços, expediente e cor.
3. Rode `npm run dev` e abra `http://localhost:5173/<slug>`.

## Estado atual

- **Pronto:** página de agendamento por cliente (serviço, dia, horário), com confirmação pelo WhatsApp do negócio.
- **Ainda não feito:** horários ocupados reais, lembrete automático e pedido de avaliação automático. Veja o plano em [docs/produto.md](docs/produto.md) e o banco em [supabase/schema.sql](supabase/schema.sql).

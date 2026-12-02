# Supabase: agenda real

Passo a passo para ligar a gravação de agendamentos. Sem isto o site continua funcionando como antes
(o pedido segue só pelo WhatsApp). Até aqui o código está pronto e testado; falta criar o projeto.

## 1. Criar o projeto
1. Em supabase.com, crie um projeto (região São Paulo, `sa-east-1`). Guarde a senha do banco.
2. **Antes do primeiro cliente pago**: o plano grátis pausa o projeto após 1 semana sem uso. Para produção use o plano pago.

## 2. Aplicar o esquema
SQL Editor → New query → cole todo o `supabase/schema.sql` → Run. Só roda uma vez por projeto (não é idempotente).
A suíte `supabase/schema.test.ts` (parte do `npm test`) roda o mesmo arquivo num Postgres de teste e confere as regras.

## 3. Chaves (Settings → API)
No `.env.local` (nunca commitar):

```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<chave anon / publishable>
SUPABASE_URL=https://<projeto>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<chave service_role / secret>
```

- `VITE_*` vão para o navegador: só a chave **anon**. Também precisam estar nas variáveis do projeto na Vercel.
- `SUPABASE_SERVICE_ROLE_KEY` só no `.env.local` e só para o script abaixo. **Nunca** na Vercel do site, nunca com prefixo `VITE_`.

## 4. Cadastrar o negócio e ligar a agenda
1. No JSON do cliente (`src/clientes/<slug>.json`), coloque `"agendaOnline": true`.
2. `node --env-file=.env.local scripts/sincronizar-cliente.mjs <slug>`
3. Faça o deploy. A página `/<slug>` passa a esconder horários ocupados e gravar o agendamento antes de abrir o WhatsApp.

Mantenha `agendaOnline` desligado em `exemplo` (a demo automática da página de venda marcaria horários de verdade)
e nas demos de leads.

## Como funciona
- O público **não lê nem insere** em `agendamentos`. Só chama duas funções:
  - `ocupacao_do_dia(slug, dia)`: devolve intervalos ocupados, sem nome nem telefone.
  - `agendar(...)`: valida no servidor (expediente, dia da semana, passado, serviço, nome, telefone, no máximo 3 horários
    futuros por telefone) e grava. Sobreposição é barrada pelo próprio banco (`sem_sobreposicao`).
- Horários são interpretados na hora de Brasília (-03:00).
- O dono (usuário em `auth.users`, ligado por `clientes.dono_id`) lê e altera só os agendamentos do próprio negócio.
  O painel do dono é a próxima etapa.

## Limites conhecidos
- Sem captcha: a trava contra spam é por telefone, e alguém pode usar telefones diferentes. Se aparecer abuso, ligar o
  captcha do Supabase Auth ou mover o `agendar` para uma função com limite por IP.
- O `aceita_whatsapp` guarda o consentimento, mas o lembrete ainda não existe.

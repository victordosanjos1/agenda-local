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
1. No JSON do cliente (`src/clientes/<slug>.json`), coloque `"agendaOnline": true`. Se houver mais de uma pessoa
   atendendo, liste a equipe (sem a lista, vira uma pessoa só, com o nome do negócio):
   ```json
   "profissionais": [
     { "nome": "Fernanda" },
     { "nome": "Camila", "servicos": ["Limpeza de pele"], "expediente": { "abre": "10:00", "fecha": "17:00" }, "diasSemana": [2, 4, 6] }
   ]
   ```
   Sem `servicos` a pessoa faz todos; sem `expediente` e `diasSemana`, vale o do negócio.
2. `node --env-file=.env.local scripts/sincronizar-cliente.mjs <slug>`
3. Faça o deploy. A página `/<slug>` passa a esconder horários ocupados e gravar o agendamento antes de abrir o WhatsApp.

Mantenha `agendaOnline` desligado em `exemplo` (a demo automática da página de venda marcaria horários de verdade)
e nas demos de leads.

## Como funciona
- O público **não lê nem insere** em `agendamentos` nem em `bloqueios`. Só chama funções:
  - `equipe_do_negocio(slug)`: quem atende, os serviços de cada um e o horário próprio, se tiver.
  - `ocupacao_do_dia(slug, dia)`: intervalos ocupados por profissional (atendimentos e bloqueios), sem nome nem telefone.
  - `agendar(...)`: valida no servidor (expediente do negócio e do profissional, dia da semana, passado, serviço, nome,
    telefone, bloqueios, no máximo 3 horários futuros por telefone) e grava. Sem profissional escolhido ("sem
    preferência"), pega o primeiro livre que faz o serviço. Sobreposição do mesmo profissional é barrada pelo próprio
    banco (`sem_sobreposicao`); profissionais diferentes podem atender ao mesmo tempo.
- Bloqueio (folga, almoço, feriado, férias) fica em `bloqueios`: sem profissional vale para o negócio inteiro. Por enquanto
  só se cria pelo painel do Supabase (Table Editor); a tela do dono vem com o painel.
- Horários são interpretados na hora de Brasília (-03:00).
- O dono (usuário em `auth.users`, ligado por `clientes.dono_id`) lê e altera só os agendamentos do próprio negócio.
  O painel do dono é a próxima etapa.

## Limites conhecidos
- Sem captcha: a trava contra spam é por telefone, e alguém pode usar telefones diferentes. Se aparecer abuso, ligar o
  captcha do Supabase Auth ou mover o `agendar` para uma função com limite por IP.
- O `aceita_whatsapp` guarda o consentimento, mas o lembrete ainda não existe.
- Bloquear um horário que já tem cliente marcado não cancela o atendimento: o painel do dono vai avisar o conflito.

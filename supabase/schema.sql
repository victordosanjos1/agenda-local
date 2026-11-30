-- Esquema inicial do Agenda Local (Supabase / Postgres).
-- Ainda não aplicado em nenhum projeto Supabase. Revise antes de rodar.

create table clientes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  nome text not null,
  whatsapp text not null check (whatsapp ~ '^[0-9]{12,13}$'),
  link_avaliacao text,
  abre time not null,
  fecha time not null check (fecha > abre),
  dono_id uuid references auth.users (id),
  criado_em timestamptz not null default now()
);

create table servicos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  nome text not null,
  duracao_min int not null check (duracao_min > 0),
  preco numeric(10, 2)
);

create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  servico_id uuid not null references servicos (id),
  inicio timestamptz not null,
  nome_cliente text not null,
  telefone_cliente text not null,
  -- consentimento para receber lembrete e pedido de avaliação (LGPD e regras do WhatsApp)
  aceita_whatsapp boolean not null default false,
  status text not null default 'marcado'
    check (status in ('marcado', 'confirmado', 'cancelado', 'faltou', 'atendido')),
  lembrete_enviado_em timestamptz,
  avaliacao_pedida_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (cliente_id, inicio)
);

alter table clientes enable row level security;
alter table servicos enable row level security;
alter table agendamentos enable row level security;

-- Público vê clientes e serviços (página de agendamento).
create policy "clientes visiveis" on clientes for select using (true);
create policy "servicos visiveis" on servicos for select using (true);

-- Público só cria agendamento; não lê agendamentos de ninguém.
create policy "qualquer um agenda" on agendamentos for insert with check (status = 'marcado');

-- Dono lê e altera só os agendamentos do próprio negócio.
create policy "dono gerencia" on agendamentos for all using (
  exists (select 1 from clientes c where c.id = agendamentos.cliente_id and c.dono_id = auth.uid())
);

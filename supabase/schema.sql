-- Esquema do Agenda Local (Supabase / Postgres).
-- Ainda não aplicado em nenhum projeto Supabase. Passo a passo em docs/supabase.md.
-- Rode inteiro no SQL Editor do Supabase de um projeto novo (não é idempotente).

create extension if not exists btree_gist;

create table clientes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null,
  whatsapp text not null check (whatsapp ~ '^[0-9]{12,13}$'),
  link_avaliacao text,
  abre time not null,
  fecha time not null check (fecha > abre),
  -- 0 = domingo ... 6 = sábado
  dias_semana int[] not null default '{1,2,3,4,5,6}',
  fuso text not null default 'America/Sao_Paulo',
  -- só vira true quando o negócio decide gravar agendamentos de verdade (demos de leads ficam false)
  aceita_agendamento_online boolean not null default false,
  dono_id uuid references auth.users (id),
  criado_em timestamptz not null default now()
);

create table servicos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  nome text not null,
  duracao_min int not null check (duracao_min > 0),
  preco numeric(10, 2),
  unique (cliente_id, nome)
);

create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  servico_id uuid not null references servicos (id),
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  nome_cliente text not null check (char_length(btrim(nome_cliente)) between 2 and 80),
  telefone_cliente text not null check (telefone_cliente ~ '^[0-9]{10,13}$'),
  -- consentimento para receber lembrete e pedido de avaliação (LGPD e regras do WhatsApp)
  aceita_whatsapp boolean not null default false,
  status text not null default 'marcado'
    check (status in ('marcado', 'confirmado', 'cancelado', 'faltou', 'atendido')),
  lembrete_enviado_em timestamptz,
  avaliacao_pedida_em timestamptz,
  criado_em timestamptz not null default now(),
  -- dois atendimentos do mesmo negócio nunca se sobrepõem (cancelados não contam)
  constraint sem_sobreposicao exclude using gist (
    cliente_id with =,
    tstzrange(inicio, fim) with &&
  ) where (status <> 'cancelado')
);

create index agendamentos_cliente_inicio on agendamentos (cliente_id, inicio);

alter table clientes enable row level security;
alter table servicos enable row level security;
alter table agendamentos enable row level security;

-- Público vê clientes e serviços (página de agendamento), menos o dono_id.
create policy "clientes visiveis" on clientes for select using (true);
create policy "servicos visiveis" on servicos for select using (true);
revoke select on clientes from anon, authenticated;
grant select (id, slug, nome, whatsapp, link_avaliacao, abre, fecha, dias_semana, fuso,
              aceita_agendamento_online, criado_em) on clientes to anon, authenticated;

-- Dono lê e altera só o que é do próprio negócio.
create policy "dono ve cliente" on clientes for select to authenticated using (dono_id = auth.uid());
create policy "dono altera cliente" on clientes for update to authenticated
  using (dono_id = auth.uid()) with check (dono_id = auth.uid());
-- Responde se o usuário logado é dono do negócio. Função à parte porque a coluna dono_id não é
-- liberada para consulta direta (as políticas abaixo não conseguiriam ler a tabela clientes).
create function eh_dono(p_cliente uuid) returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from clientes where id = p_cliente and dono_id = auth.uid()) $$;
revoke all on function eh_dono(uuid) from public;
grant execute on function eh_dono(uuid) to authenticated;

create policy "dono gerencia servicos" on servicos for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
create policy "dono gerencia agendamentos" on agendamentos for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
-- O público NÃO insere nem lê agendamentos direto: só pelas funções abaixo.

-- Intervalos ocupados de um dia (hora local do negócio). Sem nome nem telefone de ninguém.
create function ocupacao_do_dia(p_slug text, p_dia date)
returns table (inicio timestamptz, fim timestamptz)
language sql stable security definer set search_path = public
as $$
  select a.inicio, a.fim
  from agendamentos a
  join clientes c on c.id = a.cliente_id
  where c.slug = p_slug
    and c.aceita_agendamento_online
    and a.status <> 'cancelado'
    and a.inicio >= (p_dia::timestamp at time zone c.fuso)
    and a.inicio <  ((p_dia + 1)::timestamp at time zone c.fuso)
  order by a.inicio;
$$;

-- Cria o agendamento depois de validar tudo no servidor (o navegador não é confiável).
-- Erros (mensagem da exceção): negocio_indisponivel, servico_invalido, nome_invalido,
-- telefone_invalido, horario_passado, horario_longe, fora_do_expediente, muitos_agendamentos,
-- horario_ocupado.
create function agendar(
  p_slug text,
  p_servico text,
  p_inicio timestamptz,
  p_nome text,
  p_telefone text,
  p_aceita_whatsapp boolean default false
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare
  c clientes;
  s servicos;
  v_fim timestamptz;
  v_ini_local timestamp;
  v_fim_local timestamp;
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_nome text := btrim(coalesce(p_nome, ''));
  v_id uuid;
begin
  select * into c from clientes where slug = p_slug and aceita_agendamento_online;
  if not found then raise exception 'negocio_indisponivel'; end if;

  select * into s from servicos where cliente_id = c.id and nome = p_servico;
  if not found then raise exception 'servico_invalido'; end if;

  if char_length(v_nome) < 2 or char_length(v_nome) > 80 then raise exception 'nome_invalido'; end if;
  if v_tel !~ '^[0-9]{10,13}$' then raise exception 'telefone_invalido'; end if;

  if p_inicio <= now() then raise exception 'horario_passado'; end if;
  if p_inicio > now() + interval '60 days' then raise exception 'horario_longe'; end if;

  v_fim := p_inicio + make_interval(mins => s.duracao_min);
  v_ini_local := p_inicio at time zone c.fuso;
  v_fim_local := v_fim at time zone c.fuso;
  if not (extract(dow from v_ini_local)::int = any (c.dias_semana))
     or v_ini_local::date <> v_fim_local::date
     or v_ini_local::time < c.abre
     or v_fim_local::time > c.fecha then
    raise exception 'fora_do_expediente';
  end if;

  -- trava simples contra spam: no máximo 3 agendamentos futuros ativos por telefone e negócio
  if (select count(*) from agendamentos
       where cliente_id = c.id and telefone_cliente = v_tel
         and status in ('marcado', 'confirmado') and inicio > now()) >= 3 then
    raise exception 'muitos_agendamentos';
  end if;

  begin
    insert into agendamentos (cliente_id, servico_id, inicio, fim, nome_cliente, telefone_cliente, aceita_whatsapp)
    values (c.id, s.id, p_inicio, v_fim, v_nome, v_tel, coalesce(p_aceita_whatsapp, false))
    returning id into v_id;
  exception when exclusion_violation then
    raise exception 'horario_ocupado';
  end;

  return v_id;
end;
$$;

-- Permissões explícitas (não dependem dos padrões do Supabase).
revoke all on agendamentos from anon, authenticated;
revoke all on servicos from anon, authenticated;
grant select on servicos to anon, authenticated;
grant insert, update, delete on servicos to authenticated;
grant select, insert, update, delete on agendamentos to authenticated;
grant update (nome, whatsapp, link_avaliacao, abre, fecha, dias_semana, fuso, aceita_agendamento_online)
  on clientes to authenticated;

revoke all on function ocupacao_do_dia(text, date) from public;
revoke all on function agendar(text, text, timestamptz, text, text, boolean) from public;
grant execute on function ocupacao_do_dia(text, date) to anon, authenticated;
grant execute on function agendar(text, text, timestamptz, text, text, boolean) to anon, authenticated;

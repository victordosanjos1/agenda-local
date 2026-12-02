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
  unique (cliente_id, nome),
  unique (id, cliente_id)
);

-- Quem atende. Negócio de uma pessoa tem uma linha só. Horário e dias vazios = iguais aos do negócio.
create table profissionais (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  nome text not null check (char_length(btrim(nome)) between 2 and 60),
  ordem int not null default 0,
  ativo boolean not null default true,
  dias_semana int[],
  abre time,
  fecha time,
  check ((abre is null) = (fecha is null)),
  check (abre is null or fecha > abre),
  unique (cliente_id, nome),
  unique (id, cliente_id)
);

-- Quais serviços cada profissional faz.
create table profissional_servicos (
  profissional_id uuid not null,
  servico_id uuid not null,
  cliente_id uuid not null,
  primary key (profissional_id, servico_id),
  foreign key (profissional_id, cliente_id) references profissionais (id, cliente_id) on delete cascade,
  foreign key (servico_id, cliente_id) references servicos (id, cliente_id) on delete cascade
);

create table agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  servico_id uuid not null,
  profissional_id uuid not null,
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
  foreign key (servico_id, cliente_id) references servicos (id, cliente_id),
  foreign key (profissional_id, cliente_id) references profissionais (id, cliente_id),
  -- um profissional nunca tem dois atendimentos ao mesmo tempo (cancelados não contam)
  constraint sem_sobreposicao exclude using gist (
    profissional_id with =,
    tstzrange(inicio, fim) with &&
  ) where (status <> 'cancelado')
);

create index agendamentos_cliente_inicio on agendamentos (cliente_id, inicio);

-- Folga, almoço, feriado, férias. Sem profissional = vale para o negócio inteiro.
create table bloqueios (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  profissional_id uuid,
  inicio timestamptz not null,
  fim timestamptz not null check (fim > inicio),
  motivo text check (char_length(motivo) <= 120),
  criado_em timestamptz not null default now(),
  foreign key (profissional_id, cliente_id) references profissionais (id, cliente_id) on delete cascade
);

create index bloqueios_cliente_inicio on bloqueios (cliente_id, inicio);

alter table clientes enable row level security;
alter table servicos enable row level security;
alter table profissionais enable row level security;
alter table profissional_servicos enable row level security;
alter table agendamentos enable row level security;
alter table bloqueios enable row level security;

-- Público vê clientes, serviços e equipe (página de agendamento), menos o dono_id.
create policy "clientes visiveis" on clientes for select using (true);
create policy "servicos visiveis" on servicos for select using (true);
create policy "equipe visivel" on profissionais for select using (ativo);
create policy "equipe servicos visiveis" on profissional_servicos for select using (true);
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
create policy "dono gerencia equipe" on profissionais for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
create policy "dono gerencia equipe servicos" on profissional_servicos for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
create policy "dono gerencia agendamentos" on agendamentos for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
create policy "dono gerencia bloqueios" on bloqueios for all to authenticated
  using (eh_dono(cliente_id)) with check (eh_dono(cliente_id));
-- O público NÃO insere nem lê agendamentos nem bloqueios direto: só pelas funções abaixo.

-- Equipe que atende no negócio e os serviços de cada um. Só de negócio com agenda online.
create function equipe_do_negocio(p_slug text)
returns table (id uuid, nome text, servicos text[], abre time, fecha time, dias_semana int[])
language sql stable security definer set search_path = public
as $$
  select p.id, p.nome,
         coalesce(array_agg(s.nome order by s.nome) filter (where s.id is not null), '{}'),
         p.abre, p.fecha, p.dias_semana
  from profissionais p
  join clientes c on c.id = p.cliente_id
  left join profissional_servicos ps on ps.profissional_id = p.id
  left join servicos s on s.id = ps.servico_id
  where c.slug = p_slug and c.aceita_agendamento_online and p.ativo
  group by p.id, p.nome, p.ordem, p.abre, p.fecha, p.dias_semana
  order by p.ordem, p.nome;
$$;

-- Intervalos ocupados de um dia (hora local do negócio), por profissional. Sem nome nem telefone de ninguém.
-- profissional_id nulo = bloqueio do negócio inteiro (feriado, por exemplo).
create function ocupacao_do_dia(p_slug text, p_dia date)
returns table (profissional_id uuid, inicio timestamptz, fim timestamptz)
language sql stable security definer set search_path = public
as $$
  with neg as (
    select id, fuso from clientes where slug = p_slug and aceita_agendamento_online
  ), janela as (
    select neg.id as cliente_id,
           (p_dia::timestamp at time zone neg.fuso) as de,
           ((p_dia + 1)::timestamp at time zone neg.fuso) as ate
    from neg
  )
  select a.profissional_id, a.inicio, a.fim
  from agendamentos a join janela j on j.cliente_id = a.cliente_id
  where a.status <> 'cancelado' and a.inicio < j.ate and a.fim > j.de
  union all
  select b.profissional_id, b.inicio, b.fim
  from bloqueios b join janela j on j.cliente_id = b.cliente_id
  where b.inicio < j.ate and b.fim > j.de
  order by 2;
$$;

-- Cria o agendamento depois de validar tudo no servidor (o navegador não é confiável).
-- Sem p_profissional ("sem preferência"), escolhe o primeiro livre que faz o serviço.
-- Erros (mensagem da exceção): negocio_indisponivel, servico_invalido, profissional_invalido,
-- nome_invalido, telefone_invalido, horario_passado, horario_longe, fora_do_expediente,
-- horario_bloqueado, muitos_agendamentos, horario_ocupado.
create function agendar(
  p_slug text,
  p_servico text,
  p_inicio timestamptz,
  p_nome text,
  p_telefone text,
  p_aceita_whatsapp boolean default false,
  p_profissional uuid default null
) returns table (agendamento_id uuid, profissional_nome text)
language plpgsql security definer set search_path = public
as $$
declare
  c clientes;
  s servicos;
  p profissionais;
  v_fim timestamptz;
  v_tel text := regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g');
  v_nome text := btrim(coalesce(p_nome, ''));
  v_ini_local timestamp;
  v_fim_local timestamp;
  v_abre time;
  v_fecha time;
  v_dias int[];
  v_id uuid;
  v_ocupado boolean := false;
  v_bloqueado boolean := false;
  v_candidatos int := 0;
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

  -- trava simples contra spam: no máximo 3 agendamentos futuros ativos por telefone e negócio
  if (select count(*) from agendamentos
       where cliente_id = c.id and telefone_cliente = v_tel
         and status in ('marcado', 'confirmado') and inicio > now()) >= 3 then
    raise exception 'muitos_agendamentos';
  end if;

  for p in
    select pr.* from profissionais pr
    join profissional_servicos ps on ps.profissional_id = pr.id and ps.servico_id = s.id
    where pr.cliente_id = c.id and pr.ativo and (p_profissional is null or pr.id = p_profissional)
    order by pr.ordem, pr.nome
  loop
    v_candidatos := v_candidatos + 1;
    v_abre := coalesce(p.abre, c.abre);
    v_fecha := coalesce(p.fecha, c.fecha);
    v_dias := coalesce(p.dias_semana, c.dias_semana);

    -- fora do expediente deste profissional: tenta o próximo
    continue when not (extract(dow from v_ini_local)::int = any (v_dias))
      or v_ini_local::date <> v_fim_local::date
      or v_ini_local::time < v_abre
      or v_fim_local::time > v_fecha;

    if exists (
      select 1 from bloqueios b
      where b.cliente_id = c.id and (b.profissional_id is null or b.profissional_id = p.id)
        and tstzrange(b.inicio, b.fim) && tstzrange(p_inicio, v_fim)
    ) then
      v_bloqueado := true;
      continue;
    end if;

    begin
      insert into agendamentos (cliente_id, servico_id, profissional_id, inicio, fim, nome_cliente, telefone_cliente, aceita_whatsapp)
      values (c.id, s.id, p.id, p_inicio, v_fim, v_nome, v_tel, coalesce(p_aceita_whatsapp, false))
      returning id into v_id;
    exception when exclusion_violation then
      v_ocupado := true;
      continue;
    end;

    return query select v_id, p.nome;
    return;
  end loop;

  if v_candidatos = 0 then raise exception 'profissional_invalido'; end if;
  if v_ocupado then raise exception 'horario_ocupado'; end if;
  if v_bloqueado then raise exception 'horario_bloqueado'; end if;
  raise exception 'fora_do_expediente';
end;
$$;

-- Permissões explícitas (não dependem dos padrões do Supabase).
revoke all on agendamentos from anon, authenticated;
revoke all on servicos from anon, authenticated;
revoke all on profissionais from anon, authenticated;
revoke all on profissional_servicos from anon, authenticated;
revoke all on bloqueios from anon, authenticated;
grant select on servicos to anon, authenticated;
grant select (id, cliente_id, nome, ordem, ativo, dias_semana, abre, fecha) on profissionais to anon;
grant select on profissional_servicos to anon, authenticated;
grant select, insert, update, delete on servicos, profissionais, profissional_servicos, agendamentos, bloqueios to authenticated;
grant update (nome, whatsapp, link_avaliacao, abre, fecha, dias_semana, fuso, aceita_agendamento_online)
  on clientes to authenticated;

revoke all on function equipe_do_negocio(text) from public;
revoke all on function ocupacao_do_dia(text, date) from public;
revoke all on function agendar(text, text, timestamptz, text, text, boolean, uuid) from public;
grant execute on function equipe_do_negocio(text) to anon, authenticated;
grant execute on function ocupacao_do_dia(text, date) to anon, authenticated;
grant execute on function agendar(text, text, timestamptz, text, text, boolean, uuid) to anon, authenticated;

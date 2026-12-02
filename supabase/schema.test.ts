// Roda o esquema inteiro num Postgres de teste (PGlite, em memória) e confere as regras da agenda.
// As funções e permissões do Supabase (anon, authenticated, auth.uid) são simuladas no começo.
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { beforeAll, describe, expect, it } from 'vitest'

const DONO_A = '11111111-1111-1111-1111-111111111111'
const DONO_B = '22222222-2222-2222-2222-222222222222'

let db: PGlite
let dia: string // uma terça-feira daqui a 7 a 13 dias
let ids: Record<string, string> = {} // profissionais por nome

const em = (hora: string, d = dia) => `${d}T${hora}:00-03:00`

async function agendar(slug: string, servico: string, hora: string, nome = 'Maria Souza', tel = '(47) 99999-1234', prof: string | null = null) {
  const r = await db.query<{ agendamento_id: string; profissional_nome: string }>(
    'select * from agendar($1,$2,$3,$4,$5,true,$6)', [slug, servico, em(hora), nome, tel, prof])
  return r.rows[0]
}

async function erroDe(p: Promise<unknown>): Promise<string> {
  try {
    await p
    return 'sem erro'
  } catch (e) {
    return (e as Error).message
  }
}

beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } })
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('app.uid', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant usage on schema public to anon, authenticated;
  `)
  await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'))
  await db.exec(`
    insert into auth.users values ('${DONO_A}'), ('${DONO_B}');
    insert into clientes (slug, nome, whatsapp, abre, fecha, aceita_agendamento_online, dono_id) values
      ('negocio-a', 'A', '5547999999991', '09:00', '18:00', true, '${DONO_A}'),
      ('negocio-b', 'B', '5547999999992', '09:00', '18:00', true, '${DONO_B}'),
      ('so-demo', 'Demo', '5547999999993', '09:00', '18:00', false, null);
    insert into servicos (cliente_id, nome, duracao_min) select id, 'Limpeza', 60 from clientes;
    insert into servicos (cliente_id, nome, duracao_min) select id, 'Rápido', 30 from clientes;
    insert into profissionais (cliente_id, nome, ordem) select id, 'Ana', 1 from clientes where slug = 'negocio-a';
    -- Bia trabalha só das 10h às 16h e só faz o serviço rápido
    insert into profissionais (cliente_id, nome, ordem, abre, fecha) select id, 'Bia', 2, '10:00', '16:00' from clientes where slug = 'negocio-a';
    insert into profissionais (cliente_id, nome, ordem) select id, 'Carla', 1 from clientes where slug in ('negocio-b', 'so-demo');
    insert into profissional_servicos (profissional_id, servico_id, cliente_id)
      select p.id, s.id, p.cliente_id from profissionais p join servicos s on s.cliente_id = p.cliente_id
      where p.nome <> 'Bia' or s.nome = 'Rápido';
  `)
  const r = await db.query<{ id: string; nome: string }>('select id, nome from profissionais')
  ids = Object.fromEntries(r.rows.map((x) => [x.nome, x.id]))
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + 7)
  while (d.getUTCDay() !== 2) d.setUTCDate(d.getUTCDate() + 1)
  dia = d.toISOString().slice(0, 10)
})

describe('agendar', () => {
  it('aceita horário válido e devolve quem vai atender', async () => {
    const r = await agendar('negocio-a', 'Limpeza', '10:00')
    expect(r.profissional_nome).toBe('Ana')
  })

  it('recusa o mesmo horário quando só uma pessoa faz o serviço', async () => {
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '10:00', 'Outra Pessoa', '47988887777'))).toMatch(/horario_ocupado/)
  })

  it('sem preferência, passa para outro profissional livre que faz o serviço', async () => {
    // Ana está com a limpeza das 10h; o serviço rápido cai com a Bia
    const r = await agendar('negocio-a', 'Rápido', '10:00', 'Joao Silva', '47977776666')
    expect(r.profissional_nome).toBe('Bia')
  })

  it('escolhendo o profissional, recusa se ele está ocupado, mesmo com outro livre', async () => {
    await agendar('negocio-a', 'Rápido', '12:00', 'Lia Costa', '47966665555', ids.Bia)
    expect(await erroDe(agendar('negocio-a', 'Rápido', '12:00', 'Rui Alves', '47955554444', ids.Bia))).toMatch(/horario_ocupado/)
    // a Ana estava livre às 12h, então "sem preferência" ainda consegue
    const r = await agendar('negocio-a', 'Rápido', '12:00', 'Rui Alves', '47955554444')
    expect(r.profissional_nome).toBe('Ana')
  })

  it('recusa serviço que o profissional escolhido não faz', async () => {
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '14:00', 'Joao Silva', '47977776666', ids.Bia))).toMatch(/profissional_invalido/)
  })

  it('respeita o horário próprio do profissional', async () => {
    expect(await erroDe(agendar('negocio-a', 'Rápido', '09:00', 'Joao Silva', '47977776666', ids.Bia))).toMatch(/fora_do_expediente/)
    // sem preferência às 9h cai na Ana, que abre às 9h como o negócio
    const r = await agendar('negocio-a', 'Rápido', '09:00', 'Joao Silva', '47977776666')
    expect(r.profissional_nome).toBe('Ana')
  })

  it('o mesmo horário em outro negócio é livre', async () => {
    const r = await agendar('negocio-b', 'Limpeza', '10:00')
    expect(r.profissional_nome).toBe('Carla')
  })

  it('serviços de durações diferentes ocupam o espaço certo', async () => {
    // limpeza das 10h às 11h da Ana: um serviço rápido às 10:30 dela sobrepõe; às 11:00 encosta e passa
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '10:30', 'Zeca Lima', '47944443333'))).toMatch(/horario_ocupado/)
    await agendar('negocio-a', 'Limpeza', '11:00', 'Zeca Lima', '47944443333')
  })

  it('recusa fora do expediente do negócio, domingo e depois de fechar', async () => {
    expect(await erroDe(agendar('negocio-b', 'Limpeza', '08:00', 'Joao Silva', '47977776666'))).toMatch(/fora_do_expediente/)
    expect(await erroDe(agendar('negocio-b', 'Limpeza', '17:30', 'Joao Silva', '47977776666'))).toMatch(/fora_do_expediente/)
    const dom = new Date(`${dia}T12:00:00Z`)
    dom.setUTCDate(dom.getUTCDate() + 5)
    expect(await erroDe(agendar('negocio-b', 'Limpeza', '10:00', 'Joao Silva', '47977776666'))).toMatch(/horario_ocupado/) // controle
    const erro = await erroDe(db.query('select * from agendar($1,$2,$3,$4,$5,true)', ['negocio-b', 'Limpeza', em('10:00', dom.toISOString().slice(0, 10)), 'Joao Silva', '47977776666']))
    expect(erro).toMatch(/fora_do_expediente/)
  })

  it('recusa passado, futuro distante, dados inválidos e negócio sem agenda online', async () => {
    const q = (ini: string, nome: string, tel: string, serv = 'Limpeza', slug = 'negocio-b') =>
      erroDe(db.query('select * from agendar($1,$2,$3,$4,$5,true)', [slug, serv, ini, nome, tel]))
    expect(await q('2020-01-07T10:00:00-03:00', 'Ana Lima', '47977776666')).toMatch(/horario_passado/)
    expect(await q('2099-01-07T10:00:00-03:00', 'Ana Lima', '47977776666')).toMatch(/horario_longe/)
    expect(await q(em('14:00'), 'A', '47977776666')).toMatch(/nome_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '123')).toMatch(/telefone_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '47977776666', 'Botox')).toMatch(/servico_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '47977776666', 'Limpeza', 'so-demo')).toMatch(/negocio_indisponivel/)
  })

  it('limita a 3 horários futuros ativos por telefone', async () => {
    const tel = '47933332222'
    await agendar('negocio-b', 'Rápido', '14:00', 'Rita Dias', tel)
    await agendar('negocio-b', 'Rápido', '15:00', 'Rita Dias', tel)
    await agendar('negocio-b', 'Rápido', '16:00', 'Rita Dias', tel)
    expect(await erroDe(agendar('negocio-b', 'Rápido', '17:00', 'Rita Dias', tel))).toMatch(/muitos_agendamentos/)
  })

  it('cancelar libera o horário de novo', async () => {
    await db.exec(`update agendamentos set status = 'cancelado' where nome_cliente = 'Zeca Lima'`)
    const r = await agendar('negocio-a', 'Limpeza', '11:00', 'Joana Dias', '47922221111')
    expect(r.profissional_nome).toBe('Ana')
  })
})

describe('bloqueios', () => {
  const bloquear = (cliente: string, prof: string | null, de: string, ate: string, motivo: string) =>
    db.query(
      `insert into bloqueios (cliente_id, profissional_id, inicio, fim, motivo)
       select c.id, $2::uuid, $3::timestamptz, $4::timestamptz, $5 from clientes c where c.slug = $1`,
      [cliente, prof, em(de), em(ate), motivo],
    )

  it('bloqueio do negócio inteiro (feriado) impede qualquer profissional', async () => {
    await bloquear('negocio-a', null, '16:00', '18:00', 'Fechamos mais cedo')
    expect(await erroDe(agendar('negocio-a', 'Rápido', '16:30', 'Beto Reis', '47911110000'))).toMatch(/horario_bloqueado/)
    expect(await erroDe(agendar('negocio-a', 'Rápido', '17:00', 'Beto Reis', '47911110000', ids.Ana))).toMatch(/horario_bloqueado/)
  })

  it('bloqueio de um profissional (almoço) só afeta ele', async () => {
    await bloquear('negocio-a', ids.Ana, '13:00', '14:00', 'Almoço')
    // só a Ana faz limpeza: bloqueado
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '13:00', 'Beto Reis', '47911110000'))).toMatch(/horario_bloqueado/)
    // serviço rápido às 13h cai na Bia
    const r = await agendar('negocio-a', 'Rápido', '13:00', 'Beto Reis', '47911110000')
    expect(r.profissional_nome).toBe('Bia')
  })

  it('a ocupação do dia inclui os bloqueios, com profissional nulo quando vale para todos', async () => {
    const r = await db.query<{ profissional_id: string | null }>('select * from ocupacao_do_dia($1, $2::date)', ['negocio-a', dia])
    expect(r.rows.some((x) => x.profissional_id === null)).toBe(true)
    expect(r.rows.some((x) => x.profissional_id === ids.Ana)).toBe(true)
    expect(Object.keys(r.rows[0]).sort()).toEqual(['fim', 'inicio', 'profissional_id'])
  })
})

describe('equipe_do_negocio e ocupacao_do_dia', () => {
  it('lista a equipe e os serviços de cada um', async () => {
    const r = await db.query<{ nome: string; servicos: string[] }>('select * from equipe_do_negocio($1)', ['negocio-a'])
    expect(r.rows.map((x) => x.nome)).toEqual(['Ana', 'Bia'])
    expect(r.rows[0].servicos).toEqual(['Limpeza', 'Rápido'])
    expect(r.rows[1].servicos).toEqual(['Rápido'])
  })

  it('não mostra nada de negócio sem agenda online', async () => {
    expect((await db.query('select * from equipe_do_negocio($1)', ['so-demo'])).rows).toHaveLength(0)
    expect((await db.query('select * from ocupacao_do_dia($1, $2::date)', ['so-demo', dia])).rows).toHaveLength(0)
  })
})

describe('permissões', () => {
  async function como(uid: string | null, sql: string) {
    await db.exec(uid ? `set role authenticated; set app.uid = '${uid}'` : 'set role anon')
    try {
      return await db.query<Record<string, unknown>>(sql)
    } catch (e) {
      return (e as Error).message
    } finally {
      await db.exec('reset role')
    }
  }

  it('o público não lê agendamentos nem bloqueios, não insere direto e não vê dono_id', async () => {
    expect(await como(null, 'select * from agendamentos')).toMatch(/permission denied/)
    expect(await como(null, 'select * from bloqueios')).toMatch(/permission denied/)
    expect(await como(null, `insert into bloqueios (cliente_id, inicio, fim) select id, now(), now() + interval '1h' from clientes limit 1`)).toMatch(/permission denied/)
    expect(await como(null, 'select dono_id from clientes')).toMatch(/permission denied/)
  })

  it('o público vê clientes, serviços e a equipe ativa', async () => {
    const r = await como(null, 'select slug from clientes')
    expect(typeof r === 'string' ? r : r.rows).toHaveLength(3)
    const e = await como(null, 'select nome from profissionais')
    expect(typeof e === 'string' ? e : e.rows.length).toBeGreaterThan(0)
  })

  it('profissional inativo some para o público', async () => {
    await db.exec(`update profissionais set ativo = false where nome = 'Bia'`)
    const e = await como(null, `select nome from profissionais where nome = 'Bia'`)
    expect(typeof e === 'string' ? e : e.rows).toHaveLength(0)
    const eq = await db.query<{ nome: string }>('select * from equipe_do_negocio($1)', ['negocio-a'])
    expect(eq.rows.map((x) => x.nome)).toEqual(['Ana'])
    await db.exec(`update profissionais set ativo = true where nome = 'Bia'`)
  })

  it('o dono vê e altera só o que é do próprio negócio', async () => {
    const vistos = await como(DONO_A, 'select nome_cliente from agendamentos')
    expect(typeof vistos === 'string').toBe(false)
    if (typeof vistos !== 'string') expect(vistos.rows.length).toBeGreaterThan(0)

    await db.exec(`set role authenticated; set app.uid = '${DONO_A}'`)
    const alheio = await db.query(`update agendamentos set status = 'faltou' where cliente_id = (select id from clientes where slug = 'negocio-b')`)
    const bloqueiosVistos = await db.query('select cliente_id from bloqueios')
    const alheioEquipe = await db.query(`update profissionais set nome = 'Hack' where nome = 'Carla'`)
    await db.exec('reset role')
    expect(alheio.affectedRows).toBe(0)
    expect(alheioEquipe.affectedRows).toBe(0)
    expect(bloqueiosVistos.rows.length).toBeGreaterThan(0)
    const doB = await db.query(`select count(*)::int n from bloqueios b join clientes c on c.id = b.cliente_id where c.slug = 'negocio-b'`)
    expect(doB.rows[0]).toMatchObject({ n: 0 })
  })

  it('o dono não vira dono de outro negócio nem edita o alheio', async () => {
    expect(await como(DONO_A, `update clientes set dono_id = '${DONO_A}' where slug = 'negocio-b'`)).toMatch(/permission denied/)
    await db.exec(`set role authenticated; set app.uid = '${DONO_A}'`)
    const r = await db.query(`update clientes set nome = 'hack' where slug = 'negocio-b'`)
    await db.exec('reset role')
    expect(r.affectedRows).toBe(0)
  })

  it('profissional e serviço de negócios diferentes não se misturam', async () => {
    const erro = await erroDe(db.exec(`
      insert into profissional_servicos (profissional_id, servico_id, cliente_id)
      select p.id, s.id, p.cliente_id from profissionais p, servicos s
      where p.nome = 'Carla' and p.cliente_id = (select id from clientes where slug = 'negocio-b')
        and s.cliente_id = (select id from clientes where slug = 'negocio-a') limit 1`))
    expect(erro).toMatch(/violates foreign key/)
  })
})

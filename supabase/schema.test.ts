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

const em = (hora: string) => `${dia}T${hora}:00-03:00`

async function agendar(slug: string, servico: string, hora: string, nome = 'Maria Souza', tel = '(47) 99999-1234') {
  return db.query('select agendar($1,$2,$3,$4,$5,true) as id', [slug, servico, em(hora), nome, tel])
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
  `)
  const d = new Date()
  d.setUTCDate(d.getUTCDate() + 7)
  while (d.getUTCDay() !== 2) d.setUTCDate(d.getUTCDate() + 1)
  dia = d.toISOString().slice(0, 10)
})

describe('agendar', () => {
  it('aceita horário válido e depois recusa o mesmo horário', async () => {
    await agendar('negocio-a', 'Limpeza', '10:00')
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '10:00', 'Outra Pessoa', '47988887777'))).toMatch(/horario_ocupado/)
  })

  it('recusa horário que sobrepõe e aceita o que apenas encosta', async () => {
    expect(await erroDe(agendar('negocio-a', 'Rápido', '10:30', 'Outra Pessoa', '47988887777'))).toMatch(/horario_ocupado/)
    await agendar('negocio-a', 'Limpeza', '11:00', 'Joao Silva', '47977776666')
  })

  it('o mesmo horário em outro negócio é livre', async () => {
    await agendar('negocio-b', 'Limpeza', '10:00')
  })

  it('recusa fora do expediente, domingo e depois de fechar', async () => {
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '08:00', 'Joao Silva', '47977776666'))).toMatch(/fora_do_expediente/)
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '17:30', 'Joao Silva', '47977776666'))).toMatch(/fora_do_expediente/)
    const dom = new Date(`${dia}T12:00:00Z`)
    dom.setUTCDate(dom.getUTCDate() + 5)
    const erro = await erroDe(db.query('select agendar($1,$2,$3,$4,$5,true)', ['negocio-a', 'Limpeza', `${dom.toISOString().slice(0, 10)}T10:00:00-03:00`, 'Joao Silva', '47977776666']))
    expect(erro).toMatch(/fora_do_expediente/)
  })

  it('recusa passado, futuro distante, dados inválidos e negócio sem agenda online', async () => {
    const q = (ini: string, nome: string, tel: string, serv = 'Limpeza', slug = 'negocio-a') =>
      erroDe(db.query('select agendar($1,$2,$3,$4,$5,true)', [slug, serv, ini, nome, tel]))
    expect(await q('2020-01-07T10:00:00-03:00', 'Ana Lima', '47977776666')).toMatch(/horario_passado/)
    expect(await q('2099-01-07T10:00:00-03:00', 'Ana Lima', '47977776666')).toMatch(/horario_longe/)
    expect(await q(em('14:00'), 'A', '47977776666')).toMatch(/nome_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '123')).toMatch(/telefone_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '47977776666', 'Botox')).toMatch(/servico_invalido/)
    expect(await q(em('14:00'), 'Ana Lima', '47977776666', 'Limpeza', 'so-demo')).toMatch(/negocio_indisponivel/)
  })

  it('limita a 3 horários futuros ativos por telefone', async () => {
    const tel = '47955554444'
    await agendar('negocio-a', 'Limpeza', '14:00', 'Rita Dias', tel)
    await agendar('negocio-a', 'Limpeza', '15:00', 'Rita Dias', tel)
    await agendar('negocio-a', 'Limpeza', '16:00', 'Rita Dias', tel)
    expect(await erroDe(agendar('negocio-a', 'Limpeza', '17:00', 'Rita Dias', tel))).toMatch(/muitos_agendamentos/)
  })

  it('cancelar libera o horário de novo', async () => {
    await db.exec(`update agendamentos set status = 'cancelado' where nome_cliente = 'Joao Silva'`)
    await agendar('negocio-a', 'Limpeza', '11:00', 'Joana Dias', '47966665555')
  })
})

describe('ocupacao_do_dia', () => {
  it('devolve só intervalos, sem dados pessoais', async () => {
    const r = await db.query<Record<string, unknown>>('select * from ocupacao_do_dia($1, $2::date)', ['negocio-a', dia])
    expect(r.rows.length).toBeGreaterThan(0)
    expect(Object.keys(r.rows[0]).sort()).toEqual(['fim', 'inicio'])
  })

  it('não mostra nada de negócio sem agenda online', async () => {
    const r = await db.query('select * from ocupacao_do_dia($1, $2::date)', ['so-demo', dia])
    expect(r.rows).toHaveLength(0)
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

  it('o público não lê agendamentos, não insere direto e não vê dono_id', async () => {
    expect(await como(null, 'select * from agendamentos')).toMatch(/permission denied/)
    expect(await como(null, `insert into agendamentos (cliente_id, servico_id, inicio, fim, nome_cliente, telefone_cliente)
      select c.id, s.id, now(), now() + interval '1h', 'Hack', '47999999999' from clientes c join servicos s on s.cliente_id = c.id limit 1`)).toMatch(/permission denied/)
    expect(await como(null, 'select dono_id from clientes')).toMatch(/permission denied/)
  })

  it('o público vê clientes e serviços e usa as funções', async () => {
    const r = await como(null, 'select slug from clientes')
    expect(typeof r === 'string' ? r : r.rows).toHaveLength(3)
    const o = await como(null, `select * from ocupacao_do_dia('negocio-a', '${dia}')`)
    expect(typeof o === 'string').toBe(false)
  })

  it('o dono vê e altera só os agendamentos do próprio negócio', async () => {
    const vistos = await como(DONO_A, 'select nome_cliente from agendamentos')
    expect(typeof vistos === 'string').toBe(false)
    if (typeof vistos !== 'string') {
      expect(vistos.rows.length).toBeGreaterThan(0)
      // nenhum agendamento do negócio B aparece (o único dele é "Maria Souza" às 10h do negocio-b)
      const b = await db.query('select count(*)::int n from agendamentos a join clientes c on c.id = a.cliente_id where c.slug = $1', ['negocio-b'])
      expect(b.rows[0]).toMatchObject({ n: 1 })
    }
    await db.exec(`set role authenticated; set app.uid = '${DONO_A}'`)
    const alheio = await db.query(`update agendamentos set status = 'faltou' where cliente_id = (select id from clientes where slug = 'negocio-b')`).catch(() => null)
    await db.exec('reset role')
    expect(alheio?.affectedRows ?? 0).toBe(0)
  })

  it('o dono não vira dono de outro negócio nem edita o alheio', async () => {
    expect(await como(DONO_A, `update clientes set dono_id = '${DONO_A}' where slug = 'negocio-b'`)).toMatch(/permission denied/)
    await db.exec(`set role authenticated; set app.uid = '${DONO_A}'`)
    const r = await db.query(`update clientes set nome = 'hack' where slug = 'negocio-b'`)
    await db.exec('reset role')
    expect(r.affectedRows).toBe(0)
  })
})

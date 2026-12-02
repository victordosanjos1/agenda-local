// Cadastra (ou atualiza) um negócio, seus serviços e sua equipe no Supabase a partir do JSON em src/clientes/<slug>.json.
// Uso:  node --env-file=.env.local scripts/sincronizar-cliente.mjs <slug>
// Precisa de SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local (nunca VITE_*, nunca no front-end).
// "agendaOnline": true no JSON liga a gravação de agendamentos; sem isso a página segue só pelo WhatsApp.
import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const slug = process.argv[2]
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
  console.error('Uso: node --env-file=.env.local scripts/sincronizar-cliente.mjs <slug>')
  process.exit(1)
}
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no .env.local (veja docs/supabase.md).')
  process.exit(1)
}

const c = JSON.parse(readFileSync(new URL(`../src/clientes/${slug}.json`, import.meta.url), 'utf8'))
const banco = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } })

const { data: negocio, error } = await banco
  .from('clientes')
  .upsert(
    {
      slug: c.slug,
      nome: c.nome,
      whatsapp: c.whatsapp,
      link_avaliacao: c.linkAvaliacao ?? null,
      abre: c.expediente.abre,
      fecha: c.expediente.fecha,
      dias_semana: c.diasSemana ?? [1, 2, 3, 4, 5, 6],
      aceita_agendamento_online: c.agendaOnline === true,
    },
    { onConflict: 'slug' },
  )
  .select('id')
  .single()
if (error) {
  console.error('Falhou ao gravar o negócio:', error.message)
  process.exit(1)
}

const { error: erroServicos } = await banco.from('servicos').upsert(
  c.servicos.map((s) => ({ cliente_id: negocio.id, nome: s.nome, duracao_min: s.duracaoMin, preco: s.preco ?? null })),
  { onConflict: 'cliente_id,nome' },
)
if (erroServicos) {
  console.error('Falhou ao gravar os serviços:', erroServicos.message)
  process.exit(1)
}

// Equipe: sem "profissionais" no JSON, cria uma pessoa só (o próprio negócio). Quem não lista "servicos" faz todos.
const equipe = c.profissionais?.length ? c.profissionais : [{ nome: c.nomeCurto ?? c.nome }]
const { data: servicosBanco, error: erroLer } = await banco.from('servicos').select('id, nome').eq('cliente_id', negocio.id)
if (erroLer) {
  console.error('Falhou ao ler os serviços:', erroLer.message)
  process.exit(1)
}
const idServico = new Map(servicosBanco.map((s) => [s.nome, s.id]))
for (const [ordem, pr] of equipe.entries()) {
  const { data: pessoa, error: erroPessoa } = await banco
    .from('profissionais')
    .upsert(
      {
        cliente_id: negocio.id,
        nome: pr.nome,
        ordem,
        ativo: true,
        abre: pr.expediente?.abre ?? null,
        fecha: pr.expediente?.fecha ?? null,
        dias_semana: pr.diasSemana ?? null,
      },
      { onConflict: 'cliente_id,nome' },
    )
    .select('id')
    .single()
  if (erroPessoa) {
    console.error(`Falhou ao gravar ${pr.nome}:`, erroPessoa.message)
    process.exit(1)
  }
  const nomes = pr.servicos?.length ? pr.servicos : c.servicos.map((s) => s.nome)
  const desconhecido = nomes.find((n) => !idServico.has(n))
  if (desconhecido) {
    console.error(`${pr.nome} faz "${desconhecido}", que não existe na lista de serviços do JSON.`)
    process.exit(1)
  }
  // troca os vínculos pelos do JSON
  await banco.from('profissional_servicos').delete().eq('profissional_id', pessoa.id)
  const { error: erroVinculo } = await banco.from('profissional_servicos').insert(
    nomes.map((n) => ({ profissional_id: pessoa.id, servico_id: idServico.get(n), cliente_id: negocio.id })),
  )
  if (erroVinculo) {
    console.error(`Falhou ao ligar ${pr.nome} aos serviços:`, erroVinculo.message)
    process.exit(1)
  }
}

console.log(`${c.slug}: ${c.servicos.length} serviços e ${equipe.length} profissional(is) gravados. Agenda online: ${c.agendaOnline === true ? 'LIGADA' : 'desligada'}.`)
